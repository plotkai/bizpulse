import React, { useState } from 'react';
import { X, Plus, Trash2, Tag } from 'lucide-react';
import {
  FieldBucket,
  FieldFrequency,
  FieldUnit,
  ModelField,
  SectionKind,
} from '../types/model';
import { uid } from '../utils/format';

export const BUCKET_OPTIONS: {
  value: FieldBucket;
  label: string;
  hint: string;
  defaultUnit: FieldUnit;
  defaultFreq: FieldFrequency;
}[] = [
  {
    value: 'equity_capital',
    label: 'Initial Equity / Investment',
    hint: 'Adds to launch capital & ROI denominator',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
  },
  {
    value: 'debt_principal',
    label: 'Loan / Debt Principal',
    hint: 'Adds to launch capital & monthly EMI schedule',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
  },
  {
    value: 'debt_rate_annual',
    label: 'Loan Interest Rate (%)',
    hint: 'Annual interest % applied to loan principal',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
  },
  {
    value: 'debt_tenure_months',
    label: 'Loan Tenure (Months)',
    hint: 'Repayment duration in months',
    defaultUnit: 'months',
    defaultFreq: 'one_time',
  },
  {
    value: 'one_time_capex',
    label: 'One-Time Setup / CapEx',
    hint: 'Deducted from Day-1 cash; feeds D&A & ROAM assets',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
  },
  {
    value: 'managed_asset',
    label: 'Working Capital / Managed Asset (ROAM)',
    hint: 'Included in Total Managed Assets for ROAM calculation',
    defaultUnit: 'currency',
    defaultFreq: 'one_time',
  },
  {
    value: 'revenue_price',
    label: 'Ticket / Unit Price',
    hint: 'Multiplied by monthly unit volume for Gross Revenue',
    defaultUnit: 'currency',
    defaultFreq: 'per_unit',
  },
  {
    value: 'revenue_volume',
    label: 'Monthly Unit / Order Volume',
    hint: 'Adds to monthly sales volume',
    defaultUnit: 'count',
    defaultFreq: 'monthly',
  },
  {
    value: 'revenue_recurring',
    label: 'Secondary / Recurring Revenue',
    hint: 'Adds directly to monthly/annual top-line revenue',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
  },
  {
    value: 'revenue_contra_rate',
    label: 'Discounts / Refunds Rate (%)',
    hint: 'Deducted from Gross Revenue to get Net Revenue',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
  },
  {
    value: 'retention_months',
    label: 'Customer Lifespan (Months)',
    hint: 'Used to calculate Customer Lifetime Value (LTV)',
    defaultUnit: 'months',
    defaultFreq: 'one_time',
  },
  {
    value: 'cogs_direct',
    label: 'Direct Cost / COGS',
    hint: 'Reduces Gross Profit & Gross Margin',
    defaultUnit: 'currency',
    defaultFreq: 'per_unit',
  },
  {
    value: 'cogs_rate',
    label: 'Variable COGS % of Revenue',
    hint: 'E.g. payment gateway or marketplace % fee',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
  },
  {
    value: 'marketing_ad_spend',
    label: 'Ads & Marketing Spend',
    hint: 'Included in Marketing Spend, CAC & ROAS',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
  },
  {
    value: 'marketing_paid_customers',
    label: 'Paid Customers Acquired / Mo',
    hint: 'Denominator for Paid CAC calculation',
    defaultUnit: 'count',
    defaultFreq: 'monthly',
  },
  {
    value: 'marketing_cac_direct',
    label: 'Direct CAC Input (Per Customer)',
    hint: 'Used if ad spend or customer count is derived from CAC',
    defaultUnit: 'currency',
    defaultFreq: 'per_customer',
  },
  {
    value: 'marketing_commission_rate',
    label: 'Sales / Affiliate Commission (%)',
    hint: '% of Net Revenue paid as commission',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
  },
  {
    value: 'opex',
    label: 'Operating Expense (OpEx)',
    hint: 'Fixed/ongoing overhead deducted before EBITDA',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
  },
  {
    value: 'depreciation_life_years',
    label: 'Asset Useful Life (Years)',
    hint: 'Amortizes One-Time Setup CapEx into monthly D&A',
    defaultUnit: 'years',
    defaultFreq: 'one_time',
  },
  {
    value: 'depreciation_manual',
    label: 'Manual Depreciation / Amortization',
    hint: 'Deducted between EBITDA and EBIT',
    defaultUnit: 'currency',
    defaultFreq: 'monthly',
  },
  {
    value: 'tax_rate',
    label: 'Effective Tax Rate (%)',
    hint: 'Applied to positive Earnings Before Taxes (EBT)',
    defaultUnit: 'percent',
    defaultFreq: 'rate',
  },
  {
    value: 'info_driver',
    label: 'Informational / Custom Metadata Note',
    hint: 'Tracked with metadata in section without altering P&L',
    defaultUnit: 'count',
    defaultFreq: 'monthly',
  },
];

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

export const FieldModal: React.FC<FieldModalProps> = ({
  sectionTitle,
  sectionKind,
  initialField,
  onSave,
  onClose,
}) => {
  const startBucket = initialField?.bucket ?? defaultBucketForSection(sectionKind);
  const bucketPreset = BUCKET_OPTIONS.find((b) => b.value === startBucket);

  const [label, setLabel] = useState(initialField?.label ?? '');
  const [value, setValue] = useState<string>(
    initialField ? String(initialField.value) : '0'
  );
  const [bucket, setBucket] = useState<FieldBucket>(startBucket);
  const [unit, setUnit] = useState<FieldUnit>(
    initialField?.unit ?? bucketPreset?.defaultUnit ?? 'currency'
  );
  const [frequency, setFrequency] = useState<FieldFrequency>(
    initialField?.frequency ?? bucketPreset?.defaultFreq ?? 'monthly'
  );
  const [categoryTag, setCategoryTag] = useState(
    initialField?.metadata.categoryTag ?? 'Custom'
  );
  const [keyword, setKeyword] = useState(initialField?.metadata.keyword ?? '');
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
    if (!initialField) {
      const preset = BUCKET_OPTIONS.find((b) => b.value === nextBucket);
      if (preset) {
        setUnit(preset.defaultUnit);
        setFrequency(preset.defaultFreq);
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
      unit,
      frequency,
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

  const selectedBucketInfo = BUCKET_OPTIONS.find((b) => b.value === bucket);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {initialField ? 'Edit Field & Metadata' : 'Add New Field with Metadata'}
            </h3>
            <p className="text-xs text-slate-500">Section: {sectionTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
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

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
            <label className="block text-xs font-semibold text-indigo-950">
              Accounting Impact Bucket (How this field enters calculations)
            </label>
            <select
              value={bucket}
              onChange={(e) => handleBucketChange(e.target.value as FieldBucket)}
              className="mt-1.5 w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {BUCKET_OPTIONS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
            {selectedBucketInfo && (
              <p className="mt-1.5 text-xs text-indigo-700">
                Impact: {selectedBucketInfo.hint}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Unit Type
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as FieldUnit)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="currency">Currency (₹ / $ / €)</option>
                <option value="percent">Percentage (%)</option>
                <option value="count">Count / Units (#)</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
                <option value="ratio">Ratio / Multiplier (x)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Frequency / Basis
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as FieldFrequency)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="monthly">Monthly</option>
                <option value="annual">Annual (auto-divided by 12)</option>
                <option value="one_time">One-Time (Startup / Capital)</option>
                <option value="per_unit">Per Unit Sold (scales with Volume)</option>
                <option value="per_customer">Per Customer Acquired</option>
                <option value="rate">Rate / Percentage</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Tag className="h-3.5 w-3.5" /> Field Metadata
            </h4>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Category Tag
                </label>
                <input
                  type="text"
                  value={categoryTag}
                  onChange={(e) => setCategoryTag(e.target.value)}
                  placeholder="e.g. Fixed, Logistics, SaaS"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Linked Keyword
                </label>
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="e.g. ROAM, CAC, EBITDA"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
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
                        placeholder="Value (e.g. Stripe)"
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
