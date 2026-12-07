import { CheckCircle2, RefreshCw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import type { CandidateProfile } from "@/types";

interface PersonalizationSidebarProps {
  profile?: CandidateProfile;
  selectedProjectTitle: string;
  customNote: string;
  hasSubject: boolean;
  canGenerate: boolean;
  isGenerating: boolean;
  commonGround: string[];
  onProjectChange: (value: string) => void;
  onCustomNoteChange: (value: string) => void;
  onGenerate: () => void;
}

export function PersonalizationSidebar({
  profile,
  selectedProjectTitle,
  customNote,
  hasSubject,
  canGenerate,
  isGenerating,
  commonGround,
  onProjectChange,
  onCustomNoteChange,
  onGenerate,
}: PersonalizationSidebarProps) {
  return (
    <div className="space-y-5 lg:col-span-3">
      <Card>
        <CardHeader>
          <CardTitle>Personalization Context</CardTitle>
          <CardDescription>Guide the introduction using your real experience.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(profile?.projects?.length || 0) > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Featured Project</label>
              <Select
                value={selectedProjectTitle}
                onChange={(e) => onProjectChange(e.target.value)}
              >
                <option value="">Auto-select best project</option>
                {profile?.projects.map((p, i) => (
                  <option key={i} value={p.title}>
                    {p.title}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Additional Note (Optional)
            </label>
            <Input
              placeholder="e.g., Available for summer 2026 internships"
              value={customNote}
              onChange={(e) => onCustomNoteChange(e.target.value)}
            />
          </div>

          <Button
            className="w-full"
            onClick={onGenerate}
            disabled={!canGenerate || isGenerating}
          >
            {hasSubject ? <RefreshCw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {isGenerating ? "Drafting..." : hasSubject ? "Regenerate Draft" : "Generate Email"}
          </Button>

          <div className="border-t border-slate-100 pt-3">
            <div className="text-xs font-semibold text-slate-700">Shared Common Ground</div>
            {commonGround.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {commonGround.map((cg) => (
                  <Badge key={cg}>{cg}</Badge>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Generate a draft to view the shared skills, projects, and themes woven into the
                introduction.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Writing Guidelines</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-[11px] leading-relaxed text-slate-600">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Keep messages concise (80–150 words).</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Reference genuine shared skills or projects.</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>Review and personalize before saving or testing.</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

