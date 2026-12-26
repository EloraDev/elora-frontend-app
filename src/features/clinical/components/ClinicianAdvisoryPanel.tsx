import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { consentService } from "../../../service/consent.service";
import {
  ALLOWED_BODY_SITES,
  computeFileSha256,
  ELORA_TAXONOMY_V1,
  FITZPATRICK_TYPES,
  formatTaxonomyLabel,
  generateCorrelationId,
  triageService,
  type BodySiteCode,
  type DiagnosisConfidence,
  type EloraTaxonomyCode,
  type FitzpatrickType,
  type ImageQuality,
  type ImageType,
  type MlAdvisoryResponse,
  type PendingClinicianSubmission,
  type UrgencyFlag,
} from "../../../service/triage.service";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const IMAGE_QUALITY_OPTIONS: Array<{ value: ImageQuality; label: string }> = [
  { value: "USABLE", label: "Usable (Clear focus & lighting)" },
  { value: "BLURRY", label: "Blurry / Out of focus" },
  { value: "UNDEREXPOSED", label: "Underexposed / Too dark" },
  { value: "OBSTRUCTED", label: "Obstructed / Partial view" },
];

const CONFIDENCE_OPTIONS: Array<{ value: DiagnosisConfidence; label: string }> = [
  { value: "DERMATOLOGIST_CONFIRMED", label: "Dermatologist Confirmed" },
  { value: "BIOPSY_CONFIRMED", label: "Biopsy Confirmed" },
  { value: "CLINICIAN_SUSPECTED", label: "Clinician Suspected" },
  {
    value: "PATIENT_REPORTED_UNCONFIRMED",
    label: "Patient Reported (Unconfirmed — excluded from Tier P)",
  },
];

export const ClinicianAdvisoryPanel = () => {
  const [submissions, setSubmissions] = useState<PendingClinicianSubmission[]>(() =>
    triageService.listLocalSubmissions()
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => triageService.listLocalSubmissions()[0]?.id ?? null
  );

  // Live encounter & advisory evaluation controls
  const [encounterIdInput, setEncounterIdInput] = useState("");
  const [isRunningAdvisory, setIsRunningAdvisory] = useState(false);
  const [advisoryFeedback, setAdvisoryFeedback] = useState<string | null>(null);

  // Tier P structured label form state
  const [diagnosisPrimary, setDiagnosisPrimary] = useState<EloraTaxonomyCode>(
    "eczema_dermatitis"
  );
  const [fitzpatrickType, setFitzpatrickType] = useState<FitzpatrickType>("TYPE_V");
  const [bodySite, setBodySite] = useState<BodySiteCode>("face");
  const [imageType, setImageType] = useState<ImageType>("CLINICAL");
  const [imageQuality, setImageQuality] = useState<ImageQuality>("USABLE");
  const [diagnosisConfidence, setDiagnosisConfidence] = useState<DiagnosisConfidence>(
    "DERMATOLOGIST_CONFIRMED"
  );
  const [urgencyFlag, setUrgencyFlag] = useState<UrgencyFlag>("ROUTINE");
  const [isSavingLabel, setIsSavingLabel] = useState(false);
  const [labelStatus, setLabelStatus] = useState<{
    kind: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const activeSubmission = useMemo(
    () => submissions.find((item) => item.id === selectedId) ?? submissions[0] ?? null,
    [submissions, selectedId]
  );

  const savedConsent = consentService.getSavedDecision();
  const hasLocalConsentAgreed = Boolean(savedConsent?.payload.agreed);
  const clinicianConfirmed = diagnosisConfidence !== "PATIENT_REPORTED_UNCONFIRMED";
  const projectedTierPEligible =
    hasLocalConsentAgreed && imageQuality === "USABLE" && clinicianConfirmed;

  const effectiveEncounterId =
    encounterIdInput.trim() || activeSubmission?.encounterId || "";

  const handleSelectSubmission = (submission: PendingClinicianSubmission) => {
    setSelectedId(submission.id);
    setBodySite(submission.bodySite);
    setEncounterIdInput(
      UUID_PATTERN.test(submission.encounterId) ? submission.encounterId : ""
    );
    setLabelStatus(null);
  };

  const handleRunLiveAdvisoryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const targetEncounterId = encounterIdInput.trim();
    setAdvisoryFeedback(null);
    setIsRunningAdvisory(true);

    try {
      const sha256 = await computeFileSha256(file);
      const previewUrl = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : undefined);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(file);
      });

      const correlationId = generateCorrelationId();
      let advisory: MlAdvisoryResponse = {
        correlation_id: correlationId,
        model_tier: "RESEARCH_BENCHMARK_ONLY",
        advisory_only: true,
        routing_decision: "route_to_dermatologist",
        abstention_reason:
          "Enter a valid Encounter UUID to invoke live POST /v1/triage/encounters/:id/advisory.",
        top_k: [],
        urgency_flag: "unavailable",
      };

      if (UUID_PATTERN.test(targetEncounterId)) {
        try {
          advisory = await triageService.requestAdvisory(targetEncounterId, file, correlationId);
          setAdvisoryFeedback(
            `Live Skin-AI advisory received (${advisory.model_run_id ?? "shadow-mode"}).`
          );
        } catch (err) {
          advisory = {
            ...advisory,
            abstention_reason:
              err instanceof Error
                ? `Backend advisory call fell back safely: ${err.message}`
                : "Backend advisory service unreachable; abstained safely.",
          };
          setAdvisoryFeedback(advisory.abstention_reason);
        }
      } else {
        setAdvisoryFeedback(
          "Photo queued locally. Provide an Encounter UUID to evaluate against the live Skin-AI service."
        );
      }

      const submission: PendingClinicianSubmission = {
        id: correlationId,
        encounterId: targetEncounterId || `local-${correlationId.slice(0, 8)}`,
        submittedAt: new Date().toISOString(),
        patientSummary: "Clinician-uploaded dermatology encounter photo",
        bodySite,
        imageName: file.name,
        imagePreviewDataUrl: previewUrl,
        imageSha256: advisory.image_sha256 || sha256,
        storageKey: `encounters/${targetEncounterId || "local"}/${file.name}`,
        advisory,
        status: "IN_CLINICIAN_REVIEW",
      };

      triageService.saveLocalSubmission(submission);
      setSubmissions(triageService.listLocalSubmissions());
      setSelectedId(submission.id);
    } finally {
      setIsRunningAdvisory(false);
      e.target.value = "";
    }
  };

  const handleSaveTierPLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    setLabelStatus(null);

    if (!activeSubmission) {
      setLabelStatus({
        kind: "error",
        text: "Select or upload a clinical photo first before recording a Tier P label.",
      });
      return;
    }

    setIsSavingLabel(true);
    const payload = {
      imageContentHash: activeSubmission.imageSha256,
      storageKey: activeSubmission.storageKey,
      diagnosisPrimary,
      diagnosisConfidence,
      imageType,
      fitzpatrickType,
      bodySite,
      imageQuality,
      urgencyFlag,
      suggestedModelRunId: activeSubmission.advisory.model_run_id,
    };

    try {
      if (UUID_PATTERN.test(effectiveEncounterId)) {
        const saved = await triageService.recordClinicalLabel(effectiveEncounterId, payload);
        const updated = triageService.updateLocalSubmissionLabel(activeSubmission.id, {
          diagnosisPrimary,
          fitzpatrickType,
          diagnosisConfidence,
          imageQuality,
          urgencyFlag,
          tierPEligible: saved.tierPEligible,
          labeledAt: saved.labeledAt,
          syncedToServer: true,
        });
        setSubmissions(updated);
        setLabelStatus({
          kind: "success",
          text: saved.tierPEligible
            ? `Saved to Elora Cloud (${saved.id.slice(0, 8)}…) · Gate G3 PASSED (Tier P Eligible).`
            : `Saved to Elora Cloud (${saved.id.slice(0, 8)}…) · Stored for clinical record only (Gate G3 not met: requires active patient AI consent, USABLE quality, and clinician confirmation).`,
        });
      } else {
        const updated = triageService.updateLocalSubmissionLabel(activeSubmission.id, {
          diagnosisPrimary,
          fitzpatrickType,
          diagnosisConfidence,
          imageQuality,
          urgencyFlag,
          tierPEligible: projectedTierPEligible,
          labeledAt: new Date().toISOString(),
          syncedToServer: false,
        });
        setSubmissions(updated);
        setLabelStatus({
          kind: "warning",
          text: "Recorded locally. Enter a valid backend Encounter UUID and sign in as a Clinician/Admin to persist directly to POST /v1/triage/encounters/:encounterId/labels.",
        });
      }
    } catch (error) {
      setLabelStatus({
        kind: "error",
        text:
          error instanceof Error
            ? `Could not persist to backend: ${error.message}`
            : "Could not save structured label.",
      });
    } finally {
      setIsSavingLabel(false);
    }
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F7F4] px-3 py-1 text-xs font-semibold text-[#0D9488] mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            Clinician Advisory · Shadow Mode · Gate G3
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#2A1810]">
            Clinician Review & Tier P Labeling
          </h1>
          <p className="text-sm text-[#6B5A4E] mt-1">
            Inspect AI decision-support differentials and record ground-truth clinical labels
            (Elora Taxonomy v1 + clinician-assigned Fitzpatrick I–VI).
          </p>
        </div>

        {/* Live Encounter Runner */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white p-3">
          <Input
            value={encounterIdInput}
            onChange={(e) => setEncounterIdInput(e.target.value)}
            placeholder="Encounter UUID (optional for live API)"
            className="w-64 text-xs"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4B2B1A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#3A2013] transition-colors">
            {isRunningAdvisory ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Evaluate Photo
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleRunLiveAdvisoryUpload(e)}
              disabled={isRunningAdvisory}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {advisoryFeedback && (
        <div className="rounded-xl border border-[#0D9488]/30 bg-[#E0F7F4]/60 px-4 py-3 text-xs font-medium text-[#0F766E]">
          {advisoryFeedback}
        </div>
      )}

      {/* Safety Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
        <div className="text-xs text-amber-900 leading-relaxed">
          <span className="font-semibold">
            Research Benchmark · Decision Support Only — Not a Diagnosis:
          </span>{" "}
          Tier R (DermNet) suggestions are restricted to clinician advisory view and are stored
          separately as <code className="font-mono font-semibold">AI_ADVISORY</code> (never treated
          as training ground truth). This model is not validated for skin-cancer or melanoma
          screening; route suspicious lesions to{" "}
          <code className="font-mono">other_unclear_refer_dermatologist</code>.
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Queue Column */}
        <div className="lg:col-span-4 space-y-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-[#2A1810] mb-3">
              Submitted Skin Check-Ins ({submissions.length})
            </h2>

            {submissions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-[#FCFAF8] p-6 text-center text-xs text-[#6B5A4E]">
                No submitted photos yet. Upload a photo in <strong>Skin Check-In</strong> or click{" "}
                <strong>Evaluate Photo</strong> above to inspect an AI advisory card.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {submissions.map((item) => {
                  const selected = activeSubmission?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSubmission(item)}
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        selected
                          ? "border-[#0D9488] bg-[#E0F7F4]/40 shadow-xs"
                          : "border-gray-200 bg-white hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {item.imagePreviewDataUrl ? (
                          <img
                            src={item.imagePreviewDataUrl}
                            alt={item.imageName}
                            className="h-12 w-12 shrink-0 rounded-lg object-cover border border-gray-200"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F9F0E7] text-xs font-semibold text-[#4B2B1A]">
                            IMG
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-xs font-semibold text-[#2A1810]">
                              {item.imageName}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                item.status === "LABELED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {item.status === "LABELED" ? "Labeled" : "Review"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-[11px] text-[#6B5A4E]">
                            {item.patientSummary}
                          </p>
                          <p className="mt-1 text-[10px] text-gray-400">
                            {new Date(item.submittedAt).toLocaleString()} · Site: {item.bodySite}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Detail & Tier P Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* AI_ADVISORY Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#2A1810]">
                  AI Advisory Differential (Top-3)
                </h2>
                <p className="text-xs text-[#6B5A4E]">
                  Stored as <code className="font-mono">ReviewStatus.AI_ADVISORY</code> · Never
                  auto-finalized
                </p>
              </div>
              {activeSubmission && (
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-[#F9F0E7] px-2.5 py-1 font-medium text-[#4B2B1A]">
                    Tier: {activeSubmission.advisory.model_tier ?? "RESEARCH_BENCHMARK_ONLY"}
                  </span>
                  <span className="rounded-full bg-[#E0F7F4] px-2.5 py-1 font-semibold text-[#0F766E]">
                    Route: {activeSubmission.advisory.routing_decision}
                  </span>
                </div>
              )}
            </div>

            {!activeSubmission ? (
              <p className="text-xs text-[#6B5A4E]">
                Select a check-in from the left queue to inspect its advisory output.
              </p>
            ) : (
              <div className="grid md:grid-cols-12 gap-5 items-start">
                <div className="md:col-span-4 space-y-2">
                  {activeSubmission.imagePreviewDataUrl ? (
                    <img
                      src={activeSubmission.imagePreviewDataUrl}
                      alt={activeSubmission.imageName}
                      className="w-full h-44 object-cover rounded-xl border border-gray-200"
                    />
                  ) : (
                    <div className="flex h-44 w-full items-center justify-center rounded-xl border border-dashed border-gray-200 bg-[#FCFAF8] text-xs text-gray-400">
                      No local preview
                    </div>
                  )}
                  <div className="rounded-lg bg-gray-50 p-2.5 text-[11px] text-gray-600 space-y-1">
                    <p className="truncate">
                      <span className="font-semibold">SHA-256:</span>{" "}
                      <span className="font-mono">{activeSubmission.imageSha256.slice(0, 18)}…</span>
                    </p>
                    <p className="truncate">
                      <span className="font-semibold">Model:</span>{" "}
                      {activeSubmission.advisory.model_run_id ?? "Shadow / Fallback"}
                    </p>
                  </div>
                </div>

                <div className="md:col-span-8 space-y-3">
                  {activeSubmission.advisory.top_k.length > 0 ? (
                    <div className="space-y-2.5">
                      {activeSubmission.advisory.top_k.map((pred, index) => {
                        const pct = Math.round(pred.probability * 100);
                        return (
                          <div key={pred.condition} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#2A1810]">
                                #{index + 1} {formatTaxonomyLabel(pred.condition)}
                              </span>
                              <span className="font-mono font-semibold text-[#0F766E]">{pct}%</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#0D9488]"
                                style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                      <div>
                        <p className="font-semibold">Model Abstained / Routed to Clinician</p>
                        <p className="mt-1">
                          {activeSubmission.advisory.abstention_reason ||
                            "No differential emitted; proceed with independent clinical evaluation."}
                        </p>
                      </div>
                    </div>
                  )}

                  {activeSubmission.advisory.abstention_reason &&
                    activeSubmission.advisory.top_k.length > 0 && (
                      <p className="text-[11px] text-[#6B5A4E] bg-[#F9F0E7]/70 rounded-lg px-3 py-2">
                        <strong>Routing note:</strong> {activeSubmission.advisory.abstention_reason}
                      </p>
                    )}
                </div>
              </div>
            )}
          </div>

          {/* Structured Tier P Ground-Truth Labeling Form */}
          <form
            onSubmit={(e) => void handleSaveTierPLabel(e)}
            className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#2A1810]">
                  Structured Tier P Clinical Ground-Truth Label
                </h2>
                <p className="text-xs text-[#6B5A4E]">
                  POST <code className="font-mono">/v1/triage/encounters/:encounterId/labels</code>
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  projectedTierPEligible
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {projectedTierPEligible
                  ? "Gate G3 Preview: Tier P Eligible"
                  : "Gate G3 Preview: Clinical Record Only"}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                  Primary Diagnosis (Elora Taxonomy v1)
                </label>
                <select
                  value={diagnosisPrimary}
                  onChange={(e) => setDiagnosisPrimary(e.target.value as EloraTaxonomyCode)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-[#2A1810] focus:border-[#0D9488] focus:outline-none"
                >
                  {ELORA_TAXONOMY_V1.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                  Diagnostic Confidence
                </label>
                <select
                  value={diagnosisConfidence}
                  onChange={(e) => setDiagnosisConfidence(e.target.value as DiagnosisConfidence)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-[#2A1810] focus:border-[#0D9488] focus:outline-none"
                >
                  {CONFIDENCE_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Clinician-assigned Fitzpatrick Type I-VI Swatches */}
            <div>
              <label className="block text-xs font-semibold text-[#2A1810] mb-2">
                Clinician-Assigned Fitzpatrick Skin Type (I–VI)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {FITZPATRICK_TYPES.map((tone) => {
                  const selected = fitzpatrickType === tone.value;
                  return (
                    <button
                      key={tone.value}
                      type="button"
                      onClick={() => setFitzpatrickType(tone.value)}
                      className={`flex flex-col items-center rounded-xl border p-2.5 transition-all ${
                        selected
                          ? "border-[#0D9488] bg-[#E0F7F4]/50 ring-1 ring-[#0D9488]"
                          : "border-gray-200 bg-white hover:bg-gray-50"
                      }`}
                    >
                      <span
                        className="h-7 w-7 rounded-full border border-black/10 shadow-xs"
                        style={{ backgroundColor: tone.swatch }}
                      />
                      <span className="mt-1.5 text-xs font-semibold text-[#2A1810]">
                        {tone.shortLabel}
                      </span>
                      <span className="text-[10px] text-[#6B5A4E]">{tone.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                  Body Site
                </label>
                <select
                  value={bodySite}
                  onChange={(e) => setBodySite(e.target.value as BodySiteCode)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-[#2A1810]"
                >
                  {ALLOWED_BODY_SITES.map((site) => (
                    <option key={site.value} value={site.value}>
                      {site.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                  Image Type
                </label>
                <select
                  value={imageType}
                  onChange={(e) => setImageType(e.target.value as ImageType)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-[#2A1810]"
                >
                  <option value="CLINICAL">Clinical Photo</option>
                  <option value="DERMOSCOPIC">Dermoscopic</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                  Image Quality
                </label>
                <select
                  value={imageQuality}
                  onChange={(e) => setImageQuality(e.target.value as ImageQuality)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-[#2A1810]"
                >
                  {IMAGE_QUALITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                  Urgency Flag
                </label>
                <select
                  value={urgencyFlag}
                  onChange={(e) => setUrgencyFlag(e.target.value as UrgencyFlag)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-[#2A1810]"
                >
                  <option value="ROUTINE">Routine</option>
                  <option value="URGENT_REVIEW">Urgent Review</option>
                </select>
              </div>
            </div>

            {labelStatus && (
              <div
                className={`rounded-xl border px-4 py-3 text-xs flex items-start gap-2 ${
                  labelStatus.kind === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : labelStatus.kind === "warning"
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-red-200 bg-red-50 text-red-900"
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{labelStatus.text}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              <Button
                type="submit"
                disabled={isSavingLabel || !activeSubmission}
                className="bg-[#0D9488] hover:bg-[#0F766E] text-white font-medium px-6"
              >
                {isSavingLabel ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <ClipboardCheck className="mr-2 h-4 w-4" />
                )}
                Confirm & Record Tier P Label
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
