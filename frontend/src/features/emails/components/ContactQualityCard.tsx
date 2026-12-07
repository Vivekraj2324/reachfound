import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/StatusBadge";
import type { EmailVerificationResult } from "@/types";

interface ContactQualityCardProps {
  email: string;
  source: string;
  checkDomain: boolean;
  isPending: boolean;
  errorMessage?: string | null;
  result?: EmailVerificationResult;
  onEmailChange: (value: string) => void;
  onSourceChange: (value: string) => void;
  onCheckDomainChange: (checked: boolean) => void;
  onSubmit: () => void;
}

export function ContactQualityCard({
  email,
  source,
  checkDomain,
  isPending,
  errorMessage,
  result,
  onEmailChange,
  onSourceChange,
  onCheckDomainChange,
  onSubmit,
}: ContactQualityCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Email Quality Checks</CardTitle>
        <CardDescription>
          Validate email formatting and verify whether the company domain has active mail servers
          without sending unsolicited messages.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-700">Public Email Address</label>
          <Input
            type="email"
            placeholder="contact@company.in"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-700">Public Source URL / Reference</label>
          <Input
            placeholder="https://company.in/contact"
            value={source}
            onChange={(e) => onSourceChange(e.target.value)}
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={checkDomain}
            onChange={(e) => onCheckDomainChange(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Perform domain mail server check
        </label>
        <Button disabled={!email || isPending} onClick={onSubmit}>
          <ShieldCheck className="h-4 w-4" />
          {isPending ? "Checking..." : "Run Quality Check"}
        </Button>

        {errorMessage && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errorMessage}
          </div>
        )}

        {result && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">{result.email}</span>
              <StatusBadge status={result.verification_status} />
            </div>
            <p className="text-slate-600">
              {result.domain_valid
                ? "Email format is valid and the domain has active mail servers. Note: domain activity alone does not confirm an individual mailbox."
                : result.syntax_valid
                ? "Email format is valid. Domain mail servers could not be confirmed."
                : "The entered email format is invalid."}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

