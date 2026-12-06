import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Percent,
  Activity,
  Rocket,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { CurrencyConfig, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';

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

  const cards: {
    label: string;
    value: string;
    sub: string;
    tone: 'positive' | 'negative' | 'warn' | 'neutral';
    icon: typeof DollarSign;
  }[] = [
    {
      label: 'Monthly Net Revenue',
      value: formatCurrency(e.netRevenueMonthly, currency, true),
      sub: `${formatCurrency(e.netRevenueAnnual, currency, true)} / yr ARR`,
      tone: 'neutral',
      icon: DollarSign,
    },
    {
      label: 'Gross Margin',
      value: `${e.grossMarginPct.toFixed(1)}%`,
      sub: `${formatCurrency(e.grossProfitMonthly, currency, true)} / mo profit`,
      tone: e.grossMarginPct >= 45 ? 'positive' : e.grossMarginPct >= 25 ? 'warn' : 'negative',
      icon: Percent,
    },
    {
      label: 'EBITDA (Monthly)',
      value: formatCurrency(e.ebitdaMonthly, currency, true),
      sub: `${e.ebitdaMarginPct.toFixed(1)}% EBITDA margin`,
      tone: e.ebitdaMonthly > 0 ? 'positive' : 'negative',
      icon: e.ebitdaMonthly >= 0 ? TrendingUp : TrendingDown,
    },
    {
      label: 'Net Profit (Monthly)',
      value: formatCurrency(e.netProfitMonthly, currency, true),
      sub: `${e.netProfitMarginPct.toFixed(1)}% net margin · ${formatCurrency(
        e.netProfitAnnual,
        currency,
        true
      )}/yr`,
      tone: e.netProfitMonthly > 0 ? 'positive' : 'negative',
      icon: e.netProfitMonthly >= 0 ? TrendingUp : TrendingDown,
    },
    {
      label: 'ROAM (Asset Return)',
      value: `${e.roamPct.toFixed(1)}%`,
      sub: `Asset Turn ${e.assetTurnoverAnnual.toFixed(2)}x · ROI ${e.roiAnnualPct.toFixed(0)}%`,
      tone: e.roamPct >= 15 ? 'positive' : e.roamPct > 0 ? 'warn' : 'negative',
      icon: Activity,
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
    },
  ];

  const toneStyles = {
    positive: 'border-emerald-200 bg-emerald-50/40 text-emerald-700',
    negative: 'border-rose-200 bg-rose-50/40 text-rose-700',
    warn: 'border-amber-200 bg-amber-50/40 text-amber-700',
    neutral: 'border-slate-200 bg-white text-slate-900',
  };

  const scaleBadge =
    e.scaleEvaluation.readinessTier === 'ready'
      ? {
          bg: 'bg-indigo-600 text-white hover:bg-indigo-700',
          icon: Rocket,
          title: 'Scale Ready',
          detail: `+${formatCurrency(e.scaleEvaluation.monthlyReinvestableBudget, currency, true)}/mo reinvest`,
        }
      : e.scaleEvaluation.readinessTier === 'cautious'
      ? {
          bg: 'bg-amber-500 text-white hover:bg-amber-600',
          icon: AlertTriangle,
          title: 'Build Reserve',
          detail: `${formatCurrency(e.freeCashFlowAfterDebtMonthly, currency, true)}/mo FCF`,
        }
      : {
          bg: 'bg-rose-600 text-white hover:bg-rose-700',
          icon: AlertTriangle,
          title: 'Hold Scale',
          detail: 'Fix margin / cash flow',
        };

  const ScaleIcon = scaleBadge.icon;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.label}
            className={`rounded-xl border px-3.5 py-2.5 shadow-2xs transition-colors ${toneStyles[c.tone]}`}
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              <span className="truncate">{c.label}</span>
              <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </div>
            <div className="mono-num mt-1 text-lg font-bold tracking-tight">
              {c.value}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-slate-500">
              {c.sub}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onJumpToScale}
        className={`flex flex-col justify-between rounded-xl px-3.5 py-2.5 text-left shadow-sm transition-all cursor-pointer ${scaleBadge.bg}`}
      >
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider opacity-90">
          <span>Scale Engine</span>
          <ScaleIcon className="h-3.5 w-3.5" />
        </div>
        <div className="mt-1 text-base font-bold">{scaleBadge.title}</div>
        <div className="mt-0.5 truncate text-[11px] opacity-90">
          {scaleBadge.detail} →
        </div>
      </button>
    </div>
  );
};
