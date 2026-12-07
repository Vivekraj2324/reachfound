import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Copy,
  Edit3,
  FileText,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Modal } from "@/components/Modal";
import { AvatarInitials } from "@/components/ui/avatar";
import { MatchIndicator } from "@/components/MatchIndicator";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ToastProvider";

const TRUST_INDICATORS = [
  "Curated Indian Startup Directory",
  "Personalized Founder Discovery",
  "Thoughtful AI-Assisted Introductions",
  "Human-Reviewed Outreach",
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Build Your Profile",
    body: "Upload your resume and let ReachFound understand your skills, projects, education, and interests.",
  },
  {
    step: "02",
    title: "Discover Relevant Founders",
    body: "Explore startup founders whose companies and interests align with your professional background.",
  },
  {
    step: "03",
    title: "Create Meaningful Introductions",
    body: "Generate personalized emails based on genuine shared interests and experience.",
  },
  {
    step: "04",
    title: "Manage Your Connections",
    body: "Review your messages, test your drafts, and keep track of your outreach journey.",
  },
];

const FEATURES = [
  {
    icon: FileText,
    title: "Resume Intelligence",
    description: "Understand your professional background from your resume.",
  },
  {
    icon: Building2,
    title: "Startup Discovery",
    description: "Explore a curated directory of promising Indian startups.",
  },
  {
    icon: Compass,
    title: "Founder Recommendations",
    description:
      "Discover founders relevant to your experience and career interests.",
  },
  {
    icon: Mail,
    title: "Personalized Email Studio",
    description:
      "Create thoughtful, professional introductions in seconds.",
  },
  {
    icon: ShieldCheck,
    title: "Contact Quality Checks",
    description:
      "Review publicly sourced professional contact details and their verification status.",
  },
  {
    icon: Send,
    title: "Outreach Management",
    description: "Organize drafts, follow-ups, and networking activity.",
  },
];

const DEMO_FOUNDERS = [
  {
    id: "demo-1",
    name: "Pratyush Kumar",
    company: "Sarvam AI",
    role: "Co-founder",
    industry: "Artificial Intelligence",
    location: "Bengaluru, India",
    match: 91,
    reason:
      "Your experience building AI-powered applications and Python projects aligns closely with Sarvam AI's focus on voice-first Indian language models.",
    background:
      "AI researcher and co-founder of AI4Bharat working on sovereign language and speech AI models for India.",
  },
  {
    id: "demo-2",
    name: "Ankit Nayan",
    company: "SigNoz",
    role: "Co-founder & CTO",
    industry: "Developer Tools",
    location: "Bengaluru, India",
    match: 86,
    reason:
      "Your backend systems projects and developer tooling interest align with SigNoz's open-source application monitoring platform.",
    background:
      "Leads backend systems, distributed telemetry pipelines, and developer observability engineering at SigNoz.",
  },
  {
    id: "demo-3",
    name: "Harshil Mathur",
    company: "Razorpay",
    role: "Co-founder & CEO",
    industry: "Fintech",
    location: "Bengaluru, India",
    match: 79,
    reason:
      "Your experience designing reliable web APIs and interest in financial products connect with Razorpay's payments infrastructure.",
    background:
      "Co-founded Razorpay to modernize online digital payments and business banking infrastructure across India.",
  },
];

const DEMO_EMAILS: Record<
  "Professional" | "Friendly" | "Concise",
  { subject: string; body: string }
> = {
  Professional: {
    subject: "Connecting on Sarvam AI's work in Artificial Intelligence — Aarav Sharma",
    body: `Dear Pratyush,

I came across your work as Co-founder at Sarvam AI while researching Indian teams building voice-first language models.

I am Aarav Sharma, a final-year computer science student at NIT Karnataka. Recently, I built an open-source speech-to-text evaluation tool using Python and PyTorch, which deepened my interest in practical AI systems for Indian languages.

I am reaching out to learn from your journey building Sarvam AI and understand how early-career engineers can contribute meaningfully to applied AI teams. Would you be open to a brief 15-minute conversation next week?

Best regards,
Aarav Sharma`,
  },
  Friendly: {
    subject: "Quick hello from an AI builder following Sarvam AI",
    body: `Hi Pratyush,

I have been closely following Sarvam AI's work on Indian language models and voice-first AI tools.

I'm Aarav Sharma, a computer science student at NIT Karnataka. I recently built a Python and PyTorch evaluation pipeline for regional speech recognition, and your team's work in this space really resonated with what I've been exploring.

I would love to spend 15 minutes hearing your perspective on building applied AI products in India—no pressure at all if your week is packed.

Warm regards,
Aarav Sharma`,
  },
  Concise: {
    subject: "Aarav Sharma <> Sarvam AI (Python & Applied AI)",
    body: `Hi Pratyush,

Your focus on Indian language models and speech AI at Sarvam AI stood out while I was researching AI startups in Bengaluru.

I am Aarav Sharma (B.Tech CS, NIT Karnataka) and recently built a Python/PyTorch speech evaluation project. If you are open to a brief 10-minute chat on breaking into applied AI engineering teams, I would truly appreciate connecting.

Best,
Aarav Sharma`,
  },
};

export function LandingPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [selectedIndustry, setSelectedIndustry] = useState("All");
  const [previewFounder, setPreviewFounder] = useState<(typeof DEMO_FOUNDERS)[0] | null>(
    null
  );
  const [tone, setTone] = useState<"Professional" | "Friendly" | "Concise">(
    "Professional"
  );
  const [isEditingDemo, setIsEditingDemo] = useState(false);
  const [customDemoBody, setCustomDemoBody] = useState<string | null>(null);

  const activeEmail = DEMO_EMAILS[tone];
  const displayedBody = customDemoBody ?? activeEmail.body;

  const filteredDemoFounders =
    selectedIndustry === "All"
      ? DEMO_FOUNDERS
      : DEMO_FOUNDERS.filter((f) => f.industry === selectedIndustry);

  const handleCopyDemo = async () => {
    await navigator.clipboard.writeText(
      `Subject: ${activeEmail.subject}\n\n${displayedBody}`
    );
    toast({
      title: "Sample email copied",
      description: "Copied the draft subject and body to your clipboard.",
      type: "success",
    });
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-slate-900">
      <Navbar />

      {/* Hero Section */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:pb-20 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                Built for the next generation of builders
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.08]">
                Your next opportunity starts with a conversation.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Discover Indian startup founders who align with your skills,
                experience, and ambitions. Reach out with thoughtful,
                personalized introductions that open doors.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" asChild>
                  <Link to={user ? "/app/overview" : "/auth?mode=register"}>
                    Find Your First Connection <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <a href="#how-it-works">Explore How It Works</a>
                </Button>
              </div>
            </div>

            {/* Right Product Dashboard Preview (Sample Demo Workspace) */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 shadow-sm sm:p-4">
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  </div>
                  <Badge variant="slate">Sample Preview · Demo Workspace</Badge>
                </div>

                <div className="space-y-3">
                  {/* Candidate Profile Summary */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-900">
                          Aarav Sharma · B.Tech Computer Science
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Skills: Python, TypeScript, React, PyTorch · Interests: AI, Developer Tools
                        </div>
                      </div>
                      <Badge variant="emerald">Profile Ready</Badge>
                    </div>
                  </div>

                  {/* Recommended Founder Card */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <AvatarInitials name="Pratyush Kumar" size="sm" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              Pratyush Kumar
                            </span>
                            <Badge variant="blue">Sarvam AI</Badge>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                            Your Python and AI project experience aligns with Sarvam AI's focus on voice-first language models.
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 tabular-nums">
                        91%
                      </span>
                    </div>
                  </div>

                  {/* Personalized Email Preview */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 text-[11px]">
                      <span className="font-semibold text-slate-800">
                        Draft Introduction · Professional Tone
                      </span>
                      <span className="text-indigo-600 font-medium">Human-Reviewed</span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                      "Dear Pratyush, I came across your work at Sarvam AI while researching teams building Indian language AI. Recently, I built a Python speech evaluation tool..."
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="border-b border-slate-200/80 bg-[#F9FAFB] py-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-3 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {TRUST_INDICATORS.map((item) => (
            <div
              key={item}
              className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 bg-white px-4 py-3 text-xs font-medium text-slate-700"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            How it Works
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            From resume to thoughtful founder conversation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Four clear steps designed for students and early-career professionals
            who want genuine conversations, not automated spam.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <Card key={item.step} className="bg-white">
              <CardContent className="p-6">
                <div className="text-xs font-bold tracking-wider text-indigo-600">
                  {item.step}
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="border-y border-slate-200/80 bg-white py-16 lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Features
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Everything you need for high-signal networking
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Built around clarity, source transparency, and respectful outreach.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card
                  key={f.title}
                  className="bg-[#F9FAFB]/50 transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <CardContent className="p-6">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {f.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {f.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Founder Discovery Preview (For Students) */}
      <section id="for-students" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              For Students & Graduates
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              See why each founder is relevant to you
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Sample preview using verified companies from our curated Indian
              startup directory.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["All", "Artificial Intelligence", "Developer Tools", "Fintech"].map(
              (ind) => (
                <button
                  key={ind}
                  type="button"
                  onClick={() => setSelectedIndustry(ind)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedIndustry === ind
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {ind}
                </button>
              )
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {filteredDemoFounders.map((founder) => (
            <Card key={founder.id} className="flex flex-col justify-between bg-white">
              <CardContent className="flex flex-1 flex-col justify-between space-y-4 p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <AvatarInitials name={founder.name} />
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {founder.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {founder.role} · {founder.company}
                        </p>
                      </div>
                    </div>
                    <MatchIndicator
                      score={founder.match}
                      size="sm"
                      showCategory={false}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="blue">{founder.industry}</Badge>
                    <span className="text-[11px] text-slate-400">
                      {founder.location}
                    </span>
                  </div>
                  <p className="rounded-lg border border-slate-200/70 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-600">
                    {founder.reason}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => setPreviewFounder(founder)}
                >
                  View Profile
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Email Studio Preview */}
      <section className="border-y border-slate-200/80 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Email Studio Preview
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Write clear, thoughtful introductions you feel proud to send
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Choose a tone that fits your voice, inspect common ground drawn
                from your real projects, edit every word manually, and safely test
                delivery to your own inbox first.
              </p>
              <div className="space-y-2 pt-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Grounded strictly in your verified background
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  No exaggerated claims or generic filler phrases
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Full manual editing before saving or test sending
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Card className="overflow-hidden border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50 px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <AvatarInitials name="Pratyush Kumar" size="sm" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        To: Pratyush Kumar (Co-founder, Sarvam AI)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Sample Draft Preview
                      </div>
                    </div>
                  </div>
                  <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5">
                    {(["Professional", "Friendly", "Concise"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setTone(t);
                          setCustomDemoBody(null);
                        }}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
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

                <CardContent className="space-y-3 p-5">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700">
                    <span className="font-semibold text-slate-500">Subject: </span>
                    {activeEmail.subject}
                  </div>
                  {isEditingDemo ? (
                    <textarea
                      className="min-h-[210px] w-full rounded-lg border border-indigo-300 bg-white p-3 text-xs leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      value={displayedBody}
                      onChange={(e) => setCustomDemoBody(e.target.value)}
                    />
                  ) : (
                    <div className="min-h-[210px] whitespace-pre-wrap rounded-lg border border-slate-200/70 bg-white p-4 text-xs leading-relaxed text-slate-700">
                      {displayedBody}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsEditingDemo(!isEditingDemo)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {isEditingDemo ? "Done Editing" : "Edit"}
                    </Button>
                    <Button size="sm" onClick={handleCopyDemo}>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* About & Final CTA */}
      <section id="about" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-6 py-12 text-center text-white sm:px-12">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-[11px] font-medium text-slate-300">
            <Sparkles className="h-3 w-3 text-indigo-400" />
            ReachFound · Founder Networking
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Start building meaningful professional connections.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
            Your skills deserve to be discovered. Find the founders worth
            talking to.
          </p>
          <div className="mt-7">
            <Button
              size="lg"
              className="bg-white text-slate-900 hover:bg-slate-100"
              asChild
            >
              <Link to={user ? "/app/overview" : "/auth?mode=register"}>
                Get Started Free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />

      {/* Preview Founder Modal */}
      <Modal
        open={previewFounder !== null}
        onOpenChange={(open) => !open && setPreviewFounder(null)}
        title={
          previewFounder
            ? `${previewFounder.name} · ${previewFounder.company}`
            : ""
        }
        description={
          previewFounder
            ? `${previewFounder.role} · ${previewFounder.industry} · ${previewFounder.location}`
            : ""
        }
      >
        {previewFounder && (
          <div className="space-y-4 text-xs leading-relaxed text-slate-600">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="font-medium text-slate-700">
                Sample Alignment Score
              </span>
              <Badge variant="emerald">{previewFounder.match}% Match</Badge>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">
                Why this founder is relevant
              </h4>
              <p className="mt-1">{previewFounder.reason}</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">Background</h4>
              <p className="mt-1">{previewFounder.background}</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewFounder(null)}
              >
                Close
              </Button>
              <Button size="sm" asChild>
                <Link to={user ? "/app/discover" : "/auth?mode=register"}>
                  Get Started to Connect
                </Link>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
