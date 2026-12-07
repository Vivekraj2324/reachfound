import { apiClient } from "@/lib/apiClient";
import type { MatchListResponse } from "@/types";

export const matchingApi = {
  discoverMatches: (use_semantic?: boolean) =>
    apiClient.post<MatchListResponse>("/matching/discover", {
      limit: 100,
      use_semantic,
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
    return apiClient.get<MatchListResponse>(`/matching/results${qs ? `?${qs}` : ""}`);
  },
};

