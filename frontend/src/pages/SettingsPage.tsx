import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import type { ToneType } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ToastProvider";

export function SettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useQuery({
    queryKey: ["settings"],
    queryFn: api.getSettings,
  });

  const [preferredTone, setPreferredTone] = useState<ToneType>("Professional");
  const [dailyGoal, setDailyGoal] = useState(5);
  const [showBanner, setShowBanner] = useState(true);

  useEffect(() => {
    if (settings) {
      setPreferredTone(settings.preferred_tone);
      setDailyGoal(settings.default_daily_goal);
      setShowBanner(settings.show_demo_banner);
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: () =>
      api.updateSettings({
        preferred_tone: preferredTone,
        default_daily_goal: dailyGoal,
        show_demo_banner: showBanner,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["settings"], updated);
      toast({ title: "Settings saved" });
    },
    onError: (err) => {
      toast({
        title: "Could not save settings",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Settings"
        description="Configure your outreach defaults and review your safe test delivery setup."
      />

      <Card>
        <CardHeader>
          <CardTitle>Outreach Preferences</CardTitle>
          <CardDescription>Saved to your workspace profile.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Default Introduction Tone
            </label>
            <Select
              value={preferredTone}
              onChange={(e) => setPreferredTone(e.target.value as ToneType)}
            >
              <option value="Professional">Professional</option>
              <option value="Friendly">Friendly</option>
              <option value="Concise">Concise</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Daily Founder Research Goal
            </label>
            <Input
              type="number"
              min={1}
              max={50}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={showBanner}
              onChange={(e) => setShowBanner(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Show safe test-mode indicator in workspace
          </label>

          <Button
            onClick={() => updateMutation.mutate()}
            disabled={updateMutation.isPending}
          >
            <Save className="h-4 w-4" />
            {updateMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            Safe Test Delivery Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-600">Verified Test Inbox</span>
            <span className="text-xs font-semibold text-slate-900">
              {settings?.user_email}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-600">Email Delivery Mode</span>
            <Badge variant={settings?.smtp_configured ? "emerald" : "amber"}>
              {settings?.smtp_configured
                ? "Configured (Ready for Test Delivery)"
                : "Simulated Demo Mode"}
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            Email delivery credentials are managed securely by the server
            environment and are never exposed to your browser. Test deliveries
            are strictly restricted to your own verified inbox.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
