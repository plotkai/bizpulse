import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Download,
  Upload,
  Layers,
  Calculator,
  Rocket,
  BookOpen,
  Trash2,
  FolderPlus,
  HardDrive,
  Sparkles,
  FileBarChart2,
} from 'lucide-react';
import {
  BusinessModel,
  CurrencyConfig,
  EmployeeRole,
  ModelField,
  ScaleConfig,
} from './types/model';
import { evaluateBusinessModel } from './engine/evaluator';
import {
  BusinessPreset,
  createBusinessFromTemplate,
  createSampleBusiness,
} from './data/sampleBusinesses';
import {
  downloadJsonFile,
  loadStore,
  saveStore,
} from './utils/storage';
import { CURRENCY_OPTIONS, uid } from './utils/format';
import { KpiStrip } from './components/KpiStrip';
import { SectionCard } from './components/SectionCard';
import { PnlWaterfallView } from './components/PnlWaterfallView';
import { ScaleSection } from './components/ScaleSection';
import { GlossaryView } from './components/GlossaryView';
import { ReportView } from './components/ReportView';
import {
  JsonStorageModal,
  NewBusinessModal,
  NewSectionModal,
} from './components/BusinessModals';

type ActiveTab = 'sections' | 'waterfall' | 'scale' | 'report' | 'glossary';

export function App() {
  const [store, setStore] = useState(() => loadStore());
  const [activeTab, setActiveTab] = useState<ActiveTab>('sections');
  const [showNewBizModal, setShowNewBizModal] = useState(false);
  const [showNewSecModal, setShowNewSecModal] = useState(false);
  const [showJsonModal, setShowJsonModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const activeBusiness = useMemo(() => {
    return (
      store.businesses.find((b) => b.id === store.activeBusinessId) ??
      store.businesses[0]
    );
  }, [store]);

  const evaluation = useMemo(
    () => evaluateBusinessModel(activeBusiness),
    [activeBusiness]
  );

  const updateActiveBusiness = (updater: (biz: BusinessModel) => BusinessModel) => {
    setStore((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === activeBusiness.id
          ? { ...updater(b), updatedAt: new Date().toISOString() }
          : b
      ),
    }));
  };

  const handleUpdateFieldValue = (
    sectionId: string,
    fieldId: string,
    value: number
  ) => {
    updateActiveBusiness((biz) => ({
      ...biz,
      sections: biz.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              fields: sec.fields.map((f) =>
                f.id === fieldId ? { ...f, value } : f
              ),
            }
          : sec
      ),
    }));
  };

  const handleUpsertField = (sectionId: string, field: ModelField) => {
    updateActiveBusiness((biz) => ({
      ...biz,
      sections: biz.sections.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const exists = sec.fields.some((f) => f.id === field.id);
        return {
          ...sec,
          fields: exists
            ? sec.fields.map((f) => (f.id === field.id ? field : f))
            : [...sec.fields, field],
        };
      }),
    }));
    notify(`Saved field "${field.label}"`);
  };

  const handleDeleteField = (sectionId: string, fieldId: string) => {
    updateActiveBusiness((biz) => ({
      ...biz,
      sections: biz.sections.map((sec) =>
        sec.id === sectionId
          ? { ...sec, fields: sec.fields.filter((f) => f.id !== fieldId) }
          : sec
      ),
    }));
  };

  const handleAddCustomSection = (title: string, subtitle: string) => {
    const newSecId = uid('sec');
    updateActiveBusiness((biz) => ({
      ...biz,
      sections: [
        ...biz.sections,
        {
          id: newSecId,
          title,
          subtitle,
          kind: 'custom',
          fields: [],
        },
      ],
    }));
    setShowNewSecModal(false);
    notify(`Added section "${title}"`);
  };

  const handleDeleteSection = (sectionId: string) => {
    updateActiveBusiness((biz) => ({
      ...biz,
      sections: biz.sections.filter((s) => s.id !== sectionId),
    }));
  };

  const handleUpdateScaleConfig = (next: ScaleConfig) => {
    updateActiveBusiness((biz) => ({
      ...biz,
      scaleConfig: next,
    }));
  };

  const handleCreateBusiness = (params: {
    name: string;
    industry: string;
    description: string;
    currency: CurrencyConfig;
    preset: BusinessPreset;
  }) => {
    const created = createBusinessFromTemplate(params);
    setStore((prev) => ({
      ...prev,
      activeBusinessId: created.id,
      businesses: [...prev.businesses, created],
    }));
    setShowNewBizModal(false);
    setActiveTab('sections');
    notify(`Created "${created.name}"`);
  };

  const handleDeleteBusiness = () => {
    if (store.businesses.length <= 1) {
      notify('At least one business must remain.');
      return;
    }
    const remaining = store.businesses.filter((b) => b.id !== activeBusiness.id);
    setStore((prev) => ({
      ...prev,
      activeBusinessId: remaining[0].id,
      businesses: remaining,
    }));
    notify(`Deleted "${activeBusiness.name}"`);
  };

  const handleImportBusinesses = (imported: BusinessModel[]) => {
    setStore((prev) => ({
      ...prev,
      activeBusinessId: imported[0].id,
      businesses: [...prev.businesses, ...imported],
    }));
    notify(`Imported ${imported.length} business model(s)`);
  };

  const handleRestoreSample = () => {
    const sample = {
      ...createSampleBusiness(),
      id: uid('sample'),
    };
    setStore((prev) => ({
      ...prev,
      activeBusinessId: sample.id,
      businesses: [...prev.businesses, sample],
    }));
    notify('Added fresh sample business');
  };

  const handleQuickExport = () => {
    downloadJsonFile(
      `${activeBusiness.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.bizpulse.json`,
      activeBusiness
    );
    notify(`Exported ${activeBusiness.name} JSON`);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-black text-white shadow-sm">
              BP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                  BizPulse
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  100% Offline · Browser JSON
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Complete Business Financial Evaluator · EBITDA, Margins, ROAM & Profit Scale
              </p>
            </div>
          </div>

          {/* Business Switcher & Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <select
                value={activeBusiness.id}
                onChange={(e) =>
                  setStore((prev) => ({
                    ...prev,
                    activeBusinessId: e.target.value,
                  }))
                }
                aria-label="Select business"
                className="max-w-[210px] bg-transparent px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                {store.businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.currency.code})
                  </option>
                ))}
              </select>

              <select
                value={activeBusiness.currency.code}
                onChange={(e) => {
                  const found = CURRENCY_OPTIONS.find(
                    (c) => c.code === e.target.value
                  );
                  if (found) {
                    updateActiveBusiness((biz) => ({ ...biz, currency: found }));
                  }
                }}
                aria-label="Currency"
                className="border-l border-slate-200 bg-transparent px-2 py-1 text-xs font-semibold text-slate-600 focus:outline-none cursor-pointer"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.symbol.trim()} {c.code}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowNewBizModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Business
            </button>

            <button
              type="button"
              onClick={handleQuickExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Export active business as JSON file"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON
            </button>

            <button
              type="button"
              onClick={() => setShowJsonModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Import JSON or inspect raw browser storage JSON"
            >
              <Upload className="h-3.5 w-3.5" /> Import / Storage
            </button>

            {store.businesses.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteBusiness}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                title="Delete current business"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        {/* Active Business Context Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-2xs">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                {activeBusiness.name}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {activeBusiness.industry}
              </span>
              {activeBusiness.isSample && (
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  <Sparkles className="h-3 w-3" /> Sample Model
                </span>
              )}
            </div>
            {activeBusiness.description && (
              <p className="mt-0.5 text-xs text-slate-500">
                {activeBusiness.description}
              </p>
            )}
          </div>

            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <FileBarChart2 className="h-3.5 w-3.5" /> Generate Prediction Report
            </button>
            <button
              type="button"
              onClick={() => setShowJsonModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <HardDrive className="h-3.5 w-3.5 text-emerald-600" /> View Stored JSON
            </button>
        </div>

        {/* Live Executive KPI Strip */}
        <KpiStrip
          evaluation={evaluation}
          currency={activeBusiness.currency}
          onJumpToScale={() => setActiveTab('scale')}
        />

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <nav className="flex flex-wrap gap-2">
            {[
              {
                id: 'sections' as const,
                label: 'Sections & Field Builder',
                icon: Calculator,
              },
              {
                id: 'waterfall' as const,
                label: 'Full P&L Waterfall & ROAM',
                icon: Layers,
              },
              {
                id: 'scale' as const,
                label: 'Scale & Reinvestment',
                icon: Rocket,
              },
              {
                id: 'report' as const,
                label: 'Prediction Report & Graphs',
                icon: FileBarChart2,
              },
              {
                id: 'glossary' as const,
                label: 'Keywords & Formulas',
                icon: BookOpen,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {activeTab === 'sections' && (
            <button
              type="button"
              onClick={() => setShowNewSecModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" /> Add Custom Section
            </button>
          )}
        </div>

        {/* Tab Views */}
        {activeTab === 'sections' && (
          <div className="space-y-6">
            {/* Quick Section Jump Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Jump to:
              </span>
              {activeBusiness.sections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
                >
                  {sec.title}
                </a>
              ))}
              <a
                href="#sec_scale"
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                7. Scale & Reinvestment
              </a>
            </div>

            {activeBusiness.sections.map((section) => (
              <SectionCard
                key={section.id}
                section={section}
                calculation={evaluation.sectionResults[section.id]}
                currency={activeBusiness.currency}
                employees={activeBusiness.employees ?? []}
                totalPayrollMonthly={evaluation.totalPayrollMonthly}
                totalHeadcount={evaluation.totalHeadcount}
                onChangeEmployees={(next: EmployeeRole[]) =>
                  updateActiveBusiness((biz) => ({ ...biz, employees: next }))
                }
                onUpdateFieldValue={handleUpdateFieldValue}
                onUpsertField={handleUpsertField}
                onDeleteField={handleDeleteField}
                onDeleteSection={
                  section.kind === 'custom' ? handleDeleteSection : undefined
                }
              />
            ))}

            <ScaleSection
              evaluation={evaluation}
              scaleConfig={activeBusiness.scaleConfig}
              currency={activeBusiness.currency}
              onUpdateScaleConfig={handleUpdateScaleConfig}
            />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Finished entering your business inputs & employee salaries?
                </h3>
                <p className="text-xs text-slate-600">
                  Generate the full 24-month Prediction Report with 3-scenario forecasts, payback curves, sensitivity charts, and health score.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('report');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
              >
                <FileBarChart2 className="h-4 w-4" /> Generate Business Prediction Report →
              </button>
            </div>
          </div>
        )}

        {activeTab === 'waterfall' && (
          <PnlWaterfallView
            evaluation={evaluation}
            currency={activeBusiness.currency}
          />
        )}

        {activeTab === 'scale' && (
          <ScaleSection
            evaluation={evaluation}
            scaleConfig={activeBusiness.scaleConfig}
            currency={activeBusiness.currency}
            onUpdateScaleConfig={handleUpdateScaleConfig}
          />
        )}

        {activeTab === 'report' && (
          <ReportView
            business={activeBusiness}
            evaluation={evaluation}
            onJumpToSections={() => setActiveTab('sections')}
          />
        )}

        {activeTab === 'glossary' && (
          <GlossaryView
            evaluation={evaluation}
            currency={activeBusiness.currency}
          />
        )}
      </main>

      {/* Modals */}
      {showNewBizModal && (
        <NewBusinessModal
          onCreate={handleCreateBusiness}
          onClose={() => setShowNewBizModal(false)}
        />
      )}

      {showNewSecModal && (
        <NewSectionModal
          onCreate={handleAddCustomSection}
          onClose={() => setShowNewSecModal(false)}
        />
      )}

      {showJsonModal && (
        <JsonStorageModal
          activeBusiness={activeBusiness}
          allBusinesses={store.businesses}
          onImportBusinesses={handleImportBusinesses}
          onRestoreSample={handleRestoreSample}
          onClose={() => setShowJsonModal(false)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
