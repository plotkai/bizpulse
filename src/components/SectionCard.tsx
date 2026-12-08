import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Calculator,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  PenLine,
  Check,
} from 'lucide-react';
import {
  CurrencyConfig,
  DiligenceAssumptions,
  EmployeeRole,
  FinancialEvaluation,
  LoanTranche,
  ModelField,
  ModelSection,
  RevenueLineItem,
  ScheduledExpansionEvent,
  SectionCalculationResult,
  SectionKind,
} from '../types/model';
import { formatMetric, uid } from '../utils/format';
import { BUCKET_OPTIONS, FieldModal } from './FieldModal';
import { EmployeeRosterPanel } from './EmployeeRosterPanel';
import { RevenueMixPanel } from './RevenueMixPanel';
import { CogsProductMixPanel } from './CogsProductMixPanel';
import { DiligenceAssumptionsPanel } from './DiligenceAssumptionsPanel';
import { HelpTooltip } from './HelpTooltip';

const SECTION_GUIDES: Record<SectionKind, { title: string; body: string; tip: string }> = {
  capital: {
    title: '1. Starting Money & Setup Costs',
    body: 'Enter how much owner cash and loan money you are putting in, minus one-time setup expenses (renovation, machines, deposits).',
    tip: 'Checks if you still have enough cash left on Day 1 to survive your first few months.',
  },
  revenue: {
    title: '2. Sales & Pricing Engine',
    body: 'Enter your average selling price per order/booking and how many you expect to sell in a normal month.',
    tip: 'Small changes in price or monthly sales usually have the biggest impact on profit.',
  },
  cogs: {
    title: '3. Cost to Make & Deliver (COGS)',
    body: 'Costs that happen only when you make a sale — raw ingredients, packaging, shipping, or payment/platform fees (like Swiggy/Airbnb/Razorpay %).',
    tip: 'Money left after COGS is your Gross Profit, which pays for rent, ads, and salaries.',
  },
  marketing: {
    title: '4. Ads & Finding Customers',
    body: 'How much you spend on Meta/Google ads, influencers, or sales commissions, plus how many new customers those ads bring in.',
    tip: 'Calculates your CAC (cost to win 1 customer) vs LTV (profit 1 customer brings back).',
  },
  opex: {
    title: '5. Team Salaries & Monthly Bills (OpEx)',
    body: 'Fixed monthly bills you have to pay even on slow days — rent, electricity, software tools, and your salaried staff.',
    tip: 'What remains after subtracting Ads & OpEx is EBITDA (core business profit).',
  },
  tax_efficiency: {
    title: '6. Wear & Tear, Taxes & Returns',
    body: 'Account for equipment wear-and-tear (depreciation) and business income tax rate to see true bottom-line take-home profit.',
    tip: 'Also computes ROAM (how hard your invested assets are working) and equity payback.',
  },
  custom: {
    title: 'Custom Section',
    body: 'Your custom group of revenue or cost inputs. Every field flows automatically into the overall Profit & Cash math.',
    tip: 'Click + Add Field or the pencil icon to choose how each line affects your P&L.',
  },
};

interface SectionCardProps {
  section: ModelSection;
  allSections?: ModelSection[];
  calculation: SectionCalculationResult;
  evaluation?: FinancialEvaluation;
  currency: CurrencyConfig;
  employees?: EmployeeRole[];
  revenueLines?: RevenueLineItem[];
  loanTranches?: LoanTranche[];
  scheduledEvents?: ScheduledExpansionEvent[];
  totalPayrollMonthly?: number;
  totalHeadcount?: number;
  onChangeEmployees?: (next: EmployeeRole[]) => void;
  onChangeRevenueLines?: (next: RevenueLineItem[]) => void;
  onChangeDiligence?: (patch: Partial<DiligenceAssumptions>) => void;
  onChangeLoanTranches?: (next: LoanTranche[]) => void;
  onChangeScheduledEvents?: (next: ScheduledExpansionEvent[]) => void;
  onJumpToSectionKind?: (kind: SectionKind) => void;
  onUpdateFieldValue: (sectionId: string, fieldId: string, value: number) => void;
  onUpsertField: (sectionId: string, field: ModelField) => void;
  onDeleteField: (sectionId: string, fieldId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
}

const FREQ_BADGE: Record<string, string> = {
  one_time: 'One-Time',
  monthly: '/ Month',
  annual: '/ Year',
  per_unit: '/ Unit',
  per_customer: '/ Customer',
  rate: 'Rate %',
};

export const SectionCard: React.FC<SectionCardProps> = ({
  section,
  allSections,
  calculation,
  evaluation,
  currency,
  employees,
  revenueLines = [],
  loanTranches = [],
  scheduledEvents = [],
  totalPayrollMonthly = 0,
  totalHeadcount = 0,
  onChangeEmployees,
  onChangeRevenueLines,
  onChangeDiligence,
  onChangeLoanTranches,
  onChangeScheduledEvents,
  onJumpToSectionKind,
  onUpdateFieldValue,
  onUpsertField,
  onDeleteField,
  onDeleteSection,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [editingInputsMobile, setEditingInputsMobile] = useState(false);
  const [modalState, setModalState] = useState<
    { open: false } | { open: true; field?: ModelField }
  >({ open: false });

  useEffect(() => {
    setEditingInputsMobile(false);
  }, [section.id]);

  const bucketMeta = (bucket: string) =>
    BUCKET_OPTIONS.find((b) => b.value === bucket);
  const sectionGuide = SECTION_GUIDES[section.kind] ?? SECTION_GUIDES.custom;

  const unitBadge = (unit: ModelField['unit']) => {
    switch (unit) {
      case 'currency':
        return currency.symbol.trim();
      case 'percent':
        return '%';
      case 'months':
        return 'mo';
      case 'years':
        return 'yr';
      case 'ratio':
        return 'x';
      default:
        return '#';
    }
  };

  return (
    <section
      id={section.id}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50/70 px-3.5 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              title={collapsed ? 'Expand section' : 'Collapse section'}
            >
              {collapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
            <h2 className="min-w-0 truncate text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
              {section.title}
            </h2>
            <HelpTooltip
              title={sectionGuide.title}
              body={sectionGuide.body}
              tip={sectionGuide.tip}
              align="left"
            />
            {section.kind === 'custom' && (
              <span className="shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                Custom Section
              </span>
            )}
          </div>
          {section.subtitle && (
            <p className="mt-0.5 break-words pl-7 text-xs text-slate-500 dark:text-slate-400">
              {section.subtitle}
            </p>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <div
            className={`inline-flex h-9 max-w-full items-center gap-2 rounded-xl border px-3 shadow-2xs ${
              calculation.primaryMetricValue < 0
                ? 'border-rose-200 bg-rose-50/80 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300'
                : calculation.primaryMetricValue > 0
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <span className="truncate text-[10px] font-bold uppercase tracking-wider opacity-80">
              {calculation.primaryMetricLabel}
            </span>
            <span className="h-3.5 w-px shrink-0 bg-current opacity-20" aria-hidden="true" />
            <span className="mono-num shrink-0 text-xs font-extrabold sm:text-sm">
              {formatMetric(
                calculation.primaryMetricValue,
                calculation.primaryMetricUnit,
                currency
              )}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setModalState({ open: true })}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Field
          </button>

          {section.kind === 'custom' && onDeleteSection && (
            <button
              type="button"
              onClick={() => onDeleteSection(section.id)}
              className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 cursor-pointer"
              title="Delete custom section"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="grid grid-cols-1 divide-y divide-slate-200 dark:divide-slate-800 2xl:grid-cols-12 2xl:divide-x 2xl:divide-y-0">
          {/* Editable Fields Column */}
          <div
            className={`bg-white p-3.5 sm:p-5 dark:bg-slate-900 2xl:col-span-6 ${
              editingInputsMobile ? 'block' : 'hidden 2xl:block'
            }`}
          >
            {/* Compact screen Edit Mode top bar */}
            <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 dark:border-indigo-800/70 dark:bg-indigo-950/40 2xl:hidden">
              <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                Editing Section Inputs
              </span>
              <button
                type="button"
                onClick={() => setEditingInputsMobile(false)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" /> OK
              </button>
            </div>
            {(() => {
              const revSection =
                allSections?.find((s) => s.kind === 'revenue') ??
                (section.kind === 'revenue' ? section : undefined);
              const cogsSection =
                allSections?.find((s) => s.kind === 'cogs') ??
                (section.kind === 'cogs' ? section : undefined);
              const revPriceFields =
                revSection?.fields.filter((f) => f.bucket === 'revenue_price') ?? [];
              const revVolumeFields =
                revSection?.fields.filter((f) => f.bucket === 'revenue_volume') ?? [];
              const hasUnifiedPrimaryOffer =
                revPriceFields.length === 1 && revVolumeFields.length === 1;

              const primaryCogsPerUnitFields =
                cogsSection?.fields.filter(
                  (f) => f.bucket === 'cogs_direct' && f.frequency === 'per_unit'
                ) ?? [];
              const primaryDirectCogsPerUnitSum = primaryCogsPerUnitFields.reduce(
                (acc, f) => acc + (Number.isFinite(f.value) ? Math.max(0, f.value) : 0),
                0
              );

              const showRevenueCatalog =
                section.kind === 'revenue' && Boolean(onChangeRevenueLines);
              const hideRevenuePrimaryFields =
                showRevenueCatalog && hasUnifiedPrimaryOffer;

              const showCogsProductCatalog =
                section.kind === 'cogs' &&
                Boolean(onChangeRevenueLines) &&
                (hasUnifiedPrimaryOffer || revenueLines.length > 0);
              const singlePrimaryCogsField =
                showCogsProductCatalog &&
                hasUnifiedPrimaryOffer &&
                primaryCogsPerUnitFields.length === 1
                  ? primaryCogsPerUnitFields[0]
                  : null;

              const visibleFields = hideRevenuePrimaryFields
                ? section.fields.filter(
                    (f) =>
                      f.id !== revPriceFields[0].id && f.id !== revVolumeFields[0].id
                  )
                : singlePrimaryCogsField
                ? section.fields.filter((f) => f.id !== singlePrimaryCogsField.id)
                : section.fields;

              const fieldsHeading = hideRevenuePrimaryFields
                ? `Other Revenue Drivers & Retention (${visibleFields.length})`
                : showCogsProductCatalog
                ? primaryCogsPerUnitFields.length > 1
                  ? `Itemized Direct Cost Components & Shared Fees (${visibleFields.length})`
                  : `Shared Fees & Additional Cost Drivers (${visibleFields.length})`
                : `Your Business Inputs (${visibleFields.length})`;

              return (
                <>
                  {section.kind === 'opex' && onChangeEmployees && (
                    <EmployeeRosterPanel
                      employees={employees ?? []}
                      currency={currency}
                      totalPayrollMonthly={totalPayrollMonthly}
                      totalHeadcount={totalHeadcount}
                      onChangeEmployees={onChangeEmployees}
                    />
                  )}

                  {!showCogsProductCatalog && showRevenueCatalog && onChangeRevenueLines && (
                    <RevenueMixPanel
                      revenueLines={revenueLines}
                      currency={currency}
                      multiSkuRevenueMonthly={evaluation?.multiSkuRevenueMonthly ?? 0}
                      multiSkuUnitsMonthly={evaluation?.multiSkuUnitsMonthly ?? 0}
                      primaryOffer={
                        hasUnifiedPrimaryOffer
                          ? {
                              priceLabel: revPriceFields[0].label,
                              priceValue: revPriceFields[0].value,
                              volumeLabel: revVolumeFields[0].label,
                              volumeValue: revVolumeFields[0].value,
                              volumeFrequency: revVolumeFields[0].frequency,
                              onUpdateName: (label: string) =>
                                onUpsertField(section.id, {
                                  ...revPriceFields[0],
                                  label,
                                }),
                              onUpdatePrice: (val: number) =>
                                onUpdateFieldValue(
                                  section.id,
                                  revPriceFields[0].id,
                                  val
                                ),
                              onUpdateVolume: (val: number) =>
                                onUpdateFieldValue(
                                  section.id,
                                  revVolumeFields[0].id,
                                  val
                                ),
                              onEditMetadata: () =>
                                setModalState({
                                  open: true,
                                  field: revPriceFields[0],
                                }),
                            }
                          : undefined
                      }
                      primaryDirectCogsPerUnit={primaryDirectCogsPerUnitSum}
                      onChangeRevenueLines={onChangeRevenueLines}
                      onJumpToCogsSection={
                        onJumpToSectionKind
                          ? () => onJumpToSectionKind('cogs')
                          : undefined
                      }
                    />
                  )}

                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                      <PenLine className="h-3.5 w-3.5" />
                      {fieldsHeading}
                    </span>
                  </div>

                  {visibleFields.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-indigo-300 bg-indigo-50/30 p-5 text-center dark:border-indigo-800 dark:bg-indigo-950/20">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {hideRevenuePrimaryFields
                          ? 'No recurring add-ons, discounts, or retention drivers added yet.'
                          : showCogsProductCatalog
                          ? 'No shared fee % (like Payment/Platform fees) or extra COGS lines added yet.'
                          : 'No fields in this section yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setModalState({ open: true })}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Field
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 2xl:grid-cols-1">
                      {visibleFields.map((field) => {
                        const bMeta = bucketMeta(field.bucket);
                        return (
                          <div
                            key={field.id}
                            className="group rounded-xl border border-indigo-100/90 bg-white p-3 shadow-2xs transition-all hover:border-indigo-300 hover:shadow-xs dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-indigo-500/60"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {field.label}
                                  </span>
                                  <HelpTooltip
                                    title={field.label}
                                    body={
                                      field.metadata.description ||
                                      bMeta?.hint ||
                                      'Adjust this number to match your business plan.'
                                    }
                                    tip={
                                      bMeta
                                        ? `Calculated as: ${bMeta.label} (${bMeta.hint})`
                                        : undefined
                                    }
                                    align="left"
                                  />
                                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                                    {FREQ_BADGE[field.frequency] ?? field.frequency}
                                  </span>
                                  <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                    {field.metadata.categoryTag}
                                  </span>
                                  {evaluation &&
                                    (field.bucket === 'opex' ||
                                      field.bucket === 'cogs_direct' ||
                                      field.bucket === 'revenue_recurring' ||
                                      field.bucket === 'marketing_ad_spend' ||
                                      field.bucket === 'depreciation_manual') &&
                                    (field.frequency === 'per_customer' ||
                                      field.frequency === 'per_unit' ||
                                      field.frequency === 'rate' ||
                                      field.frequency === 'annual') && (() => {
                                      const multiSkuUnitsWithOwnCogs = revenueLines
                                        .filter(
                                          (l) =>
                                            Number.isFinite(l.directCogsPerUnit) &&
                                            l.directCogsPerUnit > 0
                                        )
                                        .reduce(
                                          (acc, l) =>
                                            acc + Math.max(0, l.monthlyUnits),
                                          0
                                        );
                                      const unitBase =
                                        field.bucket === 'cogs_direct'
                                          ? Math.max(
                                              0,
                                              evaluation.monthlyUnits -
                                                multiSkuUnitsWithOwnCogs
                                            )
                                          : evaluation.monthlyUnits;
                                      const custBase =
                                        field.bucket === 'cogs_direct'
                                          ? unitBase
                                          : field.bucket === 'revenue_recurring'
                                          ? evaluation.monthlyUnits
                                          : field.bucket === 'marketing_ad_spend'
                                          ? evaluation.paidCustomersAcquiredMonthly >
                                            0
                                            ? evaluation.paidCustomersAcquiredMonthly
                                            : evaluation.uniqueActiveCustomersMonthly
                                          : evaluation.paidCustomersAcquiredMonthly >
                                            0
                                          ? evaluation.paidCustomersAcquiredMonthly
                                          : evaluation.uniqueActiveCustomersMonthly;
                                      const monthlyEq =
                                        field.frequency === 'annual'
                                          ? field.value / 12
                                          : field.frequency === 'per_unit'
                                          ? field.value * unitBase
                                          : field.frequency === 'per_customer'
                                          ? field.value * custBase
                                          : (field.value / 100) *
                                            (field.bucket === 'revenue_recurring'
                                              ? evaluation.grossProductRevenueMonthly
                                              : evaluation.netRevenueMonthly);
                                      return (
                                        <span className="mono-num rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                          = {formatMetric(monthlyEq, 'currency', currency)}/mo
                                        </span>
                                      );
                                    })()}
                                  {field.unit === 'percent' &&
                                    field.frequency !== 'rate' &&
                                    field.bucket !== 'info_driver' && (
                                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                        % requires Frequency: Rate — click ✎ to fix
                                      </span>
                                    )}
                                  {field.bucket === 'tax_rate' &&
                                    evaluation &&
                                    !evaluation.incomeTaxEnabled && (
                                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                        Off in Manage Business (0% applied)
                                      </span>
                                    )}
                                </div>

                                {field.metadata.description && (
                                  <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                                    {field.metadata.description}
                                  </p>
                                )}

                                {field.metadata.customTags &&
                                  Object.keys(field.metadata.customTags).length > 0 && (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                      {Object.entries(field.metadata.customTags).map(
                                        ([k, v]) => (
                                          <span
                                            key={k}
                                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                                          >
                                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                                              {k}:
                                            </span>{' '}
                                            {v}
                                          </span>
                                        )
                                      )}
                                    </div>
                                  )}
                              </div>

                              <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-end">
                                <div className="relative flex flex-1 items-center sm:flex-initial">
                                  <span className="pointer-events-none absolute left-2.5 text-xs font-semibold text-indigo-500 dark:text-indigo-400">
                                    {field.unit === 'currency' ? unitBadge(field.unit) : ''}
                                  </span>
                                  <input
                                    type="number"
                                    step="any"
                                    value={field.value}
                                    onChange={(e) =>
                                      onUpdateFieldValue(
                                        section.id,
                                        field.id,
                                        parseFloat(e.target.value) || 0
                                      )
                                    }
                                    aria-label={field.label}
                                    className={`mono-num w-full sm:w-32 rounded-lg border-2 border-indigo-200 bg-indigo-50/20 py-1.5 text-right text-sm font-bold text-slate-900 transition-colors hover:border-indigo-400 focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-indigo-500/40 dark:bg-slate-900 dark:text-white dark:hover:border-indigo-400 dark:focus:bg-slate-950 ${
                                      field.unit === 'currency' ? 'pl-7 pr-2.5' : 'pl-2.5 pr-8'
                                    }`}
                                  />
                                  {field.unit !== 'currency' && (
                                    <span className="pointer-events-none absolute right-2.5 text-xs font-semibold text-indigo-500 dark:text-indigo-400">
                                      {unitBadge(field.unit)}
                                    </span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setModalState({ open: true, field })}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 dark:hover:text-indigo-400 cursor-pointer"
                                  title="Edit field & metadata"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteField(section.id, field.id)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 cursor-pointer"
                                  title="Delete field"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {showCogsProductCatalog && onChangeRevenueLines && (
                    <CogsProductMixPanel
                      primaryOffer={
                        hasUnifiedPrimaryOffer
                          ? {
                              name: revPriceFields[0].label,
                              unitPrice: revPriceFields[0].value,
                              monthlyUnits:
                                revVolumeFields[0].frequency === 'annual'
                                  ? revVolumeFields[0].value / 12
                                  : revVolumeFields[0].value,
                            }
                          : undefined
                      }
                      primaryPerUnitCogsFields={primaryCogsPerUnitFields}
                      revenueLines={revenueLines}
                      currency={currency}
                      directCogsMonthly={evaluation?.directCogsMonthly ?? 0}
                      payrollCogsMonthly={evaluation?.payrollCogsMonthly ?? 0}
                      onUpdatePrimaryPerUnitField={(fid, val) =>
                        onUpdateFieldValue(section.id, fid, val)
                      }
                      onCreatePrimaryPerUnitField={(val) =>
                        onUpsertField(section.id, {
                          id: uid('fld'),
                          label: 'Direct Cost per Unit',
                          value: val,
                          unit: 'currency',
                          frequency: 'per_unit',
                          bucket: 'cogs_direct',
                          metadata: {
                            description:
                              'Direct variable cost to make or deliver 1 unit.',
                            categoryTag: 'Direct COGS',
                            keyword: 'COGS',
                            isCore: true,
                          },
                        })
                      }
                      onChangeRevenueLines={onChangeRevenueLines}
                      onJumpToRevenueSection={
                        onJumpToSectionKind
                          ? () => onJumpToSectionKind('revenue')
                          : undefined
                      }
                    />
                  )}

                  {section.kind === 'capital' && evaluation && onChangeDiligence && (
                    <DiligenceAssumptionsPanel
                      assumptions={evaluation.diligence.assumptions}
                      cashConversionCycleDays={evaluation.diligence.cashConversionCycleDays}
                      loanTranches={loanTranches}
                      scheduledEvents={scheduledEvents}
                      onChange={onChangeDiligence}
                      onChangeLoanTranches={onChangeLoanTranches}
                      onChangeScheduledEvents={onChangeScheduledEvents}
                    />
                  )}

                  {/* Compact screen Edit Mode bottom OK CTA */}
                  <div className="mt-4 flex justify-end border-t border-slate-200 pt-3 dark:border-slate-800 2xl:hidden">
                    <button
                      type="button"
                      onClick={() => setEditingInputsMobile(false)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 sm:w-auto cursor-pointer"
                    >
                      <Check className="h-4 w-4" /> OK — View Calculations
                    </button>
                  </div>
                </>
              );
            })()}
          </div>

          {/* Frozen Section Calculations Column */}
          <div
            className={`bg-slate-100/90 p-3.5 sm:p-5 select-none dark:bg-slate-950/75 2xl:col-span-6 ${
              editingInputsMobile ? 'hidden 2xl:block' : 'block'
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Calculator className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                <span>Section Calculations & Steps</span>
                <HelpTooltip
                  title="Auto-Calculated Output"
                  body="These step-by-step numbers update live as you type on the left — you never need to type formulas here."
                  align="left"
                />
              </div>
              <button
                type="button"
                onClick={() => setEditingInputsMobile(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-2xs hover:bg-indigo-50 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60 2xl:hidden cursor-pointer"
                aria-label={`Edit inputs for ${section.title}`}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
            </div>

            {calculation.warnings.length > 0 && (
              <div className="mb-3 space-y-1.5">
                {calculation.warnings.map((w, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 2xl:grid-cols-1">
              {calculation.steps.map((step) => {
                const valueColor =
                  step.highlight === 'positive'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : step.highlight === 'negative'
                    ? 'text-rose-700 dark:text-rose-400'
                    : step.highlight === 'accent'
                    ? 'text-sky-700 dark:text-sky-400'
                    : 'text-slate-800 dark:text-slate-200';

                return (
                  <div
                    key={step.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/85 p-3 dark:border-slate-800 dark:bg-slate-900/65"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            {step.label}
                          </span>
                          {step.keyword && (
                            <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              {step.keyword}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 break-words text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {step.formula}
                        </div>
                      </div>
                      <div className={`mono-num shrink-0 text-sm font-bold ${valueColor}`}>
                        {formatMetric(step.result, step.unit, currency)}
                      </div>
                    </div>

                    <div className="mono-num mt-1.5 break-words overflow-x-auto rounded-lg border border-slate-200/60 bg-slate-200/50 px-2.5 py-1 text-[11px] text-slate-600 dark:border-slate-700/60 dark:bg-slate-800/70 dark:text-slate-300">
                      = {step.expression}
                    </div>
                    <p className="mt-1.5 break-words text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {step.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {modalState.open && (
        <FieldModal
          sectionTitle={section.title}
          sectionKind={section.kind}
          initialField={modalState.field}
          onSave={(field) => {
            onUpsertField(section.id, field);
            setModalState({ open: false });
          }}
          onClose={() => setModalState({ open: false })}
        />
      )}
    </section>
  );
};
