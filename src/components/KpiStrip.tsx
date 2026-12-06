import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Percent,
  Activity,
  Rocket,
  ShieldCheck,
  CheckCircle2,
  XCircle,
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
  const isProfitable = e.netProfitMonthly > 0;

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
      label: 'ROAM (Asset Return)',
      value: `${e.roamPct.toFixed(1)}%`,
      sub: `Turn ${e.assetTurnoverAnnual.toFixed(1)}x · ROI ${e.roiAnnualPct.toFixed(0)}%`,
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
          pill: 'bg-emerald-100 text-emerald-800',
          title: 'Ready',
          detail: `+${formatCurrency(e.scaleEvaluation.monthlyReinvestableBudget, currency, true)}/mo`,
        }
      : e.scaleEvaluation.readinessTier === 'cautious'
      ? {
          pill: 'bg-amber-100 text-amber-800',
          title: 'Build Buffer',
          detail: `${formatCurrency(e.freeCashFlowAfterDebtMonthly, currency, true)}/mo FCF`,
        }
      : {
          pill: 'bg-rose-100 text-rose-800',
          title: 'Hold',
          detail: 'Fix profit first',
        };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7">
      {/* #1 Highlighted Profitability Status Card */}
      <div
        className={`rounded-xl border-2 px-3.5 py-2.5 shadow-xs ${
          isProfitable
            ? 'border-emerald-400 bg-emerald-50/80 text-emerald-900'
            : 'border-rose-400 bg-rose-50/80 text-rose-900'
        }`}
      >
        <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold uppercase tracking-wider">
          <span>{isProfitable ? 'Profitable · Yes' : 'Not Profitable'}</span>
          {isProfitable ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
          )}
        </div>
        <div className="mono-num mt-1 text-lg font-black tracking-tight">
          {formatCurrency(e.netProfitMonthly, currency, true)}
        </div>
        <div className="mt-0.5 truncate text-[11px] font-semibold opacity-80">
          {e.netProfitMarginPct.toFixed(1)}% net · {formatCurrency(e.netProfitAnnual, currency, true)}/yr
        </div>
      </div>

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

      {/* Subtle, Non-Distracting Scale Engine Card */}
      <button
        type="button"
        onClick={onJumpToScale}
        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-slate-800 shadow-2xs transition-colors hover:border-indigo-300 hover:bg-slate-50 cursor-pointer"
      >
        <div className="flex items-center justify-between gap-1 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          <span>Scale Plan</span>
          <Rocket className="h-3.5 w-3.5 text-slate-400" />
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-bold ${scaleBadge.pill}`}
          >
            {scaleBadge.title}
          </span>
        </div>
        <div className="mt-0.5 truncate text-[11px] text-slate-500">
          {scaleBadge.detail} →
        </div>
      </button>
    </div>
  );
};
