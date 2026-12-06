import { useEffect, useMemo, useRef, useState } from 'react';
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
  FileBarChart2,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  NotebookPen,
  ArrowLeftRight,
  Sun,
  Moon,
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
  SwitchBusinessModal,
} from './components/BusinessModals';

type ActiveTab = 'sections' | 'waterfall' | 'scale' | 'report' | 'glossary';

export function App() {
  const [store, setStore] = useState(() => loadStore());
  const [activeTab, setActiveTab] = useState<ActiveTab>('sections');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [sectionViewMode, setSectionViewMode] = useState<'focused' | 'all'>('focused');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileNotebookOpen, setMobileNotebookOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const [showNewBizModal, setShowNewBizModal] = useState(false);
  const [showSwitchBizModal, setShowSwitchBizModal] = useState(false);
  const [showNewSecModal, setShowNewSecModal] = useState(false);
  const [showJsonModal, setShowJsonModal] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bizpulse_theme_v1') === 'dark';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('bizpulse_theme_v1', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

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
    if (sectionViewMode === 'focused') {
      mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.innerWidth < 1024) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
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
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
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
      <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Model Sections
          </span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[10px] font-semibold dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSectionViewMode('focused')}
              className={`rounded-md px-1.5 py-0.5 cursor-pointer ${
                sectionViewMode === 'focused'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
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
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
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
                    ? 'border border-indigo-200 bg-indigo-50/90 text-indigo-950 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-100'
                    : 'border border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate text-xs font-semibold">
                  {sec.title}
                </span>
                {calc && (
                  <span
                    className={`mono-num shrink-0 text-[11px] font-bold ${
                      calc.primaryMetricValue < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : isSelected
                        ? 'text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-500 dark:text-slate-400'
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
                ? 'border border-indigo-200 bg-indigo-50/90 text-indigo-950 dark:border-indigo-500/40 dark:bg-indigo-950/60 dark:text-indigo-100'
                : 'border border-transparent text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <span className="truncate text-xs font-semibold">
              7. Scale & Reinvestment
            </span>
            <span className="mono-num shrink-0 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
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
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100/70 dark:border-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer"
        >
          <FolderPlus className="h-3.5 w-3.5" /> Add Custom Section
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden print:h-auto print:overflow-visible">
      {/* Compact Top Bar */}
      <header className="shrink-0 border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto grid max-w-[1800px] grid-cols-1 items-center gap-2.5 px-4 py-2.5 sm:px-6 md:grid-cols-[auto_1fr_auto]">
          {/* Left: Brand */}
          <div className="flex items-center justify-between gap-3 md:justify-start">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
                aria-label="Toggle navigation"
              >
                {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>

              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-xs font-black text-white shadow-sm">
                BP
              </div>
              <div className="leading-tight">
                <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  BizPulse
                </div>
                <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  By Plotkai Interactive
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileNotebookOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 md:hidden cursor-pointer"
              title="Open Notebook Maths Summary"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span>Notebook</span>
            </button>
          </div>

          {/* Center: Fancy Business Name & Left-Aligned Type Subtext */}
          <div className="flex min-w-0 justify-center md:px-4">
            <div className="min-w-0 max-w-xl text-left">
              <h1 className="truncate bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-700 bg-clip-text text-lg font-black tracking-tight text-transparent dark:from-white dark:via-indigo-200 dark:to-slate-300 sm:text-xl">
                {activeBusiness.name}
              </h1>
              <div className="truncate text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
                {activeBusiness.industry}
              </div>
            </div>
          </div>

          {/* Right: Switch Business, Currency, Import, Export, Delete, Dark Toggle, New Business */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setMobileNotebookOpen(true)}
              className="hidden md:inline-flex xl:hidden items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
              title="Open Notebook Maths Summary"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span>Notebook</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSwitchBizModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              title="Switch active business"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">Switch Business</span>
            </button>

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
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol.trim()} {c.code}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowJsonModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              title="Import JSON or inspect browser storage"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Import</span>
            </button>

            <button
              type="button"
              onClick={handleQuickExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              title="Export active business as JSON file"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export</span>
            </button>

            {store.businesses.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteBusiness}
                className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
                title="Delete current business"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 cursor-pointer"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setShowNewBizModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Business
            </button>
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
          <aside className="relative z-50 h-full w-72 overflow-y-auto bg-white p-4 shadow-xl dark:bg-slate-900">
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
          <aside className="relative z-50 h-full w-84 max-w-[90vw] overflow-y-auto bg-white p-4 shadow-xl dark:bg-slate-900">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileNotebookOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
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
            />
          </aside>
        </div>
      )}

      {/* Main 3-Column Workspace (All 3 columns aligned at same top level) */}
      <div className="mx-auto flex w-full max-w-[1800px] flex-1 gap-4 px-3 py-3 sm:px-6 lg:py-4 lg:min-h-0 lg:overflow-hidden print:overflow-visible">
        {/* Left Navigation Panel */}
        <aside className="hidden w-60 shrink-0 lg:block lg:h-full lg:overflow-y-auto">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            {sidebarContent}
          </div>
        </aside>

        {/* Center Column: Fixed KPI Strip on Top + Independently Scrollable Sections Below */}
        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:h-full lg:min-h-0">
          {/* Phone & Tablet Quick Navigation Bar */}
          <div className="space-y-2 lg:hidden print:hidden">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {navTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'sections' && (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {activeBusiness.sections.map((sec, idx) => {
                  const isSelected = activeSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => selectSection(sec.id)}
                      className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        isSelected
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-500/50 dark:bg-indigo-950/70 dark:text-indigo-200'
                          : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {idx + 1}. {sec.title.replace(/^\d+\.\s*/, '').split(',')[0]}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => selectSection('sec_scale')}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    activeSectionId === 'sec_scale'
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-900 dark:border-indigo-500/50 dark:bg-indigo-950/70 dark:text-indigo-200'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  Scale Engine
                </button>
              </div>
            )}
          </div>

          {/* Fixed KPI Strip (aligned at same level as Left & Right panels) */}
          <div className="shrink-0">
            <KpiStrip
              evaluation={evaluation}
              currency={activeBusiness.currency}
              onJumpToScale={() => setActiveTab('scale')}
            />
          </div>

          {/* Scrollable Center Content */}
          <main
            ref={mainRef}
            className="min-w-0 flex-1 space-y-5 lg:min-h-0 lg:overflow-y-auto lg:pr-1 print:overflow-visible"
          >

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
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  disabled={!prevSectionId}
                  onClick={() => prevSectionId && selectSection(prevSectionId)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous Section
                </button>

                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Section {currentIdx + 1} of {orderedSectionIds.length}
                </span>

                {nextSectionId ? (
                  <button
                    type="button"
                    onClick={() => selectSection(nextSectionId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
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
        </div>

        {/* Right Side Panel: Layman Notebook Maths Overview */}
        <aside className="hidden w-76 shrink-0 xl:block lg:h-full lg:overflow-y-auto">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <NotebookSummaryPanel
              business={activeBusiness}
              evaluation={evaluation}
              onSelectSection={(id) => {
                if (id) selectSection(id);
              }}
            />
          </div>
        </aside>
      </div>

      {/* Modals */}
      {showSwitchBizModal && (
        <SwitchBusinessModal
          businesses={store.businesses}
          activeBusinessId={activeBusiness.id}
          onSelect={(bizId) => {
            setStore((prev) => ({
              ...prev,
              activeBusinessId: bizId,
            }));
            setSelectedSectionId('');
          }}
          onOpenNewBusiness={() => setShowNewBizModal(true)}
          onClose={() => setShowSwitchBizModal(false)}
        />
      )}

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
