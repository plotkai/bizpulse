import React, { useState } from 'react';
import {
  Rocket,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  TrendingUp,
  ArrowRight,
  Sliders,
} from 'lucide-react';
import {
  CurrencyConfig,
  FinancialEvaluation,
  ScaleConfig,
} from '../types/model';
import { formatCurrency } from '../utils/format';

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
          wrap: 'border-emerald-200 bg-emerald-50/70',
          badge: 'bg-emerald-600 text-white',
          icon: CheckCircle2,
          iconColor: 'text-emerald-600',
        }
      : s.readinessTier === 'cautious'
      ? {
          wrap: 'border-amber-200 bg-amber-50/70',
          badge: 'bg-amber-500 text-white',
          icon: AlertTriangle,
          iconColor: 'text-amber-600',
        }
      : {
          wrap: 'border-rose-200 bg-rose-50/70',
          badge: 'bg-rose-600 text-white',
          icon: XCircle,
          iconColor: 'text-rose-600',
        };

  const TierIcon = tierStyle.icon;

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
      className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100 bg-indigo-50/60 px-4 py-3.5 sm:px-6 sm:py-4">
        <div>
          <div className="flex items-center gap-2">
            <Rocket className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              7. Scale & Profit Reinvestment Engine
            </h2>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tierStyle.badge}`}>
              {s.readinessTier === 'ready'
                ? 'Ready to Reinvest'
                : s.readinessTier === 'cautious'
                ? 'Build Safety Buffer'
                : 'Not Profitable to Scale'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Evaluates whether post-debt profit is large enough to safely reinvest into growth, and simulates compounding scale over {scaleConfig.projectionMonths} months.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Monthly Reinvest Budget
            </div>
            <div className="mono-num text-base font-extrabold text-indigo-700">
              {formatCurrency(s.monthlyReinvestableBudget, currency)} / mo
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-4 sm:space-y-6 sm:p-6">
        {/* Readiness Explanation Card */}
        <div className={`rounded-2xl border p-4 sm:p-5 ${tierStyle.wrap}`}>
          <div className="flex items-start gap-3">
            <TierIcon className={`mt-0.5 h-5 w-5 shrink-0 ${tierStyle.iconColor}`} />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-slate-900">
                {s.readinessHeadline}
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                {s.readinessExplanation.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              {/* Step-by-step Reinvestment Loop */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
                <div className="rounded-xl bg-white/80 p-3 shadow-2xs">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">
                    1. Post-Debt Cash Surplus
                  </div>
                  <div className="mono-num mt-0.5 text-sm font-bold text-slate-900">
                    {formatCurrency(s.monthlySurplusAfterDebt, currency)}/mo
                  </div>
                </div>
                <div className="rounded-xl bg-white/80 p-3 shadow-2xs">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">
                    2. Safety Reserve ({scaleConfig.minCashReserveMonths} mo)
                  </div>
                  <div className="mono-num mt-0.5 text-sm font-bold text-slate-900">
                    {formatCurrency(s.requiredSafetyReserve, currency)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Current: {formatCurrency(s.currentInitialReserve, currency)}
                  </div>
                </div>
                <div className="rounded-xl bg-white/80 p-3 shadow-2xs">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">
                    3. Growth Ads Reinvestment
                  </div>
                  <div className="mono-num mt-0.5 text-sm font-bold text-indigo-700">
                    {formatCurrency(s.growthAdsBudget, currency)}/mo
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Product/Ops: {formatCurrency(s.productOpsBudget, currency)}
                  </div>
                </div>
                <div className="rounded-xl bg-white/80 p-3 shadow-2xs">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">
                    4. New Compounding Output
                  </div>
                  <div className="mono-num mt-0.5 text-sm font-bold text-emerald-700">
                    +{s.incrementalCustomersPerMonth.toFixed(0)} cust/mo
                  </div>
                  <div className="text-[10px] text-slate-500">
                    +{formatCurrency(s.incrementalMonthlyRevenuePerCycle, currency)}/mo rev
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Policy Controls + Projection Chart */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 lg:col-span-4">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Sliders className="h-3.5 w-3.5 text-indigo-600" />
              Reinvestment Policy Controls
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Safety Cash Reserve Target</span>
                <span className="mono-num font-bold">{scaleConfig.minCashReserveMonths} months</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={scaleConfig.minCashReserveMonths}
                onChange={(e) => updateField('minCashReserveMonths', Number(e.target.value))}
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>% of Surplus Reinvested</span>
                <span className="mono-num font-bold">{scaleConfig.reinvestPercentOfSurplus}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={scaleConfig.reinvestPercentOfSurplus}
                onChange={(e) => updateField('reinvestPercentOfSurplus', Number(e.target.value))}
                className="mt-1 w-full accent-indigo-600"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600">
                  Ads / Growth %
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={scaleConfig.allocationGrowthAdsPct}
                  onChange={(e) =>
                    updateField('allocationGrowthAdsPct', Number(e.target.value) || 0)
                  }
                  className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600">
                  Product / Ops %
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={scaleConfig.allocationProductOpsPct}
                  onChange={(e) =>
                    updateField('allocationProductOpsPct', Number(e.target.value) || 0)
                  }
                  className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600">
                  Debt Prepay %
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={scaleConfig.allocationDebtPrepayPct}
                  onChange={(e) =>
                    updateField('allocationDebtPrepayPct', Number(e.target.value) || 0)
                  }
                  className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600">
                  CAC Inflation / Scale (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={scaleConfig.cacInflationPct}
                  onChange={(e) =>
                    updateField('cacInflationPct', Number(e.target.value) || 0)
                  }
                  className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600">
                  Horizon (Months)
                </label>
                <select
                  value={scaleConfig.projectionMonths}
                  onChange={(e) =>
                    updateField('projectionMonths', Number(e.target.value))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                >
                  <option value={12}>12 Months</option>
                  <option value={24}>24 Months</option>
                  <option value={36}>36 Months</option>
                </select>
              </div>
            </div>
          </div>

          {/* Chart & Summary */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <TrendingUp className="h-4 w-4 text-indigo-600" />
                  {scaleConfig.projectionMonths}-Month Compounding Trajectory
                </h4>
                <p className="text-xs text-slate-500">
                  Comparing Flat Baseline vs. Profit-Reinvested Revenue & Net Profit
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-indigo-700">
                  <span className="h-2 w-2 rounded-full bg-indigo-600" /> Reinvested Revenue
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" /> Reinvested Net Profit
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-slate-400" /> Flat Baseline Rev
                </span>
              </div>
            </div>

            <div className="mt-3 w-full">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-48 w-full sm:h-60"
              >
                {/* Horizontal gridlines */}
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

                {/* Baseline Revenue */}
                <path
                  d={pathFor((p) => p.baselineRevenue)}
                  fill="none"
                  stroke="#94a3b8"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                />

                {/* Scaled Revenue */}
                <path
                  d={pathFor((p) => p.scaledRevenue)}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2.8"
                />

                {/* Scaled Net Profit */}
                <path
                  d={pathFor((p) => p.scaledNetProfit)}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                />

                {/* Month Axis Labels */}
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

            <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-slate-500">
                  Month {scaleConfig.projectionMonths} Revenue
                </div>
                <div className="mono-num flex items-center gap-1.5 text-sm font-bold text-indigo-700">
                  {formatCurrency(evaluation.netRevenueMonthly, currency, true)}
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  {formatCurrency(s.projectedMonthEndRevenue, currency, true)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-slate-500">
                  Month {scaleConfig.projectionMonths} Net Profit
                </div>
                <div className="mono-num flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                  {formatCurrency(evaluation.netProfitMonthly, currency, true)}
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  {formatCurrency(s.projectedMonthEndNetProfit, currency, true)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-slate-500">
                  Cumulative Profit Lift
                </div>
                <div className="mono-num text-sm font-bold text-slate-900">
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
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            {showTable
              ? 'Hide Month-by-Month Reinvestment Schedule ▲'
              : 'Show Month-by-Month Reinvestment Schedule ▼'}
          </button>

          {showTable && (
            <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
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
                <tbody className="divide-y divide-slate-100">
                  {timeline.map((row) => (
                    <tr key={row.month} className="hover:bg-slate-50">
                      <td className="mono-num px-3 py-2 font-semibold">M{row.month}</td>
                      <td className="mono-num px-3 py-2 text-right">
                        {Math.round(row.activeCustomers)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right font-semibold text-indigo-700">
                        {formatCurrency(row.scaledRevenue, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right">
                        {formatCurrency(row.scaledEbitda, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right font-semibold text-emerald-700">
                        {formatCurrency(row.scaledNetProfit, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right text-slate-700">
                        {formatCurrency(row.reinvestedCapital, currency)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right">
                        +{row.newPaidCustomersFromReinvest.toFixed(1)}
                      </td>
                      <td className="mono-num px-3 py-2 text-right">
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
