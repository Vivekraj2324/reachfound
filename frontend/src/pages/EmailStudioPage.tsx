import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calculator,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { EmailDraft, ToneType } from "@/types";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvatarInitials } from "@/components/ui/avatar";
import { PageHeader } from "@/components/PageHeader";
import { EmailEditor } from "@/components/EmailEditor";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";

export function EmailStudioPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const { data: founders = [] } = useQuery({
    queryKey: ["founders-all"],
    queryFn: () => api.listFounders(),
  });
  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: api.getProfile,
  });
  const { data: drafts = [] } = useQuery({
    queryKey: ["drafts"],
    queryFn: api.listDrafts,
  });

  const initialFounderId = Number(searchParams.get("founderId")) || 0;
  const [selectedFounderId, setSelectedFounderId] = useState<number>(initialFounderId);
  const [tone, setTone] = useState<ToneType>("Professional");
  const [selectedProjectTitle, setSelectedProjectTitle] = useState("");
  const [customNote, setCustomNote] = useState("");

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [commonGround, setCommonGround] = useState<string[]>([]);
  const [activeDraftId, setActiveDraftId] = useState<number | undefined>(undefined);
  const [previewMode, setPreviewMode] = useState(false);

  const [testModalOpen, setTestModalOpen] = useState(false);
  const [confirmedSend, setConfirmedSend] = useState(false);

  // Contact Quality Check state
  const [verifyEmailInput, setVerifyEmailInput] = useState("");
  const [verifySourceInput, setVerifySourceInput] = useState("");
  const [checkDomain, setCheckDomain] = useState(true);

  // Budget Estimator state
  const [foundersCount, setFoundersCount] = useState(1000);
  const [discoveryCost, setDiscoveryCost] = useState(0.03);
  const [verificationCost, setVerificationCost] = useState(0.01);

  useEffect(() => {
    if (!selectedFounderId && founders.length > 0) {
      setSelectedFounderId(founders[0].id);
    }
  }, [founders, selectedFounderId]);

  const selectedFounder = useMemo(
    () => founders.find((f) => f.id === selectedFounderId),
    [founders, selectedFounderId]
  );

  const wordCount = useMemo(
    () => body.trim().split(/\s+/).filter(Boolean).length,
    [body]
  );

  const generateMutation = useMutation({
    mutationFn: () =>
      api.generateEmail({
        founder_id: selectedFounderId,
        tone,
        selected_project_title: selectedProjectTitle || undefined,
        custom_note: customNote || undefined,
      }),
    onSuccess: (res) => {
      setSubject(res.subject);
      setBody(res.body);
      setCommonGround(res.common_ground);
      setActiveDraftId(undefined);
      toast({
        title: "Introduction drafted",
        description: `${res.word_count} words · ${res.tone} tone.`,
      });
    },
    onError: (err) => {
      toast({
        title: "Could not generate draft",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const saveDraftMutation = useMutation({
    mutationFn: () =>
      activeDraftId
        ? api.updateDraft(activeDraftId, { subject, body, tone })
        : api.saveDraft({
            founder_id: selectedFounderId,
            subject,
            body,
            tone,
            common_ground: commonGround,
          }),
    onSuccess: (saved) => {
      setActiveDraftId(saved.id);
      queryClient.invalidateQueries({ queryKey: ["drafts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({ title: "Draft saved" });
    },
    onError: (err) => {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const testSendMutation = useMutation({
    mutationFn: () =>
      api.testSendEmail({
        founder_id: selectedFounderId,
        draft_id: activeDraftId,
        recipient_email: user?.email || "",
        subject,
        body,
        confirmed: confirmedSend,
      }),
    onSuccess: (res) => {
      setTestModalOpen(false);
      setConfirmedSend(false);
      queryClient.invalidateQueries({ queryKey: ["outreach"] });
      queryClient.invalidateQueries({ queryKey: ["drafts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({
        title: res.is_simulated
          ? "Simulated test delivery logged"
          : "Test email delivered",
        description: `Sent to ${res.recipient_email}.`,
      });
    },
    onError: (err) => {
      toast({
        title: "Test delivery failed",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      api.verifyEmail({
        email: verifyEmailInput,
        source: verifySourceInput || undefined,
        check_mx: checkDomain,
      }),
  });

  const costCalcMutation = useMutation({
    mutationFn: () =>
      api.calculateVerificationCost({
        founders_count: foundersCount,
        discovery_cost_per_contact: discoveryCost,
        verification_cost_per_contact: verificationCost,
      }),
  });

  const deleteDraftMutation = useMutation({
    mutationFn: (id: number) => api.deleteDraft(id),
    onSuccess: (_, deletedId) => {
      if (activeDraftId === deletedId) {
        setActiveDraftId(undefined);
      }
      queryClient.invalidateQueries({ queryKey: ["drafts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({ title: "Draft deleted", type: "info" });
    },
    onError: (err) => {
      toast({
        title: "Could not delete draft",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });
    },
  });

  const addToOutreachMutation = useMutation({
    mutationFn: () =>
      api.createOutreach({
        founder_id: selectedFounderId,
        draft_id: activeDraftId,
        status: "Ready for review",
        subject,
        body,
        notes: "Added from Email Studio.",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outreach"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({
        title: "Added to Outreach Tracker",
        description: "Marked as Ready for Review.",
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

  useEffect(() => {
    costCalcMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDraft = (d: EmailDraft) => {
    setSelectedFounderId(d.founder_id);
    setSubject(d.subject);
    setBody(d.body);
    setTone((d.tone as ToneType) || "Professional");
    setCommonGround(d.common_ground || []);
    setActiveDraftId(d.id);
    toast({
      title: "Draft loaded",
      description: `${d.founder_name} · ${d.startup_name}`,
      type: "info",
    });
  };

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    toast({ title: "Copied to clipboard" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email Studio"
        description={`Craft thoughtful 80–150 word introductions grounded in your real experience and safely test delivery to ${user?.email}.`}
      />

      <Tabs defaultValue="studio" className="space-y-5">
        <TabsList>
          <TabsTrigger value="studio">Writing Workspace</TabsTrigger>
          <TabsTrigger value="verification">
            Contact Quality Checks & Budget Estimator
          </TabsTrigger>
        </TabsList>

        {/* 3-Column Professional Writing Workspace */}
        <TabsContent value="studio" className="grid gap-5 lg:grid-cols-12">
          {/* Left Column: Founder Details & Saved Drafts */}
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
                  onChange={(e) => {
                    setSelectedFounderId(Number(e.target.value));
                    setActiveDraftId(undefined);
                  }}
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
                        <span className="font-medium text-slate-800">
                          {selectedFounder.startup_name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Industry</span>
                        <span className="font-medium text-slate-800">
                          {selectedFounder.startup_industry}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className="text-slate-500">Contact</span>
                        <StatusBadge
                          status={selectedFounder.email_verification_status}
                        />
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
                        onClick={() => loadDraft(d)}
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
                        onClick={() => deleteDraftMutation.mutate(d.id)}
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

          {/* Center Column: Email Editor */}
          <div className="lg:col-span-6">
            <EmailEditor
              recipientEmail={user?.email || ""}
              subject={subject}
              body={body}
              tone={tone}
              wordCount={wordCount}
              previewMode={previewMode}
              activeDraftId={activeDraftId}
              saving={saveDraftMutation.isPending}
              addingOutreach={addToOutreachMutation.isPending}
              canSend={Boolean(selectedFounderId)}
              onSubjectChange={setSubject}
              onBodyChange={setBody}
              onToneChange={setTone}
              onTogglePreview={() => setPreviewMode(!previewMode)}
              onSave={() => saveDraftMutation.mutate()}
              onCopy={copyToClipboard}
              onAddToOutreach={() => addToOutreachMutation.mutate()}
              onOpenTestSend={() => {
                setConfirmedSend(false);
                setTestModalOpen(true);
              }}
            />
          </div>

          {/* Right Column: Personalization Context */}
          <div className="space-y-5 lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Personalization Context</CardTitle>
                <CardDescription>
                  Guide the introduction using your real experience.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(profile?.projects?.length || 0) > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">
                      Featured Project
                    </label>
                    <Select
                      value={selectedProjectTitle}
                      onChange={(e) => setSelectedProjectTitle(e.target.value)}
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
                    onChange={(e) => setCustomNote(e.target.value)}
                  />
                </div>

                <Button
                  className="w-full"
                  onClick={() => generateMutation.mutate()}
                  disabled={!selectedFounderId || generateMutation.isPending}
                >
                  {subject ? (
                    <RefreshCw className="h-4 w-4" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {generateMutation.isPending
                    ? "Drafting..."
                    : subject
                    ? "Regenerate Draft"
                    : "Generate Email"}
                </Button>

                <div className="border-t border-slate-100 pt-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Shared Common Ground
                  </div>
                  {commonGround.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {commonGround.map((cg) => (
                        <Badge key={cg}>{cg}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                      Generate a draft to view the shared skills, projects, and
                      themes woven into the introduction.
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
        </TabsContent>

        {/* Contact Quality Checks & Cost Estimator */}
        <TabsContent value="verification" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Email Quality Checks</CardTitle>
                <CardDescription>
                  Validate email formatting and verify whether the company domain
                  has active mail servers without sending unsolicited messages.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">
                    Public Email Address
                  </label>
                  <Input
                    type="email"
                    placeholder="contact@company.in"
                    value={verifyEmailInput}
                    onChange={(e) => setVerifyEmailInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">
                    Public Source URL / Reference
                  </label>
                  <Input
                    placeholder="https://company.in/contact"
                    value={verifySourceInput}
                    onChange={(e) => setVerifySourceInput(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={checkDomain}
                    onChange={(e) => setCheckDomain(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Perform domain mail server check
                </label>
                <Button
                  disabled={!verifyEmailInput || verifyMutation.isPending}
                  onClick={() => verifyMutation.mutate()}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {verifyMutation.isPending ? "Checking..." : "Run Quality Check"}
                </Button>

                {verifyMutation.isError && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {verifyMutation.error instanceof Error
                      ? verifyMutation.error.message
                      : "Quality check failed."}
                  </div>
                )}

                {verifyMutation.data && (
                  <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {verifyMutation.data.email}
                      </span>
                      <StatusBadge
                        status={verifyMutation.data.verification_status}
                      />
                    </div>
                    <p className="text-slate-600">
                      {verifyMutation.data.domain_valid
                        ? "Email format is valid and the domain has active mail servers. Note: domain activity alone does not confirm an individual mailbox."
                        : verifyMutation.data.syntax_valid
                        ? "Email format is valid. Domain mail servers could not be confirmed."
                        : "The entered email format is invalid."}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact Research Budget Estimator</CardTitle>
                <CardDescription>
                  Estimate total cost and standardized cost per 1,000 founders.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      Founders Count
                    </label>
                    <Input
                      type="number"
                      min={1}
                      value={foundersCount}
                      onChange={(e) => setFoundersCount(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      Discovery / Contact ($)
                    </label>
                    <Input
                      type="number"
                      step="0.001"
                      min={0}
                      value={discoveryCost}
                      onChange={(e) => setDiscoveryCost(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      Verification / Contact ($)
                    </label>
                    <Input
                      type="number"
                      step="0.001"
                      min={0}
                      value={verificationCost}
                      onChange={(e) =>
                        setVerificationCost(Number(e.target.value))
                      }
                    />
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={() => costCalcMutation.mutate()}
                  disabled={costCalcMutation.isPending}
                >
                  <Calculator className="h-4 w-4" /> Calculate Estimate
                </Button>

                {costCalcMutation.data && (
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 text-sm">
                    <div>
                      <div className="text-xs text-slate-500">
                        Cost per 1,000 Founders
                      </div>
                      <div className="mt-0.5 text-2xl font-bold text-indigo-700 tabular-nums">
                        ${costCalcMutation.data.cost_per_1000_founders.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">
                        Total ({costCalcMutation.data.founders_count} founders)
                      </div>
                      <div className="mt-0.5 text-2xl font-bold text-slate-900 tabular-nums">
                        ${costCalcMutation.data.total_cost.toFixed(2)}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Responsible Contact Discovery Principles</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 text-xs leading-relaxed text-slate-600 md:grid-cols-2">
              <div>
                <h4 className="mb-2 text-sm font-semibold text-slate-900">
                  7-Step Responsible Process
                </h4>
                <ol className="list-decimal space-y-1.5 pl-4">
                  <li>Check official company contact, press, and team pages.</li>
                  <li>Check publicly available founder profiles and personal contact pages.</li>
                  <li>Check reputable public business and startup directories.</li>
                  <li>Use permitted discovery services only where authorized.</li>
                  <li>Validate email formatting and domain mail readiness.</li>
                  <li>Use reputable verification providers where permitted.</li>
                  <li>Never guess email addresses or claim unverified delivery certainty.</li>
                </ol>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-slate-900">
                  Important Limitations
                </h4>
                <ul className="list-disc space-y-1.5 pl-4">
                  <li>
                    <strong>Catch-all domains:</strong> Some company mail
                    domains accept all incoming addresses, making individual
                    inbox confirmation uncertain.
                  </li>
                  <li>
                    <strong>Rate limits:</strong> Mail servers may delay or
                    block repeated automated checks.
                  </li>
                  <li>
                    <strong>Domain check ≠ inbox guarantee:</strong> Active
                    company mail servers confirm domain readiness, not a
                    specific person's inbox.
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Safe Test Delivery Confirmation Modal */}
      <Modal
        open={testModalOpen}
        onOpenChange={setTestModalOpen}
        title="Confirm Safe Test Delivery"
        description="ReachFound never emails external founders during this preview. Test sends are delivered solely to your own verified account inbox."
      >
        <div className="space-y-3.5 text-sm">
          <div className="rounded-lg border border-blue-200 bg-blue-50/80 p-3 text-xs text-blue-900">
            <strong>Recipient (Locked):</strong> {user?.email}
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 text-xs">
            <div>
              <strong>Subject:</strong> {subject}
            </div>
            <div className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed text-slate-700">
              {body}
            </div>
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={confirmedSend}
              onChange={(e) => setConfirmedSend(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>
              I confirm I want to send this test email solely to my verified
              inbox ({user?.email}).
            </span>
          </label>
          {testSendMutation.isError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {testSendMutation.error instanceof Error
                ? testSendMutation.error.message
                : "Test delivery failed."}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setTestModalOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!confirmedSend || testSendMutation.isPending}
              onClick={() => testSendMutation.mutate()}
            >
              <Send className="h-4 w-4" />
              {testSendMutation.isPending ? "Sending..." : "Confirm & Send Test"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
