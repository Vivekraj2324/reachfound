import { Copy, Eye, Mail, Plus, Save, Send } from "lucide-react";
import type { ToneType } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function EmailEditor({
  recipientEmail,
  subject,
  body,
  tone,
  wordCount,
  previewMode,
  activeDraftId,
  saving,
  addingOutreach,
  canSend,
  onSubjectChange,
  onBodyChange,
  onToneChange,
  onTogglePreview,
  onSave,
  onCopy,
  onAddToOutreach,
  onOpenTestSend,
}: {
  recipientEmail: string;
  subject: string;
  body: string;
  tone: ToneType;
  wordCount: number;
  previewMode: boolean;
  activeDraftId?: number;
  saving: boolean;
  addingOutreach: boolean;
  canSend: boolean;
  onSubjectChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onToneChange: (tone: ToneType) => void;
  onTogglePreview: () => void;
  onSave: () => void;
  onCopy: () => void;
  onAddToOutreach: () => void;
  onOpenTestSend: () => void;
}) {
  const wordVariant =
    wordCount >= 80 && wordCount <= 150
      ? "emerald"
      : wordCount > 0
      ? "amber"
      : "slate";

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-indigo-600" />
          <span className="text-sm font-semibold text-slate-900">
            Message Editor
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={wordVariant} className="tabular-nums">
            {wordCount} words · ideal 80–150
          </Badge>
          <Button size="sm" variant="outline" onClick={onTogglePreview}>
            <Eye className="h-3.5 w-3.5" />
            {previewMode ? "Edit Mode" : "Preview"}
          </Button>
        </div>
      </div>

      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/60 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-medium text-slate-400">Safe Test To:</span>
            <span className="truncate font-semibold text-slate-800">
              {recipientEmail}
            </span>
          </div>
          <Badge variant="blue">Verified Account Inbox</Badge>
        </div>

        {/* Tone Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600">Tone</span>
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(["Professional", "Friendly", "Concise"] as ToneType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onToneChange(t)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-all ${
                  tone === t
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {previewMode ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-5">
            <div className="border-b border-slate-200 pb-2.5 text-xs text-slate-600">
              <strong className="text-slate-800">Subject:</strong>{" "}
              {subject || "(No subject)"}
            </div>
            <div className="min-h-[240px] whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {body || "Generate or compose an introduction to preview it here."}
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Subject Line
              </label>
              <Input
                placeholder="Write a concise, clear subject line..."
                value={subject}
                onChange={(e) => onSubjectChange(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Email Body
              </label>
              <Textarea
                className="min-h-[290px] leading-relaxed"
                placeholder="Click 'Generate Email' or write your personalized introduction..."
                value={body}
                onChange={(e) => onBodyChange(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!subject || !body || saving}
              onClick={onSave}
            >
              <Save className="h-3.5 w-3.5" />
              {activeDraftId ? "Update Draft" : "Save Draft"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!subject || !body}
              onClick={onCopy}
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!subject || !body || !canSend || addingOutreach}
              onClick={onAddToOutreach}
            >
              <Plus className="h-3.5 w-3.5" /> Add to Tracker
            </Button>
          </div>

          <Button
            size="sm"
            disabled={!subject || !body || !canSend}
            onClick={onOpenTestSend}
          >
            <Send className="h-3.5 w-3.5" /> Send Safe Test Email
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

