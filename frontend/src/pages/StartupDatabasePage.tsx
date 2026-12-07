import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { api } from "@/lib/api";
import type { Founder, ResearchPreviewResponse, Startup } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvatarInitials } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { SearchInput } from "@/components/SearchInput";
import { FilterDropdown } from "@/components/FilterDropdown";
import { StartupCard } from "@/components/StartupCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ToastProvider";

const INDUSTRIES = [
  "All",
  "Artificial Intelligence",
  "SaaS",
  "Fintech",
  "Healthtech",
  "Developer Tools",
  "E-commerce",
];

export function StartupDatabasePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("All");
  const [csvResult, setCsvResult] = useState<string | null>(null);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [pageError, setPageError] = useState<string | null>(null);
  const [researchPreview, setResearchPreview] =
    useState<ResearchPreviewResponse | null>(null);
  const [includePendingResearch, setIncludePendingResearch] = useState(true);
  const [researchImportMsg, setResearchImportMsg] = useState<string | null>(null);

  const [startupModalOpen, setStartupModalOpen] = useState(false);
  const [editingStartup, setEditingStartup] = useState<Startup | null>(null);
  const [startupForm, setStartupForm] = useState({
    startup_code: "",
    name: "",
    website: "",
    industry: "Artificial Intelligence",
    headquarters: "",
    founded_year: "",
    description: "",
    technologies: "",
    stage: "",
    careers_url: "",
    source_url: "",
  });

  const [founderModalOpen, setFounderModalOpen] = useState(false);
  const [editingFounder, setEditingFounder] = useState<Founder | null>(null);
  const [founderForm, setFounderForm] = useState({
    founder_code: "",
    startup_id: "",
    name: "",
    designation: "",
    linkedin_url: "",
    public_email: "",
    email_verification_status: "Unavailable",
    email_source: "",
    background: "",
    skills_interests: "",
  });

  const { data: startups = [], isLoading: loadingStartups } = useQuery({
    queryKey: ["startups", search, industry],
    queryFn: () => api.listStartups({ search: search || undefined, industry }),
  });

  const { data: founders = [], isLoading: loadingFounders } = useQuery({
    queryKey: ["founders", search, industry],
    queryFn: () => api.listFounders({ search: search || undefined, industry }),
  });

  const foundersByStartup = useMemo(() => {
    const map: Record<number, string[]> = {};
    for (const f of founders) {
      map[f.startup_id] = map[f.startup_id] || [];
      map[f.startup_id].push(f.name);
    }
    return map;
  }, [founders]);

  const importMutation = useMutation({
    mutationFn: ({ file, kind }: { file: File; kind: "startups" | "founders" }) =>
      api.importCsv(file, kind),
    onSuccess: (res) => {
      setPageError(null);
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      queryClient.invalidateQueries({ queryKey: ["founders"] });
      queryClient.invalidateQueries({ queryKey: ["founders-all"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      const summary =
        `Imported ${res.imported_startups} startups (${res.updated_startups} updated), ` +
        `${res.imported_founders} founders (${res.updated_founders} updated). ` +
        `Skipped ${res.skipped_rows} rows.`;
      setCsvResult(summary);
      setCsvErrors(res.errors);
      toast({ title: "CSV import complete", description: summary });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "CSV import failed";
      setPageError(msg);
      toast({ title: "CSV import failed", description: msg, type: "error" });
    },
  });

  const saveStartupMutation = useMutation({
    mutationFn: () => {
      const payload = {
        startup_code: startupForm.startup_code.trim(),
        name: startupForm.name.trim(),
        website: startupForm.website.trim() || null,
        industry: startupForm.industry,
        headquarters: startupForm.headquarters.trim() || null,
        founded_year: startupForm.founded_year
          ? Number(startupForm.founded_year)
          : null,
        description: startupForm.description.trim(),
        technologies: startupForm.technologies
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        stage: startupForm.stage.trim() || null,
        careers_url: startupForm.careers_url.trim() || null,
        source_url: startupForm.source_url.trim(),
      };
      return editingStartup
        ? api.updateStartup(editingStartup.id, payload)
        : api.createStartup(payload);
    },
    onSuccess: () => {
      setPageError(null);
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setStartupModalOpen(false);
      toast({ title: editingStartup ? "Startup updated" : "Startup added" });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Failed to save startup";
      setPageError(msg);
      toast({ title: "Save failed", description: msg, type: "error" });
    },
  });

  const deleteStartupMutation = useMutation({
    mutationFn: (id: number) => api.deleteStartup(id),
    onSuccess: () => {
      setPageError(null);
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      queryClient.invalidateQueries({ queryKey: ["founders"] });
      queryClient.invalidateQueries({ queryKey: ["founders-all"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({ title: "Startup removed", type: "info" });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Failed to delete startup";
      setPageError(msg);
      toast({ title: "Delete failed", description: msg, type: "error" });
    },
  });

  const saveFounderMutation = useMutation({
    mutationFn: () => {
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
      return editingFounder
        ? api.updateFounder(editingFounder.id, payload)
        : api.createFounder(payload);
    },
    onSuccess: () => {
      setPageError(null);
      queryClient.invalidateQueries({ queryKey: ["founders"] });
      queryClient.invalidateQueries({ queryKey: ["founders-all"] });
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setFounderModalOpen(false);
      toast({ title: editingFounder ? "Founder updated" : "Founder added" });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Failed to save founder";
      setPageError(msg);
      toast({ title: "Save failed", description: msg, type: "error" });
    },
  });

  const deleteFounderMutation = useMutation({
    mutationFn: (id: number) => api.deleteFounder(id),
    onSuccess: () => {
      setPageError(null);
      queryClient.invalidateQueries({ queryKey: ["founders"] });
      queryClient.invalidateQueries({ queryKey: ["founders-all"] });
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast({ title: "Founder removed", type: "info" });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Failed to delete founder";
      setPageError(msg);
      toast({ title: "Delete failed", description: msg, type: "error" });
    },
  });

  const researchPreviewMutation = useMutation({
    mutationFn: () => api.previewResearchCsvs(),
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
    onError: (err) => {
      const msg =
        err instanceof Error ? err.message : "Could not load research CSVs";
      setPageError(msg);
      toast({ title: "Preview failed", description: msg, type: "error" });
    },
  });

  const researchImportMutation = useMutation({
    mutationFn: () =>
      api.importReviewedResearch({
        use_workspace_csvs: false,
        include_pending: includePendingResearch,
        startups: researchPreview?.startups || [],
        founders: researchPreview?.founders || [],
      }),
    onSuccess: (res) => {
      setPageError(null);
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      queryClient.invalidateQueries({ queryKey: ["founders"] });
      queryClient.invalidateQueries({ queryKey: ["founders-all"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      const msg =
        `Imported ${res.imported_startups} startups (${res.skipped_duplicate_startups} duplicates skipped) ` +
        `and ${res.imported_founders} founders (${res.skipped_duplicate_founders} duplicates skipped).`;
      setResearchImportMsg(msg);
      toast({ title: "Reviewed records imported", description: msg });
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : "Research import failed";
      setPageError(msg);
      toast({ title: "Import failed", description: msg, type: "error" });
    },
  });

  const openAddStartup = () => {
    setEditingStartup(null);
    setStartupForm({
      startup_code: `ST-CUSTOM-${startups.length + 1}`,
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
    });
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
      founder_code: `FND-CUSTOM-${founders.length + 1}`,
      startup_id: startups[0]?.id ? String(startups[0].id) : "",
      name: "",
      designation: "Co-founder & CEO",
      linkedin_url: "",
      public_email: "",
      email_verification_status: "Unavailable",
      email_source: "",
      background: "",
      skills_interests: "",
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

      {/* Filter Bar */}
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
                  onDelete={(id) => deleteStartupMutation.mutate(id)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="founders" className="space-y-3">
          {loadingFounders ? (
            <Skeleton className="h-72 w-full rounded-xl" />
          ) : founders.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No founders found"
              description="Adjust your search or add a founder profile."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Founder</th>
                    <th className="px-4 py-3.5">Company</th>
                    <th className="px-4 py-3.5">Record Status</th>
                    <th className="px-4 py-3.5">Contact Status</th>
                    <th className="px-4 py-3.5">Public Email</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {founders.map((f) => (
                    <tr key={f.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <AvatarInitials name={f.name} size="sm" />
                          <div>
                            <Link
                              to={`/app/founders/${f.id}`}
                              className="font-semibold text-slate-900 hover:text-indigo-600"
                            >
                              {f.name}
                            </Link>
                            <div className="text-xs text-slate-500">
                              {f.designation}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">
                          {f.startup_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {f.startup_industry}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={f.verification_status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={f.email_verification_status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {f.public_email || "Not publicly listed"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditFounder(f)}
                            aria-label={`Edit ${f.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteFounderMutation.mutate(f.id)}
                            aria-label={`Delete ${f.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="research" className="space-y-5">
          <Card>
            <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-indigo-600" />
                  Automated Research Review & Controlled Import
                </CardTitle>
                <CardDescription>
                  Inspect researched CSV records, check duplicates and missing
                  evidence, and approve import into the Startup Directory.
                </CardDescription>
              </div>
              <Button
                onClick={() => researchPreviewMutation.mutate()}
                disabled={researchPreviewMutation.isPending}
              >
                {researchPreviewMutation.isPending
                  ? "Loading CSVs..."
                  : "Load Researched CSVs for Review"}
              </Button>
            </CardHeader>
          </Card>

          {researchImportMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{researchImportMsg}</span>
            </div>
          )}

          {researchPreview && (
            <>
              {/* Research Report Summary */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <Card>
                  <CardContent className="p-4">
                    <div className="text-[11px] text-slate-500">Startups</div>
                    <div className="mt-1 text-xl font-bold tabular-nums">
                      {researchPreview.report.total_startups}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-[11px] text-slate-500">Founders</div>
                    <div className="mt-1 text-xl font-bold tabular-nums">
                      {researchPreview.report.total_founders}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-[11px] text-slate-500">
                      Profiles Linked
                    </div>
                    <div className="mt-1 text-xl font-bold text-indigo-600 tabular-nums">
                      {researchPreview.report.linkedin_profiles_found}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-[11px] text-slate-500">
                      Public Emails
                    </div>
                    <div className="mt-1 text-xl font-bold text-emerald-600 tabular-nums">
                      {researchPreview.report.public_emails_found}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-[11px] text-slate-500">
                      Pending Review
                    </div>
                    <div className="mt-1 text-xl font-bold text-amber-600 tabular-nums">
                      {researchPreview.report.pending_startups +
                        researchPreview.report.pending_founders}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="text-[11px] text-slate-500">
                      Duplicates Found
                    </div>
                    <div className="mt-1 text-xl font-bold text-slate-700 tabular-nums">
                      {researchPreview.report.duplicate_startups_detected +
                        researchPreview.report.duplicate_founders_detected}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {researchPreview.report.remaining_verification_tasks.length > 0 && (
                <Card className="border-amber-200/80 bg-amber-50/50">
                  <CardHeader>
                    <CardTitle className="text-sm text-amber-900">
                      Remaining Human Verification Tasks
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc space-y-1 pl-5 text-xs text-amber-900">
                      {researchPreview.report.remaining_verification_tasks.map(
                        (task, idx) => (
                          <li key={idx}>{task}</li>
                        )
                      )}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Approval Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={includePendingResearch}
                    onChange={(e) => setIncludePendingResearch(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Import records marked Pending Verification for manual review
                  inside the directory
                </label>
                <Button
                  onClick={() => researchImportMutation.mutate()}
                  disabled={researchImportMutation.isPending}
                >
                  {researchImportMutation.isPending
                    ? "Importing..."
                    : "Approve & Import Non-Duplicates"}
                </Button>
              </div>

              {/* Preview Table */}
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
                    {researchPreview.startups.map((s) => (
                      <tr key={s.startup_name}>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {s.startup_name}
                        </td>
                        <td className="px-4 py-2.5">{s.industry}</td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {s.location}
                        </td>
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
        </TabsContent>

        <TabsContent value="import">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Import Startups CSV</CardTitle>
                <CardDescription>
                  Required columns: startup_code, name, industry, description,
                  source_url
                </CardDescription>
              </CardHeader>
              <CardContent>
                <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Upload className="h-5 w-5" />
                  </div>
                  <span className="mt-3 text-sm font-semibold text-slate-800">
                    {importMutation.isPending
                      ? "Importing CSV..."
                      : "Upload Startups .csv"}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    UTF-8 encoded CSV file
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    disabled={importMutation.isPending}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) importMutation.mutate({ file, kind: "startups" });
                    }}
                  />
                </label>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Import Founders CSV</CardTitle>
                <CardDescription>
                  Required columns: founder_code, startup_code, name, designation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <span className="mt-3 text-sm font-semibold text-slate-800">
                    {importMutation.isPending
                      ? "Importing CSV..."
                      : "Upload Founders .csv"}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    UTF-8 encoded CSV file
                  </span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    disabled={importMutation.isPending}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) importMutation.mutate({ file, kind: "founders" });
                    }}
                  />
                </label>
              </CardContent>
            </Card>
          </div>

          {csvResult && (
            <Card className="mt-4 border-emerald-200 bg-emerald-50">
              <CardContent className="p-4 text-sm text-emerald-900">
                <div className="font-semibold">{csvResult}</div>
                {csvErrors.length > 0 && (
                  <ul className="mt-2 list-disc pl-5 text-xs text-rose-700">
                    {csvErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Startup Add/Edit Modal */}
      <Modal
        open={startupModalOpen}
        onOpenChange={setStartupModalOpen}
        title={editingStartup ? "Edit Startup" : "Add Indian Startup"}
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            saveStartupMutation.mutate();
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Input
              required
              disabled={Boolean(editingStartup)}
              placeholder="Startup Code (ST-AI-010)"
              value={startupForm.startup_code}
              onChange={(e) =>
                setStartupForm({ ...startupForm, startup_code: e.target.value })
              }
            />
            <Input
              required
              placeholder="Startup Name"
              value={startupForm.name}
              onChange={(e) =>
                setStartupForm({ ...startupForm, name: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              value={startupForm.industry}
              onChange={(e) =>
                setStartupForm({ ...startupForm, industry: e.target.value })
              }
            >
              {INDUSTRIES.filter((i) => i !== "All").map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Headquarters (Bengaluru, India)"
              value={startupForm.headquarters}
              onChange={(e) =>
                setStartupForm({ ...startupForm, headquarters: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              placeholder="Website (https://...)"
              value={startupForm.website}
              onChange={(e) =>
                setStartupForm({ ...startupForm, website: e.target.value })
              }
            />
            <Input
              required
              placeholder="Source URL (https://...)"
              value={startupForm.source_url}
              onChange={(e) =>
                setStartupForm({ ...startupForm, source_url: e.target.value })
              }
            />
          </div>
          <Input
            placeholder="Technologies (comma-separated: Python, React)"
            value={startupForm.technologies}
            onChange={(e) =>
              setStartupForm({ ...startupForm, technologies: e.target.value })
            }
          />
          <Textarea
            required
            placeholder="Factual company description"
            value={startupForm.description}
            onChange={(e) =>
              setStartupForm({ ...startupForm, description: e.target.value })
            }
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStartupModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saveStartupMutation.isPending}>
              Save Startup
            </Button>
          </div>
        </form>
      </Modal>

      {/* Founder Add/Edit Modal */}
      <Modal
        open={founderModalOpen}
        onOpenChange={setFounderModalOpen}
        title={editingFounder ? "Edit Founder" : "Add Founder"}
      >
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            saveFounderMutation.mutate();
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Input
              required
              disabled={Boolean(editingFounder)}
              placeholder="Founder Code (FND-060)"
              value={founderForm.founder_code}
              onChange={(e) =>
                setFounderForm({ ...founderForm, founder_code: e.target.value })
              }
            />
            <Select
              required
              disabled={Boolean(editingFounder)}
              value={founderForm.startup_id}
              onChange={(e) =>
                setFounderForm({ ...founderForm, startup_id: e.target.value })
              }
            >
              {startups.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              required
              placeholder="Founder Full Name"
              value={founderForm.name}
              onChange={(e) =>
                setFounderForm({ ...founderForm, name: e.target.value })
              }
            />
            <Input
              required
              placeholder="Designation (Co-founder & CTO)"
              value={founderForm.designation}
              onChange={(e) =>
                setFounderForm({ ...founderForm, designation: e.target.value })
              }
            />
          </div>
          <Input
            placeholder="LinkedIn URL"
            value={founderForm.linkedin_url}
            onChange={(e) =>
              setFounderForm({ ...founderForm, linkedin_url: e.target.value })
            }
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              placeholder="Public Email (only if verified public)"
              value={founderForm.public_email}
              onChange={(e) =>
                setFounderForm({ ...founderForm, public_email: e.target.value })
              }
            />
            <Select
              value={founderForm.email_verification_status}
              onChange={(e) =>
                setFounderForm({
                  ...founderForm,
                  email_verification_status: e.target.value,
                })
              }
            >
              <option value="Unavailable">Unavailable</option>
              <option value="Not checked">Not Checked</option>
              <option value="Syntax valid">Format Valid</option>
              <option value="Domain valid">Domain Active</option>
              <option value="Provider verified">Verified</option>
              <option value="Catch-all">Catch-all Domain</option>
              <option value="Risky">Needs Review</option>
              <option value="Invalid">Invalid</option>
              <option value="Bounced">Bounced</option>
            </Select>
          </div>
          <Input
            placeholder="Email source note"
            value={founderForm.email_source}
            onChange={(e) =>
              setFounderForm({ ...founderForm, email_source: e.target.value })
            }
          />
          <Input
            placeholder="Skills & interests (comma-separated)"
            value={founderForm.skills_interests}
            onChange={(e) =>
              setFounderForm({ ...founderForm, skills_interests: e.target.value })
            }
          />
          <Textarea
            placeholder="Publicly documented founder background"
            value={founderForm.background}
            onChange={(e) =>
              setFounderForm({ ...founderForm, background: e.target.value })
            }
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFounderModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saveFounderMutation.isPending}>
              Save Founder
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
