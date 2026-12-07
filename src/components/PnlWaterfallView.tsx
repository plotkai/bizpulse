import React from 'react';
import { Layers, ArrowRight, Gauge, Landmark, Repeat } from 'lucide-react';
import { CurrencyConfig, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';

interface PnlWaterfallViewProps {
  evaluation: FinancialEvaluation;
  currency: CurrencyConfig;
}

export const PnlWaterfallView: React.FC<PnlWaterfallViewProps> = ({
  evaluation: e,
  currency,
}) => {
  const maxBase = Math.max(1, e.totalGrossRevenueMonthly, e.netRevenueMonthly);

  return (
    <div className="space-y-6">
      {/* Top 3 Capital & Unit Economics Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* ROAM DuPont Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
            <Gauge className="h-4 w-4" /> ROAM & Capital Efficiency
          </div>
          <p className="mt-1 text-xs text-slate-500">
            ROAM = Annual Net Profit ÷ Managed Assets (Setup CapEx + Working Capital/Land base — distinct from GAAP ROA or ROIC)
          </p>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
            <div>
              <div className="text-[11px] text-slate-500">Net Margin</div>
              <div className="mono-num text-sm font-bold text-slate-900">
                {e.netProfitMarginPct.toFixed(1)}%
              </div>
            </div>
            <span className="text-slate-400">×</span>
            <div>
              <div className="text-[11px] text-slate-500">Asset Turnover</div>
              <div className="mono-num text-sm font-bold text-slate-900">
                {e.assetTurnoverAnnual.toFixed(2)}x
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
            <div className="text-right">
              <div className="text-[11px] font-semibold text-indigo-600">ROAM</div>
              <div
                className={`mono-num text-lg font-extrabold ${
                  e.roamPct >= 15
                    ? 'text-emerald-700'
                    : e.roamPct > 0
                    ? 'text-amber-700'
                    : 'text-rose-700'
                }`}
              >
                {e.roamPct.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Managed Assets Base</span>
              <span className="mono-num font-semibold text-slate-900">
                {formatCurrency(e.totalManagedAssets, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Annual ROI on Equity</span>
              <span className="mono-num font-semibold text-slate-900">
                {e.roiAnnualPct.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between">
              <span>ROIC (After-Tax EBIT / Capital)</span>
              <span className="mono-num font-semibold text-slate-900">
                {e.roicAnnualPct.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Unit Economics & CAC */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <Repeat className="h-4 w-4" /> Unit Economics (CAC & LTV)
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Per-unit contribution, acquisition efficiency, and customer payback
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="text-[11px] text-slate-500">Effective Ticket</div>
              <div className="mono-num text-sm font-bold text-slate-900">
                {formatCurrency(e.effectiveAov, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="text-[11px] text-slate-500">Contribution / Unit</div>
              <div className="mono-num text-sm font-bold text-emerald-700">
                {formatCurrency(e.contributionMarginPerUnit, currency)} (
                {e.contributionMarginPct.toFixed(0)}%)
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="text-[11px] text-slate-500">Blended CAC</div>
              <div className="mono-num text-sm font-bold text-slate-900">
                {formatCurrency(e.blendedCac, currency)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="text-[11px] text-slate-500">LTV : CAC Ratio</div>
              <div
                className={`mono-num text-sm font-bold ${
                  e.ltvToCacRatio >= 3
                    ? 'text-emerald-700'
                    : e.ltvToCacRatio >= 1.5
                    ? 'text-amber-700'
                    : 'text-rose-700'
                }`}
              >
                {e.blendedCac > 0 ? `${e.ltvToCacRatio.toFixed(2)}x` : 'Organic'}
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>ROAS (Net Rev ÷ Ad Spend)</span>
              <span className="mono-num font-semibold text-slate-900">
                {e.adSpendMonthly > 0 ? `${e.roas.toFixed(2)}x` : 'No Ads'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>CAC Payback Period</span>
              <span className="mono-num font-semibold text-slate-900">
                {e.cacPaybackMonths > 0
                  ? `${e.cacPaybackMonths.toFixed(1)} months`
                  : 'Immediate'}
              </span>
            </div>
          </div>
        </div>

        {/* Debt, Break-Even & Runway */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
            <Landmark className="h-4 w-4" /> Debt, Break-Even & Payback
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Monthly debt obligations, break-even safety margin, and capital recovery
          </p>

          <div className="mt-4 space-y-2 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Initial Equity + Loan Funding</span>
              <span className="mono-num font-semibold text-slate-900">
                {formatCurrency(e.totalFunding, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Day-1 Cash After Setup</span>
              <span
                className={`mono-num font-semibold ${
                  e.initialCashSurplus >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCurrency(e.initialCashSurplus, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Monthly Loan EMI</span>
              <span className="mono-num font-semibold text-slate-900">
                {formatCurrency(e.monthlyLoanEmi, currency)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Operating / Cash Break-Even</span>
              <span className="mono-num font-semibold text-indigo-700">
                {e.breakEvenUnitsMonthly !== null
                  ? `${Math.ceil(e.breakEvenUnitsMonthly)} / ${Math.ceil(
                      e.cashBreakEvenUnitsMonthly ?? e.breakEvenUnitsMonthly
                    )} units`
                  : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Margin of Safety / DSCR</span>
              <span className="mono-num font-semibold text-slate-900">
                {e.marginOfSafetyPct !== null ? `${e.marginOfSafetyPct.toFixed(1)}%` : 'N/A'}
                {e.diligence.dscr !== null ? ` · DSCR ${e.diligence.dscr.toFixed(2)}x` : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span>36M Equity Payback / NPV</span>
              <span className="mono-num font-semibold text-slate-900">
                {e.diligence.equityPaybackMonth36 !== null
                  ? `Month ${e.diligence.equityPaybackMonth36}`
                  : '> 36 mo'}{' '}
                · {formatCurrency(e.diligence.npv36m, currency, true)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Ramp Peak Need & CCC</span>
              <span className="mono-num font-semibold text-slate-900">
                {formatCurrency(e.diligence.peakTotalCapitalRequired, currency, true)} ·{' '}
                {e.diligence.cashConversionCycleDays}d CCC
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Full P&L Waterfall Statement */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Complete Step-by-Step P&L & Cash Flow Waterfall
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Every step from top-line Gross Revenue down to EBITDA, EBIT, Net Profit, and Free Cash Flow after Debt Principal.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3">Line Item & Formula</th>
                <th className="px-4 py-3">Keyword</th>
                <th className="px-4 py-3 text-right">Monthly</th>
                <th className="px-4 py-3 text-right">Annual (×12)</th>
                <th className="px-6 py-3 w-48">% of Net Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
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
                      isSummaryRow ? 'bg-slate-50/80 font-semibold' : 'hover:bg-slate-50/40'
                    }
                  >
                    <td className="px-6 py-3">
                      <div className="font-semibold text-slate-900">
                        {step.label}
                      </div>
                      <div className="mono-num text-[11px] text-slate-500">
                        {step.formula} → {step.expression}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {step.explanation}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {step.keyword && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {step.keyword}
                        </span>
                      )}
                    </td>
                    <td
                      className={`mono-num px-4 py-3 text-right font-bold ${
                        step.result < 0
                          ? 'text-rose-600'
                          : isSummaryRow
                          ? 'text-emerald-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {formatCurrency(step.result, currency)}
                    </td>
                    <td className="mono-num px-4 py-3 text-right text-slate-600">
                      {formatCurrency(annual, currency)}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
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
                        <span className="mono-num w-14 text-right text-xs text-slate-600">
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
