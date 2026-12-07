import { apiClient } from "@/lib/apiClient";
import type {
  CostCalcResult,
  EmailDraft,
  EmailGeneratedResult,
  EmailVerificationResult,
  TestEmailSendResponse,
  ToneType,
} from "@/types";

export const emailsApi = {
  generateEmail: (payload: {
    founder_id: number;
    tone: ToneType;
    selected_project_title?: string;
    custom_note?: string;
  }) => apiClient.post<EmailGeneratedResult>("/emails/generate", payload),
  listDrafts: () => apiClient.get<EmailDraft[]>("/emails/drafts"),
  saveDraft: (payload: {
    founder_id: number;
    subject: string;
    body: string;
    tone: ToneType;
    status?: string;
    common_ground?: string[];
  }) => apiClient.post<EmailDraft>("/emails/save", payload),
  updateDraft: (
    id: number,
    payload: { subject?: string; body?: string; tone?: ToneType; status?: string }
  ) => apiClient.put<EmailDraft>(`/emails/${id}`, payload),
  deleteDraft: (id: number) => apiClient.del<void>(`/emails/${id}`),
  testSendEmail: (payload: {
    founder_id: number;
    draft_id?: number;
    recipient_email: string;
    subject: string;
    body: string;
    confirmed: boolean;
  }) => apiClient.post<TestEmailSendResponse>("/emails/test-send", payload),
  verifyEmail: (payload: {
    email: string;
    founder_id?: number;
    source?: string;
    check_mx?: boolean;
  }) => apiClient.post<EmailVerificationResult>("/emails/verify", payload),
  calculateVerificationCost: (payload: {
    founders_count: number;
    discovery_cost_per_contact: number;
    verification_cost_per_contact: number;
  }) => apiClient.post<CostCalcResult>("/emails/cost-calculator", payload),
};

