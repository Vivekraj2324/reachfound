import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { foundersApi } from "@/features/founders/api";

export function useFoundersQuery(params?: { search?: string; industry?: string; saved_only?: boolean }) {
  return useQuery({
    queryKey: ["founders", params?.search || "", params?.industry || "All", Boolean(params?.saved_only)],
    queryFn: () => foundersApi.listFounders(params),
  });
}

export function useFounderQuery(founderId: number, enabled = true) {
  return useQuery({
    queryKey: ["founder", founderId],
    queryFn: () => foundersApi.getFounder(founderId),
    enabled: enabled && Number.isFinite(founderId) && founderId > 0,
  });
}

export function useFounderMutations() {
  const queryClient = useQueryClient();
  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["founders"] });
    queryClient.invalidateQueries({ queryKey: ["founder"] });
    queryClient.invalidateQueries({ queryKey: ["matches"] });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  return {
    createFounder: useMutation({
      mutationFn: foundersApi.createFounder,
      onSuccess: invalidateAll,
    }),
    updateFounder: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: Record<string, unknown> }) =>
        foundersApi.updateFounder(id, payload),
      onSuccess: invalidateAll,
    }),
    deleteFounder: useMutation({
      mutationFn: foundersApi.deleteFounder,
      onSuccess: invalidateAll,
    }),
    toggleSaveFounder: useMutation({
      mutationFn: ({ id, isSaved }: { id: number; isSaved: boolean }) =>
        isSaved ? foundersApi.unsaveFounder(id) : foundersApi.saveFounder(id),
      onSuccess: invalidateAll,
    }),
  };
}

