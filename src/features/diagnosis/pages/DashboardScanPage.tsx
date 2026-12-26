import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Loader2,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { ImageUpload } from "../../../components/shared/ImageUpload";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  ALLOWED_BODY_SITES,
  computeFileSha256,
  generateCorrelationId,
  triageService,
  type BodySiteCode,
  type MlAdvisoryResponse,
  type PendingClinicianSubmission,
} from "../../../service/triage.service";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const DashboardScanPage = () => {
  const navigate = useNavigate();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [bodySite, setBodySite] = useState<BodySiteCode>("face");
  const [symptomNotes, setSymptomNotes] = useState("");
  const [encounterId, setEncounterId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<PendingClinicianSubmission | null>(null);

  const handleSubmitForReview = async () => {
    const primaryFile = selectedFiles[0];
    if (!primaryFile) return;

    setIsSubmitting(true);
    const correlationId = generateCorrelationId();

    try {
      const imageSha256 = await computeFileSha256(primaryFile);
      const imagePreviewDataUrl = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve(typeof reader.result === "string" ? reader.result : undefined);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(primaryFile);
      });

      const trimmedEncounterId = encounterId.trim();
      let advisory: MlAdvisoryResponse = {
        correlation_id: correlationId,
        model_tier: "RESEARCH_BENCHMARK_ONLY",
        advisory_only: true,
        routing_decision: "route_to_dermatologist",
        abstention_reason:
          "Routed directly to clinician review (no live Encounter UUID attached).",
        top_k: [],
        urgency_flag: "unavailable",
      };

      if (UUID_PATTERN.test(trimmedEncounterId)) {
        try {
          advisory = await triageService.requestAdvisory(
            trimmedEncounterId,
            primaryFile,
            correlationId
          );
        } catch {
          // Fail-safe abstention: clinical workflow continues even if ML advisory is offline
          advisory = {
            ...advisory,
            abstention_reason:
              "Skin-AI advisory service unavailable; routed directly to clinician review.",
          };
        }
      }

      const record: PendingClinicianSubmission = {
        id: correlationId,
        encounterId: trimmedEncounterId || `checkin-${correlationId.slice(0, 8)}`,
        submittedAt: new Date().toISOString(),
        patientSummary:
          symptomNotes.trim() || `Skin check-in photo (${selectedFiles.length} attached)`,
        bodySite,
        imageName: primaryFile.name,
        imagePreviewDataUrl,
        imageSha256: advisory.image_sha256 || imageSha256,
        storageKey: `encounters/${trimmedEncounterId || "checkin"}/${primaryFile.name}`,
        advisory,
        status: "IN_CLINICIAN_REVIEW",
      };

      triageService.saveLocalSubmission(record);
      setSubmission(record);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSelectedFiles([]);
    setSymptomNotes("");
    setSubmission(null);
  };

  return (
    <div className="w-full max-w-[1100px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F7F4] px-3 py-1 text-xs font-semibold text-[#0D9488] mb-2">
            <Stethoscope className="w-3.5 h-3.5" />
            Clinician-Led Review · Shadow AI Support
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#2A1810] mb-1">
            Skin Photo Check-In
          </h1>
          <p className="text-sm text-[#6B5A4E]">
            Upload clear skin photos for secure dermatologist review. Elora&apos;s AI assists your
            clinician behind the scenes and never replaces medical evaluation.
          </p>
        </div>

        <Link to="/dashboard/clinician-review">
          <Button
            variant="outline"
            className="border-gray-300 text-[#2A1810] hover:bg-gray-50 rounded-lg text-xs"
          >
            <ClipboardList className="w-4 h-4 mr-2 text-[#0D9488]" />
            Clinician Review Queue
          </Button>
        </Link>
      </div>

      {/* Upload Form */}
      {!isSubmitting && !submission && (
        <>
          <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-200 space-y-6">
            <ImageUpload onImagesSelected={setSelectedFiles} maxFiles={5} maxSizeMB={10} />

            <div className="grid md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                  Affected Body Area
                </label>
                <select
                  value={bodySite}
                  onChange={(e) => setBodySite(e.target.value as BodySiteCode)}
                  className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-[#2A1810] focus:border-[#0D9488] focus:outline-none"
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
                  Active Encounter UUID (optional)
                </label>
                <Input
                  value={encounterId}
                  onChange={(e) => setEncounterId(e.target.value)}
                  placeholder="Paste encounter UUID to trigger live backend advisory"
                  className="text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2A1810] mb-1.5">
                Symptoms & Timeline (optional)
              </label>
              <textarea
                value={symptomNotes}
                onChange={(e) => setSymptomNotes(e.target.value)}
                rows={3}
                placeholder="Describe itching, pain, duration, or any products applied..."
                className="w-full rounded-lg border border-gray-300 p-3 text-sm text-[#2A1810] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            {selectedFiles.length > 0 && (
              <div className="flex justify-center pt-2">
                <Button
                  onClick={() => void handleSubmitForReview()}
                  className="bg-[#0D9488] hover:bg-[#0F766E] text-white font-medium rounded-lg h-12 px-8"
                >
                  <Camera className="w-5 h-5 mr-2" />
                  Submit for Dermatologist Review ({selectedFiles.length}{" "}
                  {selectedFiles.length === 1 ? "photo" : "photos"})
                </Button>
              </div>
            )}
          </div>

          {/* Safety & Privacy Cards */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-5 shadow-xs border border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-lg bg-[#E0F7F4] flex items-center justify-center">
                  <Stethoscope className="w-4 h-4 text-[#0D9488]" />
                </div>
                <h3 className="font-semibold text-sm text-[#2A1810]">Dermatologist Reviewed</h3>
              </div>
              <p className="text-xs text-[#6B5A4E] leading-relaxed">
                Every photo is reviewed by a licensed clinician. Research-tier AI runs strictly in
                clinician advisory mode.
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-xs border border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-lg bg-[#F9F0E7] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-[#4B2B1A]" />
                </div>
                <h3 className="font-semibold text-sm text-[#2A1810]">Not a Cancer Screener</h3>
              </div>
              <p className="text-xs text-[#6B5A4E] leading-relaxed">
                Elora does not provide automated melanoma or skin-cancer screening. Changing or
                bleeding lesions require prompt in-person care.
              </p>
            </div>

            <div className="bg-white rounded-xl p-5 shadow-xs border border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-lg bg-[#E0F7F4] flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
                </div>
                <h3 className="font-semibold text-sm text-[#2A1810]">Gate G3 Consent Protected</h3>
              </div>
              <p className="text-xs text-[#6B5A4E] leading-relaxed">
                Photos are never used for AI training unless you explicitly opt into voluntary AI
                development consent.
              </p>
            </div>
          </div>
        </>
      )}

      {/* Submitting Progress */}
      {isSubmitting && (
        <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-200">
          <div className="text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#E0F7F4] flex items-center justify-center">
              <Loader2 className="w-7 h-7 text-[#0D9488] animate-spin" />
            </div>
            <h3 className="text-lg font-semibold text-[#2A1810]">
              Securely Submitting Your Skin Check-In…
            </h3>
            <p className="text-sm text-[#6B5A4E] max-w-md mx-auto">
              Checking image quality and preparing your encounter packet for dermatologist review.
            </p>
          </div>
        </div>
      )}

      {/* Patient-Safe Confirmation View (NEVER exposes Tier R diagnoses directly) */}
      {submission && (
        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-200 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-gray-100 pb-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E0F7F4]">
                <CheckCircle2 className="h-6 w-6 text-[#0D9488]" />
              </div>
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F7F4] px-2.5 py-0.5 text-xs font-semibold text-[#0F766E] mb-1">
                  {submission.advisory.routing_decision === "reject_image"
                    ? "Photo Quality Retake Recommended"
                    : "Submitted · In Clinician Review"}
                </div>
                <h2 className="text-xl font-bold text-[#2A1810]">
                  {submission.advisory.routing_decision === "reject_image"
                    ? "We need a clearer photo for your dermatologist"
                    : "Your skin photo is queued for dermatologist review"}
                </h2>
                <p className="text-xs text-[#6B5A4E] mt-1">
                  Reference ID:{" "}
                  <code className="font-mono font-semibold text-[#2A1810]">
                    {submission.advisory.correlation_id}
                  </code>
                </p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-start">
            {submission.imagePreviewDataUrl && (
              <div className="md:col-span-4">
                <img
                  src={submission.imagePreviewDataUrl}
                  alt={submission.imageName}
                  className="w-full h-48 object-cover rounded-xl border border-gray-200"
                />
                <p className="text-[11px] text-[#6B5A4E] mt-2">
                  Body area: <strong className="capitalize">{submission.bodySite}</strong>
                </p>
              </div>
            )}

            <div className="md:col-span-8 space-y-4">
              {submission.advisory.routing_decision === "reject_image" ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 leading-relaxed">
                  <strong>Image quality notice:</strong>{" "}
                  {submission.advisory.abstention_reason ||
                    "The uploaded image resolution or focus was too low for clinical review. Please retake in natural light."}
                </div>
              ) : (
                <div className="rounded-xl border-l-4 border-[#0D9488] bg-[#F9F0E7] p-4 text-sm text-[#2A1810] leading-relaxed">
                  A licensed Elora dermatologist will evaluate your photo and symptom notes before
                  any diagnosis or treatment plan is shared with you. For clinical safety, raw AI
                  decision-support outputs are never shown directly to patients.
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  onClick={() => navigate({ to: "/dashboard/appointments" })}
                  className="bg-[#4B2B1A] hover:bg-[#3A2013] text-white"
                >
                  Book / View Consultation
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  Submit Another Photo
                </Button>
                <Link to="/dashboard/clinician-review">
                  <Button variant="outline" className="border-[#0D9488] text-[#0D9488]">
                    Open in Clinician Review
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
