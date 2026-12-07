import { Badge } from "@/components/ui/badge";

const STATUS_LABELS: Record<string, string> = {
  Draft: "Draft",
  "Ready for review": "Ready for Review",
  "Test sent": "Test Sent",
  Replied: "Replied",
  "Follow-up required": "Follow-up Required",
  Interested: "Interested",
  "Not interested": "Not Interested",
  Archived: "Archived",
  Unavailable: "Unavailable",
  "Not checked": "Not Checked",
  "Syntax valid": "Format Valid",
  "Domain valid": "Domain Active",
  "Provider verified": "Verified",
  Verified: "Verified",
  "Pending Verification": "Pending Verification",
  "Catch-all": "Catch-all Domain",
  Risky: "Needs Review",
  Invalid: "Invalid",
  Bounced: "Bounced",
};

export function formatStatusLabel(status: string): string {
  return STATUS_LABELS[status] || status;
}

export function StatusBadge({ status }: { status: string }) {
  let variant: "default" | "blue" | "emerald" | "amber" | "rose" | "slate" = "slate";

  if (
    status === "Replied" ||
    status === "Interested" ||
    status === "Provider verified" ||
    status === "Domain valid" ||
    status === "Verified"
  ) {
    variant = "emerald";
  } else if (status === "Test sent" || status === "Ready for review") {
    variant = "blue";
  } else if (
    status === "Follow-up required" ||
    status === "Syntax valid" ||
    status === "Risky" ||
    status === "Catch-all" ||
    status === "Pending Verification"
  ) {
    variant = "amber";
  } else if (
    status === "Not interested" ||
    status === "Invalid" ||
    status === "Bounced"
  ) {
    variant = "rose";
  }

  return <Badge variant={variant}>{formatStatusLabel(status)}</Badge>;
}

