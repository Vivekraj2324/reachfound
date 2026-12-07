import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { outreachApi } from "@/features/outreach/api";
import type { UserSettings } from "@/types";

export const DASHBOARD_QUERY_KEY = ["dashboard"] as const;
export const SETTINGS_QUERY_KEY = ["settings"] as const;

export function useDashboardStatsQuery() {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: outreachApi.getDashboardStats,
  });
}

export function useOutreachQuery(params?: {
  status?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
}) {
  return useQuery({
    queryKey: [
      "outreach",
      params?.status || "All",
      params?.search || "",
      params?.date_from || "",
      params?.date_to || "",
    ],
    queryFn: () => outreachApi.listOutreach(params),
  });
}

export function useOutreachMutations() {
  const queryClient = useQueryClient();
  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["outreach"] });
    queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY });
  };

  return {
    createOutreach: useMutation({
      mutationFn: outreachApi.createOutreach,
      onSuccess: invalidateAll,
    }),
    updateOutreach: useMutation({
      mutationFn: ({ id, payload }: { id: number; payload: Parameters<typeof outreachApi.updateOutreach>[1] }) =>
        outreachApi.updateOutreach(id, payload),
      onSuccess: invalidateAll,
    }),
    deleteOutreach: useMutation({
      mutationFn: outreachApi.deleteOutreach,
      onSuccess: invalidateAll,
    }),
  };
}

export function useSettingsQuery() {
  return useQuery({
    queryKey: SETTINGS_QUERY_KEY,
    queryFn: outreachApi.getSettings,
  });
}

export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<UserSettings>) => outreachApi.updateSettings(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(SETTINGS_QUERY_KEY, updated);
    },
  });
}

