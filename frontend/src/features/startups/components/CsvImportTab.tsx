import { FileSpreadsheet, Upload } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface CsvImportTabProps {
  isPending: boolean;
  csvResult: string | null;
  csvErrors: string[];
  onImport: (file: File, kind: "startups" | "founders") => void;
}

export function CsvImportTab({
  isPending,
  csvResult,
  csvErrors,
  onImport,
}: CsvImportTabProps) {
  return (
    <div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Import Startups CSV</CardTitle>
            <CardDescription>
              Required columns: startup_code, name, industry, description, source_url
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Upload className="h-5 w-5" />
              </div>
              <span className="mt-3 text-sm font-semibold text-slate-800">
                {isPending ? "Importing CSV..." : "Upload Startups .csv"}
              </span>
              <span className="mt-1 text-xs text-slate-500">UTF-8 encoded CSV file</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                disabled={isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onImport(file, "startups");
                }}
              />
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Import Founders CSV</CardTitle>
            <CardDescription>
              Required columns: founder_code, startup_code, name, designation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <span className="mt-3 text-sm font-semibold text-slate-800">
                {isPending ? "Importing CSV..." : "Upload Founders .csv"}
              </span>
              <span className="mt-1 text-xs text-slate-500">UTF-8 encoded CSV file</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                disabled={isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onImport(file, "founders");
                }}
              />
            </label>
          </CardContent>
        </Card>
      </div>

      {csvResult && (
        <Card className="mt-4 border-emerald-200 bg-emerald-50">
          <CardContent className="p-4 text-sm text-emerald-900">
            <div className="font-semibold">{csvResult}</div>
            {csvErrors.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-xs text-rose-700">
                {csvErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
