import { apiClient } from "@/lib/apiClient";
import type {
  ResearchImportResponse,
  ResearchPreviewResponse,
  Startup,
} from "@/types";

export const startupsApi = {
  listStartups: (params?: { search?: string; industry?: string }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.industry && params.industry !== "All") sp.set("industry", params.industry);
    const qs = sp.toString();
    return apiClient.get<Startup[]>(`/startups${qs ? `?${qs}` : ""}`);
  },
  createStartup: (payload: Record<string, unknown>) =>
    apiClient.post<Startup>("/startups", payload),
  updateStartup: (id: number, payload: Record<string, unknown>) =>
    apiClient.put<Startup>(`/startups/${id}`, payload),
  deleteStartup: (id: number) => apiClient.del<void>(`/startups/${id}`),
  importCsv: (file: File, kind: "auto" | "startups" | "founders" = "auto") => {
    const fd = new FormData();
    fd.append("file", file);
    return apiClient.post<{
      imported_startups: number;
      updated_startups: number;
      imported_founders: number;
      updated_founders: number;
      skipped_rows: number;
      errors: string[];
    }>(`/startups/import?kind=${kind}`, fd);
  },
  previewResearchCsvs: (files?: { startupsFile: File; foundersFile: File }) => {
    if (files) {
      const fd = new FormData();
      fd.append("startups_file", files.startupsFile);
      fd.append("founders_file", files.foundersFile);
      return apiClient.post<ResearchPreviewResponse>(
        "/startups/research/preview?use_workspace_csvs=false",
        fd
      );
    }
    return apiClient.post<ResearchPreviewResponse>(
      "/startups/research/preview?use_workspace_csvs=true"
    );
  },
  importReviewedResearch: (payload: {
    use_workspace_csvs?: boolean;
    include_pending?: boolean;
    startups?: unknown[];
    founders?: unknown[];
  }) => apiClient.post<ResearchImportResponse>("/startups/research/import", payload),
};

