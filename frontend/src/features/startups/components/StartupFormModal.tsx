import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";

export interface StartupFormState {
  startup_code: string;
  name: string;
  website: string;
  industry: string;
  headquarters: string;
  founded_year: string;
  description: string;
  technologies: string;
  stage: string;
  careers_url: string;
  source_url: string;
}

interface StartupFormModalProps {
  open: boolean;
  isEditing: boolean;
  isPending: boolean;
  industries: string[];
  form: StartupFormState;
  onOpenChange: (open: boolean) => void;
  onChange: (form: StartupFormState) => void;
  onSubmit: () => void;
}

export function StartupFormModal({
  open,
  isEditing,
  isPending,
  industries,
  form,
  onOpenChange,
  onChange,
  onSubmit,
}: StartupFormModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit Startup" : "Add Indian Startup"}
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
            placeholder="Startup Code (ST-AI-010)"
            value={form.startup_code}
            onChange={(e) => onChange({ ...form, startup_code: e.target.value })}
          />
          <Input
            required
            placeholder="Startup Name"
            value={form.name}
            onChange={(e) => onChange({ ...form, name: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select
            value={form.industry}
            onChange={(e) => onChange({ ...form, industry: e.target.value })}
          >
            {industries
              .filter((i) => i !== "All")
              .map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
          </Select>
          <Input
            placeholder="Headquarters (Bengaluru, India)"
            value={form.headquarters}
            onChange={(e) => onChange({ ...form, headquarters: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            placeholder="Website (https://...)"
            value={form.website}
            onChange={(e) => onChange({ ...form, website: e.target.value })}
          />
          <Input
            required
            placeholder="Source URL (https://...)"
            value={form.source_url}
            onChange={(e) => onChange({ ...form, source_url: e.target.value })}
          />
        </div>
        <Input
          placeholder="Technologies (comma-separated: Python, React)"
          value={form.technologies}
          onChange={(e) => onChange({ ...form, technologies: e.target.value })}
        />
        <Textarea
          required
          placeholder="Factual company description"
          value={form.description}
          onChange={(e) => onChange({ ...form, description: e.target.value })}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            Save Startup
          </Button>
        </div>
      </form>
    </Modal>
  );
}
