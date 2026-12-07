import React, { useMemo, useState } from 'react';
import {
  FileBarChart2,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Users,
  ShieldAlert,
  Lightbulb,
  Award,
  Landmark,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
} from 'lucide-react';
import {
  AssetGrowthConfig,
  BusinessModel,
  FinancialEvaluation,
} from '../types/model';
import { generatePredictionReport } from '../engine/predictor';
import { formatCurrency } from '../utils/format';
import { downloadJsonFile } from '../utils/storage';
import { downloadExcelCmaFile } from '../utils/excelExport';

interface ReportViewProps {
  business: BusinessModel;
  evaluation: FinancialEvaluation;
  onJumpToSections: () => void;
  onChangeAssetGrowth?: (patch: Partial<AssetGrowthConfig>) => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  business,
  evaluation: ev,
  onJumpToSections,
  onChangeAssetGrowth,
}) => {
  const [showDiligenceLedger, setShowDiligenceLedger] = useState(false);
  const currency = business.currency;
  const report = useMemo(
    () => generatePredictionReport(business, ev),
    [business, ev]
  );

  // SVG Chart 1: 24-Month 3-Scenario Revenue Forecast
  const w1 = 680;
  const h1 = 240;
  const padL = 64;
  const padR = 20;
  const padT = 20;
  const padB = 32;
  const pw1 = w1 - padL - padR;
  const ph1 = h1 - padT - padB;

  const revValues = report.timeline24m.flatMap((p) => [
    p.conservativeRevenue,
    p.baseRevenue,
    p.optimisticRevenue,
    0,
  ]);
  const maxRev = Math.max(...revValues, 100);
  const toX1 = (idx: number) =>
    padL +
    (report.timeline24m.length > 1
      ? (idx / (report.timeline24m.length - 1)) * pw1
      : pw1 / 2);
  const toY1 = (val: number) => padT + ((maxRev - val) / maxRev) * ph1;
  const buildPath1 = (fn: (p: (typeof report.timeline24m)[number]) => number) =>
    report.timeline24m
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX1(i).toFixed(1)} ${toY1(fn(p)).toFixed(1)}`)
      .join(' ');

  // SVG Chart 2: Cumulative Equity Payback Curve
  const cashValues = report.timeline24m.map((p) => p.cumulativeEquityRecovery);
  const minCash = Math.min(...cashValues, -ev.equityCapital, 0);
  const maxCash = Math.max(...cashValues, 100);
  const spanCash = Math.max(1, maxCash - minCash);
  const toYCash = (val: number) => padT + ((maxCash - val) / spanCash) * ph1;
  const zeroY = toYCash(0);
  const cashPath = report.timeline24m
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${toX1(i).toFixed(1)} ${toYCash(
          p.cumulativeEquityRecovery
        ).toFixed(1)}`
    )
    .join(' ');

  // Cost & Profit Share Bar
  const revBase = Math.max(1, ev.netRevenueMonthly);
  const nonPayrollCogs = Math.max(0, ev.totalCogsMonthly - ev.payrollCogsMonthly);
  const nonPayrollMkt = Math.max(0, ev.totalMarketingMonthly - ev.payrollMarketingMonthly);
  const nonPayrollOpex = Math.max(0, ev.totalOpexMonthly - ev.payrollOpexMonthly);
  const financingAndTax = Math.max(
    0,
    ev.monthlyLoanInterestAvg + ev.taxMonthly + ev.depreciationMonthly
  );
  const positiveNetProfit = Math.max(0, ev.netProfitMonthly);

  const shareSegments = [
    { label: 'Direct COGS', amount: nonPayrollCogs, color: '#f59e0b' },
    { label: 'Ads & Commissions', amount: nonPayrollMkt, color: '#ec4899' },
    { label: 'Employee Payroll', amount: ev.totalPayrollMonthly, color: '#6366f1' },
    { label: 'Other OpEx', amount: nonPayrollOpex, color: '#64748b' },
    { label: 'D&A, Interest & Tax', amount: financingAndTax, color: '#94a3b8' },
    { label: 'Net Profit', amount: positiveNetProfit, color: '#10b981' },
  ];
  const totalBarDenominator = Math.max(
    revBase,
    shareSegments.reduce((a, s) => a + s.amount, 0)
  );

  const scoreTone =
    report.healthScore >= 75
      ? 'text-emerald-700 border-emerald-200 bg-emerald-50/70'
      : report.healthScore >= 55
      ? 'text-indigo-700 border-indigo-200 bg-indigo-50/70'
      : report.healthScore >= 35
      ? 'text-amber-700 border-amber-200 bg-amber-50/70'
      : 'text-rose-700 border-rose-200 bg-rose-50/70';

  const maxSensDelta = Math.max(
    1,
    ...report.sensitivity.map((s) => Math.abs(s.deltaMonthlyNetProfit))
  );

  // Multi-Year Property, Land & Lease Growth SVG helpers
  const ag = ev.assetGrowth;
  const agTimeline = ag.timelineYears;
  const maxAgVal = Math.max(
    100,
    ...agTimeline.flatMap((y) => [
      y.totalWealthValue,
      y.projectedAssetValue,
      y.cumulativeFreeCashFlow,
      y.remainingDebt,
    ])
  );
  const toAgX = (idx: number) =>
    padL +
    (agTimeline.length > 1 ? (idx / (agTimeline.length - 1)) * pw1 : pw1 / 2);
  const toAgY = (val: number) =>
    padT + ((maxAgVal - Math.max(0, val)) / maxAgVal) * ph1;
  const buildAgPath = (fn: (p: (typeof agTimeline)[number]) => number) =>
    agTimeline
      .map(
        (p, i) => `${i === 0 ? 'M' : 'L'} ${toAgX(i).toFixed(1)} ${toAgY(fn(p)).toFixed(1)}`
      )
      .join(' ');

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Report Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <FileBarChart2 className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Business Financial Projection &amp; Scenario Report — {business.name}
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Scenario projection from live model assumptions · {business.industry} ·{' '}
            {business.currency.code} · Model Completeness:{' '}
            <span className="font-bold text-slate-800">
              {report.completenessPct}%
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center print:hidden">
          <button
            type="button"
            onClick={() =>
              downloadExcelCmaFile(
                `${business.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-cma-workbook.xls`,
                business,
                ev
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950 cursor-pointer"
            title="Download 5-sheet Excel CMA Workbook (Summary, Waterfall, 36M Cash & Debt, Balance Sheet Y1-Y3, Asset Growth) for your CA / Bank"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" /> Export CMA Excel (.xls)
          </button>

          <button
            type="button"
            onClick={() =>
              downloadJsonFile(
                `${business.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-prediction-report.json`,
                {
                  generatedAt: new Date().toISOString(),
                  businessName: business.name,
                  currency: business.currency,
                  evaluation: ev,
                  predictionReport: report,
                }
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Report JSON
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Data Completeness Checklist */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[11px] leading-relaxed text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-200">
        <strong className="font-bold">Methodology &amp; Planning Notice:</strong>{' '}
        These charts show deterministic scenario projections computed from your pricing, cost, ramp-up, and growth inputs (not external demand predictions). GST ({ev.gstEnabled ? `${ev.gstRatePct}% blended, ${ev.gstInputCreditPct}% ITC` : 'Off'}), straight-line D&amp;A, and Income Tax ({ev.incomeTaxEnabled ? `${ev.taxRatePct}% flat on EBT` : 'Off'}) are planning estimates;{' '}
        <strong>ROAM</strong> divides Annual Net Profit by Managed Assets ({formatCurrency(ev.totalManagedAssets > 0 ? ev.totalManagedAssets : ev.totalFunding, currency)}, distinct from GAAP ROA/ROIC). Confirm final HSN slabs, Income Tax Act WDV depreciation, and bank CMA schedules with your CA.
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Input Completeness & Prediction Confidence ({report.completenessPct}%)
            </h3>
          </div>
          {report.completenessPct < 100 && (
            <button
              type="button"
              onClick={onJumpToSections}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer print:hidden"
            >
              Fill Missing Sections →
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {report.checks.map((chk) => (
            <div
              key={chk.id}
              className={`flex items-start gap-2.5 rounded-xl border p-3 ${
                chk.filled
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : 'border-amber-200 bg-amber-50/50'
              }`}
            >
              {chk.filled ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900">
                  {chk.label}
                </div>
                <div className="truncate text-[11px] text-slate-600">
                  {chk.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Health Score & Executive Verdict */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={`rounded-2xl border p-6 shadow-xs lg:col-span-4 ${scoreTone}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider">
              Business Health Score
            </span>
            <Award className="h-5 w-5" />
          </div>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="mono-num text-5xl font-black">
              {report.healthScore}
            </span>
            <span className="text-sm font-bold opacity-70">/ 100</span>
          </div>
          <div className="mt-1 text-sm font-extrabold">
            {report.healthRating}
          </div>
          <div className="mt-0.5 text-[11px] font-medium opacity-75">
            Benchmark: {report.archetypeLabel}
          </div>

          <div className="mt-5 space-y-2.5 border-t border-current/15 pt-4 text-xs">
            {[
              { label: 'Profitability (Margins)', val: report.subScores.profitability },
              { label: 'Unit Economics (LTV:CAC)', val: report.subScores.unitEconomics },
              { label: 'Capital Efficiency (ROAM)', val: report.subScores.capitalEfficiency },
              { label: 'Liquidity & Break-Even', val: report.subScores.liquiditySafety },
            ].map((s) => (
              <div key={s.label}>
                <div className="flex justify-between font-semibold">
                  <span>{s.label}</span>
                  <span className="mono-num">{s.val} / 25</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/70">
                  <div
                    className="h-full rounded-full bg-current"
                    style={{ width: `${(s.val / 25) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-3 lg:col-span-8">
          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Key Strengths
            </h4>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
              {report.strengths.length > 0 ? (
                report.strengths.map((item, i) => <li key={i}>• {item}</li>)
              ) : (
                <li className="text-slate-400">
                  Improve gross margin or positive cash flow to unlock strengths.
                </li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
              <ShieldAlert className="h-4 w-4" /> Risks & Bottlenecks
            </h4>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
              {report.risks.length > 0 ? (
                report.risks.map((item, i) => <li key={i}>• {item}</li>)
              ) : (
                <li className="text-emerald-700">
                  No major structural bottlenecks detected in current assumptions.
                </li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
              <Lightbulb className="h-4 w-4" /> Strategic Actions
            </h4>
            <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
              {report.recommendations.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bank-Loan & Investor Diligence Scorecard */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Bank Loan & Investor Diligence Scorecard (36-Month Ramped Schedule)
            </h3>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              ev.diligence.bankabilityVerdict === 'Bankable' ||
              ev.diligence.bankabilityVerdict === 'Debt-Free'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : ev.diligence.bankabilityVerdict === 'Borderline'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
            }`}
          >
            Debt Verdict: {ev.diligence.bankabilityVerdict}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              DSCR (Loan Cover)
            </div>
            <div
              className={`mono-num mt-1 text-lg font-extrabold ${
                ev.diligence.dscr === null || ev.diligence.dscr >= 1.5
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : ev.diligence.dscr >= 1.15
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {ev.diligence.dscr !== null ? `${ev.diligence.dscr.toFixed(2)}x` : 'Debt-Free'}
            </div>
            <div className="text-[10px] text-slate-500">
              {ev.diligence.interestCoverage !== null
                ? `Int. cover ${ev.diligence.interestCoverage.toFixed(1)}x`
                : 'Target ≥ 1.50x'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Peak Capital Need
            </div>
            <div className="mono-num mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {formatCurrency(ev.diligence.peakTotalCapitalRequired, currency, true)}
            </div>
            <div
              className={`text-[10px] font-semibold ${
                ev.diligence.fundingGap > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {ev.diligence.fundingGap > 0
                ? `Gap: ${formatCurrency(ev.diligence.fundingGap, currency, true)} (M${ev.diligence.valleyOfDeathMonth ?? 1})`
                : 'Ramp fully funded'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Cash Cycle (CCC)
            </div>
            <div className="mono-num mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
              {ev.diligence.cashConversionCycleDays} days
            </div>
            <div className="text-[10px] text-slate-500">
              WC Tie-up: {formatCurrency(ev.diligence.steadyStateWorkingCapitalTieUp, currency, true)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              36M NPV & IRR
            </div>
            <div
              className={`mono-num mt-1 text-lg font-extrabold ${
                ev.diligence.npv36m >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {formatCurrency(ev.diligence.npv36m, currency, true)}
            </div>
            <div className="text-[10px] text-slate-500">
              IRR:{' '}
              {ev.diligence.irrAnnualPct !== null
                ? `${ev.diligence.irrAnnualPct.toFixed(1)}% p.a.`
                : 'N/A'}{' '}
              (@ {ev.diligence.assumptions.discountRateAnnualPct}%)
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Margin of Safety
            </div>
            <div
              className={`mono-num mt-1 text-lg font-extrabold ${
                (ev.marginOfSafetyPct ?? -1) >= 25
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : (ev.marginOfSafetyPct ?? -1) >= 10
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {ev.marginOfSafetyPct !== null ? `${ev.marginOfSafetyPct.toFixed(1)}%` : 'N/A'}
            </div>
            <div className="text-[10px] text-slate-500">
              Cash BE: {ev.cashBreakEvenUnitsMonthly !== null ? Math.ceil(ev.cashBreakEvenUnitsMonthly) : 'N/A'} units
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Capacity Load
            </div>
            <div
              className={`mono-num mt-1 text-lg font-extrabold ${
                ev.capacityUtilizationPct === null || ev.capacityUtilizationPct <= 85
                  ? 'text-slate-900 dark:text-slate-100'
                  : ev.capacityUtilizationPct <= 100
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {ev.capacityUtilizationPct !== null
                ? `${ev.capacityUtilizationPct.toFixed(0)}%`
                : 'Uncapped'}
            </div>
            <div className="text-[10px] text-slate-500">
              {ev.diligence.assumptions.maxMonthlyCapacityUnits > 0
                ? `${ev.monthlyUnits} / ${ev.diligence.assumptions.maxMonthlyCapacityUnits} units`
                : `Ramp: ${ev.diligence.assumptions.rampUpMonths} mo from ${ev.diligence.assumptions.startingVolumePct}%`}
            </div>
          </div>
        </div>
      </div>

      {/* GRAPH 1: 24-Month 3-Scenario Prediction + Summary Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              Graph 1: 24-Month Business Revenue Prediction (3 Scenarios)
            </h3>
            <p className="text-xs text-slate-500">
              Projected monthly revenue across Conservative, Base Expected, and Optimistic growth trajectories.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Optimistic
            </span>
            <span className="inline-flex items-center gap-1 text-indigo-700">
              <span className="h-2 w-2 rounded-full bg-indigo-600" /> Base Expected
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Conservative
            </span>
          </div>
        </div>

        <div className="mt-4">
          <svg viewBox={`0 0 ${w1} ${h1}`} className="h-48 w-full sm:h-64">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const val = maxRev * (1 - t);
              const y = padT + ph1 * t;
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    x2={w1 - padR}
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
              d={buildPath1((p) => p.conservativeRevenue)}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.2"
              strokeDasharray="5 3"
            />
            <path
              d={buildPath1((p) => p.baseRevenue)}
              fill="none"
              stroke="#4f46e5"
              strokeWidth="3"
            />
            <path
              d={buildPath1((p) => p.optimisticRevenue)}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.5"
            />

            {report.timeline24m
              .filter((_, i) => i === 0 || (i + 1) % 4 === 0 || i === 23)
              .map((p) => (
                <text
                  key={p.month}
                  x={toX1(p.month - 1)}
                  y={h1 - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748b"
                >
                  M{p.month}
                </text>
              ))}
          </svg>
        </div>

        {/* Year 1 & Year 2 Scenario Table */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Scenario</th>
                <th className="px-4 py-2.5 text-right">Year 1 Revenue</th>
                <th className="px-4 py-2.5 text-right">Year 1 EBITDA</th>
                <th className="px-4 py-2.5 text-right">Year 1 Net Profit</th>
                <th className="px-4 py-2.5 text-right">Year 2 Revenue</th>
                <th className="px-4 py-2.5 text-right">Year 2 Net Profit</th>
                <th className="px-4 py-2.5 text-right">M24 Run-Rate Rev</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.scenarios.map((sc) => (
                <tr key={sc.name} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-bold text-slate-900">
                    {sc.name}
                  </td>
                  <td className="mono-num px-4 py-2.5 text-right">
                    {formatCurrency(sc.year1Revenue, currency, true)}
                  </td>
                  <td className="mono-num px-4 py-2.5 text-right">
                    {formatCurrency(sc.year1Ebitda, currency, true)}
                  </td>
                  <td
                    className={`mono-num px-4 py-2.5 text-right font-semibold ${
                      sc.year1NetProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatCurrency(sc.year1NetProfit, currency, true)}
                  </td>
                  <td className="mono-num px-4 py-2.5 text-right font-semibold text-indigo-700">
                    {formatCurrency(sc.year2Revenue, currency, true)}
                  </td>
                  <td
                    className={`mono-num px-4 py-2.5 text-right font-bold ${
                      sc.year2NetProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatCurrency(sc.year2NetProfit, currency, true)}
                  </td>
                  <td className="mono-num px-4 py-2.5 text-right font-bold text-slate-900">
                    {formatCurrency(sc.month24MonthlyRevenue, currency, true)}/mo
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-Year Property, Land & Lease Growth Prediction */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              Multi-Year Property, Land & Lease Growth Prediction ({ag.config.horizonYears} Years)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Models annual rent escalations, land/construction appreciation, loan paydown, and combined Yield + Appreciation wealth over {ag.config.horizonYears} years.
            </p>
          </div>
          {onChangeAssetGrowth && (
            <button
              type="button"
              onClick={() => onChangeAssetGrowth({ enabled: !ag.config.enabled })}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer print:hidden ${
                ag.config.enabled
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {ag.config.enabled ? 'Enabled for Model' : 'Enable Property/Asset Growth Chart'}
            </button>
          )}
        </div>

        {ag.config.enabled && (
          <div className="mt-4 space-y-5">
            {/* Interactive Growth Controls */}
            {onChangeAssetGrowth && (
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/50 print:hidden">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500">
                    Rent Escalation (%/yr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    step="0.5"
                    value={ag.config.annualRentEscalationPct}
                    onChange={(e) =>
                      onChangeAssetGrowth({
                        annualRentEscalationPct: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500">
                    Land / Asset Apprec. (%/yr)
                  </label>
                  <input
                    type="number"
                    min="-10"
                    max="30"
                    step="0.5"
                    value={ag.config.annualPropertyAppreciationPct}
                    onChange={(e) =>
                      onChangeAssetGrowth({
                        annualPropertyAppreciationPct: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500">
                    Upkeep / Cost Infl. (%/yr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    value={ag.config.annualOpexInflationPct}
                    onChange={(e) =>
                      onChangeAssetGrowth({
                        annualOpexInflationPct: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="mono-num mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500">
                    Horizon (Years)
                  </label>
                  <select
                    value={ag.config.horizonYears}
                    onChange={(e) =>
                      onChangeAssetGrowth({ horizonYears: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <option value={5}>5 Years</option>
                    <option value={10}>10 Years</option>
                    <option value={15}>15 Years</option>
                    <option value={20}>20 Years</option>
                  </select>
                </div>
              </div>
            )}

            {/* 4 Key Real-Estate & Asset KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Rental Yield (Gross / Net)
                </div>
                <div className="mono-num mt-1 text-lg font-extrabold text-indigo-700 dark:text-indigo-400">
                  {ag.grossRentalYieldPct.toFixed(1)}% / {ag.netRentalYieldPct.toFixed(1)}%
                </div>
                <div className="text-[10px] text-slate-500">
                  On {formatCurrency(ag.initialAssetBase, currency, true)} asset base
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Year {ag.config.horizonYears} Annual Rent
                </div>
                <div className="mono-num mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {formatCurrency(ag.yearEndAnnualRent, currency, true)}/yr
                </div>
                <div className="text-[10px] text-slate-500">
                  Y5: {formatCurrency(ag.year5AnnualRent, currency, true)}/yr (+{ag.config.annualRentEscalationPct}%/yr)
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Year {ag.config.horizonYears} Property Value
                </div>
                <div className="mono-num mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {formatCurrency(ag.yearEndAssetValue, currency, true)}
                </div>
                <div className="text-[10px] text-slate-500">
                  +{ag.config.annualPropertyAppreciationPct}%/yr appreciation
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800 dark:bg-emerald-950/30">
                <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                  Total {ag.config.horizonYears}Y Wealth & CAGR
                </div>
                <div className="mono-num mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(ag.yearEndTotalWealthCreated, currency, true)}
                </div>
                <div className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                  {ag.totalReturnCagrPct.toFixed(1)}% p.a. combined return
                </div>
              </div>
            </div>

            {/* SVG Multi-Year Growth Chart */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-end gap-4 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" /> Total Wealth (Asset + Cash − Debt)
                </span>
                <span className="inline-flex items-center gap-1 text-indigo-700">
                  <span className="h-2 w-2 rounded-full bg-indigo-600" /> Appreciated Land/Asset Value
                </span>
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <span className="h-2 w-2 rounded-full bg-amber-500" /> Cumulative Rental Cash
                </span>
              </div>
              <svg viewBox={`0 0 ${w1} ${h1}`} className="h-52 w-full sm:h-64">
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const val = maxAgVal * (1 - t);
                  const y = padT + ph1 * t;
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        x2={w1 - padR}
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
                  d={buildAgPath((p) => p.cumulativeFreeCashFlow)}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.4"
                />
                <path
                  d={buildAgPath((p) => p.projectedAssetValue)}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2.6"
                  strokeDasharray="6 3"
                />
                <path
                  d={buildAgPath((p) => p.totalWealthValue)}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="3.2"
                />

                {agTimeline
                  .filter(
                    (_, i) =>
                      i === 0 ||
                      (i + 1) % Math.max(1, Math.floor(agTimeline.length / 5)) === 0 ||
                      i === agTimeline.length - 1
                  )
                  .map((p) => (
                    <text
                      key={p.year}
                      x={toAgX(p.year - 1)}
                      y={h1 - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748b"
                    >
                      Y{p.year}
                    </text>
                  ))}
              </svg>
            </div>

            {/* Yearly Breakdown Table */}
            <div className="max-h-64 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Year</th>
                    <th className="px-3 py-2 text-right">Annual Rent</th>
                    <th className="px-3 py-2 text-right">Annual FCF</th>
                    <th className="px-3 py-2 text-right">Cumul. Cash</th>
                    <th className="px-3 py-2 text-right">Property Value</th>
                    <th className="px-3 py-2 text-right">Loan Left</th>
                    <th className="px-3 py-2 text-right">Net Wealth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {agTimeline.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="mono-num px-3 py-1.5 font-bold">Year {row.year}</td>
                      <td className="mono-num px-3 py-1.5 text-right">
                        {formatCurrency(row.annualNetRevenue, currency, true)}
                      </td>
                      <td
                        className={`mono-num px-3 py-1.5 text-right font-semibold ${
                          row.annualFreeCashFlow >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatCurrency(row.annualFreeCashFlow, currency, true)}
                      </td>
                      <td className="mono-num px-3 py-1.5 text-right">
                        {formatCurrency(row.cumulativeFreeCashFlow, currency, true)}
                      </td>
                      <td className="mono-num px-3 py-1.5 text-right font-semibold text-indigo-700 dark:text-indigo-400">
                        {formatCurrency(row.projectedAssetValue, currency, true)}
                      </td>
                      <td className="mono-num px-3 py-1.5 text-right text-slate-500">
                        {formatCurrency(row.remainingDebt, currency, true)}
                      </td>
                      <td className="mono-num px-3 py-1.5 text-right font-extrabold text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(row.totalWealthValue, currency, true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* GRAPH 2 & GRAPH 3 Side-by-Side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* GRAPH 2: Cumulative Equity Payback */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Graph 2: Cumulative Cash & Investment Recovery
              </h3>
              <p className="text-xs text-slate-500">
                Starts at -{formatCurrency(ev.equityCapital, currency)} initial equity and adds monthly post-debt cash flow.
              </p>
            </div>
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
              {report.equityBreakEvenMonth === 0
                ? 'Immediate Payback'
                : report.equityBreakEvenMonth !== null
                ? `Payback: Month ${report.equityBreakEvenMonth}`
                : 'Payback > 24 mo'}
            </span>
          </div>

          <div className="mt-4">
            <svg viewBox={`0 0 ${w1} ${h1}`} className="h-48 w-full sm:h-56">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const val = minCash + spanCash * (1 - t);
                const y = padT + ph1 * t;
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      x2={w1 - padR}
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

              {/* Break-even zero line */}
              <line
                x1={padL}
                x2={w1 - padR}
                y1={zeroY}
                y2={zeroY}
                stroke="currentColor"
                className="text-slate-800 dark:text-slate-300"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text
                x={w1 - padR - 4}
                y={zeroY - 5}
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                className="text-slate-800 dark:text-slate-300"
              >
                Break-Even ({currency.symbol.trim()}0)
              </text>

              <path
                d={cashPath}
                fill="none"
                stroke="#059669"
                strokeWidth="3"
              />

              {report.timeline24m
                .filter((_, i) => i === 0 || (i + 1) % 4 === 0 || i === 23)
                .map((p) => (
                  <text
                    key={p.month}
                    x={toX1(p.month - 1)}
                    y={h1 - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                  >
                    M{p.month}
                  </text>
                ))}
            </svg>
          </div>
        </div>

        {/* GRAPH 3: Revenue Allocation & Cost Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">
            Graph 3: Monthly Revenue Split (Costs vs. Payroll vs. Net Profit)
          </h3>
          <p className="text-xs text-slate-500">
            How every {formatCurrency(ev.netRevenueMonthly, currency)} of monthly net revenue is distributed.
          </p>

          {/* Stacked Bar */}
          <div className="mt-5 flex h-8 w-full overflow-hidden rounded-xl bg-slate-100">
            {shareSegments.map((seg) => {
              const pct = (seg.amount / totalBarDenominator) * 100;
              if (pct <= 0.2) return null;
              return (
                <div
                  key={seg.label}
                  style={{ width: `${pct}%`, backgroundColor: seg.color }}
                  title={`${seg.label}: ${formatCurrency(seg.amount, currency)} (${pct.toFixed(1)}%)`}
                />
              );
            })}
          </div>

          <div className="mt-5 space-y-2.5">
            {shareSegments.map((seg) => {
              const pct = (seg.amount / revBase) * 100;
              return (
                <div key={seg.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-sm"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="font-semibold text-slate-700">
                      {seg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="mono-num text-slate-500">
                      {pct.toFixed(1)}%
                    </span>
                    <span className="mono-num w-24 text-right font-bold text-slate-900">
                      {formatCurrency(seg.amount, currency)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* GRAPH 4: Sensitivity Chart & Employee Payroll Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sensitivity Tornado */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h3 className="text-sm font-bold text-slate-900">
            Graph 4: Net Profit Sensitivity (What-If Levers)
          </h3>
          <p className="text-xs text-slate-500">
            Impact on Monthly & Annual Net Profit when each business lever shifts.
          </p>

          <div className="mt-4 space-y-3">
            {report.sensitivity.map((item) => {
              const widthPct = Math.min(
                100,
                (Math.abs(item.deltaMonthlyNetProfit) / maxSensDelta) * 100
              );
              const positive = item.deltaMonthlyNetProfit >= 0;
              return (
                <div key={item.lever} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{item.lever}</span>{' '}
                      <span className="text-slate-500">({item.changeLabel})</span>
                    </div>
                    <div
                      className={`mono-num font-bold ${
                        positive ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {positive ? '+' : ''}
                      {formatCurrency(item.deltaMonthlyNetProfit, currency)}/mo (
                      {positive ? '+' : ''}
                      {formatCurrency(item.deltaAnnualNetProfit, currency, true)}/yr)
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        positive ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Employee Payroll Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-indigo-600" />
              Team & Employee Salary Breakdown
            </h3>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
              {ev.totalHeadcount} Staff
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Monthly Payroll
              </div>
              <div className="mono-num text-sm font-bold text-slate-900">
                {formatCurrency(ev.totalPayrollMonthly, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Revenue / Employee
              </div>
              <div className="mono-num text-sm font-bold text-indigo-700">
                {ev.totalHeadcount > 0
                  ? `${formatCurrency(ev.revenuePerEmployeeMonthly, currency)}/mo`
                  : 'Solo / 0 Staff'}
              </div>
            </div>
          </div>

          {(business.employees ?? []).length > 0 ? (
            <div className="mt-3 max-h-52 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Role</th>
                    <th className="px-3 py-2">Dept</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Total/Mo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(business.employees ?? []).map((emp) => {
                    const cost =
                      emp.count *
                      emp.monthlySalaryPerEmployee *
                      (1 + emp.benefitsAndTaxPct / 100);
                    return (
                      <tr key={emp.id}>
                        <td className="px-3 py-2 font-semibold text-slate-800">
                          {emp.title}
                        </td>
                        <td className="px-3 py-2 uppercase text-[10px] font-bold text-slate-500">
                          {emp.department}
                        </td>
                        <td className="mono-num px-3 py-2 text-right">
                          {emp.count}
                        </td>
                        <td className="mono-num px-3 py-2 text-right font-bold">
                          {formatCurrency(cost, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-xs text-slate-500">
              No salaried employees defined (0 payroll). Add staff inside Section 5 (OpEx & Employee Salaries) if needed.
            </p>
          )}
        </div>
      </div>

      {/* 36-Month Monthly Bank & Diligence Ledger */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              36-Month Ramped Cash Flow, Working Capital & Debt Amortization Schedule
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Month-by-month audit trail with startup ramp ({ev.diligence.assumptions.startingVolumePct}% → 100% over {ev.diligence.assumptions.rampUpMonths} mo), reducing-balance EMI, {ev.diligence.cashConversionCycleDays}-day CCC, and tax loss carry-forward.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDiligenceLedger((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer print:hidden"
          >
            {showDiligenceLedger ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" /> Hide 36M Ledger
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" /> Inspect 36M Audit Schedule
              </>
            )}
          </button>
        </div>

        {showDiligenceLedger && (
          <div className="mt-4 max-h-96 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2">Mo</th>
                  <th className="px-3 py-2 text-right">Ramp</th>
                  <th className="px-3 py-2 text-right">Net Rev</th>
                  <th className="px-3 py-2 text-right">EBITDA</th>
                  <th className="px-3 py-2 text-right">Interest</th>
                  <th className="px-3 py-2 text-right">Principal</th>
                  <th className="px-3 py-2 text-right">Tax</th>
                  <th className="px-3 py-2 text-right">WC Δ</th>
                  <th className="px-3 py-2 text-right">FCF After Debt</th>
                  <th className="px-3 py-2 text-right">Ending Cash</th>
                  <th className="px-3 py-2 text-right">Debt Bal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ev.diligence.diligenceSchedule36m.map((r) => (
                  <tr key={r.month} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="mono-num px-3 py-1.5 font-bold">M{r.month}</td>
                    <td className="mono-num px-3 py-1.5 text-right text-slate-500">
                      {r.rampPct.toFixed(0)}%
                    </td>
                    <td className="mono-num px-3 py-1.5 text-right">
                      {formatCurrency(r.netRevenue, currency, true)}
                    </td>
                    <td
                      className={`mono-num px-3 py-1.5 text-right font-semibold ${
                        r.ebitda >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(r.ebitda, currency, true)}
                    </td>
                    <td className="mono-num px-3 py-1.5 text-right text-slate-600 dark:text-slate-400">
                      {formatCurrency(r.loanInterest, currency)}
                    </td>
                    <td className="mono-num px-3 py-1.5 text-right text-slate-600 dark:text-slate-400">
                      {formatCurrency(r.loanPrincipal, currency)}
                    </td>
                    <td className="mono-num px-3 py-1.5 text-right text-slate-600 dark:text-slate-400">
                      {formatCurrency(r.taxPaid, currency)}
                    </td>
                    <td className="mono-num px-3 py-1.5 text-right text-slate-500">
                      {formatCurrency(r.workingCapitalChange, currency)}
                    </td>
                    <td
                      className={`mono-num px-3 py-1.5 text-right font-bold ${
                        r.freeCashFlowAfterDebt >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(r.freeCashFlowAfterDebt, currency, true)}
                    </td>
                    <td
                      className={`mono-num px-3 py-1.5 text-right font-extrabold ${
                        r.endingCashBalance >= 0
                          ? 'text-slate-900 dark:text-slate-100'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {formatCurrency(r.endingCashBalance, currency, true)}
                    </td>
                    <td className="mono-num px-3 py-1.5 text-right text-slate-500">
                      {formatCurrency(r.endingLoanBalance, currency, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
