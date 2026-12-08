import React, { useState } from 'react';
import { CalendarPlus, ChevronDown, ChevronUp, Landmark, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import {
  BusinessArchetype,
  DiligenceAssumptions,
  LoanTranche,
  ScheduledExpansionEvent,
  SeasonalityProfile,
} from '../types/model';
import { formatCurrency, uid } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface DiligenceAssumptionsPanelProps {
  assumptions: DiligenceAssumptions;
  cashConversionCycleDays: number;
  loanTranches?: LoanTranche[];
  scheduledEvents?: ScheduledExpansionEvent[];
  onChange: (next: Partial<DiligenceAssumptions>) => void;
  onChangeLoanTranches?: (next: LoanTranche[]) => void;
  onChangeScheduledEvents?: (next: ScheduledExpansionEvent[]) => void;
}

const ARCHETYPES: { value: BusinessArchetype; label: string }[] = [
  { value: 'retail_fb', label: 'D2C / Retail / Food & Cloud Kitchen' },
  { value: 'hospitality', label: 'Hospitality / Airbnb / Fitness Studio' },
  { value: 'services', label: 'Agency / Studio / Professional Services' },
  { value: 'saas', label: 'SaaS / Subscription Software' },
  { value: 'marketplace', label: 'Marketplace / Platform' },
  { value: 'general', label: 'General Operating Business' },
];

const SEASONALITY_OPTIONS: { value: SeasonalityProfile; label: string }[] = [
  { value: 'flat', label: 'Steady / Year-Round (100% every month)' },
  { value: 'retail_festive', label: 'Retail / F&B (Festive Q3 surge, monsoon dip)' },
  { value: 'hospitality_peak', label: 'Hospitality / Travel (Nov–Feb peak, May–Aug low)' },
  { value: 'agri_harvest', label: 'Agriculture / Farm (Rabi & Kharif harvest cycles)' },
];

const INR = { code: 'INR', symbol: '₹' };

export const DiligenceAssumptionsPanel: React.FC<DiligenceAssumptionsPanelProps> = ({
  assumptions,
  cashConversionCycleDays,
  loanTranches = [],
  scheduledEvents = [],
  onChange,
  onChangeLoanTranches,
  onChangeScheduledEvents,
}) => {
  const [expanded, setExpanded] = useState(false);

  const [trName, setTrName] = useState('');
  const [trPrincipal, setTrPrincipal] = useState('');
  const [trRate, setTrRate] = useState('11');
  const [trTenure, setTrTenure] = useState('36');

  const [evTitle, setEvTitle] = useState('');
  const [evMonth, setEvMonth] = useState('6');
  const [evCapex, setEvCapex] = useState('0');
  const [evRev, setEvRev] = useState('0');
  const [evOpex, setEvOpex] = useState('0');

  const num = (v: string, fallback = 0) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : fallback;
  };

  const addTranche = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangeLoanTranches || !trName.trim()) return;
    onChangeLoanTranches([
      ...loanTranches,
      {
        id: uid('loan'),
        name: trName.trim(),
        principal: Math.max(0, Number(trPrincipal) || 0),
        annualInterestRatePct: Math.max(0, Number(trRate) || 0),
        tenureMonths: Math.max(1, Math.round(Number(trTenure) || 12)),
      },
    ]);
    setTrName('');
    setTrPrincipal('');
  };

  const addScheduledEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangeScheduledEvents || !evTitle.trim()) return;
    onChangeScheduledEvents([
      ...scheduledEvents,
      {
        id: uid('evt'),
        month: Math.min(36, Math.max(1, Math.round(Number(evMonth) || 6))),
        title: evTitle.trim(),
        oneTimeCapex: Math.max(0, Number(evCapex) || 0),
        monthlyRevenueBoost: Number(evRev) || 0,
        monthlyOpexDelta: Number(evOpex) || 0,
        monthlyDirectCostDelta: 0,
      },
    ]);
    setEvTitle('');
    setEvCapex('0');
    setEvRev('0');
    setEvOpex('0');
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
            Launch Ramp, Cash Delays, Loans & Future Timeline (Optional)
          </span>
          <HelpTooltip
            title="Real-World Cash Timing, Loans & Expansions"
            body="Configure Month-1 sales ramp, seasonal dips, customer payment delays, separate additional loan tranches, and scheduled future hires or CapEx expansions."
            tip="Powers the 36-month Bank CMA & Cash Flow stress test."
            align="left"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            Ramp: {assumptions.rampUpMonths}m · Wait: {cashConversionCycleDays}d
            {loanTranches.length > 0 ? ` · +${loanTranches.length} loans` : ''}
            {scheduledEvents.length > 0 ? ` · ${scheduledEvents.length} events` : ''}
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
        <div className="space-y-4 border-t border-slate-200 p-3.5 dark:border-slate-700/80">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-2">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Business Type (Benchmark)</span>
                <HelpTooltip
                  title="Business Type Benchmark"
                  body="Calibrates the Health Score to your industry. Food/Retail thrives on 35% margins with high turns, while SaaS targets 70%+ margins."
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

            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Seasonality Curve</span>
                <HelpTooltip
                  title="Seasonal Demand Curve"
                  body="Models off-season slowdowns and festive/peak months across the 36-month cash schedule."
                  align="right"
                />
              </label>
              <select
                value={assumptions.seasonalityProfile ?? 'flat'}
                onChange={(e) =>
                  onChange({
                    seasonalityProfile: e.target.value as SeasonalityProfile,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {SEASONALITY_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                <span>Ramp-Up (Mo)</span>
                <HelpTooltip
                  title="Startup Ramp-Up Time"
                  body="Month in which sales reach 100% of steady-state demand (e.g. 3 months starting at 50% = 50% M1 → 75% M2 → 100% M3; 0 means 100% in M1)."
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
                  body="% of normal monthly volume achieved in Month 1 while rent & payroll are 100%."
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
                  body="Max units you can fulfill monthly (e.g. 90 room nights). 0 = unlimited."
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
                  body="Average days between billing and cash hitting your bank."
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
                  body="Days stock sits in inventory before being sold."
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
                  title="Accounts Payable Days"
                  body="Extra days suppliers grant before bills are due."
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
                  title="Repeat Orders / Customer / Mo"
                  body="Orders per active customer per month used for LTV."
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
                  body="Minimum annual return expected for 36-Month NPV calculation."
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

          {/* Additional Separate Loan Tranches */}
          {onChangeLoanTranches && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <Landmark className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Additional Separate Loan Tranches ({loanTranches.length})</span>
                <HelpTooltip
                  title="Extra Loans Beyond Your Main Loan"
                  body="Already have your main loan in the fields above? Add any extra separate loans here (for example: a short-term equipment loan or vehicle loan with its own interest rate and tenure). Its EMI adds automatically to total debt service."
                  tip="Leave empty if you only have 1 loan (or zero loans)."
                  align="left"
                />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Optional: Use only if you have a second loan with different rate or duration than your primary loan above.
              </p>

              {loanTranches.length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  {loanTranches.map((tr) => (
                    <div
                      key={tr.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800/70"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {tr.name} · {formatCurrency(tr.principal, INR)} @ {tr.annualInterestRatePct}%/yr for {tr.tenureMonths} mo
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLoanTranches(loanTranches.filter((x) => x.id !== tr.id))
                        }
                        className="shrink-0 p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete loan tranche"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={addTranche} className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-4">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Loan Name *</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Machinery Loan"
                    value={trName}
                    onChange={(e) => setTrName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Loan Amount (₹)</span>
                    <HelpTooltip
                      title="Extra Loan Principal"
                      body="Total amount borrowed under this separate loan (in ₹)."
                    />
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 500000"
                    value={trPrincipal}
                    onChange={(e) => setTrPrincipal(e.target.value)}
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Interest %/yr</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="11"
                    value={trRate}
                    onChange={(e) => setTrRate(e.target.value)}
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Tenure (Months)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="36"
                    value={trTenure}
                    onChange={(e) => setTrTenure(e.target.value)}
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-1">
                  <button
                    type="submit"
                    disabled={!trName.trim()}
                    className="inline-flex h-[30px] w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-45 cursor-pointer"
                    title="Add Extra Loan"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span className="sm:hidden">Add Loan</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Scheduled Future Hires / CapEx Expansions */}
          {onChangeScheduledEvents && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                <CalendarPlus className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Scheduled Future Hires & Expansion Events ({scheduledEvents.length})</span>
                <HelpTooltip
                  title="Plan Future Changes (Months 1–36)"
                  body="Model major events that happen AFTER launch — like hiring 2 staff in Month 8 or opening a new branch/equipment in Month 12. Only affects the 36-Month Forecast & Bank CMA schedule from that month onward."
                  tip="Enter 0 for any column that doesn't change (e.g. a pure hire has One-Time Setup Cost = 0 and +Monthly Revenue = 0)."
                  align="left"
                />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Optional timeline: Add future hires, new equipment, or expansions at a specific month (1–36) without changing Day-1 startup numbers.
              </p>

              {scheduledEvents.length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  {scheduledEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800/70"
                    >
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        Month {ev.month}: {ev.title} (Setup CapEx {formatCurrency(ev.oneTimeCapex, INR)} · +Sales {formatCurrency(ev.monthlyRevenueBoost, INR)}/mo · +Monthly Cost {formatCurrency(ev.monthlyOpexDelta, INR)}/mo)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeScheduledEvents(
                            scheduledEvents.filter((x) => x.id !== ev.id)
                          )
                        }
                        className="shrink-0 p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete scheduled event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={addScheduledEvent} className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-4">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Event Name *</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hire 2 Devs or Add Kitchen"
                    value={evTitle}
                    onChange={(e) => setEvTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>Start Month</span>
                    <HelpTooltip
                      title="Which Month Does This Start? (1–36)"
                      body="Pick Month 1 to 36 when this cost/revenue begins in the 3-year cash projection."
                    />
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="36"
                    placeholder="6"
                    value={evMonth}
                    onChange={(e) => setEvMonth(e.target.value)}
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>One-Time Setup ₹</span>
                    <HelpTooltip
                      title="One-Time Cash Outlay (CapEx)"
                      body="Any upfront equipment/buildout cost paid in that month (leave 0 if just hiring salaried staff)."
                    />
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={evCapex}
                    onChange={(e) => setEvCapex(e.target.value)}
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>+Sales/mo (₹)</span>
                    <HelpTooltip
                      title="Extra Monthly Revenue Added"
                      body="How much additional revenue per month this milestone unlocks starting that month (0 if none)."
                    />
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={evRev}
                    onChange={(e) => setEvRev(e.target.value)}
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                    <span>+Costs/mo (₹)</span>
                    <HelpTooltip
                      title="Extra Monthly Salaries or Bills"
                      body="New recurring monthly payroll, rent, or overhead added from that month onward."
                    />
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      placeholder="0"
                      value={evOpex}
                      onChange={(e) => setEvOpex(e.target.value)}
                      className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      disabled={!evTitle.trim()}
                      className="inline-flex h-[30px] shrink-0 items-center justify-center rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer"
                      title="Add Scheduled Event"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
