import React, { useState } from 'react';
import { Layers, Plus, Trash2, ArrowRight, Pencil } from 'lucide-react';
import { CurrencyConfig, FieldFrequency, RevenueLineItem } from '../types/model';
import { formatCurrency, uid } from '../utils/format';
import { HelpTooltip } from './HelpTooltip';

export interface PrimaryOfferInfo {
  priceLabel: string;
  priceValue: number;
  volumeLabel: string;
  volumeValue: number;
  volumeFrequency?: FieldFrequency;
  onUpdateName?: (label: string) => void;
  onUpdatePrice?: (val: number) => void;
  onUpdateVolume?: (val: number) => void;
  onEditMetadata?: () => void;
}

interface RevenueMixPanelProps {
  revenueLines: RevenueLineItem[];
  currency: CurrencyConfig;
  multiSkuRevenueMonthly: number;
  multiSkuUnitsMonthly: number;
  primaryOffer?: PrimaryOfferInfo;
  primaryDirectCogsPerUnit?: number;
  onChangeRevenueLines: (next: RevenueLineItem[]) => void;
  onJumpToCogsSection?: () => void;
}

export const RevenueMixPanel: React.FC<RevenueMixPanelProps> = ({
  revenueLines,
  currency,
  multiSkuRevenueMonthly,
  multiSkuUnitsMonthly,
  primaryOffer,
  primaryDirectCogsPerUnit = 0,
  onChangeRevenueLines,
  onJumpToCogsSection,
}) => {
  const [name, setName] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [monthlyUnits, setMonthlyUnits] = useState('');

  const addLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const next: RevenueLineItem = {
      id: uid('sku'),
      name: name.trim(),
      unitPrice: Math.max(0, Number(unitPrice) || 0),
      monthlyUnits: Math.max(0, Number(monthlyUnits) || 0),
      directCogsPerUnit: 0,
    };
    onChangeRevenueLines([...revenueLines, next]);
    setName('');
    setUnitPrice('');
    setMonthlyUnits('');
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
  const primaryUnitsMonthly = primaryOffer
    ? Math.max(
        0,
        primaryOffer.volumeFrequency === 'annual'
          ? primaryOffer.volumeValue / 12
          : primaryOffer.volumeValue
      )
    : 0;
  const primaryRev = primaryOffer
    ? Math.max(0, primaryOffer.priceValue) * primaryUnitsMonthly
    : 0;
  const totalProductUnits = primaryUnitsMonthly + multiSkuUnitsMonthly;
  const totalProductRevenue = primaryRev + multiSkuRevenueMonthly;

  return (
    <div className="mb-4 rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
            All Products, Plans &amp; Tiers ({totalOffersCount}{' '}
            {totalOffersCount === 1 ? 'offer' : 'offers'} ·{' '}
            {formatCurrency(totalProductRevenue, currency)}/mo ·{' '}
            {totalProductUnits} units)
          </h3>
          <HelpTooltip
            title="Unified Product, Plan & Tier Pricing"
            body="Manage every product, room type, or plan systematically here. Every offer sets its Selling Price and Monthly Units — Total Revenue adds each offer separately without cross-multiplying."
            tip="Direct Cost per Unit for every product listed here syncs automatically to Section 3 (Direct Costs & COGS)."
            align="left"
          />
        </div>

        {onJumpToCogsSection && (
          <button
            type="button"
            onClick={onJumpToCogsSection}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300 cursor-pointer"
          >
            Set Direct Costs in Sec 3 <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>

      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
        Set Selling Price &amp; Monthly Units for each offer here. Adding products automatically adds matching cost rows in{' '}
        <strong className="text-slate-700 dark:text-slate-200">
          Section 3 (Direct Costs &amp; COGS)
        </strong>
        .
      </p>

      <div className="mt-3 space-y-2.5">
        {/* Product #1 (Primary / Main) — uniform layout with Name, Selling Price, Monthly Units */}
        {primaryOffer && (
          <div className="rounded-xl border border-indigo-200 bg-white p-3 shadow-2xs dark:border-slate-700 dark:bg-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="shrink-0 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                  Product #1 (Main)
                </span>
                {primaryOffer.onUpdateName ? (
                  <input
                    type="text"
                    value={primaryOffer.priceLabel}
                    onChange={(e) => primaryOffer.onUpdateName?.(e.target.value)}
                    aria-label="Product #1 Name"
                    className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1 text-xs font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:outline-none dark:text-slate-100 dark:hover:border-slate-600"
                  />
                ) : (
                  <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                    {primaryOffer.priceLabel}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {primaryDirectCogsPerUnit > 0 && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                    Sec 3 COGS: {formatCurrency(primaryDirectCogsPerUnit, currency)}/unit
                  </span>
                )}
                <span className="mono-num text-xs font-extrabold text-indigo-700 dark:text-indigo-400">
                  {formatCurrency(primaryRev, currency)}/mo
                </span>
                {primaryOffer.onEditMetadata && (
                  <button
                    type="button"
                    onClick={primaryOffer.onEditMetadata}
                    className="rounded-md p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 dark:hover:text-indigo-300 cursor-pointer"
                    title="Edit main price field metadata"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Selling Price ({currency.symbol.trim()})</span>
                  <HelpTooltip
                    title="Ticket Selling Price"
                    body="What the customer pays you for 1 unit, room, subscription, or order of your main offer."
                    align="left"
                  />
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  aria-label={primaryOffer.priceLabel}
                  value={primaryOffer.priceValue}
                  onChange={(e) =>
                    primaryOffer.onUpdatePrice?.(
                      Math.max(0, parseFloat(e.target.value) || 0)
                    )
                  }
                  className="mono-num w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span>
                    {primaryOffer.volumeFrequency === 'annual'
                      ? `Annual Sales (${Math.round(primaryUnitsMonthly)}/mo)`
                      : 'Monthly Sales (Units)'}
                  </span>
                  <HelpTooltip
                    title={primaryOffer.volumeFrequency === 'annual' ? 'Annual Volume (÷12)' : 'Monthly Volume'}
                    body={`Synced with "${primaryOffer.volumeLabel}" — ${
                      primaryOffer.volumeFrequency === 'annual'
                        ? 'divided automatically by 12 into monthly units.'
                        : 'how many units you expect to sell per month.'
                    }`}
                  />
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  aria-label={primaryOffer.volumeLabel}
                  value={primaryOffer.volumeValue}
                  onChange={(e) =>
                    primaryOffer.onUpdateVolume?.(
                      Math.max(0, parseFloat(e.target.value) || 0)
                    )
                  }
                  className="mono-num w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        )}

        {/* Additional Products / Plans / Tiers (#2, #3...) — exact same layout */}
        {revenueLines.map((line, index) => {
          const lineRev =
            Math.max(0, line.unitPrice) * Math.max(0, line.monthlyUnits);
          return (
            <div
              key={line.id}
              className="rounded-xl border border-indigo-200 bg-white p-3 shadow-2xs dark:border-slate-700 dark:bg-slate-800/80"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Product #{index + 2}
                  </span>
                  <input
                    type="text"
                    value={line.name}
                    onChange={(e) => updateLine(line.id, { name: e.target.value })}
                    className="min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1 text-xs font-bold text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:outline-none dark:text-slate-100 dark:hover:border-slate-600"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {line.directCogsPerUnit > 0 && (
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                      Sec 3 COGS: {formatCurrency(line.directCogsPerUnit, currency)}/unit
                    </span>
                  )}
                  <span className="mono-num text-xs font-extrabold text-indigo-700 dark:text-indigo-400">
                    {formatCurrency(lineRev, currency)}/mo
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

              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>Selling Price ({currency.symbol.trim()})</span>
                    <HelpTooltip
                      title="Selling Price (What Customer Pays You)"
                      body="The price charged to the customer for 1 unit, plan, or booking of this tier."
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
                    className="mono-num w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-slate-100"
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
                    className="mono-num w-full rounded-lg border-2 border-indigo-200 bg-indigo-50/20 px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Add New Product / Plan / Tier Form */}
        <form
          onSubmit={addLine}
          className="rounded-xl border border-dashed border-indigo-200 bg-white/90 p-3 dark:border-indigo-800/70 dark:bg-slate-900/60"
        >
          <div className="mb-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
            Add Product / Plan / Tier #{totalOffersCount + 1}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-5">
              <label className="mb-0.5 block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Product / Plan Name
              </label>
              <input
                type="text"
                placeholder="e.g. Pro Plan, 3BHK Flat, Deluxe Room"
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

            <div className="sm:col-span-3">
              <label className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <span>Monthly Units</span>
                <HelpTooltip
                  title="Monthly Units Sold"
                  body="Expected number of units, seats, or bookings sold per month."
                />
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="Units / mo"
                value={monthlyUnits}
                onChange={(e) => setMonthlyUnits(e.target.value)}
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
    </div>
  );
};
