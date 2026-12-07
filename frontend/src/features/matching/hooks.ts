import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { matchingApi } from "@/features/matching/api";

export function useMatchesQuery(params?: {
  search?: string;
  industry?: string;
  min_score?: number;
  saved_only?: boolean;
  sort_by?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery({
    queryKey: [
      "matches",
      params?.search || "",
      params?.industry || "All",
      params?.min_score || 0,
      Boolean(params?.saved_only),
      params?.sort_by || "relevance",
      params?.page || 1,
      params?.page_size || 10,
    ],
    queryFn: () => matchingApi.getMatchResults(params),
  });
}

export function useDiscoverMatchesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (useSemantic?: boolean) => matchingApi.discoverMatches(useSemantic),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

