import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { emailsApi } from "@/features/emails/api";

export const DRAFTS_QUERY_KEY = ["email-drafts"] as const;

export function useDraftsQuery() {
  return useQuery({
    queryKey: DRAFTS_QUERY_KEY,
    queryFn: emailsApi.listDrafts,
  });
}

export function useEmailMutations() {
  const queryClient = useQueryClient();
  const invalidateDrafts = () => {
    queryClient.invalidateQueries({ queryKey: DRAFTS_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  return {
    generateEmail: useMutation({ mutationFn: emailsApi.generateEmail }),
    saveDraft: useMutation({
      mutationFn: emailsApi.saveDraft,
      onSuccess: invalidateDrafts,
    }),
    updateDraft: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: Parameters<typeof emailsApi.updateDraft>[1] }) =>
        emailsApi.updateDraft(id, payload),
      onSuccess: invalidateDrafts,
    }),
    deleteDraft: useMutation({
      mutationFn: emailsApi.deleteDraft,
      onSuccess: invalidateDrafts,
    }),
    testSendEmail: useMutation({
      mutationFn: emailsApi.testSendEmail,
      onSuccess: () => {
        invalidateDrafts();
        queryClient.invalidateQueries({ queryKey: ["outreach"] });
      },
    }),
    verifyEmail: useMutation({
      mutationFn: emailsApi.verifyEmail,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["founders"] });
        queryClient.invalidateQueries({ queryKey: ["matches"] });
      },
    }),
    calculateCost: useMutation({
      mutationFn: emailsApi.calculateVerificationCost,
    }),
  };
}

