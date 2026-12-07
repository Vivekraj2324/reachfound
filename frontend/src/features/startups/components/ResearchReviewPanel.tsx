import { CheckCircle2, FileCheck2 } from "lucide-react";
import type { ResearchPreviewResponse } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";

interface ResearchReviewPanelProps {
  preview: ResearchPreviewResponse | null;
  includePending: boolean;
  importMessage: string | null;
  isPreviewLoading: boolean;
  isImporting: boolean;
  onIncludePendingChange: (checked: boolean) => void;
  onLoadPreview: () => void;
  onApproveImport: () => void;
}

export function ResearchReviewPanel({
  preview,
  includePending,
  importMessage,
  isPreviewLoading,
  isImporting,
  onIncludePendingChange,
  onLoadPreview,
  onApproveImport,
}: ResearchReviewPanelProps) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-indigo-600" />
              Automated Research Review & Controlled Import
            </CardTitle>
            <CardDescription>
              Inspect researched CSV records, check duplicates and missing evidence, and approve
              import into the Startup Directory.
            </CardDescription>
          </div>
          <Button onClick={onLoadPreview} disabled={isPreviewLoading}>
            {isPreviewLoading ? "Loading CSVs..." : "Load Researched CSVs for Review"}
          </Button>
        </CardHeader>
      </Card>

      {importMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{importMessage}</span>
        </div>
      )}

      {preview && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-500">Startups</div>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  {preview.report.total_startups}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-500">Founders</div>
                <div className="mt-1 text-xl font-bold tabular-nums">
                  {preview.report.total_founders}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-500">Profiles Linked</div>
                <div className="mt-1 text-xl font-bold text-indigo-600 tabular-nums">
                  {preview.report.linkedin_profiles_found}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-500">Public Emails</div>
                <div className="mt-1 text-xl font-bold text-emerald-600 tabular-nums">
                  {preview.report.public_emails_found}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-500">Pending Review</div>
                <div className="mt-1 text-xl font-bold text-amber-600 tabular-nums">
                  {preview.report.pending_startups + preview.report.pending_founders}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-slate-500">Duplicates Found</div>
                <div className="mt-1 text-xl font-bold text-slate-700 tabular-nums">
                  {preview.report.duplicate_startups_detected +
                    preview.report.duplicate_founders_detected}
                </div>
              </CardContent>
            </Card>
          </div>

          {preview.report.remaining_verification_tasks.length > 0 && (
            <Card className="border-amber-200/80 bg-amber-50/50">
              <CardHeader>
                <CardTitle className="text-sm text-amber-900">
                  Remaining Human Verification Tasks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-xs text-amber-900">
                  {preview.report.remaining_verification_tasks.map((task, idx) => (
                    <li key={idx}>{task}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includePending}
                onChange={(e) => onIncludePendingChange(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Import records marked Pending Verification for manual review inside the directory
            </label>
            <Button onClick={onApproveImport} disabled={isImporting}>
              {isImporting ? "Importing..." : "Approve & Import Non-Duplicates"}
            </Button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Startup</th>
                  <th className="px-4 py-3">Industry</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Duplicate Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.startups.map((s) => (
                  <tr key={s.startup_name}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{s.startup_name}</td>
                    <td className="px-4 py-2.5">{s.industry}</td>
                    <td className="px-4 py-2.5 text-slate-600">{s.location}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={s.verification_status} />
                    </td>
                    <td className="px-4 py-2.5">
                      {s.is_duplicate ? (
                        <Badge variant="slate">Already in Directory</Badge>
                      ) : (
                        <Badge variant="blue">New Record</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
