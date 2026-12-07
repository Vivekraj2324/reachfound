import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { startupsApi } from "@/features/startups/api";

export function useStartupsQuery(params?: { search?: string; industry?: string }) {
  return useQuery({
    queryKey: ["startups", params?.search || "", params?.industry || "All"],
    queryFn: () => startupsApi.listStartups(params),
  });
}

export function useStartupMutations() {
  const queryClient = useQueryClient();
  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["startups"] });
    queryClient.invalidateQueries({ queryKey: ["founders"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  return {
    createStartup: useMutation({
      mutationFn: startupsApi.createStartup,
      onSuccess: invalidateAll,
    }),
    updateStartup: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) =>
        startupsApi.updateStartup(id, payload),
      onSuccess: invalidateAll,
    }),
    deleteStartup: useMutation({
      mutationFn: startupsApi.deleteStartup,
      onSuccess: invalidateAll,
    }),
    importCsv: useMutation({
      mutationFn: ({ file, kind }: { file: File; kind?: "auto" | "startups" | "founders" }) =>
        startupsApi.importCsv(file, kind),
      onSuccess: invalidateAll,
    }),
    previewResearch: useMutation({
      mutationFn: (files?: { startupsFile: File; foundersFile: File }) =>
        startupsApi.previewResearchCsvs(files),
    }),
    importResearch: useMutation({
      mutationFn: startupsApi.importReviewedResearch,
      onSuccess: invalidateAll,
    }),
  };
}

