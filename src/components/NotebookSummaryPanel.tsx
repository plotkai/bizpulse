import React from 'react';
import { ReceiptText, CheckCircle2, AlertTriangle } from 'lucide-react';
import { BusinessModel, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface NotebookSummaryPanelProps {
  business: BusinessModel;
  evaluation: FinancialEvaluation;
  onSelectSection: (sectionId: string) => void;
}

export const NotebookSummaryPanel: React.FC<NotebookSummaryPanelProps> = ({
  business,
  evaluation: e,
  onSelectSection,
}) => {
  const c = business.currency;
  const isProfitable = e.netProfitMonthly > 0 && e.freeCashFlowAfterDebtMonthly > 0;
  const isPaperProfit = e.netProfitMonthly > 0 && !isProfitable;

  const customSections = business.sections.filter((s) => s.kind === 'custom');

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ReceiptText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Financial Summary
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Plain-English business math
            </p>
          </div>
        </div>
      </div>

      {/* First Answer: Is this business profitable? */}
      <div
        className={`rounded-xl border p-3 ${
          isProfitable
            ? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-800/80 dark:bg-emerald-950/40'
            : isPaperProfit
            ? 'border-amber-200 bg-amber-50/80 dark:border-amber-800/80 dark:bg-amber-950/40'
            : 'border-rose-200 bg-rose-50/80 dark:border-rose-800/80 dark:bg-rose-950/40'
        }`}
      >
        <div className="flex items-center gap-1.5 text-xs font-extrabold">
          {isProfitable ? (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-900 dark:text-emerald-200">
                Yes, Business is Profitable
              </span>
            </>
          ) : isPaperProfit ? (
            <>
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="text-amber-900 dark:text-amber-200">
                Profitable, Tight Cash After Loan
              </span>
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span className="text-rose-900 dark:text-rose-200">
                Not Profitable Yet
              </span>
            </>
          )}
        </div>
        <p className="mt-1 text-[11px] leading-snug text-slate-700 dark:text-slate-300">
          {e.netProfitMonthly >= 0 ? (
            <>
              Net kept:{' '}
              <span className="mono-num font-bold text-slate-900 dark:text-white">
                {formatCurrency(e.netProfitMonthly, c)}/mo
              </span>{' '}
              ({e.netProfitMarginPct.toFixed(1)}% margin)
            </>
          ) : (
            <>
              Loss:{' '}
              <span className="mono-num font-bold text-rose-700 dark:text-rose-400">
                {formatCurrency(Math.abs(e.netProfitMonthly), c)}/mo
              </span>{' '}
              · Break-even:{' '}
              <span className="mono-num font-bold dark:text-white">
                {e.breakEvenUnitsMonthly ? Math.ceil(e.breakEvenUnitsMonthly) : 'more'}
              </span>{' '}
              orders/mo
            </>
          )}
        </p>
      </div>

      {/* Notebook Ledger Steps */}
      <div className="space-y-2.5 text-xs">
        {/* Step 1: Startup Capital */}
        <button
          type="button"
          onClick={() => onSelectSection(business.sections[0]?.id ?? '')}
          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-500/50 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            1. Money Put In (Day 0)
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Your Money + Loan</span>
              <span className="mono-num font-semibold text-slate-900 dark:text-slate-200">
                {formatCurrency(e.totalFunding, c)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Less: One-Time Setup</span>
              <span className="mono-num text-rose-600 dark:text-rose-400">
                −{formatCurrency(e.oneTimeSetupCost, c)}
              </span>
            </div>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100">
              <span>= Cash Buffer Left</span>
              <span className="mono-num">
                {formatCurrency(e.initialCashSurplus, c)}
              </span>
            </div>
            {e.monthlyLoanEmi > 0 && (
              <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
                <span>Monthly Loan EMI</span>
                <span className="mono-num">{formatCurrency(e.monthlyLoanEmi, c)}/mo</span>
              </div>
            )}
          </div>
        </button>

        {/* Step 2: Monthly Inflow */}
        <button
          type="button"
          onClick={() => onSelectSection(business.sections[1]?.id ?? '')}
          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-500/50 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            2. Monthly Sales Coming In
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>
                {formatCurrency(e.ticketPrice, c)} × {e.monthlyUnits} orders
                {e.additionalRecurringRevenueMonthly > 0 ? ' + extra' : ''}
              </span>
              <span className="mono-num font-semibold text-slate-900 dark:text-slate-200">
                {formatCurrency(e.totalGrossRevenueMonthly, c)}
              </span>
            </div>
            {e.discountRefundAmountMonthly > 0 && (
              <div className="flex justify-between">
                <span>Less: Discounts/Refunds ({e.discountRefundRatePct}%)</span>
                <span className="mono-num text-rose-600 dark:text-rose-400">
                  −{formatCurrency(e.discountRefundAmountMonthly, c)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100">
              <span>= Net Sales / Month</span>
              <span className="mono-num text-indigo-700 dark:text-indigo-400">
                {formatCurrency(e.netRevenueMonthly, c)}
              </span>
            </div>
          </div>
        </button>

        {/* Step 3: Direct Cost */}
        <button
          type="button"
          onClick={() => onSelectSection(business.sections[2]?.id ?? '')}
          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-500/50 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            3. Cost to Make & Deliver
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Materials, Fees & Direct Staff</span>
              <span className="mono-num text-rose-600 dark:text-rose-400">
                −{formatCurrency(e.totalCogsMonthly, c)}
              </span>
            </div>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100">
              <span>= Left Over (Gross Profit)</span>
              <span
                className={`mono-num ${
                  e.grossProfitMonthly >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {formatCurrency(e.grossProfitMonthly, c)} ({e.grossMarginPct.toFixed(0)}%)
              </span>
            </div>
          </div>
        </button>

        {/* Step 4 & 5: Ads + Running Expenses -> EBITDA */}
        <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            4 & 5. Ads & Office / Shop Bills
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => onSelectSection(business.sections[3]?.id ?? '')}
              className="flex w-full justify-between hover:text-indigo-700 dark:hover:text-indigo-400 cursor-pointer"
            >
              <span>Less: Ads & Getting Customers</span>
              <span className="mono-num text-rose-600 dark:text-rose-400">
                −{formatCurrency(e.totalMarketingMonthly, c)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSelectSection(business.sections[4]?.id ?? '')}
              className="flex w-full justify-between hover:text-indigo-700 dark:hover:text-indigo-400 cursor-pointer"
            >
              <span>Less: Rent, Bills & Staff ({e.totalHeadcount})</span>
              <span className="mono-num text-rose-600 dark:text-rose-400">
                −{formatCurrency(e.totalOpexMonthly, c)}
              </span>
            </button>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100">
              <span>= Operating Profit (EBITDA)</span>
              <span
                className={`mono-num ${
                  e.ebitdaMonthly >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {formatCurrency(e.ebitdaMonthly, c)} ({e.ebitdaMarginPct.toFixed(0)}%)
              </span>
            </div>
          </div>
        </div>

        {/* Step 6: Interest, Wear & Tear, Tax -> Final Profit */}
        <button
          type="button"
          onClick={() => onSelectSection(business.sections[5]?.id ?? '')}
          className="w-full rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-2.5 text-left hover:border-indigo-300 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:hover:border-indigo-500/50 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            6. Wear & Tear, Loan & Tax → Take-Home
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>
                Wear & Tear + Interest +{' '}
                {e.incomeTaxEnabled ? `Tax (${e.taxRatePct}%)` : 'Tax (Off)'}
              </span>
              <span className="mono-num text-rose-600 dark:text-rose-400">
                −{formatCurrency(e.depreciationMonthly + e.monthlyLoanInterestAvg + e.taxMonthly, c)}
              </span>
            </div>
            {e.gstEnabled && (
              <div className="flex justify-between text-[10px] text-indigo-700 dark:text-indigo-300">
                <span>
                  GST Remittance ({e.gstRatePct}% · {e.gstInputCreditPct}% ITC)
                </span>
                <span className="mono-num font-semibold">
                  {formatCurrency(e.netGstPayableMonthly, c)}/mo
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-indigo-200/70 pt-1 text-xs font-extrabold text-slate-900 dark:border-slate-700 dark:text-white">
              <span>= Final Net Profit / Mo</span>
              <span
                className={`mono-num ${
                  e.netProfitMonthly >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {formatCurrency(e.netProfitMonthly, c)}
              </span>
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              <span>Cash in Hand (after Loan Principal)</span>
              <span className="mono-num">
                {formatCurrency(e.freeCashFlowAfterDebtMonthly, c)}/mo
              </span>
            </div>
          </div>
        </button>

        {customSections.length > 0 && (
          <div className="rounded-xl border border-violet-200 bg-violet-50/40 px-2.5 py-2 text-[11px] text-violet-900 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-200">
            Includes {customSections.length} custom section(s) automatically rolled into the numbers above.
          </div>
        )}

        {/* Plain-English Health & Bank Check */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <span>Min Sales to Break Even</span>
              <HelpTooltip
                title="Operating vs Cash Break-Even"
                body="Minimum monthly sales needed so you don't lose money (Operating), and enough cash to also pay loan EMIs (Cash)."
                align="right"
              />
            </span>
            <span className="mono-num font-bold text-slate-900 dark:text-slate-100">
              {e.breakEvenUnitsMonthly !== null
                ? `${Math.ceil(e.breakEvenUnitsMonthly)} / ${Math.ceil(e.cashBreakEvenUnitsMonthly ?? e.breakEvenUnitsMonthly)}`
                : 'N/A'}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <span>Monthly Burn / Runway</span>
              <HelpTooltip
                title="Burn Rate & Cash Runway"
                body="Shows monthly cash loss if spending exceeds sales (after loan EMIs) and how long Day-1 cash lasts."
                align="right"
              />
            </span>
            <span
              className={`mono-num font-bold ${
                e.burnRateMonthly > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {e.burnRateMonthly > 0
                ? `${formatCurrency(e.burnRateMonthly, c, true)}/mo · ${
                    e.runwayMonths !== null ? `${e.runwayMonths.toFixed(1)} mo` : '0 mo'
                  }`
                : 'No Burn (Self-Sustaining)'}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <span>Loan Safety (DSCR)</span>
              <HelpTooltip
                title="Debt Service Coverage Ratio"
                body="How many times your operating cash covers monthly bank loan EMIs. Banks usually look for 1.50x or higher."
                align="right"
              />
            </span>
            <span
              className={`mono-num font-bold ${
                e.diligence.dscr === null
                  ? 'text-slate-700 dark:text-slate-200'
                  : e.diligence.dscr >= 1.5
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : e.diligence.dscr >= 1.15
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {e.diligence.dscr !== null
                ? `${e.diligence.dscr.toFixed(2)}x (${e.diligence.bankabilityVerdict})`
                : 'Debt-Free'}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <span>Early Ramp Cash Check</span>
              <HelpTooltip
                title="36-Month Ramp & Cash Check"
                body="Simulates slow initial launch months + waiting for client payments to verify whether your Day-1 funding is enough."
                align="right"
              />
            </span>
            <span
              className={`mono-num font-bold ${
                e.diligence.fundingGap > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {e.diligence.fundingGap > 0
                ? `Short ${formatCurrency(e.diligence.fundingGap, c)}`
                : 'Fully Funded'}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <span>Cash Stuck Cycle (CCC)</span>
              <HelpTooltip
                title="Cash Conversion Cycle"
                body="Average days cash stays tied up in inventory and unpaid customer invoices before arriving in your bank."
                align="right"
              />
            </span>
            <span className="mono-num font-bold text-slate-900 dark:text-slate-100">
              {e.diligence.cashConversionCycleDays} days
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <span>Recover Money & Return</span>
              <HelpTooltip
                title="Equity Payback & 36M IRR"
                body="Months needed to recover owner cash put in, plus annualized return (IRR) over 3 years."
                align="right"
              />
            </span>
            <span className="mono-num font-bold text-slate-900 dark:text-slate-100">
              {e.diligence.equityPaybackMonth36 !== null
                ? `${e.diligence.equityPaybackMonth36} mo`
                : '>36 mo'}
              {e.diligence.irrAnnualPct !== null
                ? ` · ${e.diligence.irrAnnualPct.toFixed(0)}% IRR`
                : ''}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <span>Return on Assets (ROAM)</span>
              <HelpTooltip
                title="Return on Assets Managed"
                body="Annual profit divided by total equipment + working capital tied up in the business."
                align="right"
              />
            </span>
            <span className="mono-num font-bold text-slate-900 dark:text-slate-100">
              {e.roamPct.toFixed(1)}%
            </span>
          </div>
          {e.assetGrowth.config.enabled && (
            <div className="mt-1 flex items-center justify-between text-emerald-700 dark:text-emerald-400">
              <span className="inline-flex items-center gap-1">
                <span>
                  {e.assetGrowth.config.horizonYears}Y Rental Yield + Growth
                </span>
                <HelpTooltip
                  title="Rental Yield & Asset Appreciation"
                  body="Shows annual Net Rental Yield (cap rate) plus long-term combined CAGR including property/land appreciation."
                  align="right"
                />
              </span>
              <span className="mono-num font-bold">
                {e.assetGrowth.netRentalYieldPct.toFixed(1)}% ·{' '}
                {e.assetGrowth.totalReturnCagrPct.toFixed(1)}% CAGR
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
