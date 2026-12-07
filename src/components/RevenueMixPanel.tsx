import React, { useState } from 'react';
import { Layers, Plus, Trash2 } from 'lucide-react';
import { CurrencyConfig, RevenueLineItem } from '../types/model';
import { formatCurrency, uid } from '../utils/format';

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

  return (
    <div className="mb-5 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            Additional SKUs / Tiers ({revenueLines.length} offers · {multiSkuUnitsMonthly} units ·{' '}
            {formatCurrency(multiSkuRevenueMonthly, currency)}/mo)
          </h3>
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Each offer multiplies Price × Units + Direct COGS separately
        </span>
      </div>

      {revenueLines.length > 0 ? (
        <div className="mt-3 space-y-2.5">
          {revenueLines.map((line) => {
            const lineRev = Math.max(0, line.unitPrice) * Math.max(0, line.monthlyUnits);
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
                      title="Delete offer"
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
                      Units / Mo
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={Number.isFinite(line.monthlyUnits) ? line.monthlyUnits : 0}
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
                      COGS / Unit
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
          Optional: add secondary tiers, combos, or rooms here so each SKU keeps its own Price × Units × COGS math.
        </p>
      )}

      <form
        onSubmit={addLine}
        className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-dashed border-indigo-200 bg-white/80 p-3 sm:grid-cols-12 dark:border-indigo-800/70 dark:bg-slate-900/60"
      >
        <input
          type="text"
          placeholder="Add SKU / Plan (e.g. Pro Tier)"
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
          placeholder="Units/mo"
          value={monthlyUnits}
          onChange={(e) => setMonthlyUnits(e.target.value)}
          className="mono-num rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-2 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <input
          type="number"
          min="0"
          step="any"
          placeholder="COGS/unit"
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
    </div>
  );
};
