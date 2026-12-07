import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bookmark,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  Eye,
  FileUp,
  Mail,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AvatarInitials } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { MatchIndicator } from "@/components/MatchIndicator";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ToastProvider";

interface RecentFounderItem {
  id: number;
  name: string;
  designation: string;
  startup_name: string;
  industry: string;
}

export function OverviewPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: api.getDashboardStats,
  });

  const { data: outreachEvents = [] } = useQuery({
    queryKey: ["outreach", "overview"],
    queryFn: () => api.listOutreach(),
  });

  const recentlyViewed = useMemo<RecentFounderItem[]>(() => {
    if (!user) return [];
    try {
      const raw = localStorage.getItem(`reachfound_recent_founders_${user.id}`);
      return raw ? (JSON.parse(raw) as RecentFounderItem[]) : [];
    } catch {
      return [];
    }
  }, [user]);

  const upcomingFollowUps = useMemo(
    () =>
      outreachEvents
        .filter(
          (ev) =>
            ev.follow_up_date &&
            ev.status !== "Archived" &&
            ev.status !== "Not interested"
        )
        .sort((a, b) =>
          (a.follow_up_date || "").localeCompare(b.follow_up_date || "")
        )
        .slice(0, 4),
    [outreachEvents]
  );

  const runMatchMutation = useMutation({
    mutationFn: () => api.discoverMatches(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      toast({
        title: "Recommendations updated",
        description: "Founders have been ranked against your latest profile.",
      });
      navigate("/app/discover");
    },
    onError: (err) => {
      toast({
        title: "Could not refresh recommendations",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const completeness = stats?.profile_completeness ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.full_name?.split(" ")[0] || "Builder"}`}
        description="Discover Indian startup founders aligned with your background and stay on top of your conversations."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/app/profile">
                <FileUp className="h-4 w-4 text-indigo-600" /> Upload Resume
              </Link>
            </Button>
            <Button
              onClick={() => runMatchMutation.mutate()}
              disabled={runMatchMutation.isPending}
            >
              <Sparkles className="h-4 w-4" />
              {runMatchMutation.isPending
                ? "Updating..."
                : "Refresh Recommendations"}
            </Button>
          </>
        }
      />

      {/* Profile Readiness Banner */}
      <Card className="border-indigo-200/70 bg-indigo-50/40">
        <CardContent className="flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-semibold text-slate-900">
                Profile Completion
              </span>
              <Badge
                variant={completeness >= 75 ? "emerald" : "default"}
                className="tabular-nums"
              >
                {completeness}%
              </Badge>
            </div>
            <div className="h-2 w-full max-w-lg overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                style={{ width: `${completeness}%` }}
              />
            </div>
            <p className="text-xs text-slate-600">
              {completeness < 70
                ? "Upload your resume or add your skills and projects to improve founder recommendations."
                : "Your profile is complete and powering personalized founder recommendations."}
            </p>
          </div>
          <Button variant="outline" size="sm" asChild className="shrink-0 bg-white">
            <Link to="/app/profile">
              Review Profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Startup Directory"
          value={stats?.total_startups ?? 0}
          subtitle={`${stats?.total_founders ?? 0} founders indexed`}
          icon={Building2}
          loading={isLoading}
          accentClass="text-blue-600 bg-blue-50 border-blue-100"
        />
        <StatCard
          label="Saved Founders"
          value={stats?.saved_founders_count ?? 0}
          subtitle={`${stats?.total_matches ?? 0} recommendations`}
          icon={Bookmark}
          loading={isLoading}
          accentClass="text-indigo-600 bg-indigo-50 border-indigo-100"
        />
        <StatCard
          label="Emails Drafted"
          value={stats?.emails_drafted_count ?? 0}
          subtitle={`${stats?.test_emails_sent_count ?? 0} test sends`}
          icon={Mail}
          loading={isLoading}
          accentClass="text-emerald-600 bg-emerald-50 border-emerald-100"
        />
        <StatCard
          label="Follow-ups Due"
          value={stats?.follow_ups_due_count ?? 0}
          subtitle={`${stats?.replies_recorded_count ?? 0} replies logged`}
          icon={Send}
          loading={isLoading}
          accentClass="text-amber-600 bg-amber-50 border-amber-100"
        />
      </div>

      {/* Main Split */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Recommended Founders */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recommended Founders</CardTitle>
                <CardDescription>
                  Founders aligned with your skills, projects, and career goals.
                </CardDescription>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/app/discover">
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <Skeleton key={n} className="h-20 w-full rounded-xl" />
                  ))}
                </div>
              ) : !stats?.top_matches?.length ? (
                <EmptyState
                  icon={Compass}
                  title="No recommendations yet"
                  description="Upload your resume in My Profile, then generate recommendations to see founders aligned with your background."
                  action={
                    <>
                      <Button size="sm" variant="outline" asChild>
                        <Link to="/app/profile">Edit Profile</Link>
                      </Button>
                      <Button size="sm" onClick={() => runMatchMutation.mutate()}>
                        Discover Founders
                      </Button>
                    </>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {stats.top_matches.map((m) => (
                    <div
                      key={m.founder_id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 p-4 transition-colors hover:border-slate-300 hover:bg-slate-50/50 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-3.5">
                        <AvatarInitials name={m.founder_name} />
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/app/founders/${m.founder_id}`}
                              className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                            >
                              {m.founder_name}
                            </Link>
                            <span className="text-xs text-slate-500">
                              {m.founder_designation} ·{" "}
                              <span className="font-medium text-slate-700">
                                {m.startup_name}
                              </span>
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="blue">{m.industry}</Badge>
                            {m.matching_skills.slice(0, 3).map((sk) => (
                              <Badge key={sk} variant="slate">
                                {sk}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <MatchIndicator
                          score={m.match_percentage}
                          size="sm"
                          showCategory={false}
                        />
                        <div className="flex gap-1.5">
                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/app/founders/${m.founder_id}`}>
                              View Profile
                            </Link>
                          </Button>
                          <Button size="sm" asChild>
                            <Link to={`/app/email-studio?founderId=${m.founder_id}`}>
                              Draft
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recently Viewed Founders */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-slate-400" />
                Recently Viewed Founders
              </CardTitle>
              <CardDescription>
                Quickly jump back to founder profiles you inspected.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentlyViewed.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Founders you inspect in Discover Founders or Startup Directory
                  will appear here.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {recentlyViewed.map((rv) => (
                    <Link
                      key={rv.id}
                      to={`/app/founders/${rv.id}`}
                      className="flex items-center gap-3 rounded-lg border border-slate-200/80 p-3 transition-colors hover:border-indigo-200 hover:bg-slate-50"
                    >
                      <AvatarInitials name={rv.name} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900">
                          {rv.name}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {rv.designation} · {rv.startup_name}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Recent Activity & Upcoming Follow-ups */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Outreach Activity</CardTitle>
              <CardDescription>Latest outreach updates in your workspace</CardDescription>
            </CardHeader>
            <CardContent>
              {!stats?.recent_activity?.length ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center">
                  <Users className="mx-auto h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-xs text-slate-500">
                    No outreach drafts or test deliveries recorded yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.recent_activity.map((act) => (
                    <div
                      key={act.id}
                      className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/app/founders/${act.founder_id}`}
                          className="truncate text-xs font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {act.founder_name}
                        </Link>
                        <p className="text-[11px] text-slate-500">
                          {act.startup_name} · {formatDate(act.updated_at)}
                        </p>
                      </div>
                      <StatusBadge status={act.status} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-amber-600" />
                Upcoming Follow-ups
              </CardTitle>
              <CardDescription>Scheduled follow-up dates</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingFollowUps.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No follow-up dates scheduled yet. Set follow-up dates in
                  Outreach Tracker.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {upcomingFollowUps.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900">
                          {ev.founder_name}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">
                          {ev.startup_name}
                        </div>
                      </div>
                      <Badge variant="amber">{formatDate(ev.follow_up_date)}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/app/startups">
                  <Building2 className="h-4 w-4 text-indigo-600" /> Browse Startup Directory
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/app/email-studio">
                  <Mail className="h-4 w-4 text-indigo-600" /> Open Email Studio
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/app/outreach">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600" /> Open Outreach Tracker
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
