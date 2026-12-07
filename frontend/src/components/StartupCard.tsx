import { Building2, ExternalLink, Globe, MapPin, Pencil, Trash2 } from "lucide-react";
import type { Startup } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AvatarInitials } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/StatusBadge";

export function StartupCard({
  startup,
  founderNames = [],
  onEdit,
  onDelete,
}: {
  startup: Startup;
  founderNames?: string[];
  onEdit: (startup: Startup) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <Card className="transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
      <CardContent className="space-y-3.5 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <AvatarInitials name={startup.name} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">
                  {startup.name}
                </h3>
                <Badge variant="blue">{startup.industry}</Badge>
                <StatusBadge status={startup.verification_status} />
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  {startup.headquarters || "India"}
                </span>
                {startup.founded_year && <span>· Founded {startup.founded_year}</span>}
                {startup.stage && <span>· {startup.stage}</span>}
              </div>
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onEdit(startup)}
              title="Edit startup"
              aria-label={`Edit ${startup.name}`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => onDelete(startup.id)}
              title="Delete startup"
              aria-label={`Delete ${startup.name}`}
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-500" />
            </Button>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-600">
          {startup.description}
        </p>

        {founderNames.length > 0 && (
          <div className="text-xs text-slate-600">
            <span className="font-medium text-slate-500">Founders: </span>
            <span className="font-medium text-slate-800">
              {founderNames.join(", ")}
            </span>
          </div>
        )}

        {startup.technologies.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {startup.technologies.slice(0, 5).map((t) => (
              <Badge key={t} variant="slate">
                {t}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          <span className="text-slate-500">
            <Building2 className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
            {startup.founder_count} founder{startup.founder_count === 1 ? "" : "s"}
          </span>
          <div className="flex items-center gap-3">
            {startup.website && (
              <a
                href={startup.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-indigo-600"
              >
                <Globe className="h-3 w-3" /> Website
              </a>
            )}
            <a
              href={startup.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
            >
              Source <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

