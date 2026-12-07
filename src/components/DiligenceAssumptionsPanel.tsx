import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { BusinessArchetype, DiligenceAssumptions } from '../types/model';
import { HelpTooltip } from './HelpTooltip';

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
  const [expanded, setExpanded] = useState(false);

  const num = (v: string, fallback = 0) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : fallback;
  };

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-700/80 dark:bg-slate-800/40">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer select-none"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Launch Ramp, Cash Delays & Capacity (Optional)
          </span>
          <HelpTooltip
            title="Real-World Cash Timing & Bank Check"
            body="Most new businesses start slower in Month 1, wait days to receive customer payments, or have a max capacity limit. Adjust these to test if you have enough cash to survive early months."
            tip="Already prefilled with realistic defaults for your business type."
            align="left"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            Ramp: {assumptions.rampUpMonths} mo · Cash wait: {cashConversionCycleDays}d
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
            {expanded ? (
              <>
                Hide <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Customize <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </span>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-slate-200 p-3.5 dark:border-slate-700/80">
          <p className="mb-3 text-[11px] text-slate-600 dark:text-slate-400">
            Used in the 36-month Bank & Investor Report to detect early cash shortages and compare returns against your hurdle rate.
          </p>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-3">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Business Type (Benchmark)</span>
                <HelpTooltip
                  title="Business Type Benchmark"
                  body="Calibrates the Health Score to your industry. For example, Food/Retail thrives on 35% margins with fast volume, while SaaS typically needs 70%+ margins."
                  align="left"
                />
              </label>
              <select
                value={assumptions.archetype}
                onChange={(e) =>
                  onChange({ archetype: e.target.value as BusinessArchetype })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {ARCHETYPES.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Ramp-Up (Mo)</span>
                <HelpTooltip
                  title="Startup Ramp-Up Time"
                  body="How many months it takes after opening to reach 100% of your normal sales volume. 0 means full sales from Day 1."
                  tip="Typical: 3–6 months for new stores, studios, or agencies."
                  align="left"
                />
              </label>
              <input
                type="number"
                min="0"
                max="24"
                value={assumptions.rampUpMonths}
                onChange={(e) =>
                  onChange({ rampUpMonths: Math.max(0, num(e.target.value)) })
                }
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Month-1 Sales %</span>
                <HelpTooltip
                  title="Month 1 Starting Demand"
                  body="What % of your normal sales target you expect in your very first month (while rent and salaries are already 100%)."
                  tip="Example: 50% means half your normal bookings in Month 1."
                />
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
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Max Capacity</span>
                <HelpTooltip
                  title="Monthly Physical Capacity Ceiling"
                  body="Maximum units you can deliver per month without buying more rooms/machines/staff. Leave 0 if unlimited."
                  tip="Example: 3 Airbnb apartments × 30 nights = 90 max nights/mo."
                  align="right"
                />
              </label>
              <input
                type="number"
                min="0"
                value={assumptions.maxMonthlyCapacityUnits}
                onChange={(e) =>
                  onChange({ maxMonthlyCapacityUnits: Math.max(0, num(e.target.value)) })
                }
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Client Pay Wait (AR)</span>
                <HelpTooltip
                  title="Receivables Delay (AR Days)"
                  body="Average days after a sale before cash hits your bank account."
                  tip="UPI/Cash walk-in = 0–2 days | Swiggy/Airbnb = 5–7 days | B2B invoices = 30–45 days."
                  align="left"
                />
              </label>
              <input
                type="number"
                min="0"
                max="180"
                value={assumptions.arDays}
                onChange={(e) => onChange({ arDays: Math.max(0, num(e.target.value)) })}
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Stock Held (Days)</span>
                <HelpTooltip
                  title="Inventory Holding Days"
                  body="How many days of raw materials or products sit in storage before being sold (ties up cash upfront)."
                  tip="Services/SaaS = 0 days | Cloud Kitchen = 5–7 days | D2C Retail = 20–45 days."
                />
              </label>
              <input
                type="number"
                min="0"
                max="180"
                value={assumptions.inventoryDays}
                onChange={(e) =>
                  onChange({ inventoryDays: Math.max(0, num(e.target.value)) })
                }
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Vendor Credit (AP)</span>
                <HelpTooltip
                  title="Accounts Payable Credit Days"
                  body="Extra days suppliers give you before you have to pay their bills (helps keep cash in your bank longer)."
                  tip="Usually 7–30 days if vendors give credit, or 0 if paid upfront."
                  align="right"
                />
              </label>
              <input
                type="number"
                min="0"
                max="180"
                value={assumptions.apDays}
                onChange={(e) => onChange({ apDays: Math.max(0, num(e.target.value)) })}
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Orders / Cust / Mo</span>
                <HelpTooltip
                  title="Repeat Orders per Customer / Month"
                  body="How many orders/bookings one active customer places per month. Used to compute true Customer Lifetime Value (LTV)."
                  tip="Subscription/Rent = 1.0 | Food Delivery = 2.0–3.0."
                  align="left"
                />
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
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Target Return %/yr</span>
                <HelpTooltip
                  title="Hurdle Rate / Cost of Capital"
                  body="Minimum annual % return you expect (vs putting your money in safer FDs or index funds). Used to calculate 36-Month NPV."
                  tip="Typical Indian business benchmark: 12%–15% per year."
                />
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
                className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
