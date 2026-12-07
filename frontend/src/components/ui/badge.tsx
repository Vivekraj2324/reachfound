import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-tight transition-colors",
  {
    variants: {
      variant: {
        default: "bg-indigo-50 text-indigo-700 border border-indigo-200/70",
        blue: "bg-blue-50 text-blue-700 border border-blue-200/70",
        emerald: "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
        amber: "bg-amber-50 text-amber-800 border border-amber-200/70",
        rose: "bg-rose-50 text-rose-700 border border-rose-200/70",
        slate: "bg-slate-100/90 text-slate-700 border border-slate-200/80",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
