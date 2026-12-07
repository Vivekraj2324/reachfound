import { Link } from "react-router-dom";
import { Building2, Pencil, Trash2 } from "lucide-react";
import type { Founder } from "@/types";
import { AvatarInitials } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/EmptyState";

interface FoundersDirectoryTableProps {
  founders: Founder[];
  loading: boolean;
  onEdit: (founder: Founder) => void;
  onDelete: (id: number) => void;
}

export function FoundersDirectoryTable({
  founders,
  loading,
  onEdit,
  onDelete,
}: FoundersDirectoryTableProps) {
  if (loading) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }

  if (founders.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="No founders found"
        description="Adjust your search or add a founder profile."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3.5">Founder</th>
            <th className="px-4 py-3.5">Company</th>
            <th className="px-4 py-3.5">Record Status</th>
            <th className="px-4 py-3.5">Contact Status</th>
            <th className="px-4 py-3.5">Public Email</th>
            <th className="px-4 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {founders.map((f) => (
            <tr key={f.id} className="transition-colors hover:bg-slate-50/70">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <AvatarInitials name={f.name} size="sm" />
                  <div>
                    <Link
                      to={`/app/founders/${f.id}`}
                      className="font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {f.name}
                    </Link>
                    <div className="text-xs text-slate-500">{f.designation}</div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="font-medium text-slate-800">{f.startup_name}</div>
                <div className="text-xs text-slate-500">{f.startup_industry}</div>
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={f.verification_status} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={f.email_verification_status} />
              </td>
              <td className="px-4 py-3 text-xs text-slate-600">
                {f.public_email || "Not publicly listed"}
              </td>
              <td className="px-4 py-3 text-right">
                <div className="inline-flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onEdit(f)}
                    aria-label={`Edit ${f.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onDelete(f.id)}
                    aria-label={`Delete ${f.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
