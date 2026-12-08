import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Layers,
  Calculator,
  Rocket,
  BookOpen,
  FolderPlus,
  FileBarChart2,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  ReceiptText,
  BriefcaseBusiness,
  Sun,
  Moon,
  GitCompareArrows,
  BookmarkPlus,
  Download,
} from 'lucide-react';
import {
  AssetGrowthConfig,
  BusinessModel,
  BusinessTaxConfig,
  CurrencyConfig,
  DiligenceAssumptions,
  EmployeeRole,
  LoanTranche,
  ModelField,
  RevenueLineItem,
  ScaleConfig,
  ScheduledExpansionEvent,
} from './types/model';
import { evaluateBusinessModel } from './engine/evaluator';
import {
  BusinessPreset,
  createBusinessFromTemplate,
  createFullShowcaseBusiness,
} from './data/sampleBusinesses';
import {
  BusinessSnapshot,
  deleteBusinessSnapshot,
  loadSnapshots,
  loadStore,
  saveBusinessSnapshot,
  saveStore,
} from './utils/storage';
import { formatMetric, uid } from './utils/format';
import { KpiStrip } from './components/KpiStrip';
import { SectionCard } from './components/SectionCard';
import { PnlWaterfallView } from './components/PnlWaterfallView';
import { ScaleSection } from './components/ScaleSection';
import { GlossaryView } from './components/GlossaryView';
import { ReportView } from './components/ReportView';
import { CompareModelsView } from './components/CompareModelsView';
import { NotebookSummaryPanel } from './components/NotebookSummaryPanel';
import { BizPulseLogo } from './components/BrandLogo';
import {
  ManageBusinessesModal,
  NewBusinessModal,
  NewSectionModal,
} from './components/BusinessModals';

type ActiveTab = 'sections' | 'waterfall' | 'scale' | 'report' | 'compare' | 'glossary';

export function App() {
  const [store, setStore] = useState(() => loadStore());
  const [activeTab, setActiveTab] = useState<ActiveTab>('sections');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileNotebookOpen, setMobileNotebookOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const [showNewBizModal, setShowNewBizModal] = useState(false);
  const [showManageBizModal, setShowManageBizModal] = useState(false);
  const [showNewSecModal, setShowNewSecModal] = useState(false);
  const [snapshots, setSnapshots] = useState<BusinessSnapshot[]>(() => loadSnapshots());
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bizpulse_theme_v1') === 'dark';
    } catch {
      return false;
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const [installPromptEvent, setInstallPromptEvent] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  } | null>(null);

  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
        }
      );
    };
    const onAppInstalled = () => {
      setInstallPromptEvent(null);
      notify('BizPulse installed as an offline app');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    const res = await installPromptEvent.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPromptEvent(null);
    }
  };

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
    taxConfig?: Partial<BusinessTaxConfig>;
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

  const handleDeleteBusinessById = (businessId: string) => {
    if (store.businesses.length <= 1) {
      notify('At least one business must remain.');
      return;
    }
    const target = store.businesses.find((b) => b.id === businessId);
    const remaining = store.businesses.filter((b) => b.id !== businessId);
    setStore((prev) => ({
      ...prev,
      activeBusinessId:
        prev.activeBusinessId === businessId
          ? remaining[0].id
          : prev.activeBusinessId,
      businesses: remaining,
    }));
    if (activeBusiness.id === businessId) {
      setSelectedSectionId('');
    }
    if (target) notify(`Deleted "${target.name}"`);
  };

  const handleUpdateBusinessMeta = (
    businessId: string,
    patch: {
      name?: string;
      industry?: string;
      description?: string;
      currency?: CurrencyConfig;
      taxConfig?: Partial<BusinessTaxConfig>;
    }
  ) => {
    setStore((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === businessId
          ? {
              ...b,
              ...patch,
              currency: { code: 'INR', symbol: '₹' },
              taxConfig: patch.taxConfig
                ? { ...(b.taxConfig ?? {}), ...patch.taxConfig }
                : b.taxConfig,
              updatedAt: new Date().toISOString(),
            }
          : b
      ),
    }));
    notify('Updated business settings');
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
      ...createFullShowcaseBusiness(),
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

  const handleSaveSnapshot = (label?: string) => {
    const next = saveBusinessSnapshot(
      activeBusiness,
      evaluation.netRevenueMonthly,
      evaluation.netProfitMonthly,
      label
    );
    setSnapshots(next);
    notify(`Saved local snapshot${label ? `: ${label}` : ''}`);
  };

  const handleRestoreSnapshot = (
    snap: BusinessSnapshot,
    mode: 'overwrite' | 'clone'
  ) => {
    const clonedModel = JSON.parse(JSON.stringify(snap.model)) as BusinessModel;
    const now = new Date().toISOString();
    if (mode === 'overwrite') {
      setStore((prev) => ({
        ...prev,
        activeBusinessId: snap.businessId,
        businesses: prev.businesses.map((b) =>
          b.id === snap.businessId
            ? { ...clonedModel, id: snap.businessId, updatedAt: now }
            : b
        ),
      }));
      setSelectedSectionId('');
      notify(`Restored "${snap.label}" onto "${snap.businessName}"`);
    } else {
      const copy: BusinessModel = {
        ...clonedModel,
        id: uid('biz'),
        name: `${snap.businessName} (${snap.label})`,
        isSample: false,
        createdAt: now,
        updatedAt: now,
      };
      setStore((prev) => ({
        ...prev,
        activeBusinessId: copy.id,
        businesses: [...prev.businesses, copy],
      }));
      setSelectedSectionId('');
      notify(`Opened clone "${copy.name}"`);
    }
  };

  const handleDeleteSnapshot = (snapshotId: string) => {
    setSnapshots(deleteBusinessSnapshot(snapshotId));
    notify('Deleted local snapshot');
  };

  const handleCloneModelForCompare = (source: BusinessModel) => {
    const copy = JSON.parse(JSON.stringify(source)) as BusinessModel;
    const now = new Date().toISOString();
    const cloned: BusinessModel = {
      ...copy,
      id: uid('biz'),
      name: `${source.name.replace(/\s*\(Sample\)\s*$/i, '')} — What-If Copy`,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };
    setStore((prev) => ({
      ...prev,
      businesses: [...prev.businesses, cloned],
    }));
    notify(`Cloned "${cloned.name}" — pick it in Model B to compare`);
  };

  const selectSection = (id: string) => {
    setSelectedSectionId(id);
    setActiveTab('sections');
    setMobileNavOpen(false);
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    hint: string;
    icon: typeof Calculator;
  }[] = [
    { id: 'sections', label: 'Business Inputs', hint: 'Pricing, costs & staff', icon: Calculator },
    { id: 'waterfall', label: 'Profit & Health', hint: 'Where every ₹1 goes', icon: Layers },
    { id: 'scale', label: 'Growth & Reinvest', hint: 'Simulate scaling up', icon: Rocket },
    { id: 'report', label: 'Feasibility Report', hint: 'Bank CMA, 36M & Excel', icon: FileBarChart2 },
    { id: 'compare', label: 'Compare Scenarios', hint: 'Side-by-side models', icon: GitCompareArrows },
    { id: 'glossary', label: 'Metrics Dictionary', hint: 'Plain-English formulas', icon: BookOpen },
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
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs dark:bg-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate text-xs font-bold">{tab.label}</div>
                  <div
                    className={`truncate text-[10px] font-medium ${
                      active ? 'text-slate-300 dark:text-indigo-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {tab.hint}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sections Navigation List */}
      <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Model Sections
          </span>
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

        <div className="mt-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              setShowNewSecModal(true);
              setMobileNavOpen(false);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100/70 dark:border-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer"
          >
            <FolderPlus className="h-3.5 w-3.5" /> Add Custom Section
          </button>

          <button
            type="button"
            onClick={() => {
              handleSaveSnapshot();
              setMobileNavOpen(false);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            title="Save an instant offline version checkpoint before making edits"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            Save Snapshot ({snapshots.length})
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden print:h-auto print:overflow-visible">
      {/* Compact Top Bar (Sticky on Mobile) */}
      <header className="sticky top-0 z-30 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:static">
        <div className="flex w-full flex-col gap-2 px-3 py-2.5 sm:px-6 md:grid md:grid-cols-[auto_1fr_auto] md:items-center md:gap-3">
          {/* Top Row on Mobile: Menu + Logo + Business Name */}
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
              aria-label="Toggle navigation"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <BizPulseLogo className="h-9 w-9 shrink-0 shadow-sm" />

            <div className="hidden leading-tight md:block">
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                  BizPulse
                </span>
                <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                  by Plotkai Interactive
                </span>
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Offline financial business model evaluator
              </div>
            </div>

            {/* Mobile Title inline so header stays compact */}
            <div className="min-w-0 flex-1 md:hidden">
              <h1 className="truncate text-sm font-black tracking-tight text-slate-900 dark:text-white">
                {activeBusiness.name}
              </h1>
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                <span className="truncate">{activeBusiness.industry}</span>
                <span className="shrink-0 rounded bg-slate-100 px-1 py-0.2 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {evaluation.gstEnabled ? `GST ${evaluation.gstRatePct}%` : 'No GST'}
                </span>
              </div>
            </div>
          </div>

          {/* Center Title (Desktop / Tablet) */}
          <div className="hidden min-w-0 justify-center md:flex md:px-4">
            <div className="min-w-0 max-w-xl text-left">
              <h1 className="truncate bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-700 bg-clip-text text-lg font-black tracking-tight text-transparent dark:from-white dark:via-indigo-200 dark:to-slate-300 sm:text-xl">
                {activeBusiness.name}
              </h1>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
                <span className="truncate">{activeBusiness.industry}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {evaluation.gstEnabled ? `GST ${evaluation.gstRatePct}%` : 'GST Off'}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {evaluation.incomeTaxEnabled ? `Tax ${evaluation.taxRatePct}%` : 'Tax Off'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center justify-between gap-2 md:justify-end">
            <button
              type="button"
              onClick={() => setMobileNotebookOpen(true)}
              className="inline-flex xl:hidden items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
              title="Open Financial Summary"
            >
              <ReceiptText className="h-3.5 w-3.5" />
              <span>Summary</span>
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {installPromptEvent && (
                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-pointer"
                  title="Install BizPulse as an offline desktop/mobile app"
                  aria-label="Install BizPulse App"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Install App</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 cursor-pointer"
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setShowManageBizModal(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                title="Manage & Switch Businesses (Edit, GST & Tax, Import, Export, Delete)"
                aria-label="Manage & Switch Businesses"
              >
                <BriefcaseBusiness className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              </button>

              <button
                type="button"
                onClick={() => setShowNewBizModal(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="sm:hidden">New</span>
                <span className="hidden sm:inline">New Business</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 h-dvh w-76 max-w-[85vw] overflow-y-auto overscroll-contain bg-white p-4 pb-8 shadow-xl dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-2.5">
                <BizPulseLogo className="h-8 w-8 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                    BizPulse
                  </div>
                  <div className="truncate text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                    by Plotkai Interactive
                  </div>
                  <div className="truncate text-[9px] font-medium text-slate-500 dark:text-slate-400">
                    Offline financial business model evaluator
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Mobile Right Notebook Drawer */}
      {mobileNotebookOpen && (
        <div className="fixed inset-0 z-40 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileNotebookOpen(false)}
          />
          <aside className="relative z-50 h-dvh w-96 max-w-[92vw] overflow-y-auto overscroll-contain bg-white p-4 pb-8 shadow-xl dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Financial Summary
              </span>
              <button
                type="button"
                onClick={() => setMobileNotebookOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close Financial Summary"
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

      {/* Main 3-Column Workspace (Full-screen width, all 3 columns aligned at same top level) */}
      <div className="flex w-full flex-1 gap-4 px-3 py-3 sm:px-6 lg:py-4 lg:min-h-0 lg:overflow-hidden print:overflow-visible">
        {/* Left Navigation Panel */}
        <aside className="hidden w-64 shrink-0 lg:block lg:h-full lg:overflow-y-auto xl:w-72 2xl:w-80">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            {sidebarContent}
          </div>
        </aside>

        {/* Center Column: Fixed KPI Strip on Top + Independently Scrollable Sections Below */}
        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:h-full lg:min-h-0">
          {/* Phone & Tablet Section Quick Pills (Workspace Views live inside Hamburger Drawer) */}
          {activeTab === 'sections' && (
            <div className="lg:hidden print:hidden">
              <div className="no-scrollbar -mx-3 flex snap-x gap-1.5 overflow-x-auto px-3 pb-0.5 sm:mx-0 sm:px-0">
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
            </div>
          )}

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
          {activeTab === 'sections' && (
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
                    allSections={activeBusiness.sections}
                    calculation={evaluation.sectionResults[focusedSection.id]}
                    evaluation={evaluation}
                    currency={activeBusiness.currency}
                    employees={activeBusiness.employees ?? []}
                    revenueLines={activeBusiness.revenueLines ?? []}
                    loanTranches={activeBusiness.loanTranches ?? []}
                    scheduledEvents={activeBusiness.scheduledEvents ?? []}
                    totalPayrollMonthly={evaluation.totalPayrollMonthly}
                    totalHeadcount={evaluation.totalHeadcount}
                    onJumpToSectionKind={(kind) => {
                      const targetSec = activeBusiness.sections.find(
                        (s) => s.kind === kind
                      );
                      if (targetSec) selectSection(targetSec.id);
                    }}
                    onChangeEmployees={(next: EmployeeRole[]) =>
                      updateActiveBusiness((biz) => ({ ...biz, employees: next }))
                    }
                    onChangeRevenueLines={(next: RevenueLineItem[]) =>
                      updateActiveBusiness((biz) => ({ ...biz, revenueLines: next }))
                    }
                    onChangeLoanTranches={(next: LoanTranche[]) =>
                      updateActiveBusiness((biz) => ({ ...biz, loanTranches: next }))
                    }
                    onChangeScheduledEvents={(next: ScheduledExpansionEvent[]) =>
                      updateActiveBusiness((biz) => ({ ...biz, scheduledEvents: next }))
                    }
                    onChangeDiligence={(patch: Partial<DiligenceAssumptions>) =>
                      updateActiveBusiness((biz) => ({
                        ...biz,
                        diligence: { ...(biz.diligence ?? {}), ...patch },
                      }))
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
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-2xs sm:px-4 sm:py-3 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  disabled={!prevSectionId}
                  onClick={() => prevSectionId && selectSection(prevSectionId)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 sm:gap-1.5 sm:px-3.5 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="sm:hidden">Prev</span>
                  <span className="hidden sm:inline">Previous Section</span>
                </button>

                <span className="mono-num shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="sm:hidden">
                    {currentIdx + 1} / {orderedSectionIds.length}
                  </span>
                  <span className="hidden sm:inline">
                    Section {currentIdx + 1} of {orderedSectionIds.length}
                  </span>
                </span>

                {nextSectionId ? (
                  <button
                    type="button"
                    onClick={() => selectSection(nextSectionId)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 sm:gap-1.5 sm:px-4 dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
                  >
                    <span className="sm:hidden">Next</span>
                    <span className="hidden sm:inline">Next Section</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('report');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700 sm:px-4 cursor-pointer"
                  >
                    <FileBarChart2 className="h-4 w-4" />
                    <span className="sm:hidden">Report →</span>
                    <span className="hidden sm:inline">View Feasibility Report →</span>
                  </button>
                )}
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
              onChangeAssetGrowth={(patch: Partial<AssetGrowthConfig>) =>
                updateActiveBusiness((biz) => ({
                  ...biz,
                  assetGrowth: { ...(biz.assetGrowth ?? {}), ...patch },
                }))
              }
            />
          )}

          {activeTab === 'compare' && (
            <CompareModelsView
              businesses={store.businesses}
              activeBusinessId={activeBusiness.id}
              onCloneModel={handleCloneModelForCompare}
              onSelectActive={(id) => {
                setStore((prev) => ({ ...prev, activeBusinessId: id }));
                setSelectedSectionId('');
                setActiveTab('sections');
              }}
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

        {/* Right Side Panel: Financial Summary (matches left panel width at xl/2xl) */}
        <aside className="hidden w-84 shrink-0 xl:block 2xl:w-96 lg:h-full lg:overflow-y-auto">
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
      {showManageBizModal && (
        <ManageBusinessesModal
          businesses={store.businesses}
          activeBusinessId={activeBusiness.id}
          snapshots={snapshots}
          onSaveSnapshot={handleSaveSnapshot}
          onRestoreSnapshot={handleRestoreSnapshot}
          onDeleteSnapshot={handleDeleteSnapshot}
          onSelect={(bizId) => {
            setStore((prev) => ({
              ...prev,
              activeBusinessId: bizId,
            }));
            setSelectedSectionId('');
          }}
          onUpdateBusiness={handleUpdateBusinessMeta}
          onDeleteBusiness={handleDeleteBusinessById}
          onImportBusinesses={handleImportBusinesses}
          onRestoreSample={handleRestoreSample}
          onOpenNewBusiness={() => setShowNewBizModal(true)}
          onClose={() => setShowManageBizModal(false)}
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
