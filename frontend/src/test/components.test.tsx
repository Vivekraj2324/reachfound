import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StatusBadge } from "@/components/StatusBadge";
import { StartupCard } from "@/components/StartupCard";
import { FounderCard } from "@/components/FounderCard";
import { validateAuthForm } from "@/features/auth/validation";
import { validateResumeFile } from "@/features/profile/validation";
import { validateTestEmailSend } from "@/features/emails/validation";
import type { FounderMatch, Startup } from "@/types";

describe("UI Components & Feature Validators", () => {
  it("renders user-friendly status labels without technical jargon", () => {
    render(
      <div>
        <StatusBadge status="Domain valid" />
        <StatusBadge status="Syntax valid" />
        <StatusBadge status="Pending Verification" />
      </div>
    );

    expect(screen.getByText("Domain Active")).toBeInTheDocument();
    expect(screen.getByText("Format Valid")).toBeInTheDocument();
    expect(screen.getByText("Pending Verification")).toBeInTheDocument();
    expect(screen.queryByText(/MX/i)).not.toBeInTheDocument();
  });

  it("renders StartupCard metadata and dispatches edit callback", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const startup: Startup = {
      id: 1,
      startup_code: "ST-AI-001",
      name: "Sarvam AI",
      website: "https://www.sarvam.ai",
      industry: "Artificial Intelligence",
      headquarters: "Bengaluru, India",
      founded_year: 2023,
      description: "Full-stack sovereign AI platform built for India.",
      technologies: ["Python", "PyTorch", "FastAPI"],
      stage: "Series A",
      careers_url: "https://www.sarvam.ai/careers",
      hiring_info_verified: true,
      verification_status: "Verified",
      source_url: "https://www.sarvam.ai",
      created_at: "2026-12-07T00:00:00Z",
      updated_at: "2026-12-07T00:00:00Z",
      founder_count: 1,
      sources: [],
    };

    render(
      <StartupCard
        startup={startup}
        founderNames={["Vivek Raghavan"]}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText("Sarvam AI")).toBeInTheDocument();
    expect(screen.getByText("Bengaluru, India")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Edit Sarvam AI"));
    expect(onEdit).toHaveBeenCalledWith(startup);
  });

  it("renders FounderCard match details and save toggle", () => {
    const onToggleSave = vi.fn();
    const match: FounderMatch = {
      founder_id: 7,
      founder_code: "FND-007",
      founder_name: "Abhinav Asthana",
      founder_designation: "Co-founder & CEO",
      startup_id: 2,
      startup_name: "Postman",
      startup_website: "https://www.postman.com",
      company_description: "API collaboration platform for developers.",
      industry: "Developer Tools",
      headquarters: "Bengaluru, India",
      stage: "Series D",
      technologies: ["TypeScript", "React", "Node.js"],
      careers_url: null,
      hiring_info_verified: false,
      match_percentage: 88,
      skill_score: 90,
      industry_score: 85,
      project_score: 82,
      goal_score: 80,
      match_category: "Strong Match",
      matching_skills: ["TypeScript", "React"],
      common_ground: ["Built API tooling in TypeScript"],
      explanation: "Strong alignment on TypeScript developer tooling.",
      linkedin_url: "https://www.linkedin.com/in/a85",
      public_email: null,
      email_verification_status: "Unavailable",
      email_source: null,
      source_url: "https://www.postman.com",
      is_saved: false,
      updated_at: "2026-12-07T00:00:00Z",
    };

    render(
      <MemoryRouter>
        <FounderCard match={match} onToggleSave={onToggleSave} />
      </MemoryRouter>
    );

    expect(screen.getByText("Abhinav Asthana")).toBeInTheDocument();
    expect(screen.getByText("Postman")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    expect(onToggleSave).toHaveBeenCalledWith(7, false);
  });

  it("validates auth, resume uploads, and safe test-send forms accurately", () => {
    expect(
      validateAuthForm({
        mode: "register",
        email: "invalid-email",
        fullName: "V",
        password: "short",
      })
    ).toBe("Please enter a valid email address.");

    const txtFile = new File(["hello"], "resume.txt", { type: "text/plain" });
    expect(validateResumeFile(txtFile)).toBe("Please select a PDF resume file (.pdf).");

    expect(
      validateTestEmailSend({
        founderId: 1,
        subject: "Intro",
        body: "Hello founder, writing to share my recent backend work.",
        confirmed: false,
        recipientEmail: "candidate@example.com",
      })
    ).toBe("Please confirm the safe test-send checkbox before sending.");
  });
});
