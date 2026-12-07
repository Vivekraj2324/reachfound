import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { Startup } from "@/types";

export interface FounderFormState {
  founder_code: string;
  startup_id: string;
  name: string;
  designation: string;
  linkedin_url: string;
  public_email: string;
  email_verification_status: string;
  email_source: string;
  background: string;
  skills_interests: string;
}

interface FounderFormModalProps {
  open: boolean;
  isEditing: boolean;
  isPending: boolean;
  startups: Startup[];
  form: FounderFormState;
  onOpenChange: (open: boolean) => void;
  onChange: (form: FounderFormState) => void;
  onSubmit: () => void;
}

export function FounderFormModal({
  open,
  isEditing,
  isPending,
  startups,
  form,
  onOpenChange,
  onChange,
  onSubmit,
}: FounderFormModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit Founder" : "Add Founder"}
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <Input
            required
            disabled={isEditing}
            placeholder="Founder Code (FND-060)"
            value={form.founder_code}
            onChange={(e) => onChange({ ...form, founder_code: e.target.value })}
          />
          <Select
            required
            disabled={isEditing}
            value={form.startup_id}
            onChange={(e) => onChange({ ...form, startup_id: e.target.value })}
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
            value={form.name}
            onChange={(e) => onChange({ ...form, name: e.target.value })}
          />
          <Input
            required
            placeholder="Designation (Co-founder & CTO)"
            value={form.designation}
            onChange={(e) => onChange({ ...form, designation: e.target.value })}
          />
        </div>
        <Input
          placeholder="LinkedIn URL"
          value={form.linkedin_url}
          onChange={(e) => onChange({ ...form, linkedin_url: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            placeholder="Public Email (only if verified public)"
            value={form.public_email}
            onChange={(e) => onChange({ ...form, public_email: e.target.value })}
          />
          <Select
            value={form.email_verification_status}
            onChange={(e) => onChange({ ...form, email_verification_status: e.target.value })}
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
          value={form.email_source}
          onChange={(e) => onChange({ ...form, email_source: e.target.value })}
        />
        <Input
          placeholder="Skills & interests (comma-separated)"
          value={form.skills_interests}
          onChange={(e) => onChange({ ...form, skills_interests: e.target.value })}
        />
        <Textarea
          placeholder="Publicly documented founder background"
          value={form.background}
          onChange={(e) => onChange({ ...form, background: e.target.value })}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            Save Founder
          </Button>
        </div>
      </form>
    </Modal>
  );
}
