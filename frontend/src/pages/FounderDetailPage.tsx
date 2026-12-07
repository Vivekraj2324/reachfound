import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bookmark,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  Plus,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AvatarInitials } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { MatchIndicator } from "@/components/MatchIndicator";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";

export function FounderDetailPage() {
  const { founderId } = useParams();
  const id = Number(founderId);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [outreachAdded, setOutreachAdded] = useState(false);

  const { data: founder, isLoading, isError } = useQuery({
    queryKey: ["founder", id],
    queryFn: () => api.getFounder(id),
    enabled: Number.isFinite(id),
  });

  const { data: matchData } = useQuery({
    queryKey: ["matches", "all-for-detail"],
    queryFn: () => api.getMatchResults({ page: 1, page_size: 100 }),
  });

  useEffect(() => {
    if (!founder || !user) return;
    try {
      const key = `reachfound_recent_founders_${user.id}`;
      const existing = JSON.parse(localStorage.getItem(key) || "[]") as Array<{
        id: number;
        name: string;
        designation: string;
        startup_name: string;
        industry: string;
      }>;
      const next = [
        {
          id: founder.id,
          name: founder.name,
          designation: founder.designation,
          startup_name: founder.startup_name,
          industry: founder.startup_industry,
        },
        ...existing.filter((item) => item.id !== founder.id),
      ].slice(0, 4);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, [founder, user]);

  const match = matchData?.items.find((m) => m.founder_id === id);

  const toggleSaveMutation = useMutation({
    mutationFn: () =>
      founder?.is_saved ? api.unsaveFounder(id) : api.saveFounder(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["founder", id] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({
        title: res.saved ? "Founder saved" : "Removed from saved",
        type: "info",
      });
    },
    onError: (err) => {
      toast({
        title: "Could not update saved state",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const addOutreachMutation = useMutation({
    mutationFn: () =>
      api.createOutreach({
        founder_id: id,
        status: "Draft",
        notes: "Added from Founder Profile page.",
      }),
    onSuccess: () => {
      setOutreachAdded(true);
      queryClient.invalidateQueries({ queryKey: ["outreach"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({
        title: "Added to Outreach Tracker",
        description: `${founder?.name} is now in your outreach pipeline.`,
      });
    },
    onError: (err) => {
      toast({
        title: "Could not add to Outreach Tracker",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }
  if (isError || !founder) {
    return (
      <div className="space-y-3 p-8 text-sm text-slate-600">
        <p>Founder not found or could not be loaded.</p>
        <Link to="/app/discover" className="text-indigo-600 hover:underline">
          ← Back to Discover Founders
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/app/discover"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Discover Founders
      </Link>

      {outreachAdded && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <span>Added {founder.name} to your Outreach Tracker.</span>
          <Link to="/app/outreach" className="font-semibold underline">
            Open Outreach Tracker →
          </Link>
        </div>
      )}

      {/* Hero Header */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-6 p-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <AvatarInitials name={founder.name} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {founder.name}
                </h1>
                <Badge variant="blue">{founder.startup_industry}</Badge>
                {match && <Badge variant="emerald">{match.match_category}</Badge>}
              </div>
              <p className="text-sm font-medium text-slate-600">
                {founder.designation} at{" "}
                <span className="font-semibold text-slate-900">
                  {founder.startup_name}
                </span>
                {founder.startup_headquarters
                  ? ` · ${founder.startup_headquarters}`
                  : ""}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                {founder.startup_website && (
                  <a
                    href={founder.startup_website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" /> Company Website
                  </a>
                )}
                {founder.linkedin_url && (
                  <a
                    href={founder.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Public Profile
                  </a>
                )}
                {founder.startup_hiring_info_verified &&
                  founder.startup_careers_url && (
                    <a
                      href={founder.startup_careers_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline"
                    >
                      <Building2 className="h-3.5 w-3.5" /> Careers Page
                    </a>
                  )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {match && (
              <div className="mr-2 hidden sm:block">
                <MatchIndicator
                  score={match.match_percentage}
                  size="md"
                  showCategory={false}
                />
              </div>
            )}
            <Button
              variant={founder.is_saved ? "default" : "outline"}
              onClick={() => toggleSaveMutation.mutate()}
            >
              <Bookmark className="h-4 w-4" />
              {founder.is_saved ? "Saved" : "Save Founder"}
            </Button>
            <Button
              variant="outline"
              onClick={() => addOutreachMutation.mutate()}
              disabled={addOutreachMutation.isPending || outreachAdded}
            >
              {outreachAdded ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Added
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" /> Add to Outreach
                </>
              )}
            </Button>
            <Button
              onClick={() => navigate(`/app/email-studio?founderId=${founder.id}`)}
            >
              <Mail className="h-4 w-4" /> Draft Email
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Startup & Background */}
          <Card>
            <CardHeader>
              <CardTitle>Company Overview & Background</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  About {founder.startup_name}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {founder.startup_description}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-500">
                  {founder.startup_stage && (
                    <Badge variant="slate">Stage: {founder.startup_stage}</Badge>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Professional Background
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {founder.background ||
                    "No additional publicly documented founder biography recorded."}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Technologies & Focus Areas
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {founder.startup_technologies.map((tech) => (
                    <Badge key={tech} variant="blue">
                      {tech}
                    </Badge>
                  ))}
                  {founder.skills_interests.map((sk) => (
                    <Badge key={sk} variant="slate">
                      {sk}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Common Ground */}
          <Card>
            <CardHeader>
              <CardTitle>Relevant Common Ground</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {match ? (
                <>
                  <p className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3.5 text-sm leading-relaxed text-slate-800">
                    {match.explanation}
                  </p>
                  {match.common_ground.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-slate-600">
                        Shared Highlights
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {match.common_ground.map((reason, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-600">
                      Shared Skills
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {match.matching_skills.length > 0 ? (
                        match.matching_skills.map((s) => <Badge key={s}>{s}</Badge>)
                      ) : (
                        <span className="text-xs text-slate-500">
                          Aligned around domain interests and project themes.
                        </span>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  Refresh founder recommendations in Discover Founders to see
                  personalized common ground with {founder.name}.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact Availability & Verification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Status</span>
                <StatusBadge status={founder.email_verification_status} />
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                <span className="text-[11px] font-medium text-slate-500">
                  Public Professional Email
                </span>
                <p className="mt-0.5 text-xs font-semibold text-slate-900">
                  {founder.public_email || "Not publicly listed"}
                </p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500">
                  Source Note
                </span>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {founder.email_source || "No public email source recorded."}
                </p>
              </div>
              <div>
                <span className="text-xs font-medium text-slate-500">
                  Last Reviewed
                </span>
                <p className="mt-0.5 text-xs text-slate-600">
                  {formatDate(founder.verification_date)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Public Sources</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div>
                <span className="font-semibold text-slate-700">
                  Company Source:
                </span>
                <a
                  href={founder.startup_source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 block truncate text-indigo-600 hover:underline"
                >
                  {founder.startup_source_url}
                </a>
              </div>
              {founder.sources.map((src) => (
                <div key={src.id} className="border-t border-slate-100 pt-2.5">
                  <div className="font-medium text-slate-700">
                    {src.source_name}
                  </div>
                  <a
                    href={src.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate text-indigo-600 hover:underline"
                  >
                    {src.source_url}
                  </a>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
