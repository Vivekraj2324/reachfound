import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ResponsiblePrinciplesCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Responsible Contact Discovery Principles</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6 text-xs leading-relaxed text-slate-600 md:grid-cols-2">
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-900">
            7-Step Responsible Process
          </h4>
          <ol className="list-decimal space-y-1.5 pl-4">
            <li>Check official company contact, press, and team pages.</li>
            <li>Check publicly available founder profiles and personal contact pages.</li>
            <li>Check reputable public business and startup directories.</li>
            <li>Use permitted discovery services only where authorized.</li>
            <li>Validate email formatting and domain mail readiness.</li>
            <li>Use reputable verification providers where permitted.</li>
            <li>Never guess email addresses or claim unverified delivery certainty.</li>
          </ol>
        </div>
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-900">Important Limitations</h4>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              <strong>Catch-all domains:</strong> Some company mail domains accept all incoming
              addresses, making individual inbox confirmation uncertain.
            </li>
            <li>
              <strong>Rate limits:</strong> Mail servers may delay or block repeated automated checks.
            </li>
            <li>
              <strong>Domain check ≠ inbox guarantee:</strong> Active company mail servers confirm
              domain readiness, not a specific person's inbox.
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

