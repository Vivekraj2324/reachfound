import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface MatchIndicatorProps {
  score: number;
  category?: string;
  size?: "sm" | "md" | "lg";
  showCategory?: boolean;
  className?: string;
}

export function MatchIndicator({
  score,
  category,
  size = "md",
  showCategory = true,
  className,
}: MatchIndicatorProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const px = size === "sm" ? 44 : size === "lg" ? 68 : 56;
  const strokeWidth = size === "sm" ? 4 : size === "lg" ? 5.5 : 4.5;
  const radius = (px - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75
      ? "#059669"
      : clamped >= 50
      ? "#4F46E5"
      : clamped >= 30
      ? "#2563EB"
      : "#64748B";

  const badgeVariant =
    clamped >= 75 ? "emerald" : clamped >= 50 ? "default" : "slate";

  return (
    <div className={cn("inline-flex flex-col items-center gap-1.5", className)}>
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: px, height: px }}
      >
        <svg width={px} height={px} className="-rotate-90">
          <circle
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <span
          className={cn(
            "absolute font-bold tracking-tight text-slate-900 tabular-nums",
            size === "sm" ? "text-xs" : size === "lg" ? "text-[15px]" : "text-sm"
          )}
        >
          {clamped}%
        </span>
      </div>
      {showCategory && category && (
        <Badge variant={badgeVariant}>{category}</Badge>
      )}
    </div>
  );
}

