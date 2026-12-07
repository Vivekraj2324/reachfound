import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import type { EmailDraft, ToneType } from "@/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/PageHeader";
import { EmailEditor } from "@/components/EmailEditor";
import { useToast } from "@/components/ToastProvider";
import { useFoundersQuery } from "@/features/founders/hooks";
import { useProfileQuery } from "@/features/profile/hooks";
import { useDraftsQuery, useEmailMutations } from "@/features/emails/hooks";
import { useOutreachMutations } from "@/features/outreach/hooks";
import { validateEmailDraft, validateTestEmailSend } from "@/features/emails/validation";
import { RecipientSidebar } from "@/features/emails/components/RecipientSidebar";
import { PersonalizationSidebar } from "@/features/emails/components/PersonalizationSidebar";
import { ContactQualityCard } from "@/features/emails/components/ContactQualityCard";
import { BudgetEstimatorCard } from "@/features/emails/components/BudgetEstimatorCard";
import { ResponsiblePrinciplesCard } from "@/features/emails/components/ResponsiblePrinciplesCard";
import { SafeTestEmailModal } from "@/features/emails/components/SafeTestEmailModal";

export function EmailStudioPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  const { data: founders = [] } = useFoundersQuery();
  const { data: profile } = useProfileQuery();
  const { data: drafts = [] } = useDraftsQuery();
  const {
    generateEmail,
    saveDraft,
    updateDraft,
    deleteDraft,
    testSendEmail,
    verifyEmail,
    calculateCost,
  } = useEmailMutations();
  const { createOutreach } = useOutreachMutations();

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

  const [verifyEmailInput, setVerifyEmailInput] = useState("");
  const [verifySourceInput, setVerifySourceInput] = useState("");
  const [checkDomain, setCheckDomain] = useState(true);

  const [foundersCount, setFoundersCount] = useState(1000);
  const [discoveryCost, setDiscoveryCost] = useState(0.03);
  const [verificationCost, setVerificationCost] = useState(0.01);

  useEffect(() => {
    if (!selectedFounderId && founders.length > 0) {
      setSelectedFounderId(founders[0].id);
    }
  }, [founders, selectedFounderId]);

  useEffect(() => {
    calculateCost.mutate({
      founders_count: foundersCount,
      discovery_cost_per_contact: discoveryCost,
      verification_cost_per_contact: verificationCost,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedFounder = useMemo(
    () => founders.find((f) => f.id === selectedFounderId),
    [founders, selectedFounderId]
  );

  const wordCount = useMemo(
    () => body.trim().split(/\s+/).filter(Boolean).length,
    [body]
  );

  const handleGenerate = () => {
    generateEmail.mutate(
      {
        founder_id: selectedFounderId,
        tone,
        selected_project_title: selectedProjectTitle || undefined,
        custom_note: customNote || undefined,
      },
      {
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
      }
    );
  };

  const handleSaveDraft = () => {
    const validationError = validateEmailDraft(subject, body);
    if (validationError) {
      toast({ title: "Check draft fields", description: validationError, type: "error" });
      return;
    }

    const onError = (err: unknown) =>
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Please try again.",
        type: "error",
      });

    if (activeDraftId) {
      updateDraft.mutate(
        { id: activeDraftId, payload: { subject, body, tone } },
        { onSuccess: () => toast({ title: "Draft saved" }), onError }
      );
    } else {
      saveDraft.mutate(
        { founder_id: selectedFounderId, subject, body, tone, common_ground: commonGround },
        {
          onSuccess: (saved) => {
            setActiveDraftId(saved.id);
            toast({ title: "Draft saved" });
          },
          onError,
        }
      );
    }
  };

  const handleTestSend = () => {
    const err = validateTestEmailSend({
      founderId: selectedFounderId || null,
      subject,
      body,
      confirmed: confirmedSend,
      recipientEmail: user?.email || "",
    });
    if (err) {
      toast({ title: "Cannot send test email", description: err, type: "error" });
      return;
    }

    testSendEmail.mutate(
      {
        founder_id: selectedFounderId,
        draft_id: activeDraftId,
        recipient_email: user?.email || "",
        subject,
        body,
        confirmed: confirmedSend,
      },
      {
        onSuccess: (res) => {
          setTestModalOpen(false);
          setConfirmedSend(false);
          toast({
            title: res.is_simulated ? "Simulated test delivery logged" : "Test email delivered",
            description: `Sent to ${res.recipient_email}.`,
          });
        },
        onError: (errObj) => {
          toast({
            title: "Test delivery failed",
            description: errObj instanceof Error ? errObj.message : "Please try again.",
            type: "error",
          });
        },
      }
    );
  };

  const handleAddToOutreach = () => {
    createOutreach.mutate(
      {
        founder_id: selectedFounderId,
        draft_id: activeDraftId,
        status: "Ready for review",
        subject,
        body,
        notes: "Added from Email Studio.",
      },
      {
        onSuccess: () =>
          toast({
            title: "Added to Outreach Tracker",
            description: "Marked as Ready for Review.",
          }),
        onError: (err) =>
          toast({
            title: "Could not add to Outreach Tracker",
            description: err instanceof Error ? err.message : "Please try again.",
            type: "error",
          }),
      }
    );
  };

  const handleDeleteDraft = (id: number) => {
    deleteDraft.mutate(id, {
      onSuccess: () => {
        if (activeDraftId === id) setActiveDraftId(undefined);
        toast({ title: "Draft deleted", type: "info" });
      },
      onError: (err) =>
        toast({
          title: "Could not delete draft",
          description: err instanceof Error ? err.message : "Please try again.",
          type: "error",
        }),
    });
  };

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
          <TabsTrigger value="verification">Contact Quality Checks & Budget Estimator</TabsTrigger>
        </TabsList>

        <TabsContent value="studio" className="grid gap-5 lg:grid-cols-12">
          <RecipientSidebar
            founders={founders}
            selectedFounderId={selectedFounderId}
            selectedFounder={selectedFounder}
            drafts={drafts}
            activeDraftId={activeDraftId}
            onSelectFounder={(id) => {
              setSelectedFounderId(id);
              setActiveDraftId(undefined);
            }}
            onLoadDraft={loadDraft}
            onDeleteDraft={handleDeleteDraft}
          />

          <div className="lg:col-span-6">
            <EmailEditor
              recipientEmail={user?.email || ""}
              subject={subject}
              body={body}
              tone={tone}
              wordCount={wordCount}
              previewMode={previewMode}
              activeDraftId={activeDraftId}
              saving={saveDraft.isPending || updateDraft.isPending}
              addingOutreach={createOutreach.isPending}
              canSend={Boolean(selectedFounderId)}
              onSubjectChange={setSubject}
              onBodyChange={setBody}
              onToneChange={setTone}
              onTogglePreview={() => setPreviewMode(!previewMode)}
              onSave={handleSaveDraft}
              onCopy={copyToClipboard}
              onAddToOutreach={handleAddToOutreach}
              onOpenTestSend={() => {
                setConfirmedSend(false);
                setTestModalOpen(true);
              }}
            />
          </div>

          <PersonalizationSidebar
            profile={profile}
            selectedProjectTitle={selectedProjectTitle}
            customNote={customNote}
            hasSubject={Boolean(subject)}
            canGenerate={Boolean(selectedFounderId)}
            isGenerating={generateEmail.isPending}
            commonGround={commonGround}
            onProjectChange={setSelectedProjectTitle}
            onCustomNoteChange={setCustomNote}
            onGenerate={handleGenerate}
          />
        </TabsContent>

        <TabsContent value="verification" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <ContactQualityCard
              email={verifyEmailInput}
              source={verifySourceInput}
              checkDomain={checkDomain}
              isPending={verifyEmail.isPending}
              errorMessage={
                verifyEmail.isError && verifyEmail.error instanceof Error
                  ? verifyEmail.error.message
                  : verifyEmail.isError
                  ? "Quality check failed."
                  : null
              }
              result={verifyEmail.data}
              onEmailChange={setVerifyEmailInput}
              onSourceChange={setVerifySourceInput}
              onCheckDomainChange={setCheckDomain}
              onSubmit={() =>
                verifyEmail.mutate({
                  email: verifyEmailInput,
                  source: verifySourceInput || undefined,
                  check_mx: checkDomain,
                })
              }
            />

            <BudgetEstimatorCard
              foundersCount={foundersCount}
              discoveryCost={discoveryCost}
              verificationCost={verificationCost}
              isPending={calculateCost.isPending}
              result={calculateCost.data}
              onFoundersCountChange={setFoundersCount}
              onDiscoveryCostChange={setDiscoveryCost}
              onVerificationCostChange={setVerificationCost}
              onCalculate={() =>
                calculateCost.mutate({
                  founders_count: foundersCount,
                  discovery_cost_per_contact: discoveryCost,
                  verification_cost_per_contact: verificationCost,
                })
              }
            />
          </div>

          <ResponsiblePrinciplesCard />
        </TabsContent>
      </Tabs>

      <SafeTestEmailModal
        open={testModalOpen}
        recipientEmail={user?.email || ""}
        subject={subject}
        body={body}
        confirmed={confirmedSend}
        isPending={testSendEmail.isPending}
        errorMessage={
          testSendEmail.isError && testSendEmail.error instanceof Error
            ? testSendEmail.error.message
            : testSendEmail.isError
            ? "Test delivery failed."
            : null
        }
        onOpenChange={setTestModalOpen}
        onConfirmedChange={setConfirmedSend}
        onConfirmSend={handleTestSend}
      />
    </div>
  );
}
