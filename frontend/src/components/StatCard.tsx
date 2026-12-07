import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  loading = false,
  accentClass = "text-indigo-600 bg-indigo-50 border-indigo-100",
}: {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  loading?: boolean;
  accentClass?: string;
}) {
  return (
    <Card className="rounded-xl border-slate-200/90 transition-colors hover:border-slate-300/80">
      <CardContent className="flex items-center justify-between p-5">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {value}
            </p>
          )}
          {subtitle && (
            <p className="mt-1 truncate text-xs text-slate-500 tabular-nums">
              {subtitle}
            </p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accentClass}`}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>
      </CardContent>
    </Card>
  );
}

