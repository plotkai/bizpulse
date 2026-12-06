import React from 'react';
import { NotebookPen, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { BusinessModel, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';

interface NotebookSummaryPanelProps {
  business: BusinessModel;
  evaluation: FinancialEvaluation;
  onSelectSection: (sectionId: string) => void;
  onOpenReport: () => void;
}

export const NotebookSummaryPanel: React.FC<NotebookSummaryPanelProps> = ({
  business,
  evaluation: e,
  onSelectSection,
  onOpenReport,
}) => {
  const c = business.currency;
  const isProfitable = e.netProfitMonthly > 0 && e.freeCashFlowAfterDebtMonthly > 0;
  const isPaperProfit = e.netProfitMonthly > 0 && !isProfitable;

  const customSections = business.sections.filter((s) => s.kind === 'custom');

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-amber-200/80 pb-2.5">
        <div className="flex items-center gap-2">
          <NotebookPen className="h-4 w-4 text-amber-700" />
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              Notebook Maths
            </h3>
            <p className="text-[11px] text-slate-500">
              Simple pen-and-paper summary
            </p>
          </div>
        </div>
      </div>

      {/* First Answer: Is this business profitable? */}
      <div
        className={`rounded-xl border p-3 ${
          isProfitable
            ? 'border-emerald-200 bg-emerald-50/80'
            : isPaperProfit
            ? 'border-amber-200 bg-amber-50/80'
            : 'border-rose-200 bg-rose-50/80'
        }`}
      >
        <div className="flex items-center gap-1.5 text-xs font-extrabold">
          {isProfitable ? (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="text-emerald-900">Yes, Business is Profitable</span>
            </>
          ) : isPaperProfit ? (
            <>
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span className="text-amber-900">Profitable, Tight Cash After Loan</span>
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span className="text-rose-900">Not Profitable Yet</span>
            </>
          )}
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
          {e.netProfitMonthly >= 0 ? (
            <>
              After paying every cost, staff salary, loan interest & tax, you keep{' '}
              <span className="mono-num font-bold text-slate-900">
                {formatCurrency(e.netProfitMonthly, c)}/mo
              </span>{' '}
              ({e.netProfitMarginPct.toFixed(1)}% of sales).
            </>
          ) : (
            <>
              Right now expenses exceed sales by{' '}
              <span className="mono-num font-bold text-rose-700">
                {formatCurrency(Math.abs(e.netProfitMonthly), c)}/mo
              </span>
              . You need{' '}
              <span className="mono-num font-bold">
                {e.breakEvenUnitsMonthly ? Math.ceil(e.breakEvenUnitsMonthly) : 'more'}
              </span>{' '}
              monthly orders to break even.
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
          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-indigo-200 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            1. Money Put In (Day 0)
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
            <div className="flex justify-between">
              <span>Your Money + Loan</span>
              <span className="mono-num font-semibold text-slate-900">
                {formatCurrency(e.totalFunding, c)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Less: One-Time Setup</span>
              <span className="mono-num text-rose-600">
                −{formatCurrency(e.oneTimeSetupCost, c)}
              </span>
            </div>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900">
              <span>= Cash Buffer Left</span>
              <span className="mono-num">
                {formatCurrency(e.initialCashSurplus, c)}
              </span>
            </div>
            {e.monthlyLoanEmi > 0 && (
              <div className="flex justify-between text-[10px] text-slate-500">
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
          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-indigo-200 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            2. Monthly Sales Coming In
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
            <div className="flex justify-between">
              <span>
                {formatCurrency(e.ticketPrice, c)} × {e.monthlyUnits} orders
                {e.additionalRecurringRevenueMonthly > 0 ? ' + extra' : ''}
              </span>
              <span className="mono-num font-semibold text-slate-900">
                {formatCurrency(e.totalGrossRevenueMonthly, c)}
              </span>
            </div>
            {e.discountRefundAmountMonthly > 0 && (
              <div className="flex justify-between">
                <span>Less: Discounts/Refunds ({e.discountRefundRatePct}%)</span>
                <span className="mono-num text-rose-600">
                  −{formatCurrency(e.discountRefundAmountMonthly, c)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900">
              <span>= Net Sales / Month</span>
              <span className="mono-num text-indigo-700">
                {formatCurrency(e.netRevenueMonthly, c)}
              </span>
            </div>
          </div>
        </button>

        {/* Step 3: Direct Cost */}
        <button
          type="button"
          onClick={() => onSelectSection(business.sections[2]?.id ?? '')}
          className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-left hover:border-indigo-200 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            3. Cost to Make & Deliver
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
            <div className="flex justify-between">
              <span>Materials, Fees & Direct Staff</span>
              <span className="mono-num text-rose-600">
                −{formatCurrency(e.totalCogsMonthly, c)}
              </span>
            </div>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900">
              <span>= Left Over (Gross Profit)</span>
              <span
                className={`mono-num ${
                  e.grossProfitMonthly >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCurrency(e.grossProfitMonthly, c)} ({e.grossMarginPct.toFixed(0)}%)
              </span>
            </div>
          </div>
        </button>

        {/* Step 4 & 5: Ads + Running Expenses -> EBITDA */}
        <div className="rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            4 & 5. Ads & Office / Shop Bills
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
            <button
              type="button"
              onClick={() => onSelectSection(business.sections[3]?.id ?? '')}
              className="flex w-full justify-between hover:text-indigo-700 cursor-pointer"
            >
              <span>Less: Ads & Getting Customers</span>
              <span className="mono-num text-rose-600">
                −{formatCurrency(e.totalMarketingMonthly, c)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSelectSection(business.sections[4]?.id ?? '')}
              className="flex w-full justify-between hover:text-indigo-700 cursor-pointer"
            >
              <span>Less: Rent, Bills & Staff ({e.totalHeadcount})</span>
              <span className="mono-num text-rose-600">
                −{formatCurrency(e.totalOpexMonthly, c)}
              </span>
            </button>
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1 font-bold text-slate-900">
              <span>= Operating Profit (EBITDA)</span>
              <span
                className={`mono-num ${
                  e.ebitdaMonthly >= 0 ? 'text-emerald-700' : 'text-rose-700'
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
          className="w-full rounded-xl border border-slate-200 bg-amber-50/40 p-2.5 text-left hover:border-indigo-200 cursor-pointer"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            6. Wear & Tear, Loan & Tax → Take-Home
          </div>
          <div className="mt-1 space-y-0.5 text-[11px] text-slate-600">
            <div className="flex justify-between">
              <span>Wear & Tear + Interest + Tax</span>
              <span className="mono-num text-rose-600">
                −{formatCurrency(e.depreciationMonthly + e.monthlyLoanInterestAvg + e.taxMonthly, c)}
              </span>
            </div>
            <div className="flex justify-between border-t border-amber-200 pt-1 text-xs font-extrabold text-slate-900">
              <span>= Final Net Profit / Mo</span>
              <span
                className={`mono-num ${
                  e.netProfitMonthly >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCurrency(e.netProfitMonthly, c)}
              </span>
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-700">
              <span>Cash in Hand (after Loan Principal)</span>
              <span className="mono-num">
                {formatCurrency(e.freeCashFlowAfterDebtMonthly, c)}/mo
              </span>
            </div>
          </div>
        </button>

        {customSections.length > 0 && (
          <div className="rounded-xl border border-violet-200 bg-violet-50/40 px-2.5 py-2 text-[11px] text-violet-900">
            Includes {customSections.length} custom section(s) automatically rolled into the numbers above.
          </div>
        )}

        {/* Quick Layman Benchmarks */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
          <div className="flex justify-between">
            <span>Break-Even Needed</span>
            <span className="mono-num font-bold text-slate-900">
              {e.breakEvenUnitsMonthly !== null
                ? `${Math.ceil(e.breakEvenUnitsMonthly)} orders/mo`
                : 'N/A'}
            </span>
          </div>
          <div className="mt-1 flex justify-between">
            <span>Recover Initial Money</span>
            <span className="mono-num font-bold text-slate-900">
              {e.paybackPeriodOnInvestmentMonths !== null
                ? `${e.paybackPeriodOnInvestmentMonths.toFixed(1)} months`
                : 'Not yet'}
            </span>
          </div>
          <div className="mt-1 flex justify-between">
            <span>Annual Asset Return (ROAM)</span>
            <span className="mono-num font-bold text-slate-900">
              {e.roamPct.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenReport}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
      >
        Full Prediction Report & Graphs <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
