import { Select } from "@/components/ui/input";

export interface FilterOption {
  label: string;
  value: string | number;
}

export function FilterDropdown({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: {
  value: string | number;
  onChange: (value: string) => void;
  options: FilterOption[];
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <Select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
    >
      {options.map((opt) => (
        <option key={String(opt.value)} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </Select>
  );
}

