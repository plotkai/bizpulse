import React, { useState } from 'react';
import { Package, ArrowRight, Pencil, RotateCcw } from 'lucide-react';
import { CurrencyConfig, ModelField, RevenueLineItem } from '../types/model';
import { formatCurrency } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface PrimaryRevenueOfferSummary {
  name: string;
  unitPrice: number;
  monthlyUnits: number;
}

interface CogsProductMixPanelProps {
  primaryOffer?: PrimaryRevenueOfferSummary;
  primaryPerUnitCogsFields: ModelField[];
  revenueLines: RevenueLineItem[];
  currency: CurrencyConfig;
  directCogsMonthly: number;
  payrollCogsMonthly: number;
  onUpdatePrimaryPerUnitField: (fieldId: string, value: number) => void;
  onCreatePrimaryPerUnitField: (value: number) => void;
  onChangeRevenueLines: (next: RevenueLineItem[]) => void;
  onJumpToRevenueSection?: () => void;
}

export const CogsProductMixPanel: React.FC<CogsProductMixPanelProps> = ({
  primaryOffer,
  primaryPerUnitCogsFields,
  revenueLines,
  currency,
  directCogsMonthly,
  payrollCogsMonthly,
  onUpdatePrimaryPerUnitField,
  onCreatePrimaryPerUnitField,
  onChangeRevenueLines,
  onJumpToRevenueSection,
}) => {
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState<string>('');

  if (!primaryOffer && revenueLines.length === 0) return null;

  const primaryPerUnitSum = primaryPerUnitCogsFields.reduce(
    (acc, f) => acc + (Number.isFinite(f.value) ? Math.max(0, f.value) : 0),
    0
  );
  const singlePrimaryField =
    primaryPerUnitCogsFields.length === 1 ? primaryPerUnitCogsFields[0] : null;
  const hasMultiplePrimaryFields = primaryPerUnitCogsFields.length > 1;

  const primaryUnits = Math.max(0, primaryOffer?.monthlyUnits ?? 0);
  const primaryRev = Math.max(0, primaryOffer?.unitPrice ?? 0) * primaryUnits;
  const primaryTotalDirectCost = primaryPerUnitSum * primaryUnits;
  const primaryMargin = primaryRev - primaryTotalDirectCost;
  const primaryMarginPct =
    primaryRev > 0 ? (primaryMargin / primaryRev) * 100 : 0;

  const totalOffersCount = (primaryOffer ? 1 : 0) + revenueLines.length;

  const updateLineCogs = (id: string, directCogsPerUnit: number) => {
    onChangeRevenueLines(
      revenueLines.map((item) =>
        item.id === id ? { ...item, directCogsPerUnit } : item
      )
    );
  };

  return (
    <div className="mt-4 rounded-xl border border-rose-200/80 bg-rose-50/40 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-rose-600 dark:text-rose-400" />
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Direct Cost per Product / Tier ({totalOffersCount}{' '}
            {totalOffersCount === 1 ? 'product' : 'products'} synced ·{' '}
            {formatCurrency(directCogsMonthly, currency)}/mo)
          </h3>
          <HelpTooltip
            title="Per-Product Direct COGS Sync"
            body="Every product, plan, or tier defined in Section 2 appears automatically here so you can set or override what it costs YOU to deliver 1 unit."
            tip="Shared percentage fees (like Razorpay/Swiggy %) live above and apply across all revenue."
            align="left"
          />
        </div>

        {onJumpToRevenueSection && (
          <button
            type="button"
            onClick={onJumpToRevenueSection}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300 cursor-pointer"
          >
            Edit products in Sec 2 <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>

      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
        Synced with Section 2 products. Monthly units are multiplied automatically by each product&apos;s Direct Cost / Unit.
      </p>

      <div className="mt-3 space-y-2.5">
        {primaryOffer && (
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs dark:border-slate-700 dark:bg-slate-800/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                  Product #1 (Main)
                </span>
                <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                  {primaryOffer.name}
                </span>
              </div>
              <span className="mono-num text-[11px] text-slate-500 dark:text-slate-400">
                Direct COGS{' '}
                <strong className="text-rose-600 dark:text-rose-400">
                  {formatCurrency(primaryTotalDirectCost, currency)}
                </strong>
                {primaryRev > 0 && (
                  <>
                    {' '}
                    · Gross{' '}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(primaryMargin, currency)} (
                      {primaryMarginPct.toFixed(0)}%)
                    </strong>
                  </>
                )}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-end">
              <div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Monthly Units (Sec 2)
                </div>
                <div className="mono-num mt-0.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {primaryUnits} units × {formatCurrency(primaryOffer.unitPrice, currency)}
                </div>
              </div>

              <div>
                <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Direct Cost / Unit ({currency.symbol.trim()})</span>
                  <HelpTooltip
                    title="Product #1 Direct Cost / Unit"
                    body={
                      hasMultiplePrimaryFields
                        ? 'Sum of the itemized per-unit cost components listed below (materials, packaging, etc.). Edit individual components below.'
                        : 'What it costs you to make or deliver 1 unit of your main product/offer.'
                    }
                  />
                </label>
                {hasMultiplePrimaryFields ? (
                  <div className="mono-num rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    {formatCurrency(primaryPerUnitSum, currency)}/unit
                  </div>
                ) : (
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={singlePrimaryField ? singlePrimaryField.value : 0}
                    onChange={(e) => {
                      const val = Math.max(0, parseFloat(e.target.value) || 0);
                      if (singlePrimaryField) {
                        onUpdatePrimaryPerUnitField(singlePrimaryField.id, val);
                      } else if (val > 0) {
                        onCreatePrimaryPerUnitField(val);
                      }
                    }}
                    className="mono-num w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-slate-100"
                  />
                )}
              </div>

              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {hasMultiplePrimaryFields ? (
                  <span className="inline-block rounded-md border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
                    Combined from {primaryPerUnitCogsFields.length} itemized fields above ↑
                  </span>
                ) : singlePrimaryField ? (
                  <span>
                    Field: <strong className="text-slate-700 dark:text-slate-200">{singlePrimaryField.label}</strong>
                  </span>
                ) : (
                  <span>Enter cost/unit to create a tracked COGS line.</span>
                )}
              </div>
            </div>
          </div>
        )}

        {revenueLines.map((line, index) => {
          const units = Math.max(0, line.monthlyUnits);
          const price = Math.max(0, line.unitPrice);
          const explicitCost = Number.isFinite(line.directCogsPerUnit)
            ? Math.max(0, line.directCogsPerUnit)
            : 0;
          const usingFallback = explicitCost <= 0 && primaryPerUnitSum > 0;
          const effectiveUnitCost = usingFallback ? primaryPerUnitSum : explicitCost;
          const lineRev = price * units;
          const lineCost = effectiveUnitCost * units;
          const lineGross = lineRev - lineCost;
          const lineMarginPct = lineRev > 0 ? (lineGross / lineRev) * 100 : 0;

          return (
            <div
              key={line.id}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs dark:border-slate-700 dark:bg-slate-800/70"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Product #{index + 2}
                  </span>
                  <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                    {line.name}
                  </span>
                </div>
                <span className="mono-num text-[11px] text-slate-500 dark:text-slate-400">
                  Direct COGS{' '}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {formatCurrency(lineCost, currency)}
                  </strong>
                  {lineRev > 0 && (
                    <>
                      {' '}
                      · Gross{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(lineGross, currency)} ({lineMarginPct.toFixed(0)}%)
                      </strong>
                    </>
                  )}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-end">
                <div>
                  <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    Monthly Units (Sec 2)
                  </div>
                  <div className="mono-num mt-0.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {units} units × {formatCurrency(price, currency)}
                  </div>
                </div>

                <div>
                  <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>Direct Cost / Unit ({currency.symbol.trim()})</span>
                    <HelpTooltip
                      title="Direct Cost / Unit (COGS)"
                      body="Defaults to Product #1's direct cost per unit when not overridden. Click to enter a custom unit cost for this tier."
                      tip="Clear the field or click Use default to return to Product #1's fallback value."
                    />
                  </label>
                  {editingLineId === line.id ? (
                    <input
                      type="number"
                      min="0"
                      step="any"
                      autoFocus
                      value={draftValue}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setDraftValue(raw);
                        if (raw.trim() === '') return;
                        const parsed = parseFloat(raw);
                        if (Number.isFinite(parsed) && parsed >= 0) {
                          updateLineCogs(line.id, parsed);
                        }
                      }}
                      onBlur={() => {
                        const parsed = parseFloat(draftValue);
                        if (!Number.isFinite(parsed) || parsed <= 0) {
                          updateLineCogs(line.id, 0);
                        } else {
                          updateLineCogs(line.id, parsed);
                        }
                        setEditingLineId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === 'Escape') {
                          if (e.key === 'Escape') {
                            setEditingLineId(null);
                          } else {
                            e.currentTarget.blur();
                          }
                        }
                      }}
                      className="mono-num w-full rounded-lg border-2 border-indigo-500 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 focus:outline-none dark:border-indigo-400 dark:bg-slate-900 dark:text-slate-100"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLineId(line.id);
                        setDraftValue(String(effectiveUnitCost));
                      }}
                      className={`mono-num flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-bold transition-colors cursor-pointer ${
                        usingFallback
                          ? 'border border-dashed border-amber-300 bg-amber-50/50 text-amber-900 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-amber-700/70 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:border-indigo-400'
                          : 'border-2 border-indigo-200 bg-indigo-50/20 text-slate-900 hover:border-indigo-400 dark:border-indigo-500/40 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                      title={
                        usingFallback
                          ? `Using Product #1 fallback (${formatCurrency(primaryPerUnitSum, currency)}). Click to override.`
                          : 'Click to change custom unit cost'
                      }
                    >
                      <span>{formatCurrency(effectiveUnitCost, currency)}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 dark:text-slate-400">
                        <Pencil className="h-3 w-3" />
                        {usingFallback ? 'Default' : 'Edit'}
                      </span>
                    </button>
                  )}
                </div>

                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {usingFallback ? (
                    <span className="inline-block rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                      Fallback default (Product #1) · Click cost to override
                    </span>
                  ) : primaryPerUnitSum > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                        Custom override
                      </span>
                      <button
                        type="button"
                        onClick={() => updateLineCogs(line.id, 0)}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                        title={`Reset to Product #1 fallback (${formatCurrency(primaryPerUnitSum, currency)})`}
                      >
                        <RotateCcw className="h-2.5 w-2.5" /> Use default ({formatCurrency(primaryPerUnitSum, currency)})
                      </button>
                    </div>
                  ) : (
                    <span>
                      Direct unit cost applied independently to {units} monthly units.
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {payrollCogsMonthly > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white/80 px-3 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-900/60">
          <span className="text-slate-600 dark:text-slate-300">
            Delivery / Production Staff Payroll (COGS Dept in Sec 5):
          </span>
          <strong className="mono-num text-rose-600 dark:text-rose-400">
            {formatCurrency(payrollCogsMonthly, currency)}/mo
          </strong>
        </div>
      )}
    </div>
  );
};
