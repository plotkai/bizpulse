import React, { useState } from 'react';
import { Layers, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { CurrencyConfig, RevenueLineItem } from '../types/model';
import { formatCurrency, uid } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

interface PrimaryOfferInfo {
  priceLabel: string;
  priceValue: number;
  volumeLabel: string;
  volumeValue: number;
  onUpdatePrice?: (val: number) => void;
  onUpdateVolume?: (val: number) => void;
}

interface RevenueMixPanelProps {
  revenueLines: RevenueLineItem[];
  currency: CurrencyConfig;
  multiSkuRevenueMonthly: number;
  multiSkuUnitsMonthly: number;
  primaryOffer?: PrimaryOfferInfo;
  onChangeRevenueLines: (next: RevenueLineItem[]) => void;
}

export const RevenueMixPanel: React.FC<RevenueMixPanelProps> = ({
  revenueLines,
  currency,
  multiSkuRevenueMonthly,
  multiSkuUnitsMonthly,
  primaryOffer,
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

  const totalOffersCount = (primaryOffer ? 1 : 0) + revenueLines.length;
  const primaryRev = primaryOffer
    ? Math.max(0, primaryOffer.priceValue) * Math.max(0, primaryOffer.volumeValue)
    : 0;

  if (!expanded && revenueLines.length === 0) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/40">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Layers className="h-4 w-4 shrink-0 text-indigo-500" />
          <span className="font-semibold">
            Selling multiple products, plans, or tiers?
          </span>
          <HelpTooltip
            title="Multiple Products, Plans or Tiers"
            body="If you only sell one main offer above, leave this closed! Open this only if you sell multiple tiers, room types, or products with different prices and costs."
            tip="Example: Plan 1 (Basic ₹999 × 40 users) + Plan 2 (Pro ₹2,499 × 15 users)."
            align="left"
          />
        </div>
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Add Another Plan / Product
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
            All Products, Plans & Tiers ({totalOffersCount} offers ·{' '}
            {formatCurrency(primaryRev + multiSkuRevenueMonthly, currency)}/mo
            {multiSkuUnitsMonthly > 0 ? ` · +${multiSkuUnitsMonthly} extra units` : ''})
          </h3>
          <HelpTooltip
            title="Unified Product / Plan / Tier Pricing"
            body="Offer #1 comes from your main Ticket Price & Volume above. Every additional plan or product you add below calculates its own (Selling Price × Sales/Mo) separately and adds cleanly to total sales."
            tip="Selling Price = what customers pay you. Direct Cost/Unit = optional product cost deducted in Section 3 (COGS)."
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
        <div className="mt-3 space-y-2.5">
          {/* Unified Card 1: Primary Offer (Synced with main Section 2 fields above) */}
          {primaryOffer && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3 dark:border-slate-700 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                    Tier / Product #1 (Main)
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {primaryOffer.priceLabel}
                  </span>
                </div>
                <span className="mono-num text-xs font-extrabold text-indigo-700 dark:text-indigo-400">
                  {formatCurrency(primaryRev, currency)}/mo
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>Selling Price ({currency.symbol.trim()})</span>
                    <HelpTooltip
                      title="Selling Price (Revenue)"
                      body="Synced with your main Ticket Price field above. This is what the customer pays you per unit."
                      align="left"
                    />
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={primaryOffer.priceValue}
                    onChange={(e) =>
                      primaryOffer.onUpdatePrice?.(
                        Math.max(0, parseFloat(e.target.value) || 0)
                      )
                    }
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>Monthly Sales</span>
                    <HelpTooltip
                      title="Monthly Units Sold"
                      body="Synced with your main Monthly Volume field above."
                    />
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={primaryOffer.volumeValue}
                    onChange={(e) =>
                      primaryOffer.onUpdateVolume?.(
                        Math.max(0, parseFloat(e.target.value) || 0)
                      )
                    }
                    className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <div className="rounded-lg border border-slate-200/80 bg-white/70 px-2.5 py-1.5 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
                    Direct cost is set in <strong className="text-slate-700 dark:text-slate-200">Section 3 (COGS)</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Additional Plan / Product / Tier Cards */}
          {revenueLines.map((line, index) => {
            const lineRev =
              Math.max(0, line.unitPrice) * Math.max(0, line.monthlyUnits);
            const lineCost =
              Math.max(0, line.directCogsPerUnit) * Math.max(0, line.monthlyUnits);
            const lineProfit = lineRev - lineCost;
            return (
              <div
                key={line.id}
                className="rounded-xl border border-indigo-200 bg-white p-3 shadow-2xs dark:border-slate-700 dark:bg-slate-800/80"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Tier / Product #{index + 2}
                    </span>
                    <input
                      type="text"
                      value={line.name}
                      onChange={(e) => updateLine(line.id, { name: e.target.value })}
                      className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1 text-xs font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:outline-none dark:text-slate-100 dark:hover:border-slate-600"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="mono-num text-[11px] text-slate-500 dark:text-slate-400">
                      Sales{' '}
                      <strong className="text-indigo-700 dark:text-indigo-400">
                        {formatCurrency(lineRev, currency)}
                      </strong>
                      {lineCost > 0 && (
                        <>
                          {' '}
                          − Cost{' '}
                          <strong className="text-rose-600 dark:text-rose-400">
                            {formatCurrency(lineCost, currency)}
                          </strong>{' '}
                          ={' '}
                          <strong className="text-emerald-700 dark:text-emerald-400">
                            {formatCurrency(lineProfit, currency)}
                          </strong>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(line.id)}
                      className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 cursor-pointer"
                      title="Remove this product/tier"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div>
                    <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>Selling Price ({currency.symbol.trim()})</span>
                      <HelpTooltip
                        title="Selling Price (What Customer Pays You)"
                        body="The price charged to the customer for 1 unit, plan, or booking of this tier. Multiplies by Monthly Sales to add to Revenue."
                        align="left"
                      />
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
                      className="mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>Monthly Sales (Units)</span>
                      <HelpTooltip
                        title="Monthly Units Sold"
                        body="How many units, seats, or bookings of this specific plan/product you sell per month."
                      />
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
                      className="mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>Your Direct Cost / Unit</span>
                      <HelpTooltip
                        title="Direct Cost / Unit (COGS)"
                        body="How much it costs YOU to deliver 1 unit of THIS plan (raw materials, packaging, cleaning). Automatically added to Section 3 COGS."
                        tip="Leave ₹0 if you already included all direct costs in Section 3."
                        align="right"
                      />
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
                      className="mono-num w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            );
          })}

          {/* Add New Product / Plan / Tier Form with Explicit Labeled Inputs */}
          <form
            onSubmit={addLine}
            className="rounded-xl border border-dashed border-indigo-200 bg-white/90 p-3 dark:border-indigo-800/70 dark:bg-slate-900/60"
          >
            <div className="mb-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Add Tier / Product #{totalOffersCount + 1}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-4">
                <label className="mb-0.5 block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  Product / Plan Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Pro Plan, 2BHK Villa"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Selling Price</span>
                  <HelpTooltip
                    title="Selling Price (You Charge)"
                    body="What the customer pays you for 1 unit of this plan/product."
                  />
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder={`${currency.symbol.trim()} price`}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Sales / Mo</span>
                  <HelpTooltip
                    title="Monthly Units Sold"
                    body="Expected number of sales/subscriptions per month for this tier."
                  />
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Units"
                  value={monthlyUnits}
                  onChange={(e) => setMonthlyUnits(e.target.value)}
                  className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Your Cost/Unit</span>
                  <HelpTooltip
                    title="Direct Cost / Unit (You Spend)"
                    body="Direct variable cost (materials, packaging) to deliver 1 unit of this item. Goes into COGS. Enter 0 if already counted in Section 3."
                  />
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={directCogsPerUnit}
                  onChange={(e) => setDirectCogsPerUnit(e.target.value)}
                  className="mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 sm:col-span-2 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
