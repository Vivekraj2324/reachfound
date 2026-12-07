import { useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { Modal } from "@/components/Modal";

type InfoTopic = "privacy" | "terms" | "contact" | null;

export function Footer() {
  const [topic, setTopic] = useState<InfoTopic>(null);

  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3 sm:col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-bold tracking-tight text-slate-900">
                ReachFound
              </span>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-slate-500">
              Find the right founders. Start meaningful conversations. An
              AI-assisted founder networking platform built for students, fresh
              graduates, and early-career builders in India.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Product
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <a href="#how-it-works" className="hover:text-slate-900">
                  How it Works
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-slate-900">
                  Features
                </a>
              </li>
              <li>
                <a href="#for-students" className="hover:text-slate-900">
                  For Students
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-slate-900">
                  About
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform & Policies
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link to="/auth?mode=login" className="hover:text-slate-900">
                  Sign In
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setTopic("privacy")}
                  className="hover:text-slate-900"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setTopic("terms")}
                  className="hover:text-slate-900"
                >
                  Terms
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setTopic("contact")}
                  className="hover:text-slate-900"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-400 sm:flex-row">
          <span>ReachFound · Founder Networking Platform</span>
          <span>Safe test delivery restricted to your own verified inbox.</span>
        </div>
      </div>

      <Modal
        open={topic !== null}
        onOpenChange={(open) => !open && setTopic(null)}
        title={
          topic === "privacy"
            ? "Privacy Policy"
            : topic === "terms"
            ? "Terms of Use"
            : "Contact ReachFound"
        }
      >
        <div className="space-y-3 text-xs leading-relaxed text-slate-600">
          {topic === "privacy" && (
            <>
              <p>
                Your uploaded resumes, edited profile fields, saved founders,
                email drafts, and outreach notes are isolated strictly to your
                authenticated account.
              </p>
              <p>
                ReachFound never sells candidate data or sends unsolicited emails
                to external startup founders.
              </p>
            </>
          )}
          {topic === "terms" && (
            <>
              <p>
                ReachFound is designed for thoughtful, one-to-one founder
                networking based on accurate personal profiles and publicly
                documented startup information.
              </p>
              <p>
                During this MVP release, test email delivery is strictly
                restricted to your own verified account email address.
              </p>
            </>
          )}
          {topic === "contact" && (
            <>
              <p>
                Have feedback or spotted an outdated startup record in the
                directory? You can manage startups directly in the Startup
                Directory or reach out via your workspace administrator.
              </p>
            </>
          )}
        </div>
      </Modal>
    </footer>
  );
}

