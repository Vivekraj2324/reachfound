import { apiClient } from "@/lib/apiClient";
import type { DashboardStats, OutreachEvent, UserSettings } from "@/types";

export const outreachApi = {
  listOutreach: (params?: {
    status?: string;
    search?: string;
    date_from?: string;
    date_to?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.status && params.status !== "All") sp.set("status", params.status);
    if (params?.search) sp.set("search", params.search);
    if (params?.date_from) sp.set("date_from", params.date_from);
    if (params?.date_to) sp.set("date_to", params.date_to);
    const qs = sp.toString();
    return apiClient.get<OutreachEvent[]>(`/outreach${qs ? `?${qs}` : ""}`);
  },
  createOutreach: (payload: {
    founder_id: number;
    draft_id?: number;
    status?: string;
    subject?: string;
    body?: string;
    follow_up_date?: string;
    notes?: string;
  }) => apiClient.post<OutreachEvent>("/outreach", payload),
  updateOutreach: (
    id: number,
    payload: {
      status?: string;
      follow_up_date?: string | null;
      notes?: string;
      subject?: string;
      body?: string;
    }
  ) => apiClient.put<OutreachEvent>(`/outreach/${id}`, payload),
  deleteOutreach: (id: number) => apiClient.del<void>(`/outreach/${id}`),
  getDashboardStats: () => apiClient.get<DashboardStats>("/dashboard/stats"),
  getSettings: () => apiClient.get<UserSettings>("/settings"),
  updateSettings: (payload: Partial<UserSettings>) =>
    apiClient.put<UserSettings>("/settings", payload),
};

