import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Percent,
  Activity,
  Rocket,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Flame,
  Target,
} from 'lucide-react';
import { CurrencyConfig, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface KpiStripProps {
  evaluation: FinancialEvaluation;
  currency: CurrencyConfig;
  onJumpToScale: () => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({
  evaluation,
  currency,
  onJumpToScale,
}) => {
  const e = evaluation;

  const isNetProfitable = e.netProfitMonthly > 0;
  const isCashPositive = e.freeCashFlowAfterDebtMonthly > 0;

  const profitabilityVerdict =
    isNetProfitable && isCashPositive
      ? {
          title: 'Profitable',
          tone: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100',
          badge: 'bg-emerald-600 text-white',
          value: `+${formatCurrency(e.netProfitMonthly, currency, true)}/mo`,
          sub: `${e.netProfitMarginPct.toFixed(1)}% net · ${formatCurrency(
            e.freeCashFlowAfterDebtMonthly,
            currency,
            true
          )} cash/mo`,
          icon: CheckCircle2,
          iconColor: 'text-emerald-600 dark:text-emerald-400',
        }
      : isNetProfitable
      ? {
          title: 'Tight Cash Flow',
          tone: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100',
          badge: 'bg-amber-500 text-white',
          value: `${formatCurrency(e.netProfitMonthly, currency, true)}/mo`,
          sub: `FCF after loan: ${formatCurrency(
            e.freeCashFlowAfterDebtMonthly,
            currency,
            true
          )}/mo`,
          icon: AlertTriangle,
          iconColor: 'text-amber-600 dark:text-amber-400',
        }
      : {
          title: 'Not Profitable',
          tone: 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100',
          badge: 'bg-rose-600 text-white',
          value: `${formatCurrency(e.netProfitMonthly, currency, true)}/mo`,
          sub: e.breakEvenUnitsMonthly
            ? `Needs ${Math.ceil(e.breakEvenUnitsMonthly)} units to break even`
            : 'Margins are negative',
          icon: AlertTriangle,
          iconColor: 'text-rose-600 dark:text-rose-400',
        };

  const VerdictIcon = profitabilityVerdict.icon;

  const rampMo = e.diligence.assumptions.rampUpMonths;
  const startPct = e.diligence.assumptions.startingVolumePct;
  const breakEvenTargetUnits = e.cashBreakEvenUnitsMonthly ?? e.breakEvenUnitsMonthly;
  const isBurningCash = e.burnRateMonthly > 0;
  const runwayTone: 'positive' | 'negative' | 'warn' | 'neutral' = isBurningCash
    ? e.runwayMonths !== null && e.runwayMonths < 6
      ? 'negative'
      : 'warn'
    : e.diligence.fundingGap > 0
    ? 'warn'
    : 'positive';
  const breakEvenTone: 'positive' | 'negative' | 'warn' | 'neutral' =
    e.breakEvenUnitsMonthly === null
      ? 'negative'
      : breakEvenTargetUnits !== null && e.monthlyUnits >= breakEvenTargetUnits
      ? 'positive'
      : e.monthlyUnits >= e.breakEvenUnitsMonthly
      ? 'warn'
      : 'negative';

  const cards: {
    label: string;
    value: string;
    sub: string;
    tone: 'positive' | 'negative' | 'warn' | 'neutral';
    icon: typeof DollarSign;
    helpTitle: string;
    helpBody: string;
    helpTip?: string;
  }[] = [
    {
      label: 'Monthly Net Sales',
      value: formatCurrency(e.netRevenueMonthly, currency, true),
      sub: `${formatCurrency(e.netRevenueAnnual, currency, true)}/yr${
        e.diligence.fundingGap > 0
          ? ` · Gap ${formatCurrency(e.diligence.fundingGap, currency, true)}`
          : ''
      }`,
      tone: e.diligence.fundingGap > 0 ? 'warn' : 'neutral',
      icon: DollarSign,
      helpTitle: 'Monthly Net Sales (Revenue)',
      helpBody: 'Total money coming in from sales each month after subtracting discounts and refunds.',
      helpTip:
        e.diligence.fundingGap > 0
          ? `Alert: You need ${formatCurrency(e.diligence.fundingGap, currency)} extra cash during your startup ramp.`
          : undefined,
    },
    {
      label: 'Burn & Runway',
      value: isBurningCash
        ? e.runwayMonths !== null
          ? `${e.runwayMonths.toFixed(1)} mo`
          : '0 mo'
        : 'No Burn',
      sub: isBurningCash
        ? `Burn ${formatCurrency(e.burnRateMonthly, currency, true)}/mo · Cash ${formatCurrency(
            e.day1CashAfterCapexGst,
            currency,
            true
          )}`
        : e.diligence.fundingGap > 0
        ? `Ramp gap ${formatCurrency(e.diligence.fundingGap, currency, true)}`
        : `+${formatCurrency(e.freeCashFlowAfterDebtMonthly, currency, true)}/mo · Cash ${formatCurrency(
            Math.max(0, e.day1CashAfterCapexGst),
            currency,
            true
          )}`,
      tone: runwayTone,
      icon: Flame,
      helpTitle: 'Cash Burn Rate & Runway',
      helpBody: isBurningCash
        ? `You are spending ${formatCurrency(e.burnRateMonthly, currency)}/mo more than you bring in (after loan EMIs). With ${formatCurrency(e.day1CashAfterCapexGst, currency)} Day-1 cash, your money lasts ${e.runwayMonths !== null ? e.runwayMonths.toFixed(1) : '0'} months.`
        : `Zero monthly cash burn! After paying all expenses and bank EMIs, you generate +${formatCurrency(e.freeCashFlowAfterDebtMonthly, currency)}/mo in cash.`,
      helpTip:
        e.diligence.fundingGap > 0
          ? `Watch out: Early slow months create a temporary ${formatCurrency(e.diligence.fundingGap, currency)} cash shortfall in Month ${e.diligence.valleyOfDeathMonth ?? 1}.`
          : 'Green means your starting cash survives the entire 36-month startup ramp.',
    },
    {
      label: 'Break-Even & Ramp',
      value:
        e.breakEvenUnitsMonthly !== null
          ? `${Math.ceil(e.breakEvenUnitsMonthly)} units`
          : 'Loss / Unit',
      sub:
        e.breakEvenUnitsMonthly !== null
          ? `Selling ${Math.round(e.monthlyUnits)} · ${
              rampMo > 0 ? `${rampMo}m ramp (${startPct}%→100%)` : 'No ramp delay'
            }`
          : 'Price < Variable Cost',
      tone: breakEvenTone,
      icon: Target,
      helpTitle: 'Break-Even Sales & Launch Ramp',
      helpBody:
        e.breakEvenUnitsMonthly !== null
          ? `You must sell at least ${Math.ceil(e.breakEvenUnitsMonthly)} units/mo to cover fixed bills & interest (${Math.ceil(e.cashBreakEvenUnitsMonthly ?? e.breakEvenUnitsMonthly)} units to also pay full loan EMIs). Ramp-up takes ${rampMo} month(s) starting at ${startPct}% of full demand.`
          : 'Variable cost exceeds selling price, so every unit sold loses money.',
      helpTip: `Current monthly volume: ${Math.round(e.monthlyUnits)} units (${
        e.marginOfSafetyPct !== null
          ? `${e.marginOfSafetyPct.toFixed(0)}% above operating break-even`
          : 'below break-even'
      }).`,
    },
    {
      label: 'Gross Margin',
      value: `${e.grossMarginPct.toFixed(1)}%`,
      sub: `CM ${e.contributionMarginPct.toFixed(0)}% · ${formatCurrency(e.grossProfitMonthly, currency, true)}/mo`,
      tone: e.grossMarginPct >= 40 ? 'positive' : e.grossMarginPct >= 25 ? 'warn' : 'negative',
      icon: Percent,
      helpTitle: 'Gross Margin & Contribution Margin',
      helpBody: 'Share of every ₹100 sale left after paying direct costs (ingredients, packaging, platform fees, delivery staff) to cover rent, ads, and profit.',
      helpTip: 'CM = Contribution Margin % (strictly variable margin per order).',
    },
    {
      label: 'EBITDA (Operating)',
      value: formatCurrency(e.ebitdaMonthly, currency, true),
      sub:
        e.diligence.dscr !== null
          ? `${e.ebitdaMarginPct.toFixed(1)}% · DSCR ${e.diligence.dscr.toFixed(2)}x`
          : `${e.ebitdaMarginPct.toFixed(1)}% EBITDA margin`,
      tone:
        e.ebitdaMonthly <= 0
          ? 'negative'
          : e.diligence.dscr !== null && e.diligence.dscr < 1.25
          ? 'warn'
          : 'positive',
      icon: e.ebitdaMonthly >= 0 ? TrendingUp : TrendingDown,
      helpTitle: 'EBITDA (Core Operating Profit)',
      helpBody: 'Monthly business profit before deducting equipment wear-and-tear (D&A), loan interest, and taxes.',
      helpTip:
        e.diligence.dscr !== null
          ? `DSCR (${e.diligence.dscr.toFixed(2)}x): Banks look for ≥ 1.50x to safely approve business loans.`
          : undefined,
    },
    {
      label: 'ROAM (Managed Assets)',
      value: `${e.roamPct.toFixed(1)}%`,
      sub:
        e.diligence.irrAnnualPct !== null
          ? `IRR ${e.diligence.irrAnnualPct.toFixed(0)}% · Turn ${e.assetTurnoverAnnual.toFixed(1)}x`
          : `Turn ${e.assetTurnoverAnnual.toFixed(2)}x · ROI ${e.roiAnnualPct.toFixed(0)}%`,
      tone: e.roamPct >= 15 ? 'positive' : e.roamPct > 0 ? 'warn' : 'negative',
      icon: Activity,
      helpTitle: 'ROAM = Annual Net Profit ÷ Managed Assets',
      helpBody:
        'Measures annual net profit divided by your Managed Assets (One-Time Setup CapEx + Working Capital / Land Reserve, falling back to Total Funding). Because Managed Assets uses gross setup capital rather than depreciated GAAP Total Assets, ROAM differs from accounting ROA and ROIC.',
      helpTip: 'Aim for > 15%–25% (or compare against ROI on Equity & ROIC in P&L Waterfall).',
    },
    {
      label: 'Unit Econ (LTV:CAC)',
      value: e.blendedCac > 0 ? `${e.ltvToCacRatio.toFixed(2)}x` : 'Organic',
      sub:
        e.blendedCac > 0
          ? `CAC ${formatCurrency(e.blendedCac, currency)} · LTV ${formatCurrency(e.ltv, currency)}`
          : `Break-even ${e.breakEvenUnitsMonthly ? Math.ceil(e.breakEvenUnitsMonthly) + ' units' : 'N/A'}`,
      tone:
        e.blendedCac === 0
          ? 'neutral'
          : e.ltvToCacRatio >= 3
          ? 'positive'
          : e.ltvToCacRatio >= 1.5
          ? 'warn'
          : 'negative',
      icon: ShieldCheck,
      helpTitle: 'LTV : CAC Ratio',
      helpBody: 'Compares how much total profit one customer brings over their lifetime (LTV) vs what you paid in marketing to win them (CAC).',
      helpTip: 'Healthy target: ≥ 3.0x (customer earns at least 3× what it cost to acquire them).',
    },
  ];

  const toneStyles = {
    positive: 'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100',
    negative: 'border-rose-200 bg-rose-50/40 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300',
    warn: 'border-amber-200 bg-amber-50/40 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300',
    neutral: 'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100',
  };

  const scaleStatus =
    e.scaleEvaluation.readinessTier === 'ready'
      ? {
          dot: 'bg-emerald-500',
          title: 'Ready to Scale',
          detail: `${formatCurrency(e.scaleEvaluation.monthlyReinvestableBudget, currency, true)}/mo reinvest`,
        }
      : e.scaleEvaluation.readinessTier === 'cautious'
      ? {
          dot: 'bg-amber-500',
          title: 'Build Reserve',
          detail: `${formatCurrency(e.freeCashFlowAfterDebtMonthly, currency, true)}/mo cash`,
        }
      : {
          dot: 'bg-rose-500',
          title: 'Hold Scale',
          detail: 'Reach profit first',
        };

  return (
    <div className="space-y-2 sm:grid sm:grid-cols-[repeat(auto-fit,minmax(138px,1fr))] sm:gap-2 sm:space-y-0">
      {/* 1. Primary Profitability Verdict Card */}
      <div
        className={`min-w-0 overflow-hidden rounded-xl border px-3 py-2 shadow-xs ${profitabilityVerdict.tone}`}
      >
        <div className="flex min-w-0 items-center justify-between gap-1 text-[10px] font-bold uppercase tracking-wider">
          <div className="flex min-w-0 items-center gap-1">
            <span className={`truncate rounded px-1.5 py-0.5 ${profitabilityVerdict.badge}`}>
              {profitabilityVerdict.title}
            </span>
            <HelpTooltip
              title="Bottom-Line Profit & Cash"
              body="Shows monthly Net Profit (on paper) and real spendable Cash after paying loan principal."
              placement="bottom"
              align="left"
            />
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="text-[10px] font-semibold opacity-75 sm:hidden">
              {e.netProfitMarginPct.toFixed(1)}% net
            </span>
            <VerdictIcon className={`h-4 w-4 shrink-0 ${profitabilityVerdict.iconColor}`} />
          </div>
        </div>
        <div className="mt-1 flex min-w-0 items-baseline justify-between gap-2 sm:block">
          <div className="mono-num truncate text-base font-extrabold tracking-tight sm:text-lg">
            {profitabilityVerdict.value}
          </div>
          <div className="min-w-0 truncate text-[11px] opacity-80 sm:mt-0.5">
            {profitabilityVerdict.sub}
          </div>
        </div>
      </div>

      {/* 2-7. Swipeable strip on mobile (<sm), auto-fit grid cells on tablet/desktop (sm+) */}
      <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-0.5 sm:contents sm:mx-0 sm:px-0">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className={`min-w-[152px] shrink-0 snap-start overflow-hidden rounded-xl border px-2.5 py-2 shadow-2xs transition-colors sm:min-w-0 sm:shrink ${toneStyles[c.tone]}`}
            >
              <div className="flex min-w-0 items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span className="flex min-w-0 items-center gap-1">
                  <span className="truncate">{c.label}</span>
                  <HelpTooltip
                    title={c.helpTitle}
                    body={c.helpBody}
                    tip={c.helpTip}
                    placement="bottom"
                  />
                </span>
                <Icon className="h-3.5 w-3.5 shrink-0 opacity-60" />
              </div>
              <div className="mono-num mt-1 truncate text-base font-bold tracking-tight sm:text-lg">
                {c.value}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                {c.sub}
              </div>
            </div>
          );
        })}

        {/* 7. Subtle Muted Scale Card */}
        <button
          type="button"
          onClick={onJumpToScale}
          className="flex min-w-[152px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-left text-slate-800 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-700 dark:hover:bg-slate-800 sm:min-w-0 sm:shrink cursor-pointer"
        >
          <div className="flex w-full min-w-0 items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span className="truncate">Scale Check</span>
            <Rocket className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </div>
          <div className="mt-1 flex w-full min-w-0 items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
            <span className={`h-2 w-2 shrink-0 rounded-full ${scaleStatus.dot}`} />
            <span className="truncate">{scaleStatus.title}</span>
          </div>
          <div className="mt-0.5 w-full truncate text-[11px] text-slate-500 dark:text-slate-400">
            {scaleStatus.detail} →
          </div>
        </button>
      </div>
    </div>
  );
};
