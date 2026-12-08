import React from 'react';
import {
  Layers,
  ArrowRight,
  Gauge,
  Landmark,
  Repeat,
  BarChart3,
  Flame,
  Info,
} from 'lucide-react';
import { CurrencyConfig, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface PnlWaterfallViewProps {
  evaluation: FinancialEvaluation;
  currency: CurrencyConfig;
}

interface WaterfallBarItem {
  label: string;
  shortLabel: string;
  start: number;
  end: number;
  amount: number;
  kind: 'revenue' | 'cost' | 'subtotal' | 'final';
}

export const PnlWaterfallView: React.FC<PnlWaterfallViewProps> = ({
  evaluation: e,
  currency,
}) => {
  const maxBase = Math.max(1, e.totalGrossRevenueMonthly, e.netRevenueMonthly);

  // Build visual Waterfall Bridge from Net Sales down to Final Net Profit
  const netRev = e.netRevenueMonthly;
  const afterCogs = netRev - e.totalCogsMonthly; // Gross Profit
  const afterMkt = afterCogs - e.totalMarketingMonthly;
  const afterOpex = afterMkt - e.totalOpexMonthly; // EBITDA
  const nonOpCharges = e.depreciationMonthly + e.monthlyLoanInterestAvg + e.taxMonthly;
  const finalProfit = afterOpex - nonOpCharges; // Net Profit

  const bridgeBars: WaterfallBarItem[] = [
    { label: 'Net Sales', shortLabel: 'Net Sales', start: 0, end: netRev, amount: netRev, kind: 'revenue' },
    { label: 'Direct Costs', shortLabel: '-COGS', start: netRev, end: afterCogs, amount: -e.totalCogsMonthly, kind: 'cost' },
    { label: 'Gross Profit', shortLabel: '=Gross', start: 0, end: afterCogs, amount: afterCogs, kind: 'subtotal' },
    { label: 'Marketing & Ads', shortLabel: '-Ads', start: afterCogs, end: afterMkt, amount: -e.totalMarketingMonthly, kind: 'cost' },
    { label: 'Office & Staff', shortLabel: '-OpEx', start: afterMkt, end: afterOpex, amount: -e.totalOpexMonthly, kind: 'cost' },
    { label: 'EBITDA', shortLabel: '=EBITDA', start: 0, end: afterOpex, amount: afterOpex, kind: 'subtotal' },
    { label: 'D&A + Loan Int + Tax', shortLabel: '-D&A/Tax', start: afterOpex, end: finalProfit, amount: -nonOpCharges, kind: 'cost' },
    { label: 'Net Profit', shortLabel: '=Net Profit', start: 0, end: finalProfit, amount: finalProfit, kind: 'final' },
  ];

  // SVG Waterfall Geometry
  const svgW = 760;
  const svgH = 250;
  const padL = 56;
  const padR = 16;
  const padT = 26;
  const padB = 42;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const allPoints = bridgeBars.flatMap((b) => [b.start, b.end, 0]);
  const rawMin = Math.min(...allPoints, 0);
  const rawMax = Math.max(...allPoints, 100);
  const span = Math.max(1, rawMax - rawMin);
  const toY = (v: number) => padT + ((rawMax - v) / span) * plotH;
  const zeroY = toY(0);
  const slotW = plotW / bridgeBars.length;
  const barW = Math.min(54, slotW * 0.62);

  // LTV vs CAC bar ratio for beginner visual clarity
  const ltvVsCacMax = Math.max(1, e.ltv, e.blendedCac);
  const breakEvenUnits = e.breakEvenUnitsMonthly ?? 0;
  const breakEvenMax = Math.max(1, e.monthlyUnits, breakEvenUnits, e.cashBreakEvenUnitsMonthly ?? 0);

  return (
    <div className="space-y-5">
      {/* 1. Beginner-Friendly Waterfall Bridge Visualization */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Where Your Monthly Sales Go (P&amp;L Waterfall Chart)
              </h2>
              <HelpTooltip
                title="How to Read This Waterfall Chart"
                body="Start on the left with total Net Sales (money coming in). Each red drop subtracts one layer of business costs. Green bars show what remains at each milestone — ending on the right with Final Net Profit."
                align="left"
              />
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Follow every rupee from monthly Net Sales down through Direct Costs, Marketing, Staff/Bills, and Loan/Taxes to Final Net Profit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300">
              <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" /> Sales In
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-400" /> Costs Deducted
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> Profit Kept
            </span>
          </div>
        </div>

        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-52 w-full min-w-[540px] sm:h-64"
            role="img"
            aria-label="Monthly Profit and Loss Waterfall Chart"
          >
            {/* Horizontal reference lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const val = rawMin + span * (1 - t);
              const y = padT + plotH * t;
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                  >
                    {formatCurrency(val, currency, true)}
                  </text>
                </g>
              );
            })}

            {/* Baseline zero axis */}
            <line
              x1={padL}
              x2={svgW - padR}
              y1={zeroY}
              y2={zeroY}
              stroke="#94a3b8"
              strokeDasharray="4 3"
              strokeWidth="1"
            />

            {bridgeBars.map((b, i) => {
              const xCenter = padL + slotW * i + slotW / 2;
              const x = xCenter - barW / 2;
              const yTop = toY(Math.max(b.start, b.end));
              const yBot = toY(Math.min(b.start, b.end));
              const h = Math.max(3, yBot - yTop);

              const fill =
                b.kind === 'revenue'
                  ? '#4f46e5'
                  : b.kind === 'cost'
                  ? '#fb7185'
                  : b.amount >= 0
                  ? b.kind === 'final'
                    ? '#059669'
                    : '#10b981'
                  : '#e11d48';

              const nextBar = bridgeBars[i + 1];
              const connectorY = toY(b.end);

              return (
                <g key={b.label}>
                  <rect
                    x={x}
                    y={yTop}
                    width={barW}
                    height={h}
                    rx="5"
                    fill={fill}
                    opacity={b.kind === 'subtotal' ? 0.88 : 1}
                  />
                  {/* Connector line to next bar */}
                  {nextBar && (
                    <line
                      x1={x + barW}
                      x2={padL + slotW * (i + 1) + slotW / 2 - barW / 2}
                      y1={connectorY}
                      y2={connectorY}
                      stroke="#cbd5e1"
                      strokeDasharray="3 2"
                      strokeWidth="1"
                    />
                  )}
                  {/* Amount label above bar */}
                  <text
                    x={xCenter}
                    y={Math.max(12, yTop - 6)}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill={
                      b.kind === 'cost'
                        ? '#e11d48'
                        : b.amount < 0
                        ? '#e11d48'
                        : '#334155'
                    }
                    className="dark:fill-slate-200"
                  >
                    {formatCurrency(b.amount, currency, true)}
                  </text>
                  {/* Step name below chart */}
                  <text
                    x={xCenter}
                    y={svgH - 20}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#475569"
                    className="dark:fill-slate-300"
                  >
                    {b.shortLabel}
                  </text>
                  <text
                    x={xCenter}
                    y={svgH - 7}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#94a3b8"
                  >
                    {netRev > 0 ? `${((b.amount / netRev) * 100).toFixed(0)}%` : '0%'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 2. Three Systematic Diagnostic Pillars */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Pillar 1: Capital Efficiency (ROAM & ROIC) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              <Gauge className="h-4 w-4" /> 1. Capital Efficiency (ROAM)
            </div>
            <HelpTooltip
              title="How Hard Does Your Capital Work?"
              body="ROAM = Annual Net Profit ÷ Managed Assets (Setup CapEx + Land/Working Capital). Unlike accounting ROA/ROIC, ROAM measures return on gross assets you actively manage."
              tip="Two ways to raise ROAM: boost Net Profit Margin % OR generate more sales per ₹1 of equipment/assets (Asset Turnover)."
            />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Profit earned each year compared to total money locked into equipment, land &amp; reserve.
          </p>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
            <div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Net Margin</span>
                <HelpTooltip
                  title="Net Profit Margin %"
                  body="Out of every ₹100 in sales, how many rupees stay as final profit."
                  align="left"
                />
              </div>
              <div className="mono-num text-sm font-bold text-slate-900 dark:text-white">
                {e.netProfitMarginPct.toFixed(1)}%
              </div>
            </div>
            <span className="text-slate-400">×</span>
            <div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Asset Turns</span>
                <HelpTooltip
                  title="Asset Turnover Ratio"
                  body="Annual Net Sales ÷ Managed Assets. Shows how many times your assets generate their own value in sales per year."
                />
              </div>
              <div className="mono-num text-sm font-bold text-slate-900 dark:text-white">
                {e.assetTurnoverAnnual.toFixed(2)}x
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
            <div className="text-right">
              <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                ROAM
              </div>
              <div
                className={`mono-num text-lg font-extrabold ${
                  e.roamPct >= 15
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : e.roamPct > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {e.roamPct.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex justify-between">
              <span className="inline-flex items-center gap-1">
                Managed Assets Base
                <HelpTooltip
                  title="Managed Assets Denominator"
                  body="Sum of Setup CapEx + Land / Working Capital Assets entered in Section 1."
                  align="left"
                />
              </span>
              <span className="mono-num font-semibold text-slate-900 dark:text-white">
                {formatCurrency(e.totalManagedAssets, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="inline-flex items-center gap-1">
                Annual ROI on Owner Equity
                <HelpTooltip
                  title="Return on Equity Cash"
                  body="Annual Net Profit ÷ Founder/Investor Cash Equity put in on Day 0."
                  align="left"
                />
              </span>
              <span className="mono-num font-semibold text-slate-900 dark:text-white">
                {e.roiAnnualPct.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span className="inline-flex items-center gap-1">
                ROIC (After-Tax EBIT / Capital)
                <HelpTooltip
                  title="Return on Invested Capital"
                  body="Profitability on combined Equity + Debt before financing structure skew."
                  align="left"
                />
              </span>
              <span className="mono-num font-semibold text-slate-900 dark:text-white">
                {e.roicAnnualPct.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Pillar 2: Customer Economics (LTV vs CAC) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Repeat className="h-4 w-4" /> 2. Per-Customer Economics
            </div>
            <HelpTooltip
              title="Do Customers Pay Back Their Ad Cost?"
              body="Compares what it costs in marketing to acquire 1 new customer (CAC) against the total gross profit that customer brings over their lifetime (LTV)."
              tip="Aim for LTV ≥ 3× CAC and CAC Payback under 6 months."
            />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Visual comparison of customer lifetime profit vs. acquisition cost.
          </p>

          {/* Visual LTV vs CAC Comparison Bar */}
          <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Customer Lifetime Profit (LTV)
                </span>
                <span className="mono-num font-bold text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(e.ltv, currency)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.min(100, (e.ltv / ltvVsCacMax) * 100)}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Cost to Win 1 Customer (Blended CAC)
                </span>
                <span className="mono-num font-bold text-rose-600 dark:text-rose-400">
                  {e.blendedCac > 0 ? formatCurrency(e.blendedCac, currency) : '₹0 (Organic)'}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-rose-400"
                  style={{
                    width: `${
                      e.blendedCac > 0
                        ? Math.max(4, Math.min(100, (e.blendedCac / ltvVsCacMax) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex justify-between">
              <span>Effective Ticket / Unit Margin</span>
              <span className="mono-num font-semibold text-slate-900 dark:text-white">
                {formatCurrency(e.effectiveAov, currency)} · {e.contributionMarginPct.toFixed(0)}% CM
              </span>
            </div>
            <div className="flex justify-between">
              <span>LTV : CAC Health</span>
              <span
                className={`mono-num font-bold ${
                  e.blendedCac === 0
                    ? 'text-slate-700 dark:text-slate-200'
                    : e.ltvToCacRatio >= 3
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : e.ltvToCacRatio >= 1.5
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {e.blendedCac > 0 ? `${e.ltvToCacRatio.toFixed(2)}x` : 'Organic'} ·{' '}
                {e.adSpendMonthly > 0 ? `${e.roas.toFixed(2)}x ROAS` : 'No Paid Ads'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>CAC Payback Period</span>
              <span className="mono-num font-semibold text-slate-900 dark:text-white">
                {e.cacPaybackMonths > 0 ? `${e.cacPaybackMonths.toFixed(1)} months` : 'Immediate'}
              </span>
            </div>
          </div>
        </div>

        {/* Pillar 3: Safety, Burn, Break-Even & Debt */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              <Landmark className="h-4 w-4" /> 3. Burn, Break-Even &amp; Safety
            </div>
            <HelpTooltip
              title="Can This Business Survive Slow Months?"
              body="Tracks whether current sales clear your Break-Even bar, how long Day-1 Cash lasts if burning money (Runway), and whether banks consider loan EMIs safe (DSCR)."
            />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sales buffer above break-even, cash runway, and bank debt safety.
          </p>

          {/* Visual Break-Even Progress Bar */}
          <div className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
            <div className="mb-1 flex justify-between text-[11px]">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Volume vs Break-Even ({Math.round(e.monthlyUnits)} /{' '}
                {e.breakEvenUnitsMonthly !== null ? Math.ceil(e.breakEvenUnitsMonthly) : 'N/A'} units)
              </span>
              <span
                className={`mono-num font-bold ${
                  e.marginOfSafetyPct !== null && e.marginOfSafetyPct >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {e.marginOfSafetyPct !== null ? `${e.marginOfSafetyPct.toFixed(0)}% buffer` : 'Negative'}
              </span>
            </div>
            <div className="relative h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className={`h-full rounded-full ${
                  e.breakEvenUnitsMonthly !== null && e.monthlyUnits >= e.breakEvenUnitsMonthly
                    ? 'bg-emerald-500'
                    : 'bg-rose-500'
                }`}
                style={{ width: `${Math.min(100, (e.monthlyUnits / breakEvenMax) * 100)}%` }}
              />
              {e.breakEvenUnitsMonthly !== null && (
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white"
                  style={{ left: `${Math.min(98, (breakEvenUnits / breakEvenMax) * 100)}%` }}
                  title="Break-Even Threshold"
                />
              )}
            </div>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex justify-between">
              <span className="inline-flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-amber-500" /> Burn Rate / Cash Runway
              </span>
              <span
                className={`mono-num font-bold ${
                  e.burnRateMonthly > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {e.burnRateMonthly > 0
                  ? `${formatCurrency(e.burnRateMonthly, currency, true)}/mo (${
                      e.runwayMonths !== null ? `${e.runwayMonths.toFixed(1)} mo` : '0 mo'
                    })`
                  : `No Burn (+${formatCurrency(e.freeCashFlowAfterDebtMonthly, currency, true)}/mo)`}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Day-1 Cash Reserve (Post CapEx)</span>
              <span
                className={`mono-num font-semibold ${
                  e.day1CashAfterCapexGst >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatCurrency(e.day1CashAfterCapexGst, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Loan EMI &amp; Bank DSCR</span>
              <span className="mono-num font-semibold text-slate-900 dark:text-white">
                {formatCurrency(e.monthlyLoanEmi, currency)}
                {e.diligence.dscr !== null ? ` (${e.diligence.dscr.toFixed(2)}x)` : ' (Debt-Free)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>36M Equity Payback · NPV</span>
              <span className="mono-num font-semibold text-slate-900 dark:text-white">
                {e.diligence.equityPaybackMonth36 !== null
                  ? `Month ${e.diligence.equityPaybackMonth36}`
                  : '> 36 mo'}{' '}
                · {formatCurrency(e.diligence.npv36m, currency, true)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Full P&L Waterfall Statement */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3.5 sm:px-6 sm:py-4 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Complete Step-by-Step P&amp;L &amp; Cash Flow Table
            </h2>
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Highlighted green rows are key profit subtotals; red figures are expenses subtracted along the way.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-3 sm:px-6">Line Item &amp; Plain-English Formula</th>
                <th className="px-3 py-3 sm:px-4">Stage</th>
                <th className="px-3 py-3 text-right sm:px-4">Monthly</th>
                <th className="hidden px-4 py-3 text-right md:table-cell">Annual (×12)</th>
                <th className="px-4 py-3 w-44 sm:px-6">% of Net Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {e.pnlWaterfall.map((step) => {
                const annual = step.result * 12;
                const pctOfNetRev =
                  e.netRevenueMonthly > 0
                    ? (step.result / e.netRevenueMonthly) * 100
                    : 0;
                const barWidth = Math.min(
                  100,
                  Math.abs((step.result / maxBase) * 100)
                );

                const isSummaryRow =
                  step.id === 'wf_net_rev' ||
                  step.id === 'wf_gross_profit' ||
                  step.id === 'wf_ebitda' ||
                  step.id === 'wf_ebit' ||
                  step.id === 'wf_net_profit' ||
                  step.id === 'wf_fcf';

                return (
                  <tr
                    key={step.id}
                    className={
                      isSummaryRow
                        ? 'bg-emerald-50/40 font-semibold dark:bg-emerald-950/20'
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="px-4 py-3 sm:px-6">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {step.label}
                      </div>
                      <div className="mono-num text-[11px] text-slate-500 dark:text-slate-400">
                        {step.formula} → {step.expression}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                        {step.explanation}
                      </div>
                    </td>
                    <td className="px-3 py-3 sm:px-4">
                      {isSummaryRow ? (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {step.id === 'wf_net_rev'
                            ? 'Money In'
                            : step.id === 'wf_net_profit' || step.id === 'wf_fcf'
                            ? 'Take-Home'
                            : 'Subtotal'}
                        </span>
                      ) : (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {step.keyword || 'Deduction'}
                        </span>
                      )}
                    </td>
                    <td
                      className={`mono-num px-3 py-3 text-right font-bold sm:px-4 ${
                        step.result < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : isSummaryRow
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {formatCurrency(step.result, currency)}
                    </td>
                    <td className="mono-num hidden px-4 py-3 text-right text-slate-600 md:table-cell dark:text-slate-300">
                      {formatCurrency(annual, currency)}
                    </td>
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              step.result < 0
                                ? 'bg-rose-400'
                                : isSummaryRow
                                ? 'bg-emerald-500'
                                : 'bg-indigo-500'
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="mono-num w-14 text-right text-xs text-slate-600 dark:text-slate-300">
                          {pctOfNetRev.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
