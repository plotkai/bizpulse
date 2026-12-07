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
  Plus,
  Pencil,
  Trash2,
  Code2,
  History,
  BookmarkPlus,
  Search,
} from 'lucide-react';
import { BusinessModel, BusinessTaxConfig, CurrencyConfig } from '../types/model';
import { BusinessPreset, defaultTaxConfigForPreset } from '../data/sampleBusinesses';
import {
  BusinessSnapshot,
  downloadJsonFile,
  parseImportedBusinessesJson,
} from '../utils/storage';
import { formatCurrency } from '../utils/format';
import { resolveTaxConfig } from '../engine/evaluator';

const FIXED_INR: CurrencyConfig = { code: 'INR', symbol: '₹' };

/* ---------------- NEW BUSINESS MODAL ---------------- */

interface NewBusinessModalProps {
  onCreate: (params: {
    name: string;
    industry: string;
    description: string;
    currency: CurrencyConfig;
    taxConfig: BusinessTaxConfig;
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
  const [preset, setPreset] = useState<BusinessPreset>('blank');
  const [gstEnabled, setGstEnabled] = useState(true);
  const [gstRatePct, setGstRatePct] = useState(18);
  const [gstInputCreditPct, setGstInputCreditPct] = useState(75);
  const [incomeTaxEnabled, setIncomeTaxEnabled] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      name: name.trim() || 'My Business Model',
      industry: industry.trim() || 'General',
      description,
      currency: FIXED_INR,
      taxConfig: {
        gstEnabled,
        gstRatePct,
        gstInputCreditPct,
        incomeTaxEnabled,
      },
      preset,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-2 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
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

        <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                Taxes (INR ₹)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGstEnabled((v) => !v)}
                  className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                    gstEnabled
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  GST: {gstEnabled ? `ON (${gstRatePct}%)` : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setIncomeTaxEnabled((v) => !v)}
                  className={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                    incomeTaxEnabled
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  Income Tax: {incomeTaxEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Starting Template
            </label>
            <div className="mt-1.5 grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {[
                { id: 'blank', title: 'Blank Canvas', desc: 'All 6 sections ready at 0' },
                { id: 'full_showcase', title: 'Full Showcase — All Features (₹)', desc: 'EcoResort+Cafe using all 22 buckets, tranches, custom sec' },
                { id: 'ai_saas', title: 'AI SaaS Product (₹)', desc: 'Starter/Pro/Ent tiers, LLM COGS, 18% GST' },
                { id: 'housing_rental', title: 'Housing Rental (₹)', desc: '2BHK/3BHK flats, UDS land, 15Y loan' },
                { id: 'pg_house_rental', title: 'PG / House Rooms (₹)', desc: '12 beds, caretaker, GST-exempt' },
                { id: 'commercial_shop_rental', title: 'Commercial Shops (₹)', desc: 'Land + Build CapEx, 10Y growth' },
                { id: 'farmland_lease', title: 'Inherited Farmland (₹)', desc: '10 acres leased, ₹0 tax, land growth' },
                { id: 'cloud_kitchen_india', title: 'Cloud Kitchen (₹)', desc: 'Swiggy/Zomato, food COGS, chefs' },
                { id: 'airbnb_host', title: 'Airbnb Hosting (₹)', desc: 'Lofts + Penthouse, cleaning & lease' },
                { id: 'software_agency', title: 'Software Agency (₹)', desc: 'Sprint & AI pods, dev COGS, BD' },
                { id: 'music_studio', title: 'Music Studio (₹)', desc: 'Acoustic CapEx, tracks, engineers' },
                { id: 'wellness_studio', title: 'Pilates / Wellness (₹)', desc: 'Memberships, instructors, lease' },
                { id: 'saas', title: 'B2B SaaS Preset (₹)', desc: 'Recurring ARPA, cloud COGS, LTV' },
                { id: 'sample_d2c', title: 'D2C Coffee Brand (₹)', desc: '3 SKUs, courier, ads & quick-comm' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const nextPreset = opt.id as BusinessPreset;
                    const t = defaultTaxConfigForPreset(nextPreset);
                    setPreset(nextPreset);
                    setGstEnabled(t.gstEnabled);
                    setGstRatePct(t.gstRatePct);
                    setGstInputCreditPct(t.gstInputCreditPct);
                    setIncomeTaxEnabled(t.incomeTaxEnabled);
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-2 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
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
          className="space-y-4 p-4 sm:p-6"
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-2 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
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

        <div className="space-y-5 p-4 sm:p-6">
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

/* ---------------- MANAGE & SWITCH BUSINESSES MODAL ---------------- */

interface ManageBusinessesModalProps {
  businesses: BusinessModel[];
  activeBusinessId: string;
  snapshots?: BusinessSnapshot[];
  onSaveSnapshot?: (label?: string) => void;
  onRestoreSnapshot?: (snap: BusinessSnapshot, mode: 'overwrite' | 'clone') => void;
  onDeleteSnapshot?: (snapshotId: string) => void;
  onSelect: (businessId: string) => void;
  onUpdateBusiness: (
    businessId: string,
    patch: {
      name?: string;
      industry?: string;
      description?: string;
      currency?: CurrencyConfig;
      taxConfig?: Partial<BusinessTaxConfig>;
    }
  ) => void;
  onDeleteBusiness: (businessId: string) => void;
  onImportBusinesses: (imported: BusinessModel[]) => void;
  onRestoreSample: () => void;
  onOpenNewBusiness: () => void;
  onClose: () => void;
}

export const ManageBusinessesModal: React.FC<ManageBusinessesModalProps> = ({
  businesses,
  activeBusinessId,
  snapshots = [],
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onSelect,
  onUpdateBusiness,
  onDeleteBusiness,
  onImportBusinesses,
  onRestoreSample,
  onOpenNewBusiness,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIndustry, setEditIndustry] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editGstEnabled, setEditGstEnabled] = useState(false);
  const [editGstRatePct, setEditGstRatePct] = useState(18);
  const [editGstItcPct, setEditGstItcPct] = useState(75);
  const [editIncomeTaxEnabled, setEditIncomeTaxEnabled] = useState(true);

  const [modalTab, setModalTab] = useState<'list' | 'snapshots' | 'json'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [snapLabel, setSnapLabel] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeBiz =
    businesses.find((b) => b.id === activeBusinessId) ?? businesses[0];

  const filteredBusinesses = businesses.filter((b) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      b.industry.toLowerCase().includes(q)
    );
  });

  const startEdit = (biz: BusinessModel) => {
    const t = resolveTaxConfig(biz);
    setEditingId(biz.id);
    setEditName(biz.name);
    setEditIndustry(biz.industry);
    setEditDescription(biz.description);
    setEditGstEnabled(t.gstEnabled);
    setEditGstRatePct(t.gstRatePct);
    setEditGstItcPct(t.gstInputCreditPct);
    setEditIncomeTaxEnabled(t.incomeTaxEnabled);
  };

  const saveEdit = (bizId: string) => {
    onUpdateBusiness(bizId, {
      name: editName.trim() || 'Untitled Business',
      industry: editIndustry.trim() || 'General',
      description: editDescription.trim(),
      currency: FIXED_INR,
      taxConfig: {
        gstEnabled: editGstEnabled,
        gstRatePct: Math.max(0, Math.min(28, Number(editGstRatePct) || 0)),
        gstInputCreditPct: Math.max(0, Math.min(100, Number(editGstItcPct) || 0)),
        incomeTaxEnabled: editIncomeTaxEnabled,
      },
    });
    setEditingId(null);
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
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = () => {
    const res = parseImportedBusinessesJson(pasteText);
    if (!res.ok) {
      setError(res.error || 'Invalid JSON.');
      return;
    }
    setError(null);
    setPasteText('');
    setModalTab('list');
    onImportBusinesses(res.businesses);
  };

  const handleCopyAll = () => {
    navigator.clipboard.writeText(
      JSON.stringify({ schemaVersion: '1.0.0', businesses }, null, 2)
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:h-auto sm:max-h-[88dvh] sm:rounded-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Building2 className="h-5 w-5 shrink-0 text-indigo-600" />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                Manage &amp; Switch Businesses
              </h3>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                {businesses.length} saved · INR ₹ · Offline localStorage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl p-2 text-slate-400 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs + Quick Actions */}
        <div className="shrink-0 border-b border-slate-200 bg-slate-50 px-3 py-2.5 sm:px-6">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setModalTab('list')}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                modalTab === 'list'
                  ? 'bg-slate-900 text-white dark:bg-indigo-600'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              Businesses ({businesses.length})
            </button>

            <button
              type="button"
              onClick={() => setModalTab('snapshots')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                modalTab === 'snapshots'
                  ? 'bg-slate-900 text-white dark:bg-indigo-600'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <History className="h-3.5 w-3.5" /> Snapshots ({snapshots.length})
            </button>

            <button
              type="button"
              onClick={() => setModalTab('json')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                modalTab === 'json'
                  ? 'bg-slate-900 text-white dark:bg-indigo-600'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" /> Import / Backup JSON
            </button>

            <button
              type="button"
              onClick={onRestoreSample}
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> + Sample
            </button>
          </div>
        </div>

        {/* Scrollable Content Pane */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5">
          {error && (
            <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* TAB 1: VERSION SNAPSHOTS */}
          {modalTab === 'snapshots' && (
            <div className="space-y-3">
              {onSaveSnapshot && (
                <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={snapLabel}
                    onChange={(e) => setSnapLabel(e.target.value)}
                    placeholder={`Checkpoint note for "${activeBiz.name}"...`}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSaveSnapshot(snapLabel || undefined);
                      setSnapLabel('');
                    }}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" /> Save Snapshot
                  </button>
                </div>
              )}

              {snapshots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
                  No local snapshots saved yet. Save a checkpoint before changing prices, loans, or assumptions so you can restore anytime offline.
                </p>
              ) : (
                <div className="space-y-2">
                  {snapshots.map((snap) => {
                    const canOverwrite = businesses.some((b) => b.id === snap.businessId);
                    return (
                      <div
                        key={snap.id}
                        className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                              {snap.label}
                            </span>
                            <span className="truncate font-bold text-slate-900">
                              {snap.businessName}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500">
                            {new Date(snap.savedAt).toLocaleString()} · Rev{' '}
                            {formatCurrency(snap.netRevenueMonthly, FIXED_INR, true)} · Profit{' '}
                            {formatCurrency(snap.netProfitMonthly, FIXED_INR, true)}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {onRestoreSnapshot && canOverwrite && (
                            <button
                              type="button"
                              onClick={() => {
                                onRestoreSnapshot(snap, 'overwrite');
                                onClose();
                              }}
                              className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                            >
                              Restore
                            </button>
                          )}
                          {onRestoreSnapshot && (
                            <button
                              type="button"
                              onClick={() => {
                                onRestoreSnapshot(snap, 'clone');
                                onClose();
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              Open as Clone
                            </button>
                          )}
                          {onDeleteSnapshot && (
                            <button
                              type="button"
                              onClick={() => onDeleteSnapshot(snap.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title="Delete snapshot"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: IMPORT / BACKUP JSON */}
          {modalTab === 'json' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Upload className="h-4 w-4" /> Import JSON File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() =>
                    downloadJsonFile('bizpulse-all-businesses.json', {
                      schemaVersion: '1.0.0',
                      exportedAt: new Date().toISOString(),
                      businesses,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Download className="h-4 w-4" /> Export All ({businesses.length})
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Paste Business JSON to Import
                  </label>
                  <button
                    type="button"
                    onClick={handlePasteImport}
                    disabled={!pasteText.trim()}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                  >
                    Import Pasted JSON
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder='Paste exported BizPulse JSON here {"name": "...", "sections": [...]}'
                  className="mono-num mt-2 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Active Business JSON ({activeBiz?.name})
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Copied All
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy Backup
                      </>
                    )}
                  </button>
                </div>
                <pre className="mono-num max-h-44 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] text-emerald-300">
                  {JSON.stringify(activeBiz, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 3: BUSINESSES LIST */}
          {modalTab === 'list' && (
            <div className="space-y-2.5">
              {/* Quick Search */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved businesses by name or industry..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-medium focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              {filteredBusinesses.map((biz) => {
                const isActive = biz.id === activeBusinessId;
                const isEditing = editingId === biz.id;
                const tCfg = resolveTaxConfig(biz);

                if (isEditing) {
                  return (
                    <div
                      key={biz.id}
                      className="space-y-3 rounded-xl border-2 border-indigo-400 bg-indigo-50/30 p-3.5 sm:p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                          Edit Business Details (INR ₹)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Business Name
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Industry / Type Subtext
                          </label>
                          <input
                            type="text"
                            value={editIndustry}
                            onChange={(e) => setEditIndustry(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* GST & Income Tax Controls */}
                      <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-indigo-200 bg-white p-3 sm:grid-cols-4">
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-500">
                            GST Applied
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditGstEnabled((v) => !v)}
                            className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                              editGstEnabled
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-slate-100 text-slate-500'
                            }`}
                          >
                            {editGstEnabled ? 'GST: ON' : 'GST: OFF'}
                          </button>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500">
                            GST Slab %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="28"
                            disabled={!editGstEnabled}
                            value={editGstRatePct}
                            onChange={(e) =>
                              setEditGstRatePct(Math.max(0, Math.min(28, Number(e.target.value) || 0)))
                            }
                            className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500">
                            Input Credit %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            disabled={!editGstEnabled}
                            value={editGstItcPct}
                            onChange={(e) =>
                              setEditGstItcPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                            }
                            className="mono-num mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
                          />
                        </div>

                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-500">
                            Income Tax
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditIncomeTaxEnabled((v) => !v)}
                            className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                              editIncomeTaxEnabled
                                ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                                : 'border-slate-200 bg-slate-100 text-slate-500'
                            }`}
                          >
                            {editIncomeTaxEnabled ? 'Tax: ON' : 'Tax: OFF'}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          Description / Notes
                        </label>
                        <textarea
                          rows={2}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(biz.id)}
                          className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={biz.id}
                    className={`rounded-xl border p-3 transition-all sm:p-4 ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50/60 shadow-2xs'
                        : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    {/* Top Row: Clickable Business Info + Instant Switch CTA */}
                    <div className="flex items-start justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(biz.id);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                        title="Tap to switch to this business"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="break-words text-sm font-extrabold text-slate-900">
                            {biz.name}
                          </span>
                          {biz.isSample && (
                            <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              Sample
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-slate-500">
                          {biz.industry} · {biz.sections.length} sections
                        </div>
                        {biz.description && (
                          <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">
                            {biz.description}
                          </p>
                        )}
                      </button>

                      {isActive ? (
                        <span className="shrink-0 rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white">
                          Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(biz.id);
                            onClose();
                          }}
                          className="shrink-0 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
                        >
                          Switch
                        </button>
                      )}
                    </div>

                    {/* Bottom Action Strip: Tax Toggles (Left) + Tools (Right) */}
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateBusiness(biz.id, {
                              taxConfig: { ...tCfg, gstEnabled: !tCfg.gstEnabled },
                            })
                          }
                          title="Toggle GST on/off"
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                            tCfg.gstEnabled
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {tCfg.gstEnabled ? `GST ${tCfg.gstRatePct}%` : 'GST Off'}
                        </button>

                        {tCfg.gstEnabled && (
                          <select
                            value={`${tCfg.gstRatePct}:${tCfg.gstInputCreditPct}`}
                            onChange={(e) => {
                              const [r, itc] = e.target.value.split(':').map(Number);
                              onUpdateBusiness(biz.id, {
                                taxConfig: {
                                  ...tCfg,
                                  gstEnabled: true,
                                  gstRatePct: r,
                                  gstInputCreditPct: itc,
                                },
                              });
                            }}
                            aria-label={`GST slab for ${biz.name}`}
                            className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-800 focus:border-indigo-500 focus:outline-none cursor-pointer"
                          >
                            <option value="5:0">5% (No ITC)</option>
                            <option value="12:70">12% + ITC</option>
                            <option value="18:75">18% + ITC</option>
                            <option value="28:80">28% + ITC</option>
                          </select>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateBusiness(biz.id, {
                              taxConfig: {
                                ...tCfg,
                                incomeTaxEnabled: !tCfg.incomeTaxEnabled,
                              },
                            })
                          }
                          title="Toggle Income Tax on/off"
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                            tCfg.incomeTaxEnabled
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                              : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                          }`}
                        >
                          {tCfg.incomeTaxEnabled ? 'Tax ON' : 'Tax Off'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(biz)}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 cursor-pointer"
                          title="Edit business name, type & tax rules"
                          aria-label={`Edit ${biz.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            downloadJsonFile(
                              `${biz.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.bizpulse.json`,
                              biz
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 cursor-pointer"
                          title="Export this business JSON"
                          aria-label={`Export ${biz.name}`}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          disabled={businesses.length <= 1}
                          onClick={() => onDeleteBusiness(biz.id)}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                          title={
                            businesses.length <= 1
                              ? 'At least one business must remain'
                              : 'Delete business'
                          }
                          aria-label={`Delete ${biz.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredBusinesses.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
                  No saved businesses match &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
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
            <Plus className="h-3.5 w-3.5" /> New Business
          </button>
        </div>
      </div>
    </div>
  );
};
