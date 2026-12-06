import React, { useRef, useState } from 'react';
import {
  X,
  Download,
  Upload,
  Copy,
  Check,
  Building2,
  Database,
  RotateCcw,
  ArrowLeftRight,
  Plus,
} from 'lucide-react';
import { BusinessModel, CurrencyConfig } from '../types/model';
import { BusinessPreset } from '../data/sampleBusinesses';
import { CURRENCY_OPTIONS } from '../utils/format';
import {
  downloadJsonFile,
  parseImportedBusinessesJson,
} from '../utils/storage';

/* ---------------- NEW BUSINESS MODAL ---------------- */

interface NewBusinessModalProps {
  onCreate: (params: {
    name: string;
    industry: string;
    description: string;
    currency: CurrencyConfig;
    preset: BusinessPreset;
  }) => void;
  onClose: () => void;
}

export const NewBusinessModal: React.FC<NewBusinessModalProps> = ({
  onCreate,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [description, setDescription] = useState('');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [preset, setPreset] = useState<BusinessPreset>('blank');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currency =
      CURRENCY_OPTIONS.find((c) => c.code === currencyCode) ?? CURRENCY_OPTIONS[0];
    onCreate({
      name: name.trim() || 'My Business Model',
      industry: industry.trim() || 'General',
      description,
      currency,
      preset,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Create New Business Model
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Business Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. UrbanBake Bakery, NovaCloud SaaS"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Industry / Model
              </label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. Retail, SaaS, Agency"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Currency
              </label>
              <select
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Starting Template
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {[
                { id: 'blank', title: 'Blank Canvas', desc: 'All 6 sections ready at 0' },
                { id: 'cloud_kitchen_india', title: 'Cloud Kitchen (India ₹)', desc: 'Swiggy/Zomato, food COGS, chefs' },
                { id: 'airbnb_host', title: 'Airbnb Hosting ($)', desc: 'ADR, occupancy, cleaning & lease' },
                { id: 'software_agency', title: 'Software Agency ($)', desc: 'Sprint retainers, dev COGS, BD' },
                { id: 'music_studio', title: 'Music Studio (₹)', desc: 'Acoustic CapEx, tracks, engineers' },
                { id: 'wellness_studio', title: 'Pilates / Wellness ($)', desc: 'Memberships, instructors, lease' },
                { id: 'saas', title: 'B2B SaaS Preset', desc: 'Recurring ARPA, cloud COGS, LTV' },
                { id: 'sample_d2c', title: 'D2C Product Brand', desc: 'Inventory, AOV, ads & 3PL' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const nextPreset = opt.id as BusinessPreset;
                    setPreset(nextPreset);
                    if (
                      nextPreset === 'cloud_kitchen_india' ||
                      nextPreset === 'music_studio'
                    ) {
                      setCurrencyCode('INR');
                    } else if (nextPreset !== 'blank') {
                      setCurrencyCode('USD');
                    }
                  }}
                  className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    preset === opt.id
                      ? 'border-indigo-600 bg-indigo-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                  <div className="text-[11px] text-slate-500">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Notes / Thesis (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of the business model..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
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
              Create Business
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ---------------- ADD CUSTOM SECTION MODAL ---------------- */

interface NewSectionModalProps {
  onCreate: (title: string, subtitle: string) => void;
  onClose: () => void;
}

export const NewSectionModal: React.FC<NewSectionModalProps> = ({
  onCreate,
  onClose,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-base font-bold text-slate-900">
            Add Custom Financial Section
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onCreate(title.trim(), subtitle.trim());
          }}
          className="space-y-4 p-6"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Section Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. R&D Lab, Franchise Royalties, Warehouse Expansion"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Description
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="What financial items does this section track?"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              Add Section
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ---------------- JSON IMPORT / EXPORT & BROWSER STORAGE MODAL ---------------- */

interface JsonStorageModalProps {
  activeBusiness: BusinessModel;
  allBusinesses: BusinessModel[];
  onImportBusinesses: (imported: BusinessModel[]) => void;
  onRestoreSample: () => void;
  onClose: () => void;
}

export const JsonStorageModal: React.FC<JsonStorageModalProps> = ({
  activeBusiness,
  allBusinesses,
  onImportBusinesses,
  onRestoreSample,
  onClose,
}) => {
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [viewScope, setViewScope] = useState<'active' | 'all'>('active');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayedPayload =
    viewScope === 'active'
      ? activeBusiness
      : { schemaVersion: '1.0.0', businesses: allBusinesses };

  const jsonPreview = JSON.stringify(displayedPayload, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const res = parseImportedBusinessesJson(text);
      if (!res.ok) {
        setError(res.error || 'Could not import JSON.');
        return;
      }
      setError(null);
      onImportBusinesses(res.businesses);
      onClose();
    };
    reader.readAsText(file);
  };

  const handlePasteImport = () => {
    const res = parseImportedBusinessesJson(pasteText);
    if (!res.ok) {
      setError(res.error || 'Invalid JSON.');
      return;
    }
    setError(null);
    onImportBusinesses(res.businesses);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Offline Browser JSON Storage · Import & Export
              </h3>
              <p className="text-xs text-slate-500">
                All data stays 100% offline in browser localStorage JSON. Export or import anytime.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Export & Import Actions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() =>
                downloadJsonFile(
                  `${activeBusiness.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.bizpulse.json`,
                  activeBusiness
                )
              }
              className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
            >
              <Download className="h-4 w-4" /> Export Active Business JSON
            </button>

            <button
              type="button"
              onClick={() =>
                downloadJsonFile('bizpulse-all-businesses.json', {
                  schemaVersion: '1.0.0',
                  exportedAt: new Date().toISOString(),
                  businesses: allBusinesses,
                })
              }
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Download className="h-4 w-4" /> Export All ({allBusinesses.length}) Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Upload className="h-4 w-4" /> Import Business .JSON File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Paste JSON Import */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Or Paste Business JSON Directly
              </label>
              <button
                type="button"
                onClick={handlePasteImport}
                disabled={!pasteText.trim()}
                className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                Import Pasted JSON
              </button>
            </div>
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder='Paste exported BizPulse JSON here {"name": "...", "sections": [...]}'
              className="mono-num mt-2 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Live Browser Storage JSON Preview */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Live JSON in Browser Storage
                </span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setViewScope('active')}
                    className={`rounded-md px-2.5 py-0.5 cursor-pointer ${
                      viewScope === 'active'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Active Business
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewScope('all')}
                    className={`rounded-md px-2.5 py-0.5 cursor-pointer ${
                      viewScope === 'all'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Full Store ({allBusinesses.length})
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onRestoreSample();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Add Fresh Sample Business
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy JSON
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="mono-num max-h-64 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-[11px] leading-relaxed text-emerald-300">
              {jsonPreview}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- SWITCH BUSINESS MODAL ---------------- */

interface SwitchBusinessModalProps {
  businesses: BusinessModel[];
  activeBusinessId: string;
  onSelect: (businessId: string) => void;
  onOpenNewBusiness: () => void;
  onClose: () => void;
}

export const SwitchBusinessModal: React.FC<SwitchBusinessModalProps> = ({
  businesses,
  activeBusinessId,
  onSelect,
  onOpenNewBusiness,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[85vh] w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Switch Business Model
              </h3>
              <p className="text-xs text-slate-500">
                Choose a saved business from offline storage ({businesses.length} total)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {businesses.map((biz) => {
            const isActive = biz.id === activeBusinessId;
            return (
              <button
                key={biz.id}
                type="button"
                onClick={() => {
                  onSelect(biz.id);
                  onClose();
                }}
                className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50/70 shadow-2xs'
                    : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {biz.name}
                      </span>
                      {isActive && (
                        <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Active
                        </span>
                      )}
                      {biz.isSample && (
                        <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          Sample
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-slate-500">
                      {biz.industry}
                    </div>
                    {biz.description && (
                      <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-500">
                        {biz.description}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="inline-block rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700">
                      {biz.currency.symbol.trim()} {biz.currency.code}
                    </span>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {biz.sections.length} sections · {(biz.employees ?? []).length} roles
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenNewBusiness();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Create New Business
          </button>
        </div>
      </div>
    </div>
  );
};
