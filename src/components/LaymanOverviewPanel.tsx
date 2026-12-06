import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { BusinessModel, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';

interface LaymanOverviewPanelProps {
  business: BusinessModel;
  evaluation: FinancialEvaluation;
  activeSectionId: string;
  onSelectSection: (sectionId: string) => void;
}

export const LaymanOverviewPanel: React.FC<LaymanOverviewPanelProps> = ({
  business,
  evaluation: e,
  activeSectionId,
  onSelectSection,
}) => {
  const c = business.currency;
  const isProfitable = e.netProfitMonthly > 0;
  const isBreakEven = Math.abs(e.netProfitMonthly) < 1;

  const profitPer100 =
    e.netRevenueMonthly > 0
      ? Math.round((e.netProfitMonthly / e.netRevenueMonthly) * 100)
      : 0;

  const findSectionId = (kind: string, fallbackIdx: number) =>
    business.sections.find((s) => s.kind === kind)?.id ??
    business.sections[fallbackIdx]?.id ??
    '';

  const items = [
    {
      id: findSectionId('capital', 0),
      num: '1',
      title: 'Startup Money & Loans',
      metric: formatCurrency(e.initialCashSurplus, c, true),
      metricLabel: 'Day-1 Cash',
      ok: e.initialCashSurplus >= 0,
      summary: `Put in ${formatCurrency(e.equityCapital, c, true)} own cash + ${formatCurrency(
        e.loanPrincipal,
        c,
        true
      )} loan. Setup takes ${formatCurrency(e.oneTimeSetupCost, c, true)}, leaving ${formatCurrency(
        e.initialCashSurplus,
        c,
        true
      )} cash.${e.monthlyLoanEmi > 0 ? ` Loan EMI is ${formatCurrency(e.monthlyLoanEmi, c)}/mo.` : ''}`,
    },
    {
      id: findSectionId('revenue', 1),
      num: '2',
      title: 'Sales & Pricing',
      metric: formatCurrency(e.netRevenueMonthly, c, true),
      metricLabel: 'Sales / mo',
      ok: e.netRevenueMonthly > 0,
      summary: `${e.monthlyUnits.toLocaleString()} orders at ${formatCurrency(
        e.ticketPrice,
        c
      )}${
        e.additionalRecurringRevenueMonthly > 0
          ? ` + ${formatCurrency(e.additionalRecurringRevenueMonthly, c, true)} extra`
          : ''
      } brings ${formatCurrency(e.netRevenueMonthly, c, true)}/mo after discounts.`,
    },
    {
      id: findSectionId('cogs', 2),
      num: '3',
      title: 'Direct Cost to Fulfill',
      metric: `${e.grossMarginPct.toFixed(0)}%`,
      metricLabel: 'Kept after COGS',
      ok: e.grossMarginPct >= 30,
      summary: `Materials, delivery & fees cost ${formatCurrency(
        e.totalCogsMonthly,
        c,
        true
      )}/mo, leaving ${formatCurrency(e.grossProfitMonthly, c, true)}/mo gross profit.`,
    },
    {
      id: findSectionId('marketing', 3),
      num: '4',
      title: 'Ads & Customer Cost',
      metric: e.blendedCac > 0 ? formatCurrency(e.blendedCac, c) : 'Organic',
      metricLabel: 'Cost / cust',
      ok: e.blendedCac === 0 || e.ltvToCacRatio >= 2.5,
      summary:
        e.totalMarketingMonthly > 0
          ? `Spending ${formatCurrency(
              e.totalMarketingMonthly,
              c,
              true
            )}/mo wins ~${Math.round(
              e.paidCustomersAcquiredMonthly || e.monthlyUnits
            )} customers (~${formatCurrency(e.blendedCac, c)} each, ${e.ltvToCacRatio.toFixed(
              1
            )}x return).`
          : 'No paid marketing spend entered; growth is organic.',
    },
    {
      id: findSectionId('opex', 4),
      num: '5',
      title: 'Staff & Monthly Bills',
      metric: formatCurrency(e.ebitdaMonthly, c, true),
      metricLabel: 'Operating cash',
      ok: e.ebitdaMonthly > 0,
      summary: `${
        e.totalHeadcount > 0
          ? `${e.totalHeadcount} staff (${formatCurrency(e.totalPayrollMonthly, c, true)}/mo total payroll) + bills`
          : 'Monthly rent, tools & bills'
      } leaves ${formatCurrency(e.ebitdaMonthly, c, true)}/mo operating profit (EBITDA).`,
    },
    {
      id: findSectionId('tax_efficiency', 5),
      num: '6',
      title: 'Taxes & True Profit',
      metric: formatCurrency(e.netProfitMonthly, c, true),
      metricLabel: 'Net / mo',
      ok: e.netProfitMonthly > 0,
      summary: `After equipment wear, interest & ${e.taxRatePct.toFixed(
        0
      )}% tax, you keep ${formatCurrency(e.netProfitMonthly, c, true)}/mo. Assets earn ${e.roamPct.toFixed(
        0
      )}%/yr (ROAM).`,
    },
    {
      id: 'sec_scale',
      num: '7',
      title: 'Growth From Profit',
      metric: formatCurrency(e.freeCashFlowAfterDebtMonthly, c, true),
      metricLabel: 'Free cash / mo',
      ok: e.scaleEvaluation.eligibleToScale,
      summary:
        e.freeCashFlowAfterDebtMonthly > 0
          ? `After paying loan principal, ${formatCurrency(
              e.freeCashFlowAfterDebtMonthly,
              c,
              true
            )}/mo real cash stays in bank (${formatCurrency(
              e.scaleEvaluation.monthlyReinvestableBudget,
              c,
              true
            )}/mo to reinvest).`
          : `Cash flow after debt is ${formatCurrency(
              e.freeCashFlowAfterDebtMonthly,
              c,
              true
            )}/mo — fix profit before reinvesting.`,
    },
  ];

  return (
    <div className="space-y-3">
      {/* Profitability Hero Verdict */}
      <div
        className={`rounded-xl border p-3.5 ${
          isProfitable
            ? 'border-emerald-200 bg-emerald-50/70'
            : isBreakEven
            ? 'border-amber-200 bg-amber-50/70'
            : 'border-rose-200 bg-rose-50/70'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
              isProfitable
                ? 'bg-emerald-600 text-white'
                : isBreakEven
                ? 'bg-amber-500 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            {isProfitable ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : isBreakEven ? (
              <AlertTriangle className="h-3 w-3" />
            ) : (
              <XCircle className="h-3 w-3" />
            )}
            {isProfitable
              ? 'Profitable Business'
              : isBreakEven
              ? 'Break-Even'
              : 'Not Profitable Yet'}
          </span>
          <span className="text-[10px] font-bold text-slate-500">
            At a Glance
          </span>
        </div>

        <div
          className={`mono-num mt-2 text-lg font-black ${
            isProfitable
              ? 'text-emerald-800'
              : isBreakEven
              ? 'text-amber-800'
              : 'text-rose-800'
          }`}
        >
          {isProfitable ? '+' : ''}
          {formatCurrency(e.netProfitMonthly, c)} / mo
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
          {isProfitable
            ? `Every ${c.symbol}100 of sales leaves ~${c.symbol}${profitPer100} in pure profit after all costs, staff, loan interest & tax.`
            : e.breakEvenUnitsMonthly !== null
            ? `Currently losing ${formatCurrency(
                Math.abs(e.netProfitMonthly),
                c
              )}/mo. You need ~${Math.ceil(
                e.breakEvenUnitsMonthly
              )} orders/mo to break even.`
            : 'Sales do not yet cover direct delivery costs.'}
        </p>
      </div>

      {/* Plain-English All-Sections Summary */}
      <div>
        <div className="mb-2 flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <Sparkles className="h-3 w-3 text-indigo-600" />
          Simple Overview (All Sections)
        </div>

        <div className="space-y-2">
          {items.map((item) => {
            const isSelected = activeSectionId === item.id;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => item.id && onSelectSection(item.id)}
                className={`w-full rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-indigo-300 bg-indigo-50/70'
                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        item.ok ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    <span className="text-xs font-bold text-slate-900">
                      {item.num}. {item.title}
                    </span>
                  </div>
                  <div className="text-right">
                    <div
                      className={`mono-num text-xs font-extrabold ${
                        item.ok ? 'text-slate-900' : 'text-rose-700'
                      }`}
                    >
                      {item.metric}
                    </div>
                    <div className="text-[9px] font-medium text-slate-400">
                      {item.metricLabel}
                    </div>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                  {item.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
