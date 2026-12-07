import { Link } from "react-router-dom";
import { Bookmark, ExternalLink, Mail, MapPin } from "lucide-react";
import type { FounderMatch } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AvatarInitials } from "@/components/ui/avatar";
import { MatchIndicator } from "@/components/MatchIndicator";
import { StatusBadge } from "@/components/StatusBadge";

function AlignmentMeter({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const tier =
    value >= 70 ? "High" : value >= 40 ? "Moderate" : value > 0 ? "Emerging" : "General";

  return (
    <div className="rounded-lg border border-slate-200/70 bg-slate-50/70 px-3 py-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-500">{label}</span>
        <span className="font-semibold text-slate-800">{tier}</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${Math.max(8, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export function FounderCard({
  match,
  onToggleSave,
  saving = false,
}: {
  match: FounderMatch;
  onToggleSave: (founderId: number, isSaved: boolean) => void;
  saving?: boolean;
}) {
  return (
    <Card className="transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row">
          <div className="min-w-0 flex-1 space-y-3.5">
            <div className="flex items-start gap-3.5">
              <AvatarInitials name={match.founder_name} size="lg" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/app/founders/${match.founder_id}`}
                    className="text-base font-semibold tracking-tight text-slate-900 hover:text-indigo-600 sm:text-lg"
                  >
                    {match.founder_name}
                  </Link>
                  <Badge variant="blue">{match.industry}</Badge>
                  <StatusBadge status={match.email_verification_status} />
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-500">
                  <span>
                    {match.founder_designation} at{" "}
                    <span className="font-medium text-slate-800">
                      {match.startup_name}
                    </span>
                  </span>
                  {match.headquarters && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <MapPin className="h-3 w-3" />
                      {match.headquarters}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-600">
              {match.company_description}
            </p>

            {/* Human-Friendly Relevance Explanation */}
            <div className="space-y-2 rounded-lg border border-indigo-100/90 bg-indigo-50/40 p-3.5 text-xs text-slate-700">
              <div className="leading-relaxed">
                <span className="font-semibold text-indigo-900">
                  Why this founder is relevant:{" "}
                </span>
                {match.explanation}
              </div>
              {match.common_ground.length > 0 && (
                <ul className="grid gap-1 sm:grid-cols-2">
                  {match.common_ground.map((reason, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-1.5 text-[11px] text-slate-600"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {match.matching_skills.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-500">
                  Shared skills:
                </span>
                {match.matching_skills.map((skill) => (
                  <Badge key={skill}>{skill}</Badge>
                ))}
              </div>
            )}

            {/* Qualitative Alignment Signals (no technical weights/formulas) */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4">
              <AlignmentMeter label="Skills Fit" value={match.skill_score} />
              <AlignmentMeter label="Industry Interest" value={match.industry_score} />
              <AlignmentMeter label="Project Relevance" value={match.project_score} />
              <AlignmentMeter label="Career Alignment" value={match.goal_score} />
            </div>
          </div>

          {/* Right Action Column */}
          <div className="flex shrink-0 flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 lg:w-48 lg:flex-col lg:items-center lg:justify-between lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <MatchIndicator
              score={match.match_percentage}
              category={match.match_category}
              size="lg"
            />

            <div className="flex flex-wrap gap-2 lg:w-full lg:flex-col">
              <Button size="sm" asChild className="w-full">
                <Link to={`/app/email-studio?founderId=${match.founder_id}`}>
                  <Mail className="h-3.5 w-3.5" /> Draft Email
                </Link>
              </Button>
              <Button size="sm" variant="outline" asChild className="w-full">
                <Link to={`/app/founders/${match.founder_id}`}>
                  View Profile
                </Link>
              </Button>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={match.is_saved ? "default" : "outline"}
                  className="flex-1"
                  disabled={saving}
                  onClick={() => onToggleSave(match.founder_id, match.is_saved)}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {match.is_saved ? "Saved" : "Save"}
                </Button>
                {match.linkedin_url && (
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={match.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open LinkedIn Profile"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

