import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FileUp,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import type { CandidateProfile, ExperienceItem, ProjectItem } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ToastProvider";

function listToCsv(items: string[]): string {
  return items.join(", ");
}

function csvToList(text: string): string[] {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProfilePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: api.getProfile,
  });

  const [form, setForm] = useState<Partial<CandidateProfile>>({});
  const [skillsText, setSkillsText] = useState("");
  const [languagesText, setLanguagesText] = useState("");
  const [frameworksText, setFrameworksText] = useState("");
  const [certsText, setCertsText] = useState("");
  const [interestsText, setInterestsText] = useState("");
  const [rawPreview, setRawPreview] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm(profile);
      setSkillsText(listToCsv(profile.skills || []));
      setLanguagesText(listToCsv(profile.programming_languages || []));
      setFrameworksText(listToCsv(profile.frameworks || []));
      setCertsText(listToCsv(profile.certifications || []));
      setInterestsText(listToCsv(profile.interests || []));
    }
  }, [profile]);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.uploadResume(file),
    onSuccess: (res) => {
      setRawPreview(res.extracted_text_preview);
      setConfidence(res.extraction_confidence);
      queryClient.setQueryData(["profile"], res.parsed_profile);
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      setErrorMessage(null);
      const msg = `Profile extracted from ${res.filename}. Review any highlighted fields before saving.`;
      setStatusMessage(msg);
      toast({ title: "Resume analyzed", description: msg });
    },
    onError: (err) => {
      setStatusMessage(null);
      const msg = err instanceof Error ? err.message : "Resume upload failed";
      setErrorMessage(msg);
      toast({ title: "Upload failed", description: msg, type: "error" });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Partial<CandidateProfile>) => api.updateProfile(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(["profile"], updated);
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      setErrorMessage(null);
      setStatusMessage("Profile saved and founder recommendations refreshed.");
      toast({
        title: "Profile saved",
        description: "Your founder recommendations have been updated.",
      });
    },
    onError: (err) => {
      setStatusMessage(null);
      const msg = err instanceof Error ? err.message : "Failed to save profile";
      setErrorMessage(msg);
      toast({ title: "Save failed", description: msg, type: "error" });
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate({
      full_name: form.full_name || null,
      email: form.email || null,
      phone: form.phone || null,
      education: form.education || null,
      university: form.university || null,
      skills: csvToList(skillsText),
      programming_languages: csvToList(languagesText),
      frameworks: csvToList(frameworksText),
      projects: form.projects || [],
      work_experience: form.work_experience || [],
      certifications: csvToList(certsText),
      interests: csvToList(interestsText),
      career_goals: form.career_goals || null,
      fields_needing_review: [],
    });
  };

  const updateProject = (idx: number, patch: Partial<ProjectItem>) => {
    const next = [...(form.projects || [])];
    next[idx] = { ...next[idx], ...patch };
    setForm({ ...form, projects: next });
  };

  const updateExperience = (idx: number, patch: Partial<ExperienceItem>) => {
    const next = [...(form.work_experience || [])];
    next[idx] = { ...next[idx], ...patch };
    setForm({ ...form, work_experience: next });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const reviewFields = form.fields_needing_review || [];
  const completeness = form.completeness_score ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Your resume is analyzed to identify your education, skills, projects, and experience. Review and edit your profile before continuing."
        actions={
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2">
            <span className="text-xs font-medium text-slate-500">
              Profile Completion
            </span>
            <Badge
              variant={completeness >= 75 ? "emerald" : "default"}
              className="tabular-nums"
            >
              {completeness}%
            </Badge>
          </div>
        }
      />

      {statusMessage && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <Link
            to="/app/discover"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 underline hover:text-emerald-700"
          >
            View Recommended Founders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMessage}
        </div>
      )}

      {/* Resume Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-600" />
            Resume Upload
          </CardTitle>
          <CardDescription>
            Upload a PDF resume to populate your profile automatically. Empty or
            uncertain fields are highlighted for your review.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors ${
              isDragging
                ? "border-indigo-500 bg-indigo-50/70"
                : "border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-indigo-50/30"
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileUp className="h-5 w-5" />
            </div>
            <span className="mt-3 text-sm font-semibold text-slate-900">
              {uploadMutation.isPending
                ? "Analyzing your resume..."
                : "Drop your PDF resume here, or click to browse"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              PDF format up to 5 MB · Automatically refreshes founder recommendations
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleFileChange}
              disabled={uploadMutation.isPending}
            />
          </label>

          {reviewFields.length > 0 && (
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/80 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Fields Recommended for Review
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {reviewFields.map((f) => (
                  <Badge key={f} variant="amber">
                    {f.replace(/_/g, " ")}
                    {confidence[f] ? ` · ${confidence[f]}` : ""}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {rawPreview && (
            <details className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
              <summary className="cursor-pointer text-xs font-semibold text-slate-700">
                Extracted Resume Text Preview
              </summary>
              <pre className="mt-2.5 max-h-48 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                {rawPreview}
              </pre>
            </details>
          )}
        </CardContent>
      </Card>

      {/* Editable Profile Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information & Education</CardTitle>
            <CardDescription>
              Used to personalize your founder introductions.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Full Name</label>
              <Input
                value={form.full_name || ""}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Email</label>
              <Input
                type="email"
                value={form.email || ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Phone (Optional)
              </label>
              <Input
                value={form.phone || ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">University</label>
              <Input
                value={form.university || ""}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">Education</label>
              <Input
                placeholder="e.g., B.Tech in Computer Science (2022–2026)"
                value={form.education || ""}
                onChange={(e) => setForm({ ...form, education: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Skills, Interests & Career Goals</CardTitle>
            <CardDescription>
              Comma-separated lists help ReachFound recommend relevant startups
              and founders.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">Core Skills</label>
              <Input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Python, REST API, Distributed Systems, LLM"
              />
              {csvToList(skillsText).length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {csvToList(skillsText).slice(0, 10).map((tag) => (
                    <Badge key={tag} variant="slate">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Programming Languages
              </label>
              <Input
                value={languagesText}
                onChange={(e) => setLanguagesText(e.target.value)}
                placeholder="Python, TypeScript, Go, SQL"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Frameworks & Tools
              </label>
              <Input
                value={frameworksText}
                onChange={(e) => setFrameworksText(e.target.value)}
                placeholder="React, Node.js, Docker"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Career Interests
              </label>
              <Input
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Developer Tools, Artificial Intelligence, SaaS"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Certifications
              </label>
              <Input
                value={certsText}
                onChange={(e) => setCertsText(e.target.value)}
                placeholder="AWS Certified Cloud Practitioner"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">Career Goals</label>
              <Textarea
                value={form.career_goals || ""}
                onChange={(e) => setForm({ ...form, career_goals: e.target.value })}
                placeholder="Describe the type of startups, product problems, or teams you want to learn from."
              />
            </div>
          </CardContent>
        </Card>

        {/* Projects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Projects</CardTitle>
              <CardDescription>
                Highlighted in founder match explanations and Email Studio
                introductions.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setForm({
                  ...form,
                  projects: [
                    ...(form.projects || []),
                    { title: "", description: "", technologies: [] },
                  ],
                })
              }
            >
              <Plus className="h-4 w-4" /> Add Project
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {(form.projects || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No projects added yet. Add a project to strengthen founder
                recommendations.
              </div>
            ) : (
              (form.projects || []).map((proj, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-xl border border-slate-200/90 bg-slate-50/40 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      placeholder="Project Title"
                      value={proj.title}
                      onChange={(e) => updateProject(idx, { title: e.target.value })}
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() =>
                        setForm({
                          ...form,
                          projects: (form.projects || []).filter((_, i) => i !== idx),
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  </div>
                  <Input
                    placeholder="Technologies (comma-separated)"
                    value={(proj.technologies || []).join(", ")}
                    onChange={(e) =>
                      updateProject(idx, { technologies: csvToList(e.target.value) })
                    }
                  />
                  <Textarea
                    placeholder="Short factual description of what you built"
                    value={proj.description}
                    onChange={(e) =>
                      updateProject(idx, { description: e.target.value })
                    }
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Work Experience */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Experience & Internships</CardTitle>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setForm({
                  ...form,
                  work_experience: [
                    ...(form.work_experience || []),
                    { role: "", organization: "", duration: "", description: "" },
                  ],
                })
              }
            >
              <Plus className="h-4 w-4" /> Add Experience
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {(form.work_experience || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No work experience recorded.
              </div>
            ) : (
              (form.work_experience || []).map((exp, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-xl border border-slate-200/90 bg-slate-50/40 p-4"
                >
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <Input
                      placeholder="Role"
                      value={exp.role}
                      onChange={(e) => updateExperience(idx, { role: e.target.value })}
                    />
                    <Input
                      placeholder="Organization"
                      value={exp.organization}
                      onChange={(e) =>
                        updateExperience(idx, { organization: e.target.value })
                      }
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Duration"
                        value={exp.duration}
                        onChange={(e) =>
                          updateExperience(idx, { duration: e.target.value })
                        }
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          setForm({
                            ...form,
                            work_experience: (form.work_experience || []).filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                  <Textarea
                    placeholder="Key responsibilities and outcomes"
                    value={exp.description}
                    onChange={(e) =>
                      updateExperience(idx, { description: e.target.value })
                    }
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="sticky bottom-4 z-20 flex justify-end">
          <div className="rounded-xl border border-slate-200 bg-white/95 p-2 shadow-lg backdrop-blur">
            <Button type="submit" size="lg" disabled={saveMutation.isPending}>
              <Save className="h-4 w-4" />
              {saveMutation.isPending ? "Saving Profile..." : "Save Profile Changes"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
