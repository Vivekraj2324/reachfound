import type {
  CandidateProfile,
  CostCalcResult,
  DashboardStats,
  EmailDraft,
  EmailGeneratedResult,
  EmailVerificationResult,
  Founder,
  MatchListResponse,
  OutreachEvent,
  ResearchImportResponse,
  ResearchPreviewResponse,
  ResumeUploadResponse,
  Startup,
  TestEmailSendResponse,
  ToneType,
  User,
  UserSettings,
} from "@/types";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "reachfound_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/")) {
      setToken(null);
      if (window.location.pathname.startsWith("/app")) {
        window.location.href = "/auth?mode=login";
      }
    }
    let message = "Request failed. Please check your input and try again.";
    if (typeof data.detail === "string") {
      message = data.detail;
    } else if (Array.isArray(data.detail) && data.detail.length > 0) {
      message = data.detail
        .map((err: { loc?: Array<string | number>; msg?: string }) => {
          const field = err.loc ? err.loc[err.loc.length - 1] : "";
          return field ? `${field}: ${err.msg}` : err.msg || "";
        })
        .filter(Boolean)
        .join("; ");
    }
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  // Auth
  register: (payload: { email: string; full_name: string; password: string }) =>
    request<{ access_token: string; user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ access_token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  me: () => request<User>("/auth/me"),

  // Profile
  getProfile: () => request<CandidateProfile>("/profile"),
  updateProfile: (payload: Partial<CandidateProfile>) =>
    request<CandidateProfile>("/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  uploadResume: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<ResumeUploadResponse>("/profile/resume", {
      method: "POST",
      body: fd,
    });
  },

  // Startups & Founders
  listStartups: (params?: { search?: string; industry?: string }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.industry && params.industry !== "All") sp.set("industry", params.industry);
    const qs = sp.toString();
    return request<Startup[]>(`/startups${qs ? `?${qs}` : ""}`);
  },
  createStartup: (payload: Record<string, unknown>) =>
    request<Startup>("/startups", { method: "POST", body: JSON.stringify(payload) }),
  updateStartup: (id: number, payload: Record<string, unknown>) =>
    request<Startup>(`/startups/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteStartup: (id: number) =>
    request<void>(`/startups/${id}`, { method: "DELETE" }),
  importCsv: (file: File, kind: "auto" | "startups" | "founders" = "auto") => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{
      imported_startups: number;
      updated_startups: number;
      imported_founders: number;
      updated_founders: number;
      skipped_rows: number;
      errors: string[];
    }>(`/startups/import?kind=${kind}`, {
      method: "POST",
      body: fd,
    });
  },
  previewResearchCsvs: (files?: { startupsFile: File; foundersFile: File }) => {
    const fd = new FormData();
    if (files) {
      fd.append("startups_file", files.startupsFile);
      fd.append("founders_file", files.foundersFile);
      return request<ResearchPreviewResponse>(
        "/startups/research/preview?use_workspace_csvs=false",
        { method: "POST", body: fd }
      );
    }
    return request<ResearchPreviewResponse>(
      "/startups/research/preview?use_workspace_csvs=true",
      { method: "POST" }
    );
  },
  importReviewedResearch: (payload: {
    use_workspace_csvs?: boolean;
    include_pending?: boolean;
    startups?: unknown[];
    founders?: unknown[];
  }) =>
    request<ResearchImportResponse>("/startups/research/import", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listFounders: (params?: { search?: string; industry?: string; saved_only?: boolean }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.industry && params.industry !== "All") sp.set("industry", params.industry);
    if (params?.saved_only) sp.set("saved_only", "true");
    const qs = sp.toString();
    return request<Founder[]>(`/founders${qs ? `?${qs}` : ""}`);
  },
  getFounder: (id: number) => request<Founder>(`/founders/${id}`),
  createFounder: (payload: Record<string, unknown>) =>
    request<Founder>("/founders", { method: "POST", body: JSON.stringify(payload) }),
  updateFounder: (id: number, payload: Record<string, unknown>) =>
    request<Founder>(`/founders/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteFounder: (id: number) =>
    request<void>(`/founders/${id}`, { method: "DELETE" }),
  saveFounder: (id: number) =>
    request<{ saved: boolean }>(`/founders/${id}/save`, { method: "POST" }),
  unsaveFounder: (id: number) =>
    request<{ saved: boolean }>(`/founders/${id}/save`, { method: "DELETE" }),

  // Matching
  discoverMatches: (use_semantic?: boolean) =>
    request<MatchListResponse>("/matching/discover", {
      method: "POST",
      body: JSON.stringify({ limit: 100, use_semantic }),
    }),
  getMatchResults: (params?: {
    search?: string;
    industry?: string;
    min_score?: number;
    saved_only?: boolean;
    sort_by?: string;
    page?: number;
    page_size?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.industry && params.industry !== "All") sp.set("industry", params.industry);
    if (params?.min_score) sp.set("min_score", String(params.min_score));
    if (params?.saved_only) sp.set("saved_only", "true");
    if (params?.sort_by) sp.set("sort_by", params.sort_by);
    if (params?.page) sp.set("page", String(params.page));
    if (params?.page_size) sp.set("page_size", String(params.page_size));
    const qs = sp.toString();
    return request<MatchListResponse>(`/matching/results${qs ? `?${qs}` : ""}`);
  },

  // Emails & Verification
  generateEmail: (payload: {
    founder_id: number;
    tone: ToneType;
    selected_project_title?: string;
    custom_note?: string;
  }) =>
    request<EmailGeneratedResult>("/emails/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listDrafts: () => request<EmailDraft[]>("/emails/drafts"),
  saveDraft: (payload: {
    founder_id: number;
    subject: string;
    body: string;
    tone: ToneType;
    status?: string;
    common_ground?: string[];
  }) =>
    request<EmailDraft>("/emails/save", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateDraft: (
    id: number,
    payload: { subject?: string; body?: string; tone?: ToneType; status?: string }
  ) =>
    request<EmailDraft>(`/emails/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteDraft: (id: number) =>
    request<void>(`/emails/${id}`, {
      method: "DELETE",
    }),
  testSendEmail: (payload: {
    founder_id: number;
    draft_id?: number;
    recipient_email: string;
    subject: string;
    body: string;
    confirmed: boolean;
  }) =>
    request<TestEmailSendResponse>("/emails/test-send", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  verifyEmail: (payload: {
    email: string;
    founder_id?: number;
    source?: string;
    check_mx?: boolean;
  }) =>
    request<EmailVerificationResult>("/emails/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  calculateVerificationCost: (payload: {
    founders_count: number;
    discovery_cost_per_contact: number;
    verification_cost_per_contact: number;
  }) =>
    request<CostCalcResult>("/emails/cost-calculator", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Outreach & Dashboard & Settings
  listOutreach: (params?: { status?: string; search?: string; date_from?: string; date_to?: string }) => {
    const sp = new URLSearchParams();
    if (params?.status && params.status !== "All") sp.set("status", params.status);
    if (params?.search) sp.set("search", params.search);
    if (params?.date_from) sp.set("date_from", params.date_from);
    if (params?.date_to) sp.set("date_to", params.date_to);
    const qs = sp.toString();
    return request<OutreachEvent[]>(`/outreach${qs ? `?${qs}` : ""}`);
  },
  createOutreach: (payload: {
    founder_id: number;
    draft_id?: number;
    status?: string;
    subject?: string;
    body?: string;
    follow_up_date?: string;
    notes?: string;
  }) =>
    request<OutreachEvent>("/outreach", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateOutreach: (
    id: number,
    payload: {
      status?: string;
      follow_up_date?: string | null;
      notes?: string;
      subject?: string;
      body?: string;
    }
  ) =>
    request<OutreachEvent>(`/outreach/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteOutreach: (id: number) =>
    request<void>(`/outreach/${id}`, {
      method: "DELETE",
    }),
  getDashboardStats: () => request<DashboardStats>("/dashboard/stats"),
  getSettings: () => request<UserSettings>("/settings"),
  updateSettings: (payload: Partial<UserSettings>) =>
    request<UserSettings>("/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

