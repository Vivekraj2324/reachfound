import { Send } from "lucide-react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";

interface SafeTestEmailModalProps {
  open: boolean;
  recipientEmail: string;
  subject: string;
  body: string;
  confirmed: boolean;
  isPending: boolean;
  errorMessage?: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirmedChange: (checked: boolean) => void;
  onConfirmSend: () => void;
}

export function SafeTestEmailModal({
  open,
  recipientEmail,
  subject,
  body,
  confirmed,
  isPending,
  errorMessage,
  onOpenChange,
  onConfirmedChange,
  onConfirmSend,
}: SafeTestEmailModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Confirm Safe Test Delivery"
      description="ReachFound never emails external founders during this preview. Test sends are delivered solely to your own verified account inbox."
    >
      <div className="space-y-3.5 text-sm">
        <div className="rounded-lg border border-blue-200 bg-blue-50/80 p-3 text-xs text-blue-900">
          <strong>Recipient (Locked):</strong> {recipientEmail}
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 text-xs">
          <div>
            <strong>Subject:</strong> {subject}
          </div>
          <div className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed text-slate-700">
            {body}
          </div>
        </div>
        <label className="flex items-start gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => onConfirmedChange(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>
            I confirm I want to send this test email solely to my verified inbox ({recipientEmail}).
          </span>
        </label>
        {errorMessage && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errorMessage}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!confirmed || isPending} onClick={onConfirmSend}>
            <Send className="h-4 w-4" />
            {isPending ? "Sending..." : "Confirm & Send Test"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

