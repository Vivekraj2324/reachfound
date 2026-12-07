import { useMemo, useState } from "react";
import { Building2, Plus } from "lucide-react";
import type { Founder, ResearchPreviewResponse, Startup } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { SearchInput } from "@/components/SearchInput";
import { FilterDropdown } from "@/components/FilterDropdown";
import { StartupCard } from "@/components/StartupCard";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ToastProvider";
import { useStartupMutations, useStartupsQuery } from "@/features/startups/hooks";
import { useFounderMutations, useFoundersQuery } from "@/features/founders/hooks";
import { FoundersDirectoryTable } from "@/features/startups/components/FoundersDirectoryTable";
import { ResearchReviewPanel } from "@/features/startups/components/ResearchReviewPanel";
import { CsvImportTab } from "@/features/startups/components/CsvImportTab";
import {
  StartupFormModal,
  type StartupFormState,
} from "@/features/startups/components/StartupFormModal";
import {
  FounderFormModal,
  type FounderFormState,
} from "@/features/founders/components/FounderFormModal";

const INDUSTRIES = [
  "All",
  "Artificial Intelligence",
  "SaaS",
  "Fintech",
  "Healthtech",
  "Developer Tools",
  "E-commerce",
];

const EMPTY_STARTUP_FORM: StartupFormState = {
  startup_code: "",
  name: "",
  website: "",
  industry: "Artificial Intelligence",
  headquarters: "Bengaluru, India",
  founded_year: "",
  description: "",
  technologies: "",
  stage: "",
  careers_url: "",
  source_url: "",
};

const EMPTY_FOUNDER_FORM: FounderFormState = {
  founder_code: "",
  startup_id: "",
  name: "",
  designation: "Co-founder & CEO",
  linkedin_url: "",
  public_email: "",
  email_verification_status: "Unavailable",
  email_source: "",
  background: "",
  skills_interests: "",
};

export function StartupDatabasePage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("All");
  const [csvResult, setCsvResult] = useState<string | null>(null);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [pageError, setPageError] = useState<string | null>(null);
  const [researchPreview, setResearchPreview] = useState<ResearchPreviewResponse | null>(null);
  const [includePendingResearch, setIncludePendingResearch] = useState(true);
  const [researchImportMsg, setResearchImportMsg] = useState<string | null>(null);

  const [startupModalOpen, setStartupModalOpen] = useState(false);
  const [editingStartup, setEditingStartup] = useState<Startup | null>(null);
  const [startupForm, setStartupForm] = useState<StartupFormState>(EMPTY_STARTUP_FORM);

  const [founderModalOpen, setFounderModalOpen] = useState(false);
  const [editingFounder, setEditingFounder] = useState<Founder | null>(null);
  const [founderForm, setFounderForm] = useState<FounderFormState>(EMPTY_FOUNDER_FORM);

  const { data: startups = [], isLoading: loadingStartups } = useStartupsQuery({
    search: search || undefined,
    industry,
  });
  const { data: founders = [], isLoading: loadingFounders } = useFoundersQuery({
    search: search || undefined,
    industry,
  });

  const {
    createStartup,
    updateStartup,
    deleteStartup,
    importCsv,
    previewResearch,
    importResearch,
  } = useStartupMutations();
  const { createFounder, updateFounder, deleteFounder } = useFounderMutations();

  const foundersByStartup = useMemo(() => {
    const map: Record<number, string[]> = {};
    for (const f of founders) {
      map[f.startup_id] = map[f.startup_id] || [];
      map[f.startup_id].push(f.name);
    }
    return map;
  }, [founders]);

  const showError = (title: string, err: unknown, fallback: string) => {
    const msg = err instanceof Error ? err.message : fallback;
    setPageError(msg);
    toast({ title, description: msg, type: "error" });
  };

  const handleSaveStartup = () => {
    const payload = {
      startup_code: startupForm.startup_code.trim(),
      name: startupForm.name.trim(),
      website: startupForm.website.trim() || null,
      industry: startupForm.industry,
      headquarters: startupForm.headquarters.trim() || null,
      founded_year: startupForm.founded_year ? Number(startupForm.founded_year) : null,
      description: startupForm.description.trim(),
      technologies: startupForm.technologies
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      stage: startupForm.stage.trim() || null,
      careers_url: startupForm.careers_url.trim() || null,
      source_url: startupForm.source_url.trim(),
    };

    const onSuccess = () => {
      setPageError(null);
      setStartupModalOpen(false);
      toast({ title: editingStartup ? "Startup updated" : "Startup added" });
    };
    const onError = (err: unknown) => showError("Save failed", err, "Failed to save startup");

    if (editingStartup) {
      updateStartup.mutate({ id: editingStartup.id, payload }, { onSuccess, onError });
    } else {
      createStartup.mutate(payload, { onSuccess, onError });
    }
  };

  const handleSaveFounder = () => {
    const payload = {
      founder_code: founderForm.founder_code.trim(),
      startup_id: Number(founderForm.startup_id),
      name: founderForm.name.trim(),
      designation: founderForm.designation.trim(),
      linkedin_url: founderForm.linkedin_url.trim() || null,
      public_email: founderForm.public_email.trim() || null,
      email_verification_status: founderForm.email_verification_status,
      email_source: founderForm.email_source.trim() || null,
      background: founderForm.background.trim() || null,
      skills_interests: founderForm.skills_interests
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const onSuccess = () => {
      setPageError(null);
      setFounderModalOpen(false);
      toast({ title: editingFounder ? "Founder updated" : "Founder added" });
    };
    const onError = (err: unknown) => showError("Save failed", err, "Failed to save founder");

    if (editingFounder) {
      updateFounder.mutate({ id: editingFounder.id, payload }, { onSuccess, onError });
    } else {
      createFounder.mutate(payload, { onSuccess, onError });
    }
  };

  const openAddStartup = () => {
    setEditingStartup(null);
    setStartupForm({ ...EMPTY_STARTUP_FORM, startup_code: `ST-CUSTOM-${startups.length + 1}` });
    setStartupModalOpen(true);
  };

  const openEditStartup = (s: Startup) => {
    setEditingStartup(s);
    setStartupForm({
      startup_code: s.startup_code,
      name: s.name,
      website: s.website || "",
      industry: s.industry,
      headquarters: s.headquarters || "",
      founded_year: s.founded_year ? String(s.founded_year) : "",
      description: s.description,
      technologies: s.technologies.join(", "),
      stage: s.stage || "",
      careers_url: s.careers_url || "",
      source_url: s.source_url,
    });
    setStartupModalOpen(true);
  };

  const openAddFounder = () => {
    if (startups.length === 0) {
      setPageError("Create or import a startup first before adding a founder.");
      return;
    }
    setPageError(null);
    setEditingFounder(null);
    setFounderForm({
      ...EMPTY_FOUNDER_FORM,
      founder_code: `FND-CUSTOM-${founders.length + 1}`,
      startup_id: startups[0]?.id ? String(startups[0].id) : "",
    });
    setFounderModalOpen(true);
  };

  const openEditFounder = (f: Founder) => {
    setEditingFounder(f);
    setFounderForm({
      founder_code: f.founder_code,
      startup_id: String(f.startup_id),
      name: f.name,
      designation: f.designation,
      linkedin_url: f.linkedin_url || "",
      public_email: f.public_email || "",
      email_verification_status: f.email_verification_status,
      email_source: f.email_source || "",
      background: f.background || "",
      skills_interests: f.skills_interests.join(", "),
    });
    setFounderModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Startup Directory"
        description={`Explore ${startups.length} curated Indian startups and ${founders.length} founders, or import records via CSV.`}
        actions={
          <>
            <Button variant="outline" onClick={openAddFounder}>
              <Plus className="h-4 w-4" /> Add Founder
            </Button>
            <Button onClick={openAddStartup}>
              <Plus className="h-4 w-4" /> Add Startup
            </Button>
          </>
        }
      />

      {pageError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {pageError}
        </div>
      )}

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
          <SearchInput
            className="sm:col-span-2"
            placeholder="Search startup, founder, or city..."
            value={search}
            onChange={setSearch}
          />
          <FilterDropdown
            ariaLabel="Filter directory by industry"
            value={industry}
            onChange={setIndustry}
            options={INDUSTRIES.map((ind) => ({
              label: ind === "All" ? "All Industries" : ind,
              value: ind,
            }))}
          />
        </CardContent>
      </Card>

      <Tabs defaultValue="startups" className="space-y-5">
        <TabsList>
          <TabsTrigger value="startups">Startups ({startups.length})</TabsTrigger>
          <TabsTrigger value="founders">Founders ({founders.length})</TabsTrigger>
          <TabsTrigger value="research">Research Review</TabsTrigger>
          <TabsTrigger value="import">CSV Import</TabsTrigger>
        </TabsList>

        <TabsContent value="startups" className="space-y-3">
          {loadingStartups ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-44 rounded-xl" />
              ))}
            </div>
          ) : startups.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No startups match your filter"
              description="Try clearing your search or adding a new startup to the directory."
              action={
                <Button size="sm" onClick={openAddStartup}>
                  Add Startup
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {startups.map((s) => (
                <StartupCard
                  key={s.id}
                  startup={s}
                  founderNames={foundersByStartup[s.id] || []}
                  onEdit={openEditStartup}
                  onDelete={(id) =>
                    deleteStartup.mutate(id, {
                      onSuccess: () => {
                        setPageError(null);
                        toast({ title: "Startup removed", type: "info" });
                      },
                      onError: (err) =>
                        showError("Delete failed", err, "Failed to delete startup"),
                    })
                  }
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="founders" className="space-y-3">
          <FoundersDirectoryTable
            founders={founders}
            loading={loadingFounders}
            onEdit={openEditFounder}
            onDelete={(id) =>
              deleteFounder.mutate(id, {
                onSuccess: () => {
                  setPageError(null);
                  toast({ title: "Founder removed", type: "info" });
                },
                onError: (err) => showError("Delete failed", err, "Failed to delete founder"),
              })
            }
          />
        </TabsContent>

        <TabsContent value="research" className="space-y-5">
          <ResearchReviewPanel
            preview={researchPreview}
            includePending={includePendingResearch}
            importMessage={researchImportMsg}
            isPreviewLoading={previewResearch.isPending}
            isImporting={importResearch.isPending}
            onIncludePendingChange={setIncludePendingResearch}
            onLoadPreview={() =>
              previewResearch.mutate(undefined, {
                onSuccess: (res) => {
                  setPageError(null);
                  setResearchPreview(res);
                  setResearchImportMsg(null);
                  toast({
                    title: "Research CSVs loaded for review",
                    description: `${res.report.total_startups} startups and ${res.report.total_founders} founders ready to review.`,
                    type: "info",
                  });
                },
                onError: (err) => showError("Preview failed", err, "Could not load research CSVs"),
              })
            }
            onApproveImport={() =>
              importResearch.mutate(
                {
                  use_workspace_csvs: false,
                  include_pending: includePendingResearch,
                  startups: researchPreview?.startups || [],
                  founders: researchPreview?.founders || [],
                },
                {
                  onSuccess: (res) => {
                    setPageError(null);
                    const msg =
                      `Imported ${res.imported_startups} startups (${res.skipped_duplicate_startups} duplicates skipped) ` +
                      `and ${res.imported_founders} founders (${res.skipped_duplicate_founders} duplicates skipped).`;
                    setResearchImportMsg(msg);
                    toast({ title: "Reviewed records imported", description: msg });
                  },
                  onError: (err) => showError("Import failed", err, "Research import failed"),
                }
              )
            }
          />
        </TabsContent>

        <TabsContent value="import">
          <CsvImportTab
            isPending={importCsv.isPending}
            csvResult={csvResult}
            csvErrors={csvErrors}
            onImport={(file, kind) =>
              importCsv.mutate(
                { file, kind },
                {
                  onSuccess: (res) => {
                    setPageError(null);
                    const summary =
                      `Imported ${res.imported_startups} startups (${res.updated_startups} updated), ` +
                      `${res.imported_founders} founders (${res.updated_founders} updated). ` +
                      `Skipped ${res.skipped_rows} rows.`;
                    setCsvResult(summary);
                    setCsvErrors(res.errors);
                    toast({ title: "CSV import complete", description: summary });
                  },
                  onError: (err) => showError("CSV import failed", err, "CSV import failed"),
                }
              )
            }
          />
        </TabsContent>
      </Tabs>

      <StartupFormModal
        open={startupModalOpen}
        isEditing={Boolean(editingStartup)}
        isPending={createStartup.isPending || updateStartup.isPending}
        industries={INDUSTRIES}
        form={startupForm}
        onOpenChange={setStartupModalOpen}
        onChange={setStartupForm}
        onSubmit={handleSaveStartup}
      />

      <FounderFormModal
        open={founderModalOpen}
        isEditing={Boolean(editingFounder)}
        isPending={createFounder.isPending || updateFounder.isPending}
        startups={startups}
        form={founderForm}
        onOpenChange={setFounderModalOpen}
        onChange={setFounderForm}
        onSubmit={handleSaveFounder}
      />
    </div>
  );
}
