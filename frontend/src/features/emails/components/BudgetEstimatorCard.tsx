import { Calculator } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CostCalcResult } from "@/types";

interface BudgetEstimatorCardProps {
  foundersCount: number;
  discoveryCost: number;
  verificationCost: number;
  isPending: boolean;
  result?: CostCalcResult;
  onFoundersCountChange: (value: number) => void;
  onDiscoveryCostChange: (value: number) => void;
  onVerificationCostChange: (value: number) => void;
  onCalculate: () => void;
}

export function BudgetEstimatorCard({
  foundersCount,
  discoveryCost,
  verificationCost,
  isPending,
  result,
  onFoundersCountChange,
  onDiscoveryCostChange,
  onVerificationCostChange,
  onCalculate,
}: BudgetEstimatorCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Contact Research Budget Estimator</CardTitle>
        <CardDescription>
          Estimate total cost and standardized cost per 1,000 founders.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Founders Count</label>
            <Input
              type="number"
              min={1}
              value={foundersCount}
              onChange={(e) => onFoundersCountChange(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Discovery / Contact ($)</label>
            <Input
              type="number"
              step="0.001"
              min={0}
              value={discoveryCost}
              onChange={(e) => onDiscoveryCostChange(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Verification / Contact ($)</label>
            <Input
              type="number"
              step="0.001"
              min={0}
              value={verificationCost}
              onChange={(e) => onVerificationCostChange(Number(e.target.value))}
            />
          </div>
        </div>
        <Button variant="outline" onClick={onCalculate} disabled={isPending}>
          <Calculator className="h-4 w-4" /> Calculate Estimate
        </Button>

        {result && (
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Cost per 1,000 Founders</div>
              <div className="mt-0.5 text-2xl font-bold text-indigo-700 tabular-nums">
                ${result.cost_per_1000_founders.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">
                Total ({result.founders_count} founders)
              </div>
              <div className="mt-0.5 text-2xl font-bold text-slate-900 tabular-nums">
                ${result.total_cost.toFixed(2)}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

