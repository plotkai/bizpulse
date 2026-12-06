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
  FileBarChart2,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  NotebookPen,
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
import { CURRENCY_OPTIONS, formatMetric, uid } from './utils/format';
import { KpiStrip } from './components/KpiStrip';
import { SectionCard } from './components/SectionCard';
import { PnlWaterfallView } from './components/PnlWaterfallView';
import { ScaleSection } from './components/ScaleSection';
import { GlossaryView } from './components/GlossaryView';
import { ReportView } from './components/ReportView';
import { NotebookSummaryPanel } from './components/NotebookSummaryPanel';
import {
  JsonStorageModal,
  NewBusinessModal,
  NewSectionModal,
} from './components/BusinessModals';

type ActiveTab = 'sections' | 'waterfall' | 'scale' | 'report' | 'glossary';

export function App() {
  const [store, setStore] = useState(() => loadStore());
  const [activeTab, setActiveTab] = useState<ActiveTab>('sections');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [sectionViewMode, setSectionViewMode] = useState<'focused' | 'all'>('focused');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileNotebookOpen, setMobileNotebookOpen] = useState(false);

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

  // Keep selectedSectionId valid when switching businesses or deleting a section
  const activeSectionId = useMemo(() => {
    if (selectedSectionId === 'sec_scale') return 'sec_scale';
    const exists = activeBusiness.sections.some((s) => s.id === selectedSectionId);
    return exists ? selectedSectionId : activeBusiness.sections[0]?.id ?? '';
  }, [activeBusiness.sections, selectedSectionId]);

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
    setSelectedSectionId(newSecId);
    setActiveTab('sections');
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
    setSelectedSectionId(created.sections[0]?.id ?? '');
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
    setSelectedSectionId('');
    notify(`Deleted "${activeBusiness.name}"`);
  };

  const handleImportBusinesses = (imported: BusinessModel[]) => {
    setStore((prev) => ({
      ...prev,
      activeBusinessId: imported[0].id,
      businesses: [...prev.businesses, ...imported],
    }));
    setSelectedSectionId(imported[0].sections[0]?.id ?? '');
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
    setSelectedSectionId(sample.sections[0]?.id ?? '');
    notify('Added fresh sample business');
  };

  const handleQuickExport = () => {
    downloadJsonFile(
      `${activeBusiness.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.bizpulse.json`,
      activeBusiness
    );
    notify(`Exported ${activeBusiness.name} JSON`);
  };

  const selectSection = (id: string) => {
    setSelectedSectionId(id);
    setActiveTab('sections');
    setMobileNavOpen(false);
    if (sectionViewMode === 'all') {
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    }
  };

  const orderedSectionIds = [
    ...activeBusiness.sections.map((s) => s.id),
    'sec_scale',
  ];
  const currentIdx = orderedSectionIds.indexOf(activeSectionId);
  const prevSectionId = currentIdx > 0 ? orderedSectionIds[currentIdx - 1] : null;
  const nextSectionId =
    currentIdx >= 0 && currentIdx < orderedSectionIds.length - 1
      ? orderedSectionIds[currentIdx + 1]
      : null;

  const focusedSection = activeBusiness.sections.find(
    (s) => s.id === activeSectionId
  );

  const navTabs: {
    id: ActiveTab;
    label: string;
    icon: typeof Calculator;
  }[] = [
    { id: 'sections', label: 'Model Sections', icon: Calculator },
    { id: 'waterfall', label: 'P&L Waterfall & ROAM', icon: Layers },
    { id: 'scale', label: 'Scale & Reinvestment', icon: Rocket },
    { id: 'report', label: 'Prediction Report', icon: FileBarChart2 },
    { id: 'glossary', label: 'Keywords & Formulas', icon: BookOpen },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col gap-5">
      {/* Primary Views */}
      <div>
        <div className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Workspace Views
        </div>
        <nav className="space-y-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sections Jump / Focus List */}
      <div className="border-t border-slate-200 pt-4">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Model Sections
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[10px] font-semibold">
            <button
              type="button"
              onClick={() => setSectionViewMode('focused')}
              className={`rounded-md px-1.5 py-0.5 cursor-pointer ${
                sectionViewMode === 'focused'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500'
              }`}
              title="Show one section at a time (no long scrolling)"
            >
              Focused
            </button>
            <button
              type="button"
              onClick={() => setSectionViewMode('all')}
              className={`rounded-md px-1.5 py-0.5 cursor-pointer ${
                sectionViewMode === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500'
              }`}
              title="Show all sections stacked"
            >
              All
            </button>
          </div>
        </div>

        <div className="space-y-1">
          {activeBusiness.sections.map((sec) => {
            const calc = evaluation.sectionResults[sec.id];
            const isSelected =
              activeTab === 'sections' && activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => selectSection(sec.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border border-indigo-200 bg-indigo-50/90 text-indigo-950'
                    : 'border border-transparent text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate text-xs font-semibold">
                  {sec.title}
                </span>
                {calc && (
                  <span
                    className={`mono-num shrink-0 text-[11px] font-bold ${
                      calc.primaryMetricValue < 0
                        ? 'text-rose-600'
                        : isSelected
                        ? 'text-indigo-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {formatMetric(
                      calc.primaryMetricValue,
                      calc.primaryMetricUnit,
                      activeBusiness.currency,
                      true
                    )}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => selectSection('sec_scale')}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
              activeTab === 'sections' && activeSectionId === 'sec_scale'
                ? 'border border-indigo-200 bg-indigo-50/90 text-indigo-950'
                : 'border border-transparent text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="truncate text-xs font-semibold">
              7. Scale & Reinvestment
            </span>
            <span className="mono-num shrink-0 text-[11px] font-bold text-indigo-600">
              {formatMetric(
                evaluation.scaleEvaluation.monthlyReinvestableBudget,
                'currency',
                activeBusiness.currency,
                true
              )}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowNewSecModal(true);
            setMobileNavOpen(false);
          }}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100/70 cursor-pointer"
        >
          <FolderPlus className="h-3.5 w-3.5" /> Add Custom Section
        </button>
      </div>

      {/* Offline Storage Link */}
      <div className="mt-auto border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => {
            setShowJsonModal(true);
            setMobileNavOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5 text-emerald-600" />
            Browser JSON Store
          </span>
          <span className="text-[10px] text-indigo-600">Inspect</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Left: Brand + Active Business Summary */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Toggle navigation"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-xs font-black text-white shadow-sm">
              BP
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight text-slate-900">
                  BizPulse
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {activeBusiness.industry}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Offline JSON
                </span>
              </div>
            </div>
          </div>

          {/* Right: Business Switcher, New Business, Export/Import, Report */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <select
                value={activeBusiness.id}
                onChange={(e) => {
                  setStore((prev) => ({
                    ...prev,
                    activeBusinessId: e.target.value,
                  }));
                  setSelectedSectionId('');
                }}
                aria-label="Select business"
                className="max-w-[200px] bg-transparent px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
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
              onClick={handleQuickExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Export active business as JSON file"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export</span>
            </button>

            <button
              type="button"
              onClick={() => setShowJsonModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              title="Import JSON or inspect browser storage"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Import</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNotebookOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 xl:hidden cursor-pointer"
              title="Open Notebook Maths Summary"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Notebook</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
            >
              <FileBarChart2 className="h-3.5 w-3.5" />
              <span>Report</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNewBizModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Business
            </button>

            {store.businesses.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteBusiness}
                className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                title="Delete current business"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 h-full w-72 overflow-y-auto bg-white p-4 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Mobile Right Notebook Drawer */}
      {mobileNotebookOpen && (
        <div className="fixed inset-0 z-40 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNotebookOpen(false)}
          />
          <aside className="relative z-50 h-full w-84 max-w-[90vw] overflow-y-auto bg-[#fffdf7] p-4 shadow-xl">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileNotebookOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <NotebookSummaryPanel
              business={activeBusiness}
              evaluation={evaluation}
              onSelectSection={(id) => {
                if (id) selectSection(id);
                setMobileNotebookOpen(false);
              }}
              onOpenReport={() => {
                setActiveTab('report');
                setMobileNotebookOpen(false);
              }}
            />
          </aside>
        </div>
      )}

      {/* Main 3-Column Workspace */}
      <div className="mx-auto flex max-w-[1600px] gap-5 px-4 py-5 sm:px-6">
        {/* Left Navigation Panel */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            {sidebarContent}
          </div>
        </aside>

        {/* Center Main Content */}
        <main className="min-w-0 flex-1 space-y-5">
          {/* Live Executive KPI Strip */}
          <KpiStrip
            evaluation={evaluation}
            currency={activeBusiness.currency}
            onJumpToScale={() => setActiveTab('scale')}
          />

          {/* Tab Views */}
          {activeTab === 'sections' && sectionViewMode === 'focused' && (
            <div className="space-y-4">
              {activeSectionId === 'sec_scale' ? (
                <ScaleSection
                  evaluation={evaluation}
                  scaleConfig={activeBusiness.scaleConfig}
                  currency={activeBusiness.currency}
                  onUpdateScaleConfig={handleUpdateScaleConfig}
                />
              ) : (
                focusedSection && (
                  <SectionCard
                    section={focusedSection}
                    calculation={evaluation.sectionResults[focusedSection.id]}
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
                      focusedSection.kind === 'custom'
                        ? handleDeleteSection
                        : undefined
                    }
                  />
                )
              )}

              {/* Focused Stepper Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
                <button
                  type="button"
                  disabled={!prevSectionId}
                  onClick={() => prevSectionId && selectSection(prevSectionId)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous Section
                </button>

                <span className="text-xs font-medium text-slate-500">
                  Section {currentIdx + 1} of {orderedSectionIds.length}
                </span>

                {nextSectionId ? (
                  <button
                    type="button"
                    onClick={() => selectSection(nextSectionId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    Next Section <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('report');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <FileBarChart2 className="h-4 w-4" /> Generate Prediction Report →
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'sections' && sectionViewMode === 'all' && (
            <div className="space-y-6">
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

        {/* Right Side Panel: Layman Notebook Maths Overview */}
        <aside className="hidden w-80 shrink-0 xl:block">
          <div className="sticky top-16 max-h-[calc(100vh-5rem)] overflow-y-auto rounded-2xl border border-amber-200/80 bg-[#fffdf7] p-4 shadow-2xs">
            <NotebookSummaryPanel
              business={activeBusiness}
              evaluation={evaluation}
              onSelectSection={(id) => {
                if (id) selectSection(id);
              }}
              onOpenReport={() => {
                setActiveTab('report');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        </aside>
      </div>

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
