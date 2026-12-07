export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  is_email_verified: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface ProjectItem {
  title: string;
  description: string;
  technologies: string[];
  url?: string | null;
}

export interface ExperienceItem {
  role: string;
  organization: string;
  duration: string;
  description: string;
}

export interface CandidateProfile {
  id: number;
  user_id: number;
  full_name?: string | null;
  email?: string | null;
  phone?: string | null;
  education?: string | null;
  university?: string | null;
  skills: string[];
  programming_languages: string[];
  frameworks: string[];
  projects: ProjectItem[];
  work_experience: ExperienceItem[];
  certifications: string[];
  interests: string[];
  career_goals?: string | null;
  fields_needing_review: string[];
  completeness_score: number;
  updated_at: string;
}

export interface ResumeUploadResponse {
  resume_id: number;
  filename: string;
  file_size: number;
  extracted_text_preview: string;
  parsed_profile: CandidateProfile;
  extraction_confidence: Record<string, string>;
  fields_needing_review: string[];
}

export interface SourceRecord {
  id: number;
  source_name: string;
  source_url: string;
  notes?: string | null;
  verified_at?: string | null;
}

export interface Startup {
  id: number;
  startup_code: string;
  name: string;
  website?: string | null;
  industry: string;
  headquarters?: string | null;
  founded_year?: number | null;
  description: string;
  technologies: string[];
  stage?: string | null;
  careers_url?: string | null;
  hiring_info_verified: boolean;
  source_url: string;
  verification_status: string;
  verification_date?: string | null;
  founder_count: number;
  sources: SourceRecord[];
  created_at: string;
  updated_at: string;
}

export interface Founder {
  id: number;
  founder_code: string;
  startup_id: number;
  name: string;
  designation: string;
  linkedin_url?: string | null;
  public_email?: string | null;
  email_verification_status: string;
  email_source?: string | null;
  verification_status: string;
  verification_date?: string | null;
  background?: string | null;
  skills_interests: string[];
  startup_name: string;
  startup_code: string;
  startup_website?: string | null;
  startup_industry: string;
  startup_headquarters?: string | null;
  startup_description: string;
  startup_technologies: string[];
  startup_stage?: string | null;
  startup_careers_url?: string | null;
  startup_hiring_info_verified: boolean;
  startup_source_url: string;
  is_saved: boolean;
  sources: SourceRecord[];
  created_at: string;
  updated_at: string;
}

export interface FounderMatch {
  founder_id: number;
  founder_code: string;
  founder_name: string;
  founder_designation: string;
  startup_id: number;
  startup_name: string;
  startup_website?: string | null;
  company_description: string;
  industry: string;
  headquarters?: string | null;
  stage?: string | null;
  technologies: string[];
  careers_url?: string | null;
  hiring_info_verified: boolean;
  match_percentage: number;
  skill_score: number;
  industry_score: number;
  project_score: number;
  goal_score: number;
  match_category: string;
  matching_skills: string[];
  common_ground: string[];
  explanation: string;
  linkedin_url?: string | null;
  public_email?: string | null;
  email_verification_status: string;
  email_source?: string | null;
  source_url: string;
  is_saved: boolean;
  updated_at: string;
}

export interface MatchListResponse {
  total: number;
  page: number;
  page_size: number;
  items: FounderMatch[];
}

export type ToneType = "Professional" | "Friendly" | "Concise";

export interface EmailGeneratedResult {
  founder_id: number;
  founder_name: string;
  startup_name: string;
  subject: string;
  body: string;
  word_count: number;
  tone: string;
  common_ground: string[];
  generation_mode: string;
}

export interface EmailDraft {
  id: number;
  user_id: number;
  founder_id: number;
  founder_name: string;
  startup_name: string;
  subject: string;
  body: string;
  tone: string;
  status: string;
  common_ground: string[];
  is_ai_generated: boolean;
  created_at: string;
  updated_at: string;
}

export interface TestEmailSendResponse {
  outreach_event_id: number;
  recipient_email: string;
  subject: string;
  status: string;
  is_simulated: boolean;
  smtp_result: string;
  sent_at: string;
}

export interface EmailVerificationResult {
  id: number;
  founder_id?: number | null;
  email: string;
  syntax_valid: boolean;
  domain_valid: boolean;
  mx_records: string[];
  verification_status: string;
  source?: string | null;
  checked_at: string;
  notes?: string | null;
}

export interface CostCalcResult {
  founders_count: number;
  discovery_cost_per_contact: number;
  verification_cost_per_contact: number;
  total_discovery_cost: number;
  total_verification_cost: number;
  total_cost: number;
  cost_per_1000_founders: number;
}

export interface OutreachEvent {
  id: number;
  user_id: number;
  founder_id: number;
  founder_name: string;
  founder_designation: string;
  startup_id: number;
  startup_name: string;
  startup_industry: string;
  draft_id?: number | null;
  status: string;
  recipient_email?: string | null;
  subject?: string | null;
  body?: string | null;
  sent_at?: string | null;
  smtp_result?: string | null;
  is_simulated: boolean;
  follow_up_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  profile_completeness: number;
  total_startups: number;
  total_founders: number;
  total_matches: number;
  saved_founders_count: number;
  emails_drafted_count: number;
  test_emails_sent_count: number;
  replies_recorded_count: number;
  follow_ups_due_count: number;
  top_matches: Array<{
    founder_id: number;
    founder_name: string;
    founder_designation: string;
    startup_name: string;
    industry: string;
    match_percentage: number;
    match_category: string;
    matching_skills: string[];
  }>;
  recent_activity: Array<{
    id: number;
    founder_id: number;
    founder_name: string;
    startup_name: string;
    status: string;
    is_simulated: boolean;
    updated_at: string;
  }>;
  smtp_configured: boolean;
}

export interface UserSettings {
  preferred_tone: ToneType;
  default_daily_goal: number;
  show_demo_banner: boolean;
  smtp_configured: boolean;
  user_email: string;
  updated_at: string;
}

export interface ResearchStartupPreviewRow {
  startup_name: string;
  website: string;
  industry: string;
  location: string;
  description: string;
  founded_year?: number | null;
  source_url: string;
  verification_status: string;
  is_duplicate: boolean;
  missing_fields: string[];
}

export interface ResearchFounderPreviewRow {
  founder_name: string;
  designation: string;
  startup_name: string;
  linkedin_url: string;
  professional_email: string;
  email_source: string;
  profile_source: string;
  verification_status: string;
  research_date?: string | null;
  is_duplicate: boolean;
  missing_fields: string[];
}

export interface ResearchReportSummary {
  total_startups: number;
  total_founders: number;
  verified_startups: number;
  pending_startups: number;
  verified_founders: number;
  pending_founders: number;
  linkedin_profiles_found: number;
  public_emails_found: number;
  duplicate_startups_detected: number;
  duplicate_founders_detected: number;
  missing_info_count: number;
  remaining_verification_tasks: string[];
}

export interface ResearchPreviewResponse {
  startups: ResearchStartupPreviewRow[];
  founders: ResearchFounderPreviewRow[];
  report: ResearchReportSummary;
  validation_errors: string[];
}

export interface ResearchImportResponse {
  imported_startups: number;
  skipped_duplicate_startups: number;
  imported_founders: number;
  skipped_duplicate_founders: number;
  pending_verification_records: number;
  report: ResearchReportSummary;
  errors: string[];
}
