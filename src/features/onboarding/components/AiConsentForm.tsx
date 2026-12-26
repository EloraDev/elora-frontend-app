import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import {
  CONSENT_FORM_VERSION,
  consentService,
  type ConsentSignerRole,
  type SavedConsentDecision,
} from "../../../service/consent.service";

interface AiConsentFormProps {
  patientFullName: string;
  isMinor?: boolean;
  onComplete: (decision: SavedConsentDecision) => void;
  onBack?: () => void;
}

const CONSENT_CLAUSES = [
  {
    number: 1,
    title: "Purpose of Data Collection",
    body: "Eloraderm Limited develops AI-assisted dermatology decision-support tools designed to support licensed clinicians across diverse skin tones. With your voluntary permission, de-identified images and clinical metadata from your visits may be used to train, validate, and audit these models.",
  },
  {
    number: 2,
    title: "Data Included & De-Identification",
    body: "Before any image enters an AI training dataset, direct identifiers (such as your name, email address, phone number, and medical record number) are stripped. Clinician-confirmed diagnostic labels, body site, image quality, and Fitzpatrick skin type may accompany de-identified images.",
  },
  {
    number: 3,
    title: "Voluntary Participation — No Impact on Your Care",
    body: "Participation is completely optional and separate from consent to share photos for your clinical dermatology consultation. Choosing to decline will never delay, alter, or reduce the quality of care you receive from Elora or your clinic.",
  },
  {
    number: 4,
    title: "Privacy, Confidentiality & Security",
    body: "All clinical records and images are encrypted in transit and at rest under strict role-based access controls and audit logging. De-identified AI training data is never sold to third-party advertisers or data brokers.",
  },
  {
    number: 5,
    title: "Right to Withdraw Consent at Any Time",
    body: "You may withdraw your AI development consent at any time from your Elora account settings or by contacting Eloraderm Limited. Withdrawal immediately marks your linked images as ineligible for future training datasets (Gate G3 enforcement).",
  },
  {
    number: 6,
    title: "No Direct Financial Compensation",
    body: "You will not receive direct financial compensation or ownership rights in any software, algorithms, or clinical tools developed by Eloraderm Limited using de-identified data.",
  },
  {
    number: 7,
    title: "Governance & Clinical Safety Boundaries",
    body: "AI models developed by Eloraderm Limited are designed for clinician decision support and are not marketed as standalone skin-cancer screening devices. All final dermatology diagnoses remain the responsibility of licensed clinicians.",
  },
] as const;

export const AiConsentForm = ({
  patientFullName,
  isMinor = false,
  onComplete,
  onBack,
}: AiConsentFormProps) => {
  const [expandedClause, setExpandedClause] = useState<number | null>(1);
  const [signerRole, setSignerRole] = useState<ConsentSignerRole>(
    isMinor ? "PARENT_OR_LEGAL_REPRESENTATIVE" : "PATIENT"
  );
  const [editableName, setEditableName] = useState(patientFullName);
  const [representativeName, setRepresentativeName] = useState("");
  const [relationshipToPatient, setRelationshipToPatient] = useState("");
  const [signatureText, setSignatureText] = useState("");
  const [hasReviewed, setHasReviewed] = useState(false);
  const [submittingAction, setSubmittingAction] = useState<"agree" | "decline" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resolvedPatientName = (patientFullName.trim() || editableName.trim());
  const todayLabel = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const handleDecision = async (agreed: boolean) => {
    setErrorMessage(null);

    if (agreed) {
      if (resolvedPatientName.length < 2) {
        setErrorMessage("Please confirm the patient's full name before signing.");
        return;
      }
      if (
        signerRole === "PARENT_OR_LEGAL_REPRESENTATIVE" &&
        (!representativeName.trim() || !relationshipToPatient.trim())
      ) {
        setErrorMessage(
          "Please enter the parent or legal representative's name and relationship to the patient."
        );
        return;
      }
      if (!hasReviewed) {
        setErrorMessage("Please confirm that you have reviewed the consent terms above.");
        return;
      }
      if (signatureText.trim().length < 2) {
        setErrorMessage("Please type your full name as your electronic signature.");
        return;
      }
    }

    setSubmittingAction(agreed ? "agree" : "decline");
    try {
      const decision = await consentService.submitOrStageConsent({
        formVersion: CONSENT_FORM_VERSION,
        agreed,
        signerRole,
        patientFullName: resolvedPatientName || "Patient",
        representativeName:
          signerRole === "PARENT_OR_LEGAL_REPRESENTATIVE"
            ? representativeName.trim() || undefined
            : undefined,
        relationshipToPatient:
          signerRole === "PARENT_OR_LEGAL_REPRESENTATIVE"
            ? relationshipToPatient.trim() || undefined
            : undefined,
        signatureText: agreed ? signatureText.trim() : undefined,
      });
      onComplete(decision);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to record consent decision right now."
      );
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header badge & title */}
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#E0F7F4] px-3 py-1 text-xs font-semibold text-[#0D9488]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
          Optional · Voluntary · Gate G3
        </div>
        <div>
          <h2 className="text-2xl font-bold text-[#2A1810]">
            AI Development Informed Consent
          </h2>
          <p className="text-sm text-[#6B5A4E] mt-1">
            Eloraderm Limited · Separate from clinical photo-sharing consent ({CONSENT_FORM_VERSION})
          </p>
        </div>
      </div>

      {/* No impact on care callout */}
      <div className="rounded-xl border-l-4 border-[#0D9488] bg-[#F9F0E7] p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#0D9488] mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[#2A1810]">
              Your choice will not affect your care
            </p>
            <p className="text-xs text-[#6B5A4E] mt-1 leading-relaxed">
              Direct identifiers are removed before any AI training use. You can decline now or
              withdraw consent later at any time without impacting your dermatology consultations.
            </p>
          </div>
        </div>
      </div>

      {/* Clauses 1-7 Accordion */}
      <div className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white overflow-hidden">
        {CONSENT_CLAUSES.map((clause) => {
          const isOpen = expandedClause === clause.number;
          return (
            <div key={clause.number}>
              <button
                type="button"
                onClick={() => setExpandedClause(isOpen ? null : clause.number)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-[#F9F0E7]/40 transition-colors"
              >
                <span className="text-sm font-medium text-[#2A1810]">
                  <span className="mr-2 font-semibold text-[#0D9488]">{clause.number}.</span>
                  {clause.title}
                </span>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-gray-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
                )}
              </button>
              {isOpen && (
                <div className="bg-[#FCFAF8] px-4 pb-4 pt-1 text-xs leading-relaxed text-[#5C4C42]">
                  {clause.body}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Section 8: Declaration & Signature */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#2A1810]">
              8. Declaration & Electronic Signature
            </h3>
            <p className="text-xs text-[#6B5A4E]">
              Patient details are pre-filled from your onboarding profile.
            </p>
          </div>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
            Date: {todayLabel}
          </span>
        </div>

        {/* Signer role toggle */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSignerRole("PATIENT")}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              signerRole === "PATIENT"
                ? "border-[#0D9488] bg-[#E0F7F4] text-[#0F766E]"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            Patient (18+)
          </button>
          <button
            type="button"
            onClick={() => setSignerRole("PARENT_OR_LEGAL_REPRESENTATIVE")}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              signerRole === "PARENT_OR_LEGAL_REPRESENTATIVE"
                ? "border-[#0D9488] bg-[#E0F7F4] text-[#0F766E]"
                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            Parent / Legal Representative
          </button>
        </div>

        {/* Auto-filled Patient Name */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#2A1810] mb-1.5">
              Patient Full Name {patientFullName.trim() ? "(from onboarding)" : ""}
            </label>
            {patientFullName.trim() ? (
              <div className="flex h-10 items-center rounded-lg border border-gray-200 bg-[#F9F0E7]/60 px-3 text-sm font-medium text-[#2A1810]">
                {patientFullName.trim()}
              </div>
            ) : (
              <Input
                value={editableName}
                onChange={(e) => setEditableName(e.target.value)}
                placeholder="Patient full name"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2A1810] mb-1.5">
              Electronic Signature (type full name to agree)
            </label>
            <Input
              value={signatureText}
              onChange={(e) => setSignatureText(e.target.value)}
              placeholder={
                signerRole === "PATIENT"
                  ? resolvedPatientName || "Type your full name"
                  : representativeName || "Type representative full name"
              }
            />
          </div>
        </div>

        {signerRole === "PARENT_OR_LEGAL_REPRESENTATIVE" && (
          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-medium text-[#2A1810] mb-1.5">
                Parent / Representative Full Name
              </label>
              <Input
                value={representativeName}
                onChange={(e) => setRepresentativeName(e.target.value)}
                placeholder="e.g., Adaora Cole"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2A1810] mb-1.5">
                Relationship to Patient
              </label>
              <Input
                value={relationshipToPatient}
                onChange={(e) => setRelationshipToPatient(e.target.value)}
                placeholder="e.g., Mother, Legal Guardian"
              />
            </div>
          </div>
        )}

        <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={hasReviewed}
            onChange={(e) => setHasReviewed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#0D9488]"
          />
          <span className="text-xs text-[#5C4C42] leading-relaxed">
            I have read and understood the Eloraderm Limited Informed Consent terms above and
            voluntarily agree to the de-identified use of my clinical images and metadata for AI
            research and development.
          </span>
        </label>

        {errorMessage && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMessage}
          </div>
        )}
      </div>

      {/* Action buttons — Decline is ALWAYS enabled */}
      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        {onBack && (
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={submittingAction !== null}
            className="sm:w-auto"
          >
            Back
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={() => void handleDecision(false)}
          disabled={submittingAction !== null}
          className="flex-1 border-gray-300 text-[#2A1810] hover:bg-gray-50"
        >
          {submittingAction === "decline" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          Decline & Continue to Care
        </Button>
        <Button
          type="button"
          onClick={() => void handleDecision(true)}
          disabled={submittingAction !== null}
          className="flex-1 bg-[#0D9488] hover:bg-[#0F766E] text-white font-medium"
        >
          {submittingAction === "agree" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="mr-2 h-4 w-4" />
          )}
          Agree & Submit Consent
        </Button>
      </div>
    </div>
  );
};
