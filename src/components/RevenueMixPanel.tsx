import React, { useState } from 'react';
import { Layers, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { CurrencyConfig, RevenueLineItem } from '../types/model';
import { formatCurrency, uid } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface RevenueMixPanelProps {
  revenueLines: RevenueLineItem[];
  currency: CurrencyConfig;
  multiSkuRevenueMonthly: number;
  multiSkuUnitsMonthly: number;
  onChangeRevenueLines: (next: RevenueLineItem[]) => void;
}

export const RevenueMixPanel: React.FC<RevenueMixPanelProps> = ({
  revenueLines,
  currency,
  multiSkuRevenueMonthly,
  multiSkuUnitsMonthly,
  onChangeRevenueLines,
}) => {
  const [expanded, setExpanded] = useState(revenueLines.length > 0);
  const [name, setName] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [monthlyUnits, setMonthlyUnits] = useState('');
  const [directCogsPerUnit, setDirectCogsPerUnit] = useState('');

  const addLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const next: RevenueLineItem = {
      id: uid('sku'),
      name: name.trim(),
      unitPrice: Math.max(0, Number(unitPrice) || 0),
      monthlyUnits: Math.max(0, Number(monthlyUnits) || 0),
      directCogsPerUnit: Math.max(0, Number(directCogsPerUnit) || 0),
    };
    onChangeRevenueLines([...revenueLines, next]);
    setName('');
    setUnitPrice('');
    setMonthlyUnits('');
    setDirectCogsPerUnit('');
  };

  const updateLine = (id: string, patch: Partial<RevenueLineItem>) => {
    onChangeRevenueLines(
      revenueLines.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeLine = (id: string) => {
    onChangeRevenueLines(revenueLines.filter((item) => item.id !== id));
  };

  if (!expanded && revenueLines.length === 0) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/40">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Layers className="h-4 w-4 shrink-0 text-indigo-500" />
          <span className="font-semibold">Selling multiple plans, tiers, or products?</span>
          <HelpTooltip
            title="Extra Products / Tiers (Optional)"
            body="If you only have one main price/offer above, skip this! Use this only if you sell a second product, plan, or room type at a different price and cost."
            tip="Example: Basic Plan ₹999 × 40 users + Pro Plan ₹2,499 × 15 users."
            align="left"
          />
        </div>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Add Another Offer
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
            Extra Products, Plans, or Tiers{' '}
            {revenueLines.length > 0 && (
              <span className="font-normal text-slate-500 dark:text-slate-400">
                ({revenueLines.length} added · {multiSkuUnitsMonthly} units ·{' '}
                {formatCurrency(multiSkuRevenueMonthly, currency)}/mo)
              </span>
            )}
          </h3>
          <HelpTooltip
            title="How Multiple Offers Work"
            body="Each product or plan you add here calculates its own (Price × Units) and adds its own direct cost/unit to COGS, keeping your math accurate."
            align="left"
          />
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer"
        >
          {expanded ? (
            <>
              Collapse <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Expand <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {expanded && (
        <>
          {revenueLines.length > 0 ? (
            <div className="mt-3 space-y-2.5">
              {revenueLines.map((line) => {
                const lineRev =
                  Math.max(0, line.unitPrice) * Math.max(0, line.monthlyUnits);
                return (
                  <div
                    key={line.id}
                    className="rounded-xl border border-indigo-100 bg-white p-3 shadow-2xs dark:border-slate-700 dark:bg-slate-800/80"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        type="text"
                        value={line.name}
                        onChange={(e) => updateLine(line.id, { name: e.target.value })}
                        className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1 text-xs font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:outline-none dark:text-slate-100 dark:hover:border-slate-600"
                      />
                      <div className="flex items-center gap-2">
                        <span className="mono-num text-xs font-extrabold text-indigo-700 dark:text-indigo-400">
                          {formatCurrency(lineRev, currency)}/mo
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 cursor-pointer"
                          title="Remove this offer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Price ({currency.symbol.trim()})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={Number.isFinite(line.unitPrice) ? line.unitPrice : 0}
                          onChange={(e) =>
                            updateLine(line.id, {
                              unitPrice: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Sales / Mo
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={
                            Number.isFinite(line.monthlyUnits) ? line.monthlyUnits : 0
                          }
                          onChange={(e) =>
                            updateLine(line.id, {
                              monthlyUnits: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Direct Cost / Unit
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={
                            Number.isFinite(line.directCogsPerUnit)
                              ? line.directCogsPerUnit
                              : 0
                          }
                          onChange={(e) =>
                            updateLine(line.id, {
                              directCogsPerUnit: Math.max(
                                0,
                                parseFloat(e.target.value) || 0
                              ),
                            })
                          }
                          className="mono-num mt-0.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Add a secondary tier, product combo, or room type below (or collapse if you only have one main offer).
            </p>
          )}

          <form
            onSubmit={addLine}
            className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-dashed border-indigo-200 bg-white/80 p-3 sm:grid-cols-12 dark:border-indigo-800/70 dark:bg-slate-900/60"
          >
            <input
              type="text"
              placeholder="Offer name (e.g. Pro Plan / 2BHK)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-4 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder={`Price (${currency.symbol.trim()})`}
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="mono-num rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-2 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Sales/mo"
              value={monthlyUnits}
              onChange={(e) => setMonthlyUnits(e.target.value)}
              className="mono-num rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-2 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <input
              type="number"
              min="0"
              step="any"
              placeholder="Cost/unit"
              value={directCogsPerUnit}
              onChange={(e) => setDirectCogsPerUnit(e.target.value)}
              className="mono-num rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-2 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 sm:col-span-2 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </>
      )}
    </div>
  );
};
