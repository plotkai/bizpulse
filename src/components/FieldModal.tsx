import React, { useState } from 'react';
import { X, Plus, Trash2, Tag } from 'lucide-react';
import {
  FieldBucket,
  FieldFrequency,
  FieldUnit,
  ModelField,
  SectionKind,
} from '../types/model';
import { FINANCIAL_GLOSSARY } from '../data/glossary';
import { uid } from '../utils/format';

export interface BucketOptionMeta {
  value: FieldBucket;
  group: string;
  label: string;
  hint: string;
  example: string;
  defaultUnit: FieldUnit;
  defaultFreq: FieldFrequency;
  allowedUnits: FieldUnit[];
  allowedFreqs: FieldFrequency[];
  guardNote?: string;
  defaultCategory: string;
  defaultKeyword: string;
}

export const BUCKET_OPTIONS: BucketOptionMeta[] = [
  {
    value: 'equity_capital',
    group: '1. Capital, Assets & Loans',
    label: 'Initial Equity / Owner Investment',
    hint: 'Cash invested by founders/investors at Day 0; sets your ROI & payback denominator.',
    example: 'Owner savings ₹10,00,000 or angel seed capital.',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
    allowedUnits: ['currency'],
    allowedFreqs: ['one_time'],
    guardNote: 'Always counted once on Day 0 (does not repeat monthly).',
    defaultCategory: 'Equity',
    defaultKeyword: 'ROI',
  },
  {
    value: 'debt_principal',
    group: '1. Capital, Assets & Loans',
    label: 'Loan / Debt Principal',
    hint: 'Borrowed bank/Mudra/NBFC loan amount; funds setup and drives monthly EMI repayment.',
    example: '₹5,00,000 Mudra term loan or equipment finance.',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
    allowedUnits: ['currency'],
    allowedFreqs: ['one_time'],
    guardNote: 'Always counted as Day-0 borrowed principal.',
    defaultCategory: 'Debt',
    defaultKeyword: 'EMI / Debt Service',
  },
  {
    value: 'debt_rate_annual',
    group: '1. Capital, Assets & Loans',
    label: 'Loan Annual Interest Rate (%)',
    hint: 'Yearly % interest applied on reducing-balance loan principal.',
    example: '10.5% or 12% per annum business loan rate.',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
    allowedUnits: ['percent'],
    allowedFreqs: ['rate'],
    guardNote: 'Always evaluated as annual interest %.',
    defaultCategory: 'Debt Terms',
    defaultKeyword: 'EMI / Debt Service',
  },
  {
    value: 'debt_tenure_months',
    group: '1. Capital, Assets & Loans',
    label: 'Loan Tenure (Months)',
    hint: 'Total repayment period in months used to split EMI into Interest + Principal.',
    example: '36 months (3 years) or 120 months (10 years).',
    defaultUnit: 'months',
    defaultFreq: 'one_time',
    allowedUnits: ['months', 'years'],
    allowedFreqs: ['one_time'],
    guardNote: 'Supports Months or Years (years auto-convert × 12 months in amortization).',
    defaultCategory: 'Debt Terms',
    defaultKeyword: 'DSCR',
  },
  {
    value: 'one_time_capex',
    group: '1. Capital, Assets & Loans',
    label: 'One-Time Setup / Building / Equipment CapEx',
    hint: 'Deducted from Day-1 launch cash; depreciates over useful life and counts in ROAM assets.',
    example: 'Kitchen equipment, interiors, laptops, or commercial shop construction.',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
    allowedUnits: ['currency'],
    allowedFreqs: ['one_time'],
    guardNote: 'Always deducted once on Day 0 as setup CapEx.',
    defaultCategory: 'CapEx',
    defaultKeyword: 'ROAM',
  },
  {
    value: 'managed_asset',
    group: '1. Capital, Assets & Loans',
    label: 'Land / Security Deposit / Working Capital Asset (Non-Depreciating)',
    hint: 'Included in Total Managed Assets (ROAM & Yield) without depreciating on the P&L.',
    example: 'Commercial/farmland plot value, initial inventory float, or rental security deposit.',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
    allowedUnits: ['currency'],
    allowedFreqs: ['one_time'],
    guardNote: 'Always treated as a Day-0 non-depreciating managed asset.',
    defaultCategory: 'Assets',
    defaultKeyword: 'ROAM',
  },
  {
    value: 'revenue_price',
    group: '2. Revenue & Pricing',
    label: 'Primary Selling Price / Ticket Value',
    hint: 'Multiplied by Monthly Volume to compute Gross Product/Service Sales.',
    example: '₹499 average order, ₹26,000 monthly shop rent, or ₹4,800 nightly rate.',
    defaultUnit: 'currency',
    defaultFreq: 'per_unit',
    allowedUnits: ['currency'],
    allowedFreqs: ['per_unit'],
    guardNote: 'Always price per single unit sold.',
    defaultCategory: 'Pricing',
    defaultKeyword: 'Gross Revenue',
  },
  {
    value: 'revenue_volume',
    group: '2. Revenue & Pricing',
    label: 'Monthly Sales Volume (Units / Orders / Tenants)',
    hint: 'Adds to total monthly units/orders/rooms sold.',
    example: '1,200 orders/mo, 4 shops leased, or 64 nights booked.',
    defaultUnit: 'count',
    defaultFreq: 'monthly',
    allowedUnits: ['count'],
    allowedFreqs: ['monthly', 'annual'],
    guardNote: 'Supports Monthly or Annual volume (annual auto-divides by 12 into monthly units).',
    defaultCategory: 'Volume',
    defaultKeyword: 'Gross Revenue',
  },
  {
    value: 'revenue_recurring',
    group: '2. Revenue & Pricing',
    label: 'Secondary / Recurring / Add-On Revenue',
    hint: 'Adds directly to monthly Gross Revenue (helpful for AMC, retainers, or ancillary fees).',
    example: '₹15,000/mo CAM maintenance fee or ₹30,000/mo cleaning add-ons.',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
    allowedUnits: ['currency', 'percent'],
    allowedFreqs: ['monthly', 'annual', 'per_unit', 'per_customer', 'rate'],
    guardNote: 'Annual auto-divides by 12; Rate multiplies % against Gross Product Revenue.',
    defaultCategory: 'Recurring',
    defaultKeyword: 'Net Revenue',
  },
  {
    value: 'revenue_contra_rate',
    group: '2. Revenue & Pricing',
    label: 'Discounts, Coupons & Refunds Rate (%)',
    hint: 'Deducted from Gross Revenue to arrive at actual Net Revenue retained.',
    example: '3% vacancy buffer, promo coupons, or product return rate.',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
    allowedUnits: ['percent'],
    allowedFreqs: ['rate'],
    guardNote: 'Always % deducted from Gross Revenue.',
    defaultCategory: 'Contra-Revenue',
    defaultKeyword: 'Net Revenue',
  },
  {
    value: 'retention_months',
    group: '2. Revenue & Pricing',
    label: 'Customer Lifespan / Lease Term (Months)',
    hint: 'How many months an average customer stays; drives Customer Lifetime Value (LTV).',
    example: '6 months D2C repeat retention or 36 months commercial shop lease.',
    defaultUnit: 'months',
    defaultFreq: 'one_time',
    allowedUnits: ['months', 'years'],
    allowedFreqs: ['one_time'],
    guardNote: 'Supports Months or Years (years auto-convert × 12 months for LTV & churn).',
    defaultCategory: 'Retention',
    defaultKeyword: 'LTV',
  },
  {
    value: 'cogs_direct',
    group: '3. Direct Costs (COGS)',
    label: 'Direct Fulfillment / Material Cost (COGS)',
    hint: 'Variable direct cost to make/deliver sales; reduces Gross Profit & Contribution Margin.',
    example: '₹135 raw food cost/order, ₹110 courier, or ₹550 Airbnb turnover cleaning.',
    defaultUnit: 'currency',
    defaultFreq: 'per_unit',
    allowedUnits: ['currency', 'percent'],
    allowedFreqs: ['monthly', 'annual', 'per_unit', 'per_customer', 'rate'],
    guardNote: 'Supports Monthly, Annual (÷12), Per Unit, Per Customer, or Rate (%). For Day-0 setup costs, use One-Time CapEx.',
    defaultCategory: 'Direct COGS',
    defaultKeyword: 'COGS',
  },
  {
    value: 'cogs_rate',
    group: '3. Direct Costs (COGS)',
    label: 'Variable Platform / Payment Gateway Fee (%)',
    hint: 'Percentage deducted from Net Revenue into COGS (scales automatically with sales).',
    example: '2% Razorpay/UPI MDR or 22% Swiggy/Zomato commission.',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
    allowedUnits: ['percent'],
    allowedFreqs: ['rate'],
    guardNote: 'Always % applied to Net Revenue.',
    defaultCategory: 'Transaction Fee',
    defaultKeyword: 'Gross Margin',
  },
  {
    value: 'marketing_ad_spend',
    group: '4. Marketing & Customer Acquisition',
    label: 'Ads & Marketing Spend',
    hint: 'Included in total Marketing Spend, Blended CAC, Paid CAC, and ROAS.',
    example: '₹35,000/mo Instagram/Google ads or ₹4,500/mo NoBroker listings.',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
    allowedUnits: ['currency', 'percent'],
    allowedFreqs: ['monthly', 'annual', 'per_unit', 'per_customer', 'rate'],
    guardNote: 'Supports Monthly, Annual (÷12), Per Unit, Per Customer (acquired buyers), or Rate (%).',
    defaultCategory: 'Paid Ads',
    defaultKeyword: 'ROAS',
  },
  {
    value: 'marketing_paid_customers',
    group: '4. Marketing & Customer Acquisition',
    label: 'New Customers Acquired / Month',
    hint: 'Used as the denominator to compute Paid CAC (Ad Spend ÷ New Customers).',
    example: '250 new first-time buyers/mo or 2 new PG tenants/mo.',
    defaultUnit: 'count',
    defaultFreq: 'monthly',
    allowedUnits: ['count'],
    allowedFreqs: ['monthly', 'annual'],
    guardNote: 'Supports Monthly or Annual customer count (annual auto-divides by 12).',
    defaultCategory: 'Acquisition',
    defaultKeyword: 'CAC',
  },
  {
    value: 'marketing_cac_direct',
    group: '4. Marketing & Customer Acquisition',
    label: 'Direct Target CAC (Per Customer)',
    hint: 'Used when ad spend or customer acquisition count is derived directly from CAC.',
    example: '₹350 cost per acquired customer.',
    defaultUnit: 'currency',
    defaultFreq: 'per_customer',
    allowedUnits: ['currency'],
    allowedFreqs: ['per_customer'],
    guardNote: 'Always currency cost per acquired customer.',
    defaultCategory: 'Acquisition',
    defaultKeyword: 'LTV:CAC',
  },
  {
    value: 'marketing_commission_rate',
    group: '4. Marketing & Customer Acquisition',
    label: 'Sales / Broker / Affiliate Commission (%)',
    hint: '% of Net Revenue paid as sales/broker commission; deducted in Marketing & Contribution Margin.',
    example: '2%–5% inside sales or broker commission.',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
    allowedUnits: ['percent'],
    allowedFreqs: ['rate'],
    guardNote: 'Always % applied to Net Revenue.',
    defaultCategory: 'Commission',
    defaultKeyword: 'Contribution Margin',
  },
  {
    value: 'opex',
    group: '5. Operating Expenses (OpEx)',
    label: 'Operating Expense / Monthly Fixed Overhead',
    hint: 'Fixed monthly/annual expense deducted before EBITDA (rent, software, bills, compliance).',
    example: '₹45,000 office/kitchen rent, electricity, internet, or CA accounting retainer.',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
    allowedUnits: ['currency', 'percent'],
    allowedFreqs: ['monthly', 'annual', 'per_unit', 'per_customer', 'rate'],
    guardNote: 'Supports Monthly, Annual (÷12), Per Unit, Per Customer, or Rate (%). For Day-0 outlays, use One-Time CapEx.',
    defaultCategory: 'Facilities',
    defaultKeyword: 'OpEx',
  },
  {
    value: 'depreciation_life_years',
    group: '6. Depreciation & Taxes',
    label: 'Asset Useful Life (Years)',
    hint: 'Automatically spreads One-Time CapEx into monthly non-cash D&A between EBITDA and EBIT.',
    example: '5 years for furniture/kitchen gear or 30 years for RCC building.',
    defaultUnit: 'years',
    defaultFreq: 'one_time',
    allowedUnits: ['years', 'months'],
    allowedFreqs: ['one_time'],
    guardNote: 'Supports Years or Months (months auto-convert ÷ 12 years for D&A).',
    defaultCategory: 'Depreciation',
    defaultKeyword: 'EBIT',
  },
  {
    value: 'depreciation_manual',
    group: '6. Depreciation & Taxes',
    label: 'Manual Depreciation / Amortization',
    hint: 'Adds directly to monthly non-cash D&A between EBITDA and EBIT.',
    example: '₹5,000/mo software/patent amortization.',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
    allowedUnits: ['currency', 'percent'],
    allowedFreqs: ['monthly', 'annual', 'per_unit', 'per_customer', 'rate'],
    guardNote: 'Supports Monthly, Annual (÷12), Per Unit, Per Customer, or Rate (%).',
    defaultCategory: 'Depreciation',
    defaultKeyword: 'EBIT',
  },
  {
    value: 'tax_rate',
    group: '6. Depreciation & Taxes',
    label: 'Effective Income Tax Rate (%)',
    hint: 'Applied to positive Earnings Before Taxes (EBT) when Income Tax is ON in Manage Business.',
    example: '25.17% domestic company (u/s 115BAA) or 0% for exempt agricultural lease.',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
    allowedUnits: ['percent'],
    allowedFreqs: ['rate'],
    guardNote: 'Always effective % applied on positive EBT.',
    defaultCategory: 'Tax',
    defaultKeyword: 'Net Profit',
  },
  {
    value: 'info_driver',
    group: '7. Notes & Reference',
    label: 'Informational / Non-P&L Note Driver',
    hint: 'Displayed neatly with metadata in the section without altering P&L, cash flow, or taxes.',
    example: 'Square footage (1,200 sq ft) or total menu items count.',
    defaultUnit: 'count',
    defaultFreq: 'one_time',
    allowedUnits: ['count', 'currency', 'percent', 'months', 'years', 'ratio'],
    allowedFreqs: ['one_time', 'monthly', 'annual', 'per_unit', 'per_customer', 'rate'],
    guardNote: 'Reference note only — unit and frequency do not alter financial calculations.',
    defaultCategory: 'Custom',
    defaultKeyword: '',
  },
];

const BUCKET_GROUPS = Array.from(new Set(BUCKET_OPTIONS.map((b) => b.group)));

function relevantGroupsForSection(kind: SectionKind): string[] {
  switch (kind) {
    case 'capital':
      return ['1. Capital, Assets & Loans', '7. Notes & Reference'];
    case 'revenue':
      return ['2. Revenue & Pricing', '7. Notes & Reference'];
    case 'cogs':
      return ['3. Direct Costs (COGS)', '7. Notes & Reference'];
    case 'marketing':
      return ['4. Marketing & Customer Acquisition', '7. Notes & Reference'];
    case 'opex':
      return ['5. Operating Expenses (OpEx)', '7. Notes & Reference'];
    case 'tax_efficiency':
      return ['6. Depreciation & Taxes', '7. Notes & Reference'];
    default:
      return BUCKET_GROUPS;
  }
}

const CATEGORY_TAG_GROUPS: { group: string; tags: string[] }[] = [
  {
    group: 'Capital & Assets',
    tags: ['Equity', 'Debt', 'Debt Terms', 'CapEx', 'Construction', 'Land Cost', 'Assets', 'Inherited Land'],
  },
  {
    group: 'Revenue & Pricing',
    tags: ['Pricing', 'Volume', 'Recurring', 'Subscription', 'Add-On', 'Shop Rent', 'Bed Rent', 'Contra-Revenue', 'Vacancy Allowance', 'Retention'],
  },
  {
    group: 'Direct Costs (COGS)',
    tags: ['Direct COGS', 'Materials', 'Packaging', 'Fulfillment', 'Transaction Fee', 'Commission'],
  },
  {
    group: 'Marketing & OpEx',
    tags: ['Paid Ads', 'Acquisition', 'Listings', 'Lease Rent', 'Facilities', 'Utilities', 'Maintenance', 'SaaS / Tools', 'Compliance', 'Property Tax', 'Payroll'],
  },
  {
    group: 'Tax & Other',
    tags: ['Depreciation', 'Building D&A', 'Tax', 'Exempt Tax', 'Custom'],
  },
];

const ALL_PRESET_TAGS = new Set(CATEGORY_TAG_GROUPS.flatMap((g) => g.tags));

function defaultBucketForSection(kind: SectionKind): FieldBucket {
  switch (kind) {
    case 'capital':
      return 'one_time_capex';
    case 'revenue':
      return 'revenue_recurring';
    case 'cogs':
      return 'cogs_direct';
    case 'marketing':
      return 'marketing_ad_spend';
    case 'opex':
      return 'opex';
    case 'tax_efficiency':
      return 'depreciation_manual';
    default:
      return 'opex';
  }
}

interface FieldModalProps {
  sectionTitle: string;
  sectionKind: SectionKind;
  initialField?: ModelField;
  onSave: (field: ModelField) => void;
  onClose: () => void;
}

const UNIT_LABELS: Record<FieldUnit, string> = {
  currency: 'Currency (₹ INR)',
  percent: 'Percentage (%)',
  count: 'Count / Units (#)',
  months: 'Months',
  years: 'Years',
  ratio: 'Ratio / Multiplier (x)',
};

const FREQ_LABELS: Record<FieldFrequency, string> = {
  monthly: 'Monthly (Flat ₹ / month)',
  annual: 'Annual (Auto-divided by 12)',
  one_time: 'One-Time (Startup / Capital / Fixed Term)',
  per_unit: 'Per Unit Sold (₹ × monthly units)',
  per_customer: 'Per Customer Acquired (₹ × customers/mo)',
  rate: 'Rate (% of Revenue)',
};

function clampUnitForBucket(u: FieldUnit | undefined, preset?: BucketOptionMeta): FieldUnit {
  if (!preset) return u ?? 'currency';
  return u && preset.allowedUnits.includes(u) ? u : preset.defaultUnit;
}

function clampFreqForBucket(f: FieldFrequency | undefined, preset?: BucketOptionMeta): FieldFrequency {
  if (!preset) return f ?? 'monthly';
  return f && preset.allowedFreqs.includes(f) ? f : preset.defaultFreq;
}

export const FieldModal: React.FC<FieldModalProps> = ({
  sectionTitle,
  sectionKind,
  initialField,
  onSave,
  onClose,
}) => {
  const startBucket = initialField?.bucket ?? defaultBucketForSection(sectionKind);
  const bucketPreset = BUCKET_OPTIONS.find((b) => b.value === startBucket);

  const normalizedInitUnit = clampUnitForBucket(initialField?.unit, bucketPreset);
  const normalizedInitFreq = clampFreqForBucket(initialField?.frequency, bucketPreset);
  const hadMismatchOnLoad = Boolean(
    initialField &&
      (initialField.unit !== normalizedInitUnit ||
        initialField.frequency !== normalizedInitFreq)
  );

  const [label, setLabel] = useState(initialField?.label ?? '');
  const [value, setValue] = useState<string>(
    initialField ? String(initialField.value) : '0'
  );
  const [bucket, setBucket] = useState<FieldBucket>(startBucket);
  const sectionGroups = relevantGroupsForSection(sectionKind);
  const initialBucketGroup = bucketPreset?.group ?? '';
  const [showAllBuckets, setShowAllBuckets] = useState<boolean>(
    sectionKind === 'custom' ||
      (initialBucketGroup !== '' && !sectionGroups.includes(initialBucketGroup))
  );
  const visibleBucketGroups = showAllBuckets ? BUCKET_GROUPS : sectionGroups;
  const [unit, setUnit] = useState<FieldUnit>(normalizedInitUnit);
  const [frequency, setFrequency] = useState<FieldFrequency>(normalizedInitFreq);

  const initialCat =
    initialField?.metadata.categoryTag ?? bucketPreset?.defaultCategory ?? 'Custom';
  const [isCustomCategory, setIsCustomCategory] = useState(
    Boolean(initialCat && !ALL_PRESET_TAGS.has(initialCat))
  );
  const [categoryTag, setCategoryTag] = useState(initialCat);

  const initialKw =
    initialField?.metadata.keyword ?? bucketPreset?.defaultKeyword ?? '';
  const allGlossaryKeywords = new Set(FINANCIAL_GLOSSARY.map((g) => g.keyword));
  const [isCustomKeyword, setIsCustomKeyword] = useState(
    Boolean(initialKw && !allGlossaryKeywords.has(initialKw))
  );
  const [keyword, setKeyword] = useState(initialKw);

  const [owner, setOwner] = useState(initialField?.metadata.owner ?? '');
  const [description, setDescription] = useState(
    initialField?.metadata.description ?? ''
  );

  const [tagPairs, setTagPairs] = useState<{ key: string; val: string }[]>(() => {
    const existing = initialField?.metadata.customTags;
    if (!existing) return [];
    return Object.entries(existing).map(([key, val]) => ({ key, val }));
  });

  const handleBucketChange = (nextBucket: FieldBucket) => {
    setBucket(nextBucket);
    const preset = BUCKET_OPTIONS.find((b) => b.value === nextBucket);
    if (!preset) return;
    if (!initialField) {
      setUnit(preset.defaultUnit);
      setFrequency(preset.defaultFreq);
      setCategoryTag(preset.defaultCategory);
      setIsCustomCategory(false);
      setKeyword(preset.defaultKeyword);
      setIsCustomKeyword(false);
    } else {
      // Even when editing an existing field, enforce valid Unit & Frequency for the newly selected bucket
      setUnit((prev) => (preset.allowedUnits.includes(prev) ? prev : preset.defaultUnit));
      setFrequency((prev) =>
        preset.allowedFreqs.includes(prev) ? prev : preset.defaultFreq
      );
    }
  };

  const selectedBucketInfo = BUCKET_OPTIONS.find((b) => b.value === bucket);
  const allowedUnits = selectedBucketInfo?.allowedUnits ?? [
    'currency',
    'percent',
    'count',
    'months',
    'years',
    'ratio',
  ];
  const allowedFreqs = selectedBucketInfo?.allowedFreqs ?? [
    'monthly',
    'annual',
    'one_time',
    'per_unit',
    'per_customer',
    'rate',
  ];
  const unitLocked = allowedUnits.length <= 1;
  const freqLocked = allowedFreqs.length <= 1;

  const handleUnitChange = (nextUnit: FieldUnit) => {
    setUnit(nextUnit);
    if (bucket !== 'info_driver') {
      if (nextUnit === 'percent' && allowedFreqs.includes('rate')) {
        setFrequency('rate');
      } else if (nextUnit === 'currency' && frequency === 'rate') {
        const fallback = allowedFreqs.find((f) => f !== 'rate') ?? 'monthly';
        setFrequency(fallback);
      }
    }
  };

  const handleFrequencyChange = (nextFreq: FieldFrequency) => {
    setFrequency(nextFreq);
    if (bucket !== 'info_driver') {
      if (nextFreq === 'rate' && allowedUnits.includes('percent')) {
        setUnit('percent');
      } else if (nextFreq !== 'rate' && unit === 'percent' && allowedUnits.includes('currency')) {
        setUnit('currency');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    const customTags: Record<string, string> = {};
    for (const pair of tagPairs) {
      if (pair.key.trim()) {
        customTags[pair.key.trim()] = pair.val.trim();
      }
    }

    onSave({
      id: initialField?.id ?? uid('fld'),
      key: initialField?.key,
      label: label.trim(),
      value: Number(value) || 0,
      unit: clampUnitForBucket(unit, selectedBucketInfo),
      frequency: clampFreqForBucket(frequency, selectedBucketInfo),
      bucket,
      metadata: {
        description: description.trim(),
        categoryTag: categoryTag.trim() || 'Custom',
        keyword: keyword.trim() || undefined,
        owner: owner.trim() || undefined,
        customTags: Object.keys(customTags).length > 0 ? customTags : undefined,
        isCore: initialField?.metadata.isCore ?? false,
      },
    });
  };

  const selectedGlossaryEntry = FINANCIAL_GLOSSARY.find(
    (g) => g.keyword === keyword
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-2 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0 pr-2">
            <h3 className="text-base font-bold text-slate-900">
              {initialField ? 'Edit Field & Metadata' : 'Add New Field with Metadata'}
            </h3>
            <p className="truncate text-xs text-slate-500">Section: {sectionTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Field Name *
              </label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Warehouse Packaging, Influencer Retainer, Inventory Buffer"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Numeric Value
              </label>
              <input
                type="number"
                step="any"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="mono-num mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          {/* Categorized Accounting Impact Bucket */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold text-indigo-950">
                Accounting Impact Bucket (How this number affects calculations)
              </label>
              {sectionKind !== 'custom' && (
                <button
                  type="button"
                  onClick={() => setShowAllBuckets((v) => !v)}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  {showAllBuckets ? 'Show section buckets only' : 'Show all 7 categories'}
                </button>
              )}
            </div>
            <select
              value={bucket}
              onChange={(e) => handleBucketChange(e.target.value as FieldBucket)}
              className="mt-1.5 w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {visibleBucketGroups.map((groupName) => (
                <optgroup key={groupName} label={groupName}>
                  {BUCKET_OPTIONS.filter((b) => b.group === groupName).map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            {selectedBucketInfo && (
              <div className="mt-2 rounded-lg border border-indigo-100 bg-white/90 px-3 py-2 text-xs">
                <div className="font-semibold text-indigo-900">
                  Impact: <span className="font-normal text-slate-700">{selectedBucketInfo.hint}</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Example: {selectedBucketInfo.example}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            {hadMismatchOnLoad && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                Adjusted legacy Unit / Frequency ({initialField?.unit} · {initialField?.frequency}) to match how the engine evaluates this bucket. Click Save to apply.
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Unit Type</span>
                  {unitLocked && (
                    <span className="text-[10px] font-medium text-slate-400">
                      Locked by bucket
                    </span>
                  )}
                </label>
                <select
                  value={unit}
                  disabled={unitLocked}
                  onChange={(e) => handleUnitChange(e.target.value as FieldUnit)}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none ${
                    unitLocked
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-600'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {allowedUnits.map((u) => (
                    <option key={u} value={u}>
                      {UNIT_LABELS[u]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Frequency / Basis</span>
                  {freqLocked && (
                    <span className="text-[10px] font-medium text-slate-400">
                      Locked by bucket
                    </span>
                  )}
                </label>
                <select
                  value={frequency}
                  disabled={freqLocked}
                  onChange={(e) =>
                    handleFrequencyChange(e.target.value as FieldFrequency)
                  }
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none ${
                    freqLocked
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-600'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {allowedFreqs.map((f) => (
                    <option key={f} value={f}>
                      {FREQ_LABELS[f]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedBucketInfo?.guardNote && (
              <p className="text-[11px] text-slate-500">
                {selectedBucketInfo.guardNote}
              </p>
            )}

            {bucket !== 'info_driver' && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                <span className="font-bold text-slate-800">How this calculates: </span>
                {frequency === 'rate' ? (
                  <span>
                    <strong>{Number(value) || 0}%</strong> of monthly{' '}
                    {bucket === 'revenue_recurring'
                      ? 'Gross Product Revenue'
                      : 'Net Revenue'}{' '}
                    (uses <strong>Unit = %</strong>).
                  </span>
                ) : frequency === 'per_customer' ? (
                  <span>
                    <strong>₹{Number(value) || 0}</strong> ×{' '}
                    {bucket === 'marketing_cac_direct' || bucket === 'marketing_ad_spend'
                      ? 'New Paid Customers Acquired/mo'
                      : 'Acquired Customers/mo (or Active Customers if Paid Customers = 0)'}
                    . Use <strong>Rate (% of Revenue)</strong> if you want a % instead of ₹.
                  </span>
                ) : frequency === 'per_unit' ? (
                  <span>
                    <strong>₹{Number(value) || 0}</strong> × Monthly Sales Units. Use{' '}
                    <strong>Rate (% of Revenue)</strong> if you want a % instead of ₹.
                  </span>
                ) : frequency === 'annual' ? (
                  <span>
                    {unit === 'count'
                      ? `${Number(value) || 0} ÷ 12 = ${((Number(value) || 0) / 12).toFixed(1)}/month`
                      : `₹${Number(value) || 0} ÷ 12 = ₹${((Number(value) || 0) / 12).toFixed(0)}/month`}
                    .
                  </span>
                ) : bucket === 'equity_capital' ||
                  bucket === 'debt_principal' ||
                  bucket === 'one_time_capex' ||
                  bucket === 'managed_asset' ? (
                  <span>Counted once on Day 0 (does not repeat monthly).</span>
                ) : bucket === 'debt_tenure_months' || bucket === 'retention_months' ? (
                  <span>
                    {Number(value) || 0} {unit}
                    {unit === 'years' ? ` (= ${(Number(value) || 0) * 12} months)` : ''}
                    .
                  </span>
                ) : bucket === 'depreciation_life_years' ? (
                  <span>
                    {Number(value) || 0} {unit}
                    {unit === 'months' ? ` (= ${((Number(value) || 0) / 12).toFixed(2)} years)` : ''}
                    .
                  </span>
                ) : unit === 'count' ? (
                  <span>{Number(value) || 0} per month.</span>
                ) : (
                  <span>Flat ₹{Number(value) || 0} added every month.</span>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Tag className="h-3.5 w-3.5" /> Field Classification & Notes
            </h4>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {/* Category Tag Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Category Tag
                </label>
                <select
                  value={isCustomCategory ? '__custom__' : categoryTag}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setIsCustomCategory(true);
                      setCategoryTag('');
                    } else {
                      setIsCustomCategory(false);
                      setCategoryTag(e.target.value);
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  {CATEGORY_TAG_GROUPS.map((g) => (
                    <optgroup key={g.group} label={g.group}>
                      {g.tags.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <option value="__custom__">+ Type Custom Tag...</option>
                </select>
                {isCustomCategory && (
                  <input
                    type="text"
                    value={categoryTag}
                    onChange={(e) => setCategoryTag(e.target.value)}
                    placeholder="Enter custom category tag"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                )}
              </div>

              {/* Linked Financial Keyword Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Linked Keyword
                </label>
                <select
                  value={isCustomKeyword ? '__custom__' : keyword}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setIsCustomKeyword(true);
                      setKeyword('');
                    } else {
                      setIsCustomKeyword(false);
                      setKeyword(e.target.value);
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">None</option>
                  {FINANCIAL_GLOSSARY.map((entry) => (
                    <option key={entry.keyword} value={entry.keyword}>
                      {entry.keyword} ({entry.category})
                    </option>
                  ))}
                  <option value="__custom__">+ Type Custom Keyword...</option>
                </select>
                {isCustomKeyword && (
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Enter custom keyword"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Owner / Dept
                </label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="e.g. Growth, Ops, Finance"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {selectedGlossaryEntry && (
              <div className="mt-2.5 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[11px] text-emerald-900">
                <span className="font-bold">{selectedGlossaryEntry.fullName}:</span>{' '}
                {selectedGlossaryEntry.meaning}
              </div>
            )}

            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-700">
                Description / Calculation Notes
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what this assumption represents, vendor details, or rationale..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Custom Metadata Attributes (Key : Value)
                </label>
                <button
                  type="button"
                  onClick={() => setTagPairs([...tagPairs, { key: '', val: '' }])}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  <Plus className="h-3 w-3" /> Add Attribute
                </button>
              </div>
              {tagPairs.length > 0 && (
                <div className="mt-2 space-y-2">
                  {tagPairs.map((pair, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Key (e.g. Vendor)"
                        value={pair.key}
                        onChange={(e) => {
                          const next = [...tagPairs];
                          next[idx].key = e.target.value;
                          setTagPairs(next);
                        }}
                        className="w-1/3 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Value (e.g. Razorpay)"
                        value={pair.val}
                        onChange={(e) => {
                          const next = [...tagPairs];
                          next[idx].val = e.target.value;
                          setTagPairs(next);
                        }}
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setTagPairs(tagPairs.filter((_, i) => i !== idx))
                        }
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              {initialField ? 'Save Changes' : 'Add Field'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
