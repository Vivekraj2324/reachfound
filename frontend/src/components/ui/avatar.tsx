import { cn } from "@/lib/utils";

const PALETTES = [
  "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  "bg-blue-50 text-blue-700 border-blue-200/80",
  "bg-sky-50 text-sky-700 border-sky-200/80",
  "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  "bg-violet-50 text-violet-700 border-violet-200/80",
  "bg-slate-100 text-slate-700 border-slate-200/80",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getPalette(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export function AvatarInitials({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-12 w-12 text-base"
      : "h-10 w-10 text-sm";

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl border font-semibold tracking-tight",
        sizeClass,
        getPalette(name),
        className
      )}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}

