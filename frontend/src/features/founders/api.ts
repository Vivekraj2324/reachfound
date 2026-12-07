import { apiClient } from "@/lib/apiClient";
import type { Founder } from "@/types";

export const foundersApi = {
  listFounders: (params?: { search?: string; industry?: string; saved_only?: boolean }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.industry && params.industry !== "All") sp.set("industry", params.industry);
    if (params?.saved_only) sp.set("saved_only", "true");
    const qs = sp.toString();
    return apiClient.get<Founder[]>(`/founders${qs ? `?${qs}` : ""}`);
  },
  getFounder: (id: number) => apiClient.get<Founder>(`/founders/${id}`),
  createFounder: (payload: Record<string, unknown>) =>
    apiClient.post<Founder>("/founders", payload),
  updateFounder: (id: number, payload: Record<string, unknown>) =>
    apiClient.put<Founder>(`/founders/${id}`, payload),
  deleteFounder: (id: number) => apiClient.del<void>(`/founders/${id}`),
  saveFounder: (id: number) =>
    apiClient.post<{ saved: boolean }>(`/founders/${id}/save`),
  unsaveFounder: (id: number) =>
    apiClient.del<{ saved: boolean }>(`/founders/${id}/save`),
};

