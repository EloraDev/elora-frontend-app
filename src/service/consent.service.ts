import { apiClient } from "../lib/client";
import { authService } from "./auth.service";

export const CONSENT_FORM_VERSION = "eloraderm-ai-consent-v1.0";
export const PENDING_CONSENT_STORAGE_KEY = "elora_pending_ai_consent";

export type ConsentSignerRole = "PATIENT" | "PARENT_OR_LEGAL_REPRESENTATIVE";

export interface RecordConsentPayload {
  formVersion?: string;
  agreed: boolean;
  signerRole?: ConsentSignerRole;
  patientFullName: string;
  representativeName?: string;
  relationshipToPatient?: string;
  signatureText?: string;
  patientId?: string;
  facilityId?: string;
}

export interface ConsentRecordDto {
  id: string;
  userId: string;
  patientId: string | null;
  facilityId: string | null;
  formVersion: string;
  agreed: boolean;
  signerRole: ConsentSignerRole;
  patientFullName: string;
  representativeName: string | null;
  relationshipToPatient: string | null;
  signatureText: string | null;
  consentedAt: string;
  withdrawnAt: string | null;
  createdAt: string;
}

interface BackendApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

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

export interface SavedConsentDecision {
  payload: RecordConsentPayload;
  recordedAt: string;
  syncedToServer: boolean;
  serverRecordId?: string;
}

export const consentService = {
  async recordConsent(payload: RecordConsentPayload): Promise<ConsentRecordDto> {
    const response = await apiClient("/v1/consent", {
      method: "POST",
      body: JSON.stringify({
        formVersion: CONSENT_FORM_VERSION,
        ...payload,
      }),
    });
    return parseEnvelope<ConsentRecordDto>(response);
  },

  async listMyConsents(): Promise<ConsentRecordDto[]> {
    const response = await apiClient("/v1/consent/me", {
      method: "GET",
    });
    return parseEnvelope<ConsentRecordDto[]>(response);
  },

  async withdrawConsent(consentId: string): Promise<ConsentRecordDto> {
    const response = await apiClient(`/v1/consent/${consentId}/withdraw`, {
      method: "POST",
    });
    return parseEnvelope<ConsentRecordDto>(response);
  },

  /**
   * Persists the patient's Gate G3 AI development consent decision.
   * When authenticated, sends directly to POST /v1/consent.
   * During pre-signup onboarding (unauthenticated) or if the API is temporarily unreachable,
   * stores the decision locally so it can be synced right after authentication without
   * blocking clinical care.
   */
  async submitOrStageConsent(payload: RecordConsentPayload): Promise<SavedConsentDecision> {
    const normalized: RecordConsentPayload = {
      formVersion: CONSENT_FORM_VERSION,
      ...payload,
    };

    if (authService.isAuthenticated()) {
      try {
        const record = await this.recordConsent(normalized);
        const saved: SavedConsentDecision = {
          payload: normalized,
          recordedAt: record.consentedAt || new Date().toISOString(),
          syncedToServer: true,
          serverRecordId: record.id,
        };
        localStorage.setItem(PENDING_CONSENT_STORAGE_KEY, JSON.stringify(saved));
        return saved;
      } catch {
        // Fall through to local staging so voluntary consent never blocks patient care
      }
    }

    const staged: SavedConsentDecision = {
      payload: normalized,
      recordedAt: new Date().toISOString(),
      syncedToServer: false,
    };
    localStorage.setItem(PENDING_CONSENT_STORAGE_KEY, JSON.stringify(staged));
    return staged;
  },

  getSavedDecision(): SavedConsentDecision | null {
    const raw = localStorage.getItem(PENDING_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as SavedConsentDecision;
    } catch {
      return null;
    }
  },
};
