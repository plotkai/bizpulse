import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { BusinessArchetype, DiligenceAssumptions } from '../types/model';

interface DiligenceAssumptionsPanelProps {
  assumptions: DiligenceAssumptions;
  cashConversionCycleDays: number;
  onChange: (next: Partial<DiligenceAssumptions>) => void;
}

const ARCHETYPES: { value: BusinessArchetype; label: string }[] = [
  { value: 'retail_fb', label: 'D2C / Retail / Food & Cloud Kitchen' },
  { value: 'hospitality', label: 'Hospitality / Airbnb / Fitness Studio' },
  { value: 'services', label: 'Agency / Studio / Professional Services' },
  { value: 'saas', label: 'SaaS / Subscription Software' },
  { value: 'marketplace', label: 'Marketplace / Platform' },
  { value: 'general', label: 'General Operating Business' },
];

export const DiligenceAssumptionsPanel: React.FC<DiligenceAssumptionsPanelProps> = ({
  assumptions,
  cashConversionCycleDays,
  onChange,
}) => {
  const num = (v: string, fallback = 0) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : fallback;
  };

  return (
    <div className="mb-5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            Bank & Investor Diligence Drivers
          </h3>
        </div>
        <span className="rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          CCC: {cashConversionCycleDays} days · Ramp: {assumptions.rampUpMonths} mo
        </span>
      </div>

      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
        Powers 36-month startup ramp burn, receivable/inventory cash lockup, physical capacity caps, and NPV/IRR hurdle checks.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-3">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Business Archetype (Calibrates Margin Benchmarks)
          </label>
          <select
            value={assumptions.archetype}
            onChange={(e) =>
              onChange({ archetype: e.target.value as BusinessArchetype })
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {ARCHETYPES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Ramp-Up (Months)
          </label>
          <input
            type="number"
            min="0"
            max="24"
            value={assumptions.rampUpMonths}
            onChange={(e) =>
              onChange({ rampUpMonths: Math.max(0, num(e.target.value)) })
            }
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            M1 Start Volume (%)
          </label>
          <input
            type="number"
            min="10"
            max="100"
            value={assumptions.startingVolumePct}
            onChange={(e) =>
              onChange({
                startingVolumePct: Math.min(100, Math.max(10, num(e.target.value, 50))),
              })
            }
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Max Capacity (0=Unlim)
          </label>
          <input
            type="number"
            min="0"
            value={assumptions.maxMonthlyCapacityUnits}
            onChange={(e) =>
              onChange({ maxMonthlyCapacityUnits: Math.max(0, num(e.target.value)) })
            }
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Receivables (AR Days)
          </label>
          <input
            type="number"
            min="0"
            max="180"
            value={assumptions.arDays}
            onChange={(e) => onChange({ arDays: Math.max(0, num(e.target.value)) })}
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Inventory Holding (Days)
          </label>
          <input
            type="number"
            min="0"
            max="180"
            value={assumptions.inventoryDays}
            onChange={(e) =>
              onChange({ inventoryDays: Math.max(0, num(e.target.value)) })
            }
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Vendor Credit (AP Days)
          </label>
          <input
            type="number"
            min="0"
            max="180"
            value={assumptions.apDays}
            onChange={(e) => onChange({ apDays: Math.max(0, num(e.target.value)) })}
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Orders / Customer / Mo
          </label>
          <input
            type="number"
            min="0.1"
            step="0.1"
            value={assumptions.ordersPerCustomerPerMonth}
            onChange={(e) =>
              onChange({
                ordersPerCustomerPerMonth: Math.max(0.1, num(e.target.value, 1)),
              })
            }
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            Hurdle Rate (% / yr)
          </label>
          <input
            type="number"
            min="1"
            max="40"
            step="0.5"
            value={assumptions.discountRateAnnualPct}
            onChange={(e) =>
              onChange({
                discountRateAnnualPct: Math.max(1, num(e.target.value, 14)),
              })
            }
            className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
};
