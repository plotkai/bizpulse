import React, { useMemo, useState } from 'react';
import { GitCompareArrows, Copy, ArrowRightLeft } from 'lucide-react';
import { BusinessModel } from '../types/model';
import { evaluateBusinessModel } from '../engine/evaluator';
import { generatePredictionReport } from '../engine/predictor';
import { formatCurrency } from '../utils/format';

interface CompareModelsViewProps {
  businesses: BusinessModel[];
  activeBusinessId: string;
  onCloneModel: (source: BusinessModel) => void;
  onSelectActive: (businessId: string) => void;
}

interface CompareMetricRow {
  group: 'Capital & Runway' | 'Monthly P&L' | 'Unit Economics & Growth' | 'Bankability (36M)';
  label: string;
  aVal: string;
  bVal: string;
  deltaStr: string;
  deltaTone: 'better' | 'worse' | 'neutral';
}

export const CompareModelsView: React.FC<CompareModelsViewProps> = ({
  businesses,
  activeBusinessId,
  onCloneModel,
  onSelectActive,
}) => {
  const defaultB =
    businesses.find((b) => b.id !== activeBusinessId)?.id ?? activeBusinessId;
  const [modelAId, setModelAId] = useState<string>(activeBusinessId);
  const [modelBId, setModelBId] = useState<string>(defaultB);

  const modelA =
    businesses.find((b) => b.id === modelAId) ??
    businesses.find((b) => b.id === activeBusinessId) ??
    businesses[0];
  const modelB =
    businesses.find((b) => b.id === modelBId) ??
    businesses.find((b) => b.id !== modelA.id) ??
    modelA;

  const evalA = useMemo(() => evaluateBusinessModel(modelA), [modelA]);
  const evalB = useMemo(() => evaluateBusinessModel(modelB), [modelB]);
  const repA = useMemo(() => generatePredictionReport(modelA, evalA), [modelA, evalA]);
  const repB = useMemo(() => generatePredictionReport(modelB, evalB), [modelB, evalB]);

  const c = modelA.currency;

  const numDelta = (
    a: number,
    b: number,
    fmt: 'currency' | 'percent' | 'ratio' | 'months' | 'score',
    higherIsBetter = true
  ): { deltaStr: string; deltaTone: 'better' | 'worse' | 'neutral' } => {
    const diff = b - a;
    if (!Number.isFinite(diff) || Math.abs(diff) < 0.005) {
      return { deltaStr: '—', deltaTone: 'neutral' };
    }
    const sign = diff > 0 ? '+' : '';
    let deltaStr = '';
    if (fmt === 'currency') {
      deltaStr = `${sign}${formatCurrency(diff, c, true)}`;
    } else if (fmt === 'percent') {
      deltaStr = `${sign}${diff.toFixed(1)} pp`;
    } else if (fmt === 'ratio') {
      deltaStr = `${sign}${diff.toFixed(2)}x`;
    } else if (fmt === 'months') {
      deltaStr = `${sign}${diff.toFixed(1)} mo`;
    } else {
      deltaStr = `${sign}${diff.toFixed(0)} pts`;
    }
    const improved = higherIsBetter ? diff > 0 : diff < 0;
    return { deltaStr, deltaTone: improved ? 'better' : 'worse' };
  };

  const rows: CompareMetricRow[] = useMemo(() => {
    const pbA = evalA.paybackPeriodOnInvestmentMonths;
    const pbB = evalB.paybackPeriodOnInvestmentMonths;
    const pbDelta =
      pbA !== null && pbB !== null
        ? numDelta(pbA, pbB, 'months', false)
        : { deltaStr: 'N/A', deltaTone: 'neutral' as const };

    const dscrA = evalA.diligence.dscr;
    const dscrB = evalB.diligence.dscr;
    const dscrDelta =
      dscrA !== null && dscrB !== null
        ? numDelta(dscrA, dscrB, 'ratio', true)
        : { deltaStr: 'N/A', deltaTone: 'neutral' as const };

    return [
      {
        group: 'Capital & Runway',
        label: 'Owner Equity (Day 0)',
        aVal: formatCurrency(evalA.equityCapital, c, true),
        bVal: formatCurrency(evalB.equityCapital, c, true),
        ...numDelta(evalA.equityCapital, evalB.equityCapital, 'currency', false),
      },
      {
        group: 'Capital & Runway',
        label: 'Total Loan Principal',
        aVal: formatCurrency(evalA.loanPrincipal, c, true),
        bVal: formatCurrency(evalB.loanPrincipal, c, true),
        ...numDelta(evalA.loanPrincipal, evalB.loanPrincipal, 'currency', false),
      },
      {
        group: 'Capital & Runway',
        label: 'One-Time CapEx (Depreciable)',
        aVal: formatCurrency(evalA.oneTimeSetupCost, c, true),
        bVal: formatCurrency(evalB.oneTimeSetupCost, c, true),
        ...numDelta(evalA.oneTimeSetupCost, evalB.oneTimeSetupCost, 'currency', false),
      },
      {
        group: 'Capital & Runway',
        label: 'Day-1 Cash Left (After CapEx & GST)',
        aVal: formatCurrency(evalA.day1CashAfterCapexGst, c, true),
        bVal: formatCurrency(evalB.day1CashAfterCapexGst, c, true),
        ...numDelta(evalA.day1CashAfterCapexGst, evalB.day1CashAfterCapexGst, 'currency', true),
      },
      {
        group: 'Monthly P&L',
        label: 'Net Revenue / Month',
        aVal: formatCurrency(evalA.netRevenueMonthly, c, true),
        bVal: formatCurrency(evalB.netRevenueMonthly, c, true),
        ...numDelta(evalA.netRevenueMonthly, evalB.netRevenueMonthly, 'currency', true),
      },
      {
        group: 'Monthly P&L',
        label: 'Gross Margin %',
        aVal: `${evalA.grossMarginPct.toFixed(1)}%`,
        bVal: `${evalB.grossMarginPct.toFixed(1)}%`,
        ...numDelta(evalA.grossMarginPct, evalB.grossMarginPct, 'percent', true),
      },
      {
        group: 'Monthly P&L',
        label: 'EBITDA / Month',
        aVal: formatCurrency(evalA.ebitdaMonthly, c, true),
        bVal: formatCurrency(evalB.ebitdaMonthly, c, true),
        ...numDelta(evalA.ebitdaMonthly, evalB.ebitdaMonthly, 'currency', true),
      },
      {
        group: 'Monthly P&L',
        label: 'Monthly Loan EMI',
        aVal: formatCurrency(evalA.monthlyLoanEmi, c, true),
        bVal: formatCurrency(evalB.monthlyLoanEmi, c, true),
        ...numDelta(evalA.monthlyLoanEmi, evalB.monthlyLoanEmi, 'currency', false),
      },
      {
        group: 'Monthly P&L',
        label: 'Net Profit / Month',
        aVal: formatCurrency(evalA.netProfitMonthly, c, true),
        bVal: formatCurrency(evalB.netProfitMonthly, c, true),
        ...numDelta(evalA.netProfitMonthly, evalB.netProfitMonthly, 'currency', true),
      },
      {
        group: 'Monthly P&L',
        label: 'Net Profit Margin %',
        aVal: `${evalA.netProfitMarginPct.toFixed(1)}%`,
        bVal: `${evalB.netProfitMarginPct.toFixed(1)}%`,
        ...numDelta(evalA.netProfitMarginPct, evalB.netProfitMarginPct, 'percent', true),
      },
      {
        group: 'Monthly P&L',
        label: 'Free Cash Flow After Debt / Mo',
        aVal: formatCurrency(evalA.freeCashFlowAfterDebtMonthly, c, true),
        bVal: formatCurrency(evalB.freeCashFlowAfterDebtMonthly, c, true),
        ...numDelta(
          evalA.freeCashFlowAfterDebtMonthly,
          evalB.freeCashFlowAfterDebtMonthly,
          'currency',
          true
        ),
      },
      {
        group: 'Unit Economics & Growth',
        label: 'Blended CAC',
        aVal: evalA.blendedCac > 0 ? formatCurrency(evalA.blendedCac, c) : 'Organic',
        bVal: evalB.blendedCac > 0 ? formatCurrency(evalB.blendedCac, c) : 'Organic',
        ...(evalA.blendedCac > 0 && evalB.blendedCac > 0
          ? numDelta(evalA.blendedCac, evalB.blendedCac, 'currency', false)
          : { deltaStr: '—', deltaTone: 'neutral' as const }),
      },
      {
        group: 'Unit Economics & Growth',
        label: 'LTV : CAC Ratio',
        aVal: evalA.blendedCac > 0 ? `${evalA.ltvToCacRatio.toFixed(2)}x` : 'Organic',
        bVal: evalB.blendedCac > 0 ? `${evalB.ltvToCacRatio.toFixed(2)}x` : 'Organic',
        ...(evalA.blendedCac > 0 && evalB.blendedCac > 0
          ? numDelta(evalA.ltvToCacRatio, evalB.ltvToCacRatio, 'ratio', true)
          : { deltaStr: '—', deltaTone: 'neutral' as const }),
      },
      {
        group: 'Unit Economics & Growth',
        label: 'ROAM (% Managed Assets)',
        aVal: `${evalA.roamPct.toFixed(1)}%`,
        bVal: `${evalB.roamPct.toFixed(1)}%`,
        ...numDelta(evalA.roamPct, evalB.roamPct, 'percent', true),
      },
      {
        group: 'Unit Economics & Growth',
        label: 'Annual ROI on Equity',
        aVal: `${evalA.roiAnnualPct.toFixed(1)}%`,
        bVal: `${evalB.roiAnnualPct.toFixed(1)}%`,
        ...numDelta(evalA.roiAnnualPct, evalB.roiAnnualPct, 'percent', true),
      },
      {
        group: 'Bankability (36M)',
        label: 'Model Health Score (0–100)',
        aVal: `${repA.healthScore}/100`,
        bVal: `${repB.healthScore}/100`,
        ...numDelta(repA.healthScore, repB.healthScore, 'score', true),
      },
      {
        group: 'Bankability (36M)',
        label: 'Bank DSCR',
        aVal: dscrA !== null ? `${dscrA.toFixed(2)}x (${evalA.diligence.bankabilityVerdict})` : 'Debt-Free',
        bVal: dscrB !== null ? `${dscrB.toFixed(2)}x (${evalB.diligence.bankabilityVerdict})` : 'Debt-Free',
        ...dscrDelta,
      },
      {
        group: 'Bankability (36M)',
        label: '36M Ramp Funding Gap',
        aVal: formatCurrency(evalA.diligence.fundingGap, c, true),
        bVal: formatCurrency(evalB.diligence.fundingGap, c, true),
        ...numDelta(evalA.diligence.fundingGap, evalB.diligence.fundingGap, 'currency', false),
      },
      {
        group: 'Bankability (36M)',
        label: 'Equity Cash Payback',
        aVal: pbA !== null ? `${pbA.toFixed(1)} mo` : 'N/A',
        bVal: pbB !== null ? `${pbB.toFixed(1)} mo` : 'N/A',
        ...pbDelta,
      },
      {
        group: 'Bankability (36M)',
        label: '10Y Property / Total Wealth CAGR',
        aVal: evalA.assetGrowth.config.enabled ? `${evalA.assetGrowth.totalReturnCagrPct.toFixed(1)}%` : 'Disabled',
        bVal: evalB.assetGrowth.config.enabled ? `${evalB.assetGrowth.totalReturnCagrPct.toFixed(1)}%` : 'Disabled',
        ...(evalA.assetGrowth.config.enabled && evalB.assetGrowth.config.enabled
          ? numDelta(
              evalA.assetGrowth.totalReturnCagrPct,
              evalB.assetGrowth.totalReturnCagrPct,
              'percent',
              true
            )
          : { deltaStr: '—', deltaTone: 'neutral' as const }),
      },
    ];
  }, [evalA, evalB, repA, repB, c]);

  const swapModels = () => {
    setModelAId(modelB.id);
    setModelBId(modelA.id);
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header & Model Selectors */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 sm:text-lg dark:text-slate-100">
              <GitCompareArrows className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Side-by-Side Scenario &amp; Business Comparison
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Compare any two saved models (e.g. Bootstrap vs Bank Loan, Old Pricing vs New Pricing, or PG vs Housing Rental).
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onCloneModel(modelA);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" /> Clone Model A as New Scenario
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              Model A (Baseline)
            </label>
            <select
              value={modelA.id}
              onChange={(e) => setModelAId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.id === activeBusinessId ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={swapModels}
            className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            title="Swap Model A & Model B"
          >
            <ArrowRightLeft className="h-4 w-4" />
          </button>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Model B (Compare Against)
            </label>
            <select
              value={modelB.id}
              onChange={(e) => setModelBId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.id === activeBusinessId ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Quick Card Diff */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { label: 'Model A (Baseline)', biz: modelA, ev: evalA, rep: repA, tone: 'border-indigo-200 dark:border-indigo-900/60' },
          { label: 'Model B (Comparison)', biz: modelB, ev: evalB, rep: repB, tone: 'border-emerald-200 dark:border-emerald-900/60' },
        ].map((side) => (
          <div
            key={side.label}
            className={`rounded-2xl border bg-white p-4 shadow-xs dark:bg-slate-900 ${side.tone}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {side.label}
                </div>
                <div className="truncate text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {side.biz.name}
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {side.biz.industry}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectActive(side.biz.id)}
                className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                {side.biz.id === activeBusinessId ? 'Active' : 'Open to Edit'}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500">Net Profit/Mo</div>
                <div className="mono-num text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  {formatCurrency(side.ev.netProfitMonthly, side.biz.currency, true)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500">Health Score</div>
                <div className="mono-num text-xs font-extrabold text-indigo-700 dark:text-indigo-400">
                  {side.rep.healthScore}/100
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500">Bankability</div>
                <div className="truncate text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                  {side.ev.diligence.bankabilityVerdict}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Full Delta Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Financial Metric</th>
                <th className="px-4 py-3 text-right">Model A</th>
                <th className="px-4 py-3 text-right">Model B</th>
                <th className="px-4 py-3 text-right">Delta (B − A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((r, i) => {
                const showGroupHeader = i === 0 || rows[i - 1].group !== r.group;
                const deltaCls =
                  r.deltaTone === 'better'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : r.deltaTone === 'worse'
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-slate-500';
                return (
                  <React.Fragment key={`${r.group}-${r.label}`}>
                    {showGroupHeader && (
                      <tr className="bg-slate-50/70 dark:bg-slate-950/60">
                        <td
                          colSpan={4}
                          className="px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400"
                        >
                          {r.group}
                        </td>
                      </tr>
                    )}
                    <tr className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-semibold text-slate-800 dark:text-slate-200">
                        {r.label}
                      </td>
                      <td className="mono-num whitespace-nowrap px-4 py-2.5 text-right text-slate-700 dark:text-slate-300">
                        {r.aVal}
                      </td>
                      <td className="mono-num whitespace-nowrap px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {r.bVal}
                      </td>
                      <td className={`mono-num whitespace-nowrap px-4 py-2.5 text-right font-bold ${deltaCls}`}>
                        {r.deltaStr}
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
