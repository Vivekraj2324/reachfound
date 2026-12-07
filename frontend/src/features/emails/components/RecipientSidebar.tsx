import { ExternalLink, Trash2 } from "lucide-react";
import { AvatarInitials } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { StatusBadge } from "@/components/StatusBadge";
import type { EmailDraft, Founder } from "@/types";

interface RecipientSidebarProps {
  founders: Founder[];
  selectedFounderId: number;
  selectedFounder?: Founder;
  drafts: EmailDraft[];
  activeDraftId?: number;
  onSelectFounder: (id: number) => void;
  onLoadDraft: (draft: EmailDraft) => void;
  onDeleteDraft: (id: number) => void;
}

export function RecipientSidebar({
  founders,
  selectedFounderId,
  selectedFounder,
  drafts,
  activeDraftId,
  onSelectFounder,
  onLoadDraft,
  onDeleteDraft,
}: RecipientSidebarProps) {
  return (
    <div className="space-y-5 lg:col-span-3">
      <Card>
        <CardHeader>
          <CardTitle>Recipient</CardTitle>
          <CardDescription>Choose a founder to write to</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select
            aria-label="Target Founder"
            value={selectedFounderId}
            onChange={(e) => onSelectFounder(Number(e.target.value))}
          >
            {founders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} — {f.startup_name}
              </option>
            ))}
          </Select>

          {selectedFounder && (
            <div className="space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3.5 text-xs">
              <div className="flex items-start gap-2.5">
                <AvatarInitials name={selectedFounder.name} size="sm" />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900">
                    {selectedFounder.name}
                  </div>
                  <div className="truncate text-[11px] text-slate-500">
                    {selectedFounder.designation}
                  </div>
                </div>
              </div>
              <div className="space-y-1 border-t border-slate-200/70 pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Company</span>
                  <span className="font-medium text-slate-800">{selectedFounder.startup_name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Industry</span>
                  <span className="font-medium text-slate-800">
                    {selectedFounder.startup_industry}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-slate-500">Contact</span>
                  <StatusBadge status={selectedFounder.email_verification_status} />
                </div>
              </div>
              {selectedFounder.linkedin_url && (
                <a
                  href={selectedFounder.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
                >
                  View Public Profile <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Saved Drafts ({drafts.length})</CardTitle>
        </CardHeader>
        <CardContent className="max-h-72 space-y-2 overflow-y-auto">
          {drafts.length === 0 ? (
            <p className="text-xs text-slate-500">No drafts saved yet.</p>
          ) : (
            drafts.map((d) => (
              <div
                key={d.id}
                className={`flex items-start justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                  activeDraftId === d.id
                    ? "border-indigo-300 bg-indigo-50/50"
                    : "border-slate-200/80 hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onLoadDraft(d)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-semibold text-slate-900">
                      {d.founder_name}
                    </span>
                    <StatusBadge status={d.status} />
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-500">
                    {d.startup_name} · {d.subject}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDraft(d.id)}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete draft"
                  aria-label={`Delete draft for ${d.founder_name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

