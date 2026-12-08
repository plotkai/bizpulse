import React, { useState } from 'react';
import {
  Rocket,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  ArrowRight,
  Sliders,
  ShieldCheck,
  PieChart,
} from 'lucide-react';
import {
  CurrencyConfig,
  FinancialEvaluation,
  ScaleConfig,
} from '../types/model';
import { formatCurrency } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface ScaleSectionProps {
  evaluation: FinancialEvaluation;
  scaleConfig: ScaleConfig;
  currency: CurrencyConfig;
  onUpdateScaleConfig: (next: ScaleConfig) => void;
}

export const ScaleSection: React.FC<ScaleSectionProps> = ({
  evaluation,
  scaleConfig,
  currency,
  onUpdateScaleConfig,
}) => {
  const [showTable, setShowTable] = useState(false);
  const s = evaluation.scaleEvaluation;
  const timeline = s.timeline;

  const updateField = <K extends keyof ScaleConfig>(
    key: K,
    val: ScaleConfig[K]
  ) => {
    onUpdateScaleConfig({
      ...scaleConfig,
      [key]: val,
    });
  };

  const tierStyle =
    s.readinessTier === 'ready'
      ? {
          wrap: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30',
          badge: 'bg-emerald-600 text-white',
          icon: CheckCircle2,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
        }
      : s.readinessTier === 'cautious'
      ? {
          wrap: 'border-amber-200 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30',
          badge: 'bg-amber-500 text-white',
          icon: AlertTriangle,
          iconColor: 'text-amber-600 dark:text-amber-400',
        }
      : {
          wrap: 'border-rose-200 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/30',
          badge: 'bg-rose-600 text-white',
          icon: XCircle,
          iconColor: 'text-rose-600 dark:text-rose-400',
        };

  const TierIcon = tierStyle.icon;

  // Safety reserve visual progress
  const reserveTarget = Math.max(1, s.requiredSafetyReserve);
  const reserveCoveragePct =
    s.requiredSafetyReserve <= 0
      ? 100
      : Math.max(0, Math.min(100, (s.currentInitialReserve / reserveTarget) * 100));

  // Split allocation percentages & normalization check
  const allocSum =
    scaleConfig.allocationGrowthAdsPct +
    scaleConfig.allocationProductOpsPct +
    scaleConfig.allocationDebtPrepayPct;
  const normBase = allocSum > 0 ? allocSum : 100;
  const adsSharePct = (scaleConfig.allocationGrowthAdsPct / normBase) * 100;
  const opsSharePct = (scaleConfig.allocationProductOpsPct / normBase) * 100;
  const debtSharePct = (scaleConfig.allocationDebtPrepayPct / normBase) * 100;

  // Build responsive SVG Chart
  const chartW = 720;
  const chartH = 250;
  const padL = 62;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const allYValues = timeline.flatMap((p) => [
    p.baselineRevenue,
    p.scaledRevenue,
    p.scaledNetProfit,
    p.baselineNetProfit,
    0,
  ]);
  const minY = Math.min(...allYValues);
  const maxY = Math.max(...allYValues, 100);
  const spanY = Math.max(1, maxY - minY);

  const toX = (idx: number) =>
    padL +
    (timeline.length > 1 ? (idx / (timeline.length - 1)) * plotW : plotW / 2);
  const toY = (val: number) => padT + ((maxY - val) / spanY) * plotH;

  const pathFor = (getter: (p: (typeof timeline)[number]) => number) =>
    timeline
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(getter(p)).toFixed(1)}`)
      .join(' ');

  return (
    <section
      id="sec_scale"
      className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100 bg-indigo-50/60 px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-indigo-950/30">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Rocket className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Scale &amp; Profit Reinvestment Planner
            </h2>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tierStyle.badge}`}>
              {s.readinessTier === 'ready'
                ? 'Ready to Scale'
                : s.readinessTier === 'cautious'
                ? 'Build Safety Buffer First'
                : 'Fix Profit Before Scaling'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Simple rule: keep enough emergency cash in the bank first, then put a slice of leftover profit back into ads &amp; capacity to grow faster over {scaleConfig.projectionMonths} months.
          </p>
        </div>

        <div className="text-right">
          <div className="flex items-center justify-end gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Monthly Reinvest Budget</span>
            <HelpTooltip
              title="Monthly Growth Budget"
              body="Cash automatically taken out of positive monthly surplus each month to acquire extra customers and pay down loans once your cash buffer is met."
            />
          </div>
          <div className="mono-num text-base font-extrabold text-indigo-700 dark:text-indigo-400">
            {formatCurrency(s.monthlyReinvestableBudget, currency)} / mo
          </div>
        </div>
      </div>

      <div className="space-y-6 p-4 sm:p-6">
        {/* STEP 1: Verdict + Safety Cash Reserve Gauge */}
        <div className={`rounded-2xl border p-4 sm:p-5 ${tierStyle.wrap}`}>
          <div className="flex items-start gap-3">
            <TierIcon className={`mt-0.5 h-5 w-5 shrink-0 ${tierStyle.iconColor}`} />
            <div className="flex-1 space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Step 1 · Scaling Readiness Check
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {s.readinessHeadline}
                </h3>
                <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {s.readinessExplanation.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Visual Cash Buffer Progress Bar */}
              <div className="rounded-xl border border-slate-200/80 bg-white/85 p-3 dark:border-slate-700 dark:bg-slate-900/80">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                    <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Emergency Safety Buffer ({scaleConfig.minCashReserveMonths} months of bills + EMI)
                  </span>
                  <span className="mono-num font-bold text-slate-900 dark:text-white">
                    {formatCurrency(Math.max(0, s.currentInitialReserve), currency)} /{' '}
                    {formatCurrency(s.requiredSafetyReserve, currency)} ({reserveCoveragePct.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className={`h-full rounded-full transition-all ${
                      reserveCoveragePct >= 100
                        ? 'bg-emerald-500'
                        : reserveCoveragePct >= 50
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${reserveCoveragePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* STEP 2: Clear 4-Step Connected Money Loop */}
        <div>
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <span>Step 2 · How Your Surplus Turns Into Growth Each Month</span>
            <HelpTooltip
              title="The Reinvestment Compounding Cycle"
              body="1) Earn leftover cash after loan EMIs → 2) Make sure emergency reserve is funded → 3) Deploy chosen % into ads, ops & debt payoff → 4) Gain extra customers next month."
              align="left"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <span>① Cash Left Over</span>
                <HelpTooltip
                  title="Free Cash After Debt"
                  body="Spendable monthly cash remaining after all expenses, taxes, and bank loan EMIs."
                />
              </div>
              <div className="mono-num mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                {formatCurrency(s.monthlySurplusAfterDebt, currency)}/mo
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Owner take-home cash pool
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <span>② Keep Safe vs Deploy</span>
                <HelpTooltip
                  title="Reinvestment Allocation"
                  body={`${scaleConfig.reinvestPercentOfSurplus}% of monthly surplus goes toward scaling; the rest stays as retained cash or owner profit.`}
                />
              </div>
              <div className="mono-num mt-1 text-base font-extrabold text-indigo-700 dark:text-indigo-400">
                {formatCurrency(s.monthlyReinvestableBudget, currency)}/mo
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {scaleConfig.reinvestPercentOfSurplus}% of surplus deployed
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <span>③ Split Across 3 Levers</span>
                <HelpTooltip
                  title="Where Reinvested Cash Goes"
                  body="Ads win new buyers, Product/Ops strengthens delivery capacity, and Debt Prepay trims loan interest faster."
                />
              </div>
              <div className="mono-num mt-1 text-xs font-bold text-slate-900 dark:text-white">
                Ads {formatCurrency(s.growthAdsBudget, currency, true)} · Ops{' '}
                {formatCurrency(s.productOpsBudget, currency, true)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Debt Prepay: {formatCurrency(s.debtPrepayBudget, currency, true)}/mo
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                <span>④ Monthly Lift Unlocked</span>
                <HelpTooltip
                  title="Extra Monthly Demand Added"
                  body="Estimated new customers and recurring monthly revenue unlocked by that ad reinvestment (adjusting for CAC inflation)."
                />
              </div>
              <div className="mono-num mt-1 text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                +{s.incrementalCustomersPerMonth.toFixed(1)} cust/mo
              </div>
              <div className="mt-0.5 text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                +{formatCurrency(s.incrementalMonthlyRevenuePerCycle, currency)}/mo extra sales
              </div>
            </div>
          </div>
        </div>

        {/* STEP 3 & 4: Controls + Compounding Trajectory */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <Sliders className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Step 3 · What-If Policy Controls
            </div>

            {/* Reserve & Rate */}
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/70">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1">
                    Safety Cash Reserve
                    <HelpTooltip
                      title="Months of Emergency Cash"
                      body="Require this many months of fixed expenses + EMIs sitting safely in cash before deploying surplus into growth."
                      align="left"
                    />
                  </span>
                  <span className="mono-num font-bold text-indigo-700 dark:text-indigo-400">
                    {scaleConfig.minCashReserveMonths} months
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={1}
                  value={scaleConfig.minCashReserveMonths}
                  onChange={(e) => updateField('minCashReserveMonths', Number(e.target.value))}
                  className="mt-1.5 w-full accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1">
                    % of Surplus Reinvested
                    <HelpTooltip
                      title="Reinvestment Percentage"
                      body="How aggressively to plow leftover monthly profit back into growth (remaining % is kept as cash/dividend)."
                      align="left"
                    />
                  </span>
                  <span className="mono-num font-bold text-indigo-700 dark:text-indigo-400">
                    {scaleConfig.reinvestPercentOfSurplus}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={scaleConfig.reinvestPercentOfSurplus}
                  onChange={(e) => updateField('reinvestPercentOfSurplus', Number(e.target.value))}
                  className="mt-1.5 w-full accent-indigo-600"
                />
              </div>
            </div>

            {/* 3-Way Allocation + Visual Stacked Bar */}
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/70">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1">
                  <PieChart className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  Budget Split (Target 100%)
                </span>
                <span
                  className={`mono-num text-[10px] font-bold ${
                    allocSum === 100 ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  Total: {allocSum}%
                </span>
              </div>

              <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="bg-indigo-600"
                  style={{ width: `${adsSharePct}%` }}
                  title={`Ads: ${adsSharePct.toFixed(0)}%`}
                />
                <div
                  className="bg-emerald-500"
                  style={{ width: `${opsSharePct}%` }}
                  title={`Ops: ${opsSharePct.toFixed(0)}%`}
                />
                <div
                  className="bg-amber-500"
                  style={{ width: `${debtSharePct}%` }}
                  title={`Debt Prepay: ${debtSharePct.toFixed(0)}%`}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                    Ads %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={scaleConfig.allocationGrowthAdsPct}
                    onChange={(e) =>
                      updateField('allocationGrowthAdsPct', Number(e.target.value) || 0)
                    }
                    className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Ops / Tech %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={scaleConfig.allocationProductOpsPct}
                    onChange={(e) =>
                      updateField('allocationProductOpsPct', Number(e.target.value) || 0)
                    }
                    className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    Debt Payoff %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={scaleConfig.allocationDebtPrepayPct}
                    onChange={(e) =>
                      updateField('allocationDebtPrepayPct', Number(e.target.value) || 0)
                    }
                    className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {allocSum !== 100 && (
                <button
                  type="button"
                  onClick={() => {
                    if (allocSum <= 0) {
                      onUpdateScaleConfig({
                        ...scaleConfig,
                        allocationGrowthAdsPct: 60,
                        allocationProductOpsPct: 25,
                        allocationDebtPrepayPct: 15,
                      });
                    } else {
                      const a = Math.round((scaleConfig.allocationGrowthAdsPct / allocSum) * 100);
                      const p = Math.round((scaleConfig.allocationProductOpsPct / allocSum) * 100);
                      const d = Math.max(0, 100 - a - p);
                      onUpdateScaleConfig({
                        ...scaleConfig,
                        allocationGrowthAdsPct: a,
                        allocationProductOpsPct: p,
                        allocationDebtPrepayPct: d,
                      });
                    }
                  }}
                  className="text-[10px] font-bold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
                >
                  Auto-balance split to 100%
                </button>
              )}
            </div>

            {/* Realistic Market Drag & Horizon */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                  <span>Ad Cost Rise (%)</span>
                  <HelpTooltip
                    title="CAC Inflation Under Scale"
                    body="As you spend more on ads, getting each extra buyer gets slightly pricier (e.g., +15%–20%). Keeps growth realistic instead of overly optimistic."
                    align="left"
                  />
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={scaleConfig.cacInflationPct}
                  onChange={(e) =>
                    updateField('cacInflationPct', Number(e.target.value) || 0)
                  }
                  className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                  Time Horizon
                </label>
                <select
                  value={scaleConfig.projectionMonths}
                  onChange={(e) =>
                    updateField('projectionMonths', Number(e.target.value))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value={12}>12 Months (1 Yr)</option>
                  <option value={24}>24 Months (2 Yrs)</option>
                  <option value={36}>36 Months (3 Yrs)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Step 4: Chart & Start->End Outcome */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Step 4 · {scaleConfig.projectionMonths}-Month Growth Graph
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Solid lines show growth WITH profit reinvestment vs. dashed gray if you stay flat.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> Scaled Revenue
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Scaled Net Profit
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Flat Baseline Rev
                </span>
              </div>
            </div>

            <div className="mt-3 w-full">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-48 w-full sm:h-60"
                role="img"
                aria-label="Scale and Reinvestment Projection Chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const val = minY + spanY * (1 - t);
                  const y = padT + plotH * t;
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-slate-800"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10"
                        fill="#64748b"
                      >
                        {formatCurrency(val, currency, true)}
                      </text>
                    </g>
                  );
                })}

                <path
                  d={pathFor((p) => p.baselineRevenue)}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />

                <path
                  d={pathFor((p) => p.scaledRevenue)}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2.8"
                />

                <path
                  d={pathFor((p) => p.scaledNetProfit)}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                />

                {timeline
                  .filter(
                    (_, i) =>
                      i === 0 ||
                      i === timeline.length - 1 ||
                      (i + 1) % Math.max(2, Math.floor(timeline.length / 6)) === 0
                  )
                  .map((p) => {
                    const idx = p.month - 1;
                    return (
                      <text
                        key={p.month}
                        x={toX(idx)}
                        y={chartH - 10}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#64748b"
                      >
                        M{p.month}
                      </text>
                    );
                  })}
              </svg>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-3 dark:border-slate-800">
              <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/70">
                <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                  Monthly Sales (Now → M{scaleConfig.projectionMonths})
                </div>
                <div className="mono-num flex items-center gap-1.5 text-sm font-bold text-indigo-700 dark:text-indigo-400">
                  {formatCurrency(evaluation.netRevenueMonthly, currency, true)}
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  {formatCurrency(s.projectedMonthEndRevenue, currency, true)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/70">
                <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                  Monthly Profit (Now → M{scaleConfig.projectionMonths})
                </div>
                <div className="mono-num flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(evaluation.netProfitMonthly, currency, true)}
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  {formatCurrency(s.projectedMonthEndNetProfit, currency, true)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/70">
                <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">
                  Total Extra Profit From Scaling
                </div>
                <div className="mono-num text-sm font-bold text-slate-900 dark:text-white">
                  +{formatCurrency(s.projectedCumulativeProfitGain, currency, true)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Toggle Month-by-Month Schedule */}
        <div>
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer"
          >
            {showTable
              ? 'Hide Month-by-Month Reinvestment Schedule ▲'
              : 'Show Month-by-Month Reinvestment Schedule ▼'}
          </button>

          {showTable && (
            <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Month</th>
                    <th className="px-3 py-2 text-right">Active Units</th>
                    <th className="px-3 py-2 text-right">Scaled Revenue</th>
                    <th className="px-3 py-2 text-right">Scaled EBITDA</th>
                    <th className="px-3 py-2 text-right">Scaled Net Profit</th>
                    <th className="px-3 py-2 text-right">Reinvested</th>
                    <th className="px-3 py-2 text-right">+New Cust</th>
                    <th className="px-3 py-2 text-right">Cash Reserve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {timeline.map((row) => (
                    <tr key={row.month} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="mono-num px-3 py-2 font-semibold dark:text-slate-200">
                        M{row.month}
                      </td>
                      <td className="mono-num px-3 py-2 text-right dark:text-slate-300">
                        {Math.round(row.activeCustomers)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right font-semibold text-indigo-700 dark:text-indigo-400">
                        {formatCurrency(row.scaledRevenue, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right dark:text-slate-300">
                        {formatCurrency(row.scaledEbitda, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(row.scaledNetProfit, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right text-slate-700 dark:text-slate-300">
                        {formatCurrency(row.reinvestedCapital, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right dark:text-slate-300">
                        +{row.newPaidCustomersFromReinvest.toFixed(1)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right dark:text-slate-200">
                        {formatCurrency(row.cumulativeCashReserve, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
