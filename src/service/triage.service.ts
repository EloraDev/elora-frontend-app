import { apiClient } from "../lib/client";

export const ELORA_TAXONOMY_V1 = [
  { value: "eczema_dermatitis", label: "Eczema / Dermatitis" },
  { value: "psoriasis_lichen_planus", label: "Psoriasis / Lichen Planus" },
  { value: "benign_keratosis_tumor", label: "Benign Keratosis / Tumor" },
  { value: "fungal_infection", label: "Fungal Infection (Tinea / Candidiasis)" },
  { value: "viral_warts_molluscum", label: "Viral Warts / Molluscum" },
  { value: "nail_disease", label: "Nail Disease" },
  { value: "acne_rosacea", label: "Acne / Rosacea" },
  { value: "pigmentation_disorder", label: "Pigmentation Disorder" },
  { value: "infestation_bites", label: "Infestation / Arthropod Bites" },
  { value: "bacterial_infection", label: "Bacterial Infection" },
  {
    value: "other_unclear_refer_dermatologist",
    label: "Other / Unclear — Refer to Dermatologist",
  },
] as const;

export type EloraTaxonomyCode = (typeof ELORA_TAXONOMY_V1)[number]["value"];

export const ALLOWED_BODY_SITES = [
  { value: "face", label: "Face" },
  { value: "scalp", label: "Scalp" },
  { value: "neck", label: "Neck" },
  { value: "trunk_anterior", label: "Trunk (Anterior)" },
  { value: "trunk_posterior", label: "Trunk (Posterior)" },
  { value: "arm", label: "Arm" },
  { value: "hand", label: "Hand" },
  { value: "leg", label: "Leg" },
  { value: "foot", label: "Foot" },
  { value: "genital", label: "Genital" },
  { value: "other", label: "Other" },
] as const;

export type BodySiteCode = (typeof ALLOWED_BODY_SITES)[number]["value"];

export const FITZPATRICK_TYPES = [
  { value: "TYPE_I", shortLabel: "Type I", description: "Very fair", swatch: "#F7DFC8" },
  { value: "TYPE_II", shortLabel: "Type II", description: "Fair", swatch: "#ECC5A4" },
  { value: "TYPE_III", shortLabel: "Type III", description: "Medium", swatch: "#D7A176" },
  { value: "TYPE_IV", shortLabel: "Type IV", description: "Olive / Tan", swatch: "#B5794E" },
  { value: "TYPE_V", shortLabel: "Type V", description: "Brown", swatch: "#844F2E" },
  { value: "TYPE_VI", shortLabel: "Type VI", description: "Deep brown", swatch: "#4B2B1A" },
] as const;

export type FitzpatrickType = (typeof FITZPATRICK_TYPES)[number]["value"];

export type ImageType = "CLINICAL" | "DERMOSCOPIC";
export type ImageQuality = "USABLE" | "BLURRY" | "UNDEREXPOSED" | "OBSTRUCTED";
export type DiagnosisConfidence =
  | "BIOPSY_CONFIRMED"
  | "DERMATOLOGIST_CONFIRMED"
  | "CLINICIAN_SUSPECTED"
  | "PATIENT_REPORTED_UNCONFIRMED";
export type UrgencyFlag = "ROUTINE" | "URGENT_REVIEW";

export interface TopKPrediction {
  condition: string;
  probability: number;
}

export interface MlAdvisoryResponse {
  correlation_id: string;
  model_run_id?: string;
  backbone?: string;
  model_tier?: "RESEARCH_BENCHMARK_ONLY" | "PRODUCTION_TIER_P";
  advisory_only: true;
  routing_decision: "show_to_patient" | "route_to_dermatologist" | "reject_image";
  abstention_reason: string | null;
  top_k: TopKPrediction[];
  urgency_flag: "routine" | "urgent_review" | "unavailable";
  latency_ms?: number;
  image_sha256?: string;
  safety_notice?: string;
}

export interface RecordClinicalLabelPayload {
  imageContentHash: string;
  storageKey: string;
  diagnosisPrimary: EloraTaxonomyCode;
  diagnosisConfidence: DiagnosisConfidence;
  imageType: ImageType;
  fitzpatrickType: FitzpatrickType;
  bodySite: BodySiteCode;
  imageQuality: ImageQuality;
  urgencyFlag: UrgencyFlag;
  suggestedModelRunId?: string;
}

export interface ClinicalImageLabelDto {
  id: string;
  encounterId: string;
  patientId: string;
  consentRecordId: string | null;
  imageContentHash: string;
  storageKey: string;
  imageType: ImageType;
  bodySite: string;
  imageQuality: ImageQuality;
  fitzpatrickType: FitzpatrickType;
  diagnosisPrimary: string;
  diagnosisConfidence: DiagnosisConfidence;
  urgencyFlag: UrgencyFlag;
  suggestedModelRunId: string | null;
  tierPEligible: boolean;
  annotatorId: string;
  labeledAt: string;
}

export interface PendingClinicianSubmission {
  id: string;
  encounterId: string;
  submittedAt: string;
  patientSummary: string;
  bodySite: BodySiteCode;
  imageName: string;
  imagePreviewDataUrl?: string;
  imageSha256: string;
  storageKey: string;
  advisory: MlAdvisoryResponse;
  status: "IN_CLINICIAN_REVIEW" | "LABELED";
  clinicalLabel?: {
    diagnosisPrimary: EloraTaxonomyCode;
    fitzpatrickType: FitzpatrickType;
    diagnosisConfidence: DiagnosisConfidence;
    imageQuality: ImageQuality;
    urgencyFlag: UrgencyFlag;
    tierPEligible: boolean;
    labeledAt: string;
    syncedToServer: boolean;
  };
}

interface BackendApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

const SUBMISSIONS_STORAGE_KEY = "elora_triage_submissions_v1";

async function parseEnvelope<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as BackendApiEnvelope<T> & {
    message?: string | string[];
  };
  if (!response.ok) {
    const rawMsg = Array.isArray(payload.message)
      ? payload.message.join(", ")
      : payload.message;
    throw new Error(rawMsg || `Request failed with status ${response.status}`);
  }
  return (payload.data ?? payload) as T;
}

export function formatTaxonomyLabel(code: string): string {
  const match = ELORA_TAXONOMY_V1.find((item) => item.value === code);
  if (match) return match.label;
  return code
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export async function computeFileSha256(file: File): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  return `local-${file.size}-${file.lastModified}-${Date.now()}`.padEnd(32, "0");
}

export function generateCorrelationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `corr-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export const triageService = {
  /**
   * Sends a patient skin photo to POST /v1/triage/encounters/:encounterId/advisory.
   * Per Elora clinical safety rules, Tier R models operate strictly in clinician
   * advisory / shadow mode and fail safe to dermatologist review if unreachable.
   */
  async requestAdvisory(
    encounterId: string,
    image: File,
    correlationId = generateCorrelationId()
  ): Promise<MlAdvisoryResponse> {
    const formData = new FormData();
    formData.append("image", image, image.name || "skin.jpg");

    const response = await apiClient(`/v1/triage/encounters/${encounterId}/advisory`, {
      method: "POST",
      headers: {
        "X-Correlation-Id": correlationId,
      },
      body: formData,
    });

    return parseEnvelope<MlAdvisoryResponse>(response);
  },

  /**
   * Clinician-only structured Tier P ground-truth labeling endpoint.
   * Enforces Gate G3 on the backend (tierPEligible = activeConsent && USABLE && clinicianConfirmed).
   */
  async recordClinicalLabel(
    encounterId: string,
    payload: RecordClinicalLabelPayload
  ): Promise<ClinicalImageLabelDto> {
    const response = await apiClient(`/v1/triage/encounters/${encounterId}/labels`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return parseEnvelope<ClinicalImageLabelDto>(response);
  },

  listLocalSubmissions(): PendingClinicianSubmission[] {
    const raw = localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as PendingClinicianSubmission[];
    } catch {
      return [];
    }
  },

  saveLocalSubmission(submission: PendingClinicianSubmission): void {
    const existing = this.listLocalSubmissions();
    const next = [submission, ...existing.filter((item) => item.id !== submission.id)].slice(
      0,
      20
    );
    localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(next));
  },

  updateLocalSubmissionLabel(
    submissionId: string,
    clinicalLabel: NonNullable<PendingClinicianSubmission["clinicalLabel"]>
  ): PendingClinicianSubmission[] {
    const next = this.listLocalSubmissions().map((item) =>
      item.id === submissionId
        ? { ...item, status: "LABELED" as const, clinicalLabel }
        : item
    );
    localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(next));
    return next;
  },
};
