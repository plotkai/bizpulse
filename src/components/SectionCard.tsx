import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Calculator,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import {
  CurrencyConfig,
  EmployeeRole,
  ModelField,
  ModelSection,
  SectionCalculationResult,
} from '../types/model';
import { formatMetric } from '../utils/format';
import { BUCKET_OPTIONS, FieldModal } from './FieldModal';
import { EmployeeRosterPanel } from './EmployeeRosterPanel';

interface SectionCardProps {
  section: ModelSection;
  calculation: SectionCalculationResult;
  currency: CurrencyConfig;
  employees?: EmployeeRole[];
  totalPayrollMonthly?: number;
  totalHeadcount?: number;
  onChangeEmployees?: (next: EmployeeRole[]) => void;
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
  calculation,
  currency,
  employees,
  totalPayrollMonthly = 0,
  totalHeadcount = 0,
  onChangeEmployees,
  onUpdateFieldValue,
  onUpsertField,
  onDeleteField,
  onDeleteSection,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [modalState, setModalState] = useState<
    { open: false } | { open: true; field?: ModelField }
  >({ open: false });

  const bucketLabel = (bucket: string) =>
    BUCKET_OPTIONS.find((b) => b.value === bucket)?.label ?? bucket;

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
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-200/70 cursor-pointer"
              title={collapsed ? 'Expand section' : 'Collapse section'}
            >
              {collapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
            <h2 className="truncate text-base font-bold text-slate-900">
              {section.title}
            </h2>
            {section.kind === 'custom' && (
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700">
                Custom Section
              </span>
            )}
          </div>
          {section.subtitle && (
            <p className="mt-0.5 pl-7 text-xs text-slate-500">
              {section.subtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {calculation.primaryMetricLabel}
            </div>
            <div
              className={`mono-num text-sm font-bold ${
                calculation.primaryMetricValue < 0
                  ? 'text-rose-600'
                  : 'text-slate-900'
              }`}
            >
              {formatMetric(
                calculation.primaryMetricValue,
                calculation.primaryMetricUnit,
                currency
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalState({ open: true })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Field
          </button>

          {section.kind === 'custom' && onDeleteSection && (
            <button
              type="button"
              onClick={() => onDeleteSection(section.id)}
              className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              title="Delete custom section"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {!collapsed && (
        <div className="grid grid-cols-1 divide-y divide-slate-200 2xl:grid-cols-12 2xl:divide-x 2xl:divide-y-0">
          {/* Fields Column */}
          <div className="p-5 2xl:col-span-7">
            {section.kind === 'opex' && onChangeEmployees && (
              <EmployeeRosterPanel
                employees={employees ?? []}
                currency={currency}
                totalPayrollMonthly={totalPayrollMonthly}
                totalHeadcount={totalHeadcount}
                onChangeEmployees={onChangeEmployees}
              />
            )}
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Inputs & Metadata ({section.fields.length} fields)
              </span>
              <span className="text-[11px] text-slate-400">
                Edit values inline · Click pencil for metadata
              </span>
            </div>

            {section.fields.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm text-slate-500">
                  No fields in this section yet.
                </p>
                <button
                  type="button"
                  onClick={() => setModalState({ open: true })}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add your first field with metadata
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 2xl:grid-cols-1">
                {section.fields.map((field) => (
                  <div
                    key={field.id}
                    className="group rounded-xl border border-slate-200 bg-slate-50/50 p-3 transition-colors hover:border-indigo-200 hover:bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900">
                            {field.label}
                          </span>
                          <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                            {FREQ_BADGE[field.frequency] ?? field.frequency}
                          </span>
                          <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                            {field.metadata.categoryTag}
                          </span>
                          {field.metadata.keyword && (
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              {field.metadata.keyword}
                            </span>
                          )}
                          {field.metadata.owner && (
                            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                              @{field.metadata.owner}
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-medium text-slate-600">
                            Bucket: {bucketLabel(field.bucket)}
                          </span>
                          {field.metadata.description && (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              · <Info className="h-3 w-3 shrink-0 text-slate-400" />
                              {field.metadata.description}
                            </span>
                          )}
                        </div>

                        {field.metadata.customTags &&
                          Object.keys(field.metadata.customTags).length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {Object.entries(field.metadata.customTags).map(
                                ([k, v]) => (
                                  <span
                                    key={k}
                                    className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-600"
                                  >
                                    <span className="font-semibold text-slate-700">
                                      {k}:
                                    </span>{' '}
                                    {v}
                                  </span>
                                )
                              )}
                            </div>
                          )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <div className="relative flex items-center">
                          <span className="pointer-events-none absolute left-2.5 text-xs font-semibold text-slate-400">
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
                            className={`mono-num w-32 rounded-lg border border-slate-300 bg-white py-1.5 text-right text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
                              field.unit === 'currency' ? 'pl-7 pr-2.5' : 'pl-2.5 pr-8'
                            }`}
                          />
                          {field.unit !== 'currency' && (
                            <span className="pointer-events-none absolute right-2.5 text-xs font-semibold text-slate-400">
                              {unitBadge(field.unit)}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setModalState({ open: true, field })}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-indigo-600 cursor-pointer"
                          title="Edit field & metadata"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteField(section.id, field.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Delete field"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section Calculations Column */}
          <div className="bg-slate-50/40 p-5 2xl:col-span-5">
            <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Calculator className="h-3.5 w-3.5 text-indigo-600" />
              Section Calculations & Steps
            </div>

            {calculation.warnings.length > 0 && (
              <div className="mb-3 space-y-1.5">
                {calculation.warnings.map((w, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 2xl:grid-cols-1">
              {calculation.steps.map((step) => {
                const valueColor =
                  step.highlight === 'positive'
                    ? 'text-emerald-700'
                    : step.highlight === 'negative'
                    ? 'text-rose-700'
                    : step.highlight === 'accent'
                    ? 'text-indigo-700'
                    : 'text-slate-900';

                return (
                  <div
                    key={step.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            {step.label}
                          </span>
                          {step.keyword && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              {step.keyword}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                          {step.formula}
                        </div>
                      </div>
                      <div className={`mono-num text-sm font-bold ${valueColor}`}>
                        {formatMetric(step.result, step.unit, currency)}
                      </div>
                    </div>

                    <div className="mono-num mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600">
                      = {step.expression}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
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
