import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { FINANCIAL_GLOSSARY } from '../data/glossary';
import { CurrencyConfig, FinancialEvaluation } from '../types/model';
import { formatCurrency } from '../utils/format';

interface GlossaryViewProps {
  evaluation: FinancialEvaluation;
  currency: CurrencyConfig;
}

export const GlossaryView: React.FC<GlossaryViewProps> = ({
  evaluation,
  currency,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');

  const categories = [
    'All',
    'Profitability',
    'Unit Economics',
    'Capital & Efficiency',
    'Cash & Debt',
    'Growth & Scale',
  ];

  const liveValueFor = (key?: string): string | null => {
    if (!key) return null;
    const raw = (evaluation as unknown as Record<string, unknown>)[key];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
    if (key.endsWith('Pct')) return `${raw.toFixed(1)}%`;
    if (key.endsWith('Ratio') || key === 'roas') return `${raw.toFixed(2)}x`;
    if (key.endsWith('Months')) return `${raw.toFixed(1)} mo`;
    if (key.includes('Units')) return `${Math.ceil(raw)} units`;
    return formatCurrency(raw, currency);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FINANCIAL_GLOSSARY.filter((item) => {
      const catMatch = category === 'All' || item.category === category;
      const textMatch =
        !q ||
        item.keyword.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.formula.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [query, category]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Financial Keywords, Formulas & Live Values
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Every key term used in your business evaluation with its textbook formula, benchmark, and your current live value.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search EBITDA, ROAM, CAC, EMI..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              category === cat
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((entry) => {
          const live = liveValueFor(entry.evaluationKey);
          return (
            <div
              key={entry.keyword}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                    {entry.category}
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    {entry.keyword}
                  </h3>
                  <div className="text-xs font-medium text-slate-500">
                    {entry.fullName}
                  </div>
                </div>
                {live !== null && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-right">
                    <div className="text-[10px] font-semibold uppercase text-emerald-700">
                      Current Model
                    </div>
                    <div className="mono-num text-sm font-extrabold text-emerald-800">
                      {live}
                    </div>
                  </div>
                )}
              </div>

              <div className="mono-num mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                <span className="font-bold text-slate-500">Formula: </span>
                {entry.formula}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                {entry.meaning}
              </p>

              <div className="mt-2.5 text-[11px] font-medium text-slate-500">
                <span className="font-bold text-slate-700">Benchmark: </span>
                {entry.healthyBenchmark}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
