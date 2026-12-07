import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Compass,
  Eye,
  Mail,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { OutreachEvent } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AvatarInitials } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { SearchInput } from "@/components/SearchInput";
import { FilterDropdown } from "@/components/FilterDropdown";
import { StatusBadge, formatStatusLabel } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ToastProvider";

const STATUS_VALUES = [
  "All",
  "Draft",
  "Ready for review",
  "Test sent",
  "Replied",
  "Follow-up required",
  "Interested",
  "Not interested",
  "Archived",
];

export function OutreachTrackerPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [previewEvent, setPreviewEvent] = useState<OutreachEvent | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newFounderId, setNewFounderId] = useState<number>(0);
  const [newNotes, setNewNotes] = useState("");

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: api.getDashboardStats,
  });

  const { data: founders = [] } = useQuery({
    queryKey: ["founders-all"],
    queryFn: () => api.listFounders(),
  });

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["outreach", statusFilter, search, dateFrom, dateTo],
    queryFn: () =>
      api.listOutreach({
        status: statusFilter,
        search: search || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { status?: string; follow_up_date?: string | null; notes?: string };
    }) => api.updateOutreach(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outreach"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({ title: "Outreach updated" });
    },
    onError: (err) => {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.createOutreach({
        founder_id: newFounderId || founders[0]?.id,
        status: "Draft",
        notes: newNotes || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outreach"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setAddModalOpen(false);
      setNewNotes("");
      toast({ title: "Outreach entry added" });
    },
    onError: (err) => {
      toast({
        title: "Could not add entry",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteOutreach(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outreach"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({ title: "Outreach entry deleted", type: "info" });
    },
    onError: (err) => {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outreach Tracker"
        description="Track every founder conversation from draft and review through follow-ups and replies."
        actions={
          <Button
            onClick={() => {
              if (!newFounderId && founders[0]) setNewFounderId(founders[0].id);
              setAddModalOpen(true);
            }}
            disabled={founders.length === 0}
          >
            <Plus className="h-4 w-4" /> Add Outreach Entry
          </Button>
        }
      />

      {/* Pipeline Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Recommended"
          value={stats?.total_matches ?? 0}
          icon={Compass}
          loading={loadingStats}
          accentClass="text-slate-600 bg-slate-50 border-slate-200"
        />
        <StatCard
          label="Saved"
          value={stats?.saved_founders_count ?? 0}
          icon={Bookmark}
          loading={loadingStats}
          accentClass="text-indigo-600 bg-indigo-50 border-indigo-100"
        />
        <StatCard
          label="Drafts"
          value={stats?.emails_drafted_count ?? 0}
          icon={Mail}
          loading={loadingStats}
          accentClass="text-blue-600 bg-blue-50 border-blue-100"
        />
        <StatCard
          label="Test Sent"
          value={stats?.test_emails_sent_count ?? 0}
          icon={Send}
          loading={loadingStats}
          accentClass="text-indigo-600 bg-indigo-50 border-indigo-100"
        />
        <StatCard
          label="Replies"
          value={stats?.replies_recorded_count ?? 0}
          icon={CheckCircle2}
          loading={loadingStats}
          accentClass="text-emerald-600 bg-emerald-50 border-emerald-100"
        />
        <StatCard
          label="Follow-ups"
          value={stats?.follow_ups_due_count ?? 0}
          icon={CalendarClock}
          loading={loadingStats}
          accentClass="text-amber-600 bg-amber-50 border-amber-100"
        />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            placeholder="Search founder, company, notes..."
            value={search}
            onChange={setSearch}
          />
          <FilterDropdown
            ariaLabel="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_VALUES.map((st) => ({
              label: st === "All" ? "All Statuses" : formatStatusLabel(st),
              value: st,
            }))}
          />
          <Input
            type="date"
            aria-label="Filter from date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="From date"
          />
          <Input
            type="date"
            aria-label="Filter to date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            title="To date"
          />
        </CardContent>
      </Card>

      {/* Pipeline List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Send}
          title="No outreach records yet"
          description="Save a founder or compose an introduction in Email Studio to start tracking your pipeline."
          action={
            <Button asChild>
              <Link to="/app/email-studio">Open Email Studio</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {events.map((ev) => (
            <Card key={ev.id} className="transition-colors hover:border-slate-300/80">
              <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                <div className="flex flex-1 items-start gap-3.5">
                  <AvatarInitials name={ev.founder_name} />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/app/founders/${ev.founder_id}`}
                        className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {ev.founder_name}
                      </Link>
                      <span className="text-xs text-slate-500">
                        {ev.founder_designation} · {ev.startup_name}
                      </span>
                      <Badge variant="blue">{ev.startup_industry}</Badge>
                      <StatusBadge status={ev.status} />
                      {ev.is_simulated && (
                        <Badge variant="amber">Simulated Test</Badge>
                      )}
                    </div>
                    {ev.subject && (
                      <div className="text-xs font-medium text-slate-700">
                        Subject: {ev.subject}
                      </div>
                    )}
                    <div className="pt-0.5">
                      <Input
                        key={`${ev.id}-${ev.updated_at}`}
                        className="h-8.5 text-xs"
                        placeholder="Add personal outreach notes (auto-saves when you click away)..."
                        defaultValue={ev.notes || ""}
                        onBlur={(e) => {
                          if (e.target.value !== (ev.notes || "")) {
                            updateMutation.mutate({
                              id: ev.id,
                              payload: { notes: e.target.value },
                            });
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-2.5 lg:justify-end">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Status
                    </label>
                    <Select
                      className="h-9 w-40 text-xs font-medium"
                      value={ev.status}
                      onChange={(e) =>
                        updateMutation.mutate({
                          id: ev.id,
                          payload: { status: e.target.value },
                        })
                      }
                    >
                      {STATUS_VALUES.filter((s) => s !== "All").map((st) => (
                        <option key={st} value={st}>
                          {formatStatusLabel(st)}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Follow-up Date
                    </label>
                    <Input
                      type="date"
                      className="h-9 w-36 text-xs"
                      value={ev.follow_up_date || ""}
                      onChange={(e) =>
                        updateMutation.mutate({
                          id: ev.id,
                          payload: { follow_up_date: e.target.value || null },
                        })
                      }
                    />
                  </div>

                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewEvent(ev)}
                    >
                      <Eye className="h-3.5 w-3.5" /> Preview
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(ev.id)}
                      title="Delete outreach entry"
                      aria-label={`Delete outreach entry for ${ev.founder_name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Email Preview Modal */}
      <Modal
        open={Boolean(previewEvent)}
        onOpenChange={() => setPreviewEvent(null)}
        title={
          previewEvent
            ? `${previewEvent.founder_name} · ${previewEvent.startup_name}`
            : ""
        }
      >
        {previewEvent && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={previewEvent.status} />
              {previewEvent.sent_at && (
                <Badge variant="slate">
                  Sent: {formatDate(previewEvent.sent_at)}
                </Badge>
              )}
            </div>
            <div>
              <strong>Recipient:</strong>{" "}
              {previewEvent.recipient_email || "Not sent yet"}
            </div>
            <div>
              <strong>Subject:</strong> {previewEvent.subject || "(No subject)"}
            </div>
            <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
              {previewEvent.body ||
                "No email body attached to this outreach record."}
            </div>
          </div>
        )}
      </Modal>

      {/* Add Outreach Modal */}
      <Modal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        title="Add Founder to Outreach Tracker"
      >
        <div className="space-y-3">
          <Select
            value={newFounderId}
            onChange={(e) => setNewFounderId(Number(e.target.value))}
          >
            {founders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} — {f.startup_name}
              </option>
            ))}
          </Select>
          <Textarea
            placeholder="Notes (optional)"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
            >
              Add Entry
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
