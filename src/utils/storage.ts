import { BusinessModel } from '../types/model';
import {
  createAiSaasBusiness,
  createAirbnbHostBusiness,
  createCloudKitchenIndiaBusiness,
  createCommercialShopRentalBusiness,
  createFullShowcaseBusiness,
  createInheritedFarmlandLeaseBusiness,
  createMusicStudioBusiness,
  createPgHouseRentalBusiness,
  createResidentialHousingRentalBusiness,
  createSampleBusiness,
  createSoftwareAgencyBusiness,
  createWellnessStudioBusiness,
} from '../data/sampleBusinesses';
import { uid } from './format';

export const STORAGE_KEY = 'bizpulse_offline_store_v1';
const INDIA_KITCHEN_SEEDED_KEY = 'bizpulse_india_kitchen_seeded_v1';
const EXTRA_SAMPLES_SEEDED_KEY = 'bizpulse_extra_samples_seeded_v1';
const AIRBNB_SAMPLE_SEEDED_KEY = 'bizpulse_airbnb_sample_seeded_v1';
const INR_SAMPLES_SEEDED_KEY = 'bizpulse_inr_samples_v1';
const DILIGENCE_UPGRADE_SEEDED_KEY = 'bizpulse_gst_inr_v3';
const REAL_ESTATE_SAMPLES_SEEDED_KEY = 'bizpulse_real_estate_samples_v1';
const SAMPLES_V2_REFRESH_KEY = 'bizpulse_samples_v2_2026';
const FULL_SHOWCASE_SEEDED_KEY = 'bizpulse_full_showcase_v1';

export interface AppStoragePayload {
  schemaVersion: string;
  activeBusinessId: string;
  businesses: BusinessModel[];
  lastSavedAt: string;
}

function buildAllSeededSamples(): BusinessModel[] {
  return [
    createFullShowcaseBusiness(),
    createCloudKitchenIndiaBusiness(),
    createAiSaasBusiness(),
    createResidentialHousingRentalBusiness(),
    createAirbnbHostBusiness(),
    createPgHouseRentalBusiness(),
    createCommercialShopRentalBusiness(),
    createInheritedFarmlandLeaseBusiness(),
    createSoftwareAgencyBusiness(),
    createMusicStudioBusiness(),
    createWellnessStudioBusiness(),
    createSampleBusiness(),
  ];
}

export function loadStore(): AppStoragePayload {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildAllSeededSamples();
      const initial: AppStoragePayload = {
        schemaVersion: '1.0.0',
        activeBusinessId: seeded[0].id,
        businesses: seeded,
        lastSavedAt: new Date().toISOString(),
      };
      localStorage.setItem(INDIA_KITCHEN_SEEDED_KEY, '1');
      localStorage.setItem(EXTRA_SAMPLES_SEEDED_KEY, '1');
      localStorage.setItem(AIRBNB_SAMPLE_SEEDED_KEY, '1');
      localStorage.setItem(INR_SAMPLES_SEEDED_KEY, '1');
      localStorage.setItem(DILIGENCE_UPGRADE_SEEDED_KEY, '1');
      localStorage.setItem(REAL_ESTATE_SAMPLES_SEEDED_KEY, '1');
      localStorage.setItem(SAMPLES_V2_REFRESH_KEY, '1');
      saveStore(initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as AppStoragePayload;
    if (!parsed || !Array.isArray(parsed.businesses) || parsed.businesses.length === 0) {
      const seeded = buildAllSeededSamples();
      const fallback: AppStoragePayload = {
        schemaVersion: '1.0.0',
        activeBusinessId: seeded[0].id,
        businesses: seeded,
        lastSavedAt: new Date().toISOString(),
      };
      localStorage.setItem(INDIA_KITCHEN_SEEDED_KEY, '1');
      localStorage.setItem(EXTRA_SAMPLES_SEEDED_KEY, '1');
      localStorage.setItem(AIRBNB_SAMPLE_SEEDED_KEY, '1');
      localStorage.setItem(INR_SAMPLES_SEEDED_KEY, '1');
      localStorage.setItem(DILIGENCE_UPGRADE_SEEDED_KEY, '1');
      localStorage.setItem(REAL_ESTATE_SAMPLES_SEEDED_KEY, '1');
      localStorage.setItem(SAMPLES_V2_REFRESH_KEY, '1');
      saveStore(fallback);
      return fallback;
    }

    let businesses = parsed.businesses;
    let activeBusinessId = parsed.activeBusinessId;

    if (!localStorage.getItem(INDIA_KITCHEN_SEEDED_KEY)) {
      const exists = businesses.some((b) => b.id === 'sample_cloud_kitchen_india');
      if (!exists) {
        const indiaKitchen = createCloudKitchenIndiaBusiness();
        businesses = [indiaKitchen, ...businesses];
        activeBusinessId = indiaKitchen.id;
      }
      localStorage.setItem(INDIA_KITCHEN_SEEDED_KEY, '1');
    }

    if (!localStorage.getItem(EXTRA_SAMPLES_SEEDED_KEY)) {
      const extras = [
        createSoftwareAgencyBusiness(),
        createMusicStudioBusiness(),
        createWellnessStudioBusiness(),
      ];
      for (const ex of extras) {
        if (!businesses.some((b) => b.id === ex.id)) {
          businesses = [...businesses, ex];
        }
      }
      localStorage.setItem(EXTRA_SAMPLES_SEEDED_KEY, '1');
    }

    if (!localStorage.getItem(INR_SAMPLES_SEEDED_KEY)) {
      const freshSamples = buildAllSeededSamples();
      const freshById = new Map(freshSamples.map((s) => [s.id, s]));
      businesses = businesses.map((b) =>
        b.isSample && freshById.has(b.id) ? freshById.get(b.id)! : b
      );
      for (const s of freshSamples) {
        if (!businesses.some((b) => b.id === s.id)) {
          businesses = [...businesses, s];
        }
      }
      localStorage.setItem(INR_SAMPLES_SEEDED_KEY, '1');
    }

    if (!localStorage.getItem(DILIGENCE_UPGRADE_SEEDED_KEY)) {
      const freshSamples = buildAllSeededSamples();
      const freshById = new Map(freshSamples.map((s) => [s.id, s]));
      businesses = businesses.map((b) =>
        b.isSample && freshById.has(b.id)
          ? {
              ...b,
              currency: { code: 'INR', symbol: '₹' },
              diligence: b.diligence ?? freshById.get(b.id)!.diligence,
              taxConfig: b.taxConfig ?? freshById.get(b.id)!.taxConfig,
            }
          : { ...b, currency: { code: 'INR', symbol: '₹' } }
      );
      localStorage.setItem(DILIGENCE_UPGRADE_SEEDED_KEY, '1');
    }

    if (!localStorage.getItem(REAL_ESTATE_SAMPLES_SEEDED_KEY)) {
      const realEstateExtras = [
        createPgHouseRentalBusiness(),
        createCommercialShopRentalBusiness(),
        createInheritedFarmlandLeaseBusiness(),
      ];
      for (const ex of realEstateExtras) {
        if (!businesses.some((b) => b.id === ex.id)) {
          businesses = [...businesses, ex];
        }
      }
      localStorage.setItem(REAL_ESTATE_SAMPLES_SEEDED_KEY, '1');
    }

    if (!localStorage.getItem(SAMPLES_V2_REFRESH_KEY)) {
      const freshSamples = buildAllSeededSamples();
      const freshById = new Map(freshSamples.map((s) => [s.id, s]));
      // Upgrade built-in sample models to latest multi-tier/seasonality/bugfix versions; keep user models intact
      businesses = businesses.map((b) =>
        b.isSample && freshById.has(b.id) ? freshById.get(b.id)! : b
      );
      for (const s of freshSamples) {
        if (!businesses.some((b) => b.id === s.id)) {
          businesses = [...businesses, s];
        }
      }
      localStorage.setItem(SAMPLES_V2_REFRESH_KEY, '1');
    }

    if (!localStorage.getItem(FULL_SHOWCASE_SEEDED_KEY)) {
      const showcase = createFullShowcaseBusiness();
      if (!businesses.some((b) => b.id === showcase.id)) {
        businesses = [showcase, ...businesses];
      }
      localStorage.setItem(FULL_SHOWCASE_SEEDED_KEY, '1');
    }

    // Ensure all businesses stay fixed to INR (₹)
    businesses = businesses.map((b) =>
      b.currency?.code === 'INR' && b.currency?.symbol === '₹'
        ? b
        : { ...b, currency: { code: 'INR', symbol: '₹' } }
    );

    const activeExists = businesses.some((b) => b.id === activeBusinessId);
    const result: AppStoragePayload = {
      schemaVersion: parsed.schemaVersion || '1.0.0',
      activeBusinessId: activeExists ? activeBusinessId : businesses[0].id,
      businesses,
      lastSavedAt: parsed.lastSavedAt || new Date().toISOString(),
    };
    saveStore(result);
    return result;
  } catch {
    const indiaKitchen = createCloudKitchenIndiaBusiness();
    return {
      schemaVersion: '1.0.0',
      activeBusinessId: indiaKitchen.id,
      businesses: [indiaKitchen],
      lastSavedAt: new Date().toISOString(),
    };
  }
}

export function saveStore(payload: AppStoragePayload): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...payload,
        lastSavedAt: new Date().toISOString(),
      })
    );
  } catch (err) {
    console.error('Failed to persist BizPulse store to localStorage', err);
  }
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function parseImportedBusinessesJson(rawText: string): {
  ok: boolean;
  businesses: BusinessModel[];
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText);

    const normalizeBusiness = (item: any): BusinessModel | null => {
      if (!item || typeof item !== 'object') return null;
      if (!Array.isArray(item.sections)) return null;

      const now = new Date().toISOString();
      return {
        schemaVersion: typeof item.schemaVersion === 'string' ? item.schemaVersion : '1.0.0',
        id: uid('biz'),
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Imported Business',
        industry: typeof item.industry === 'string' ? item.industry : 'General',
        description: typeof item.description === 'string' ? item.description : '',
        currency: { code: 'INR', symbol: '₹' },
        taxConfig:
          item.taxConfig && typeof item.taxConfig === 'object'
            ? {
                gstEnabled: Boolean(item.taxConfig.gstEnabled ?? true),
                gstRatePct: Math.max(0, Math.min(28, Number(item.taxConfig.gstRatePct ?? 18))),
                gstInputCreditPct: Math.max(
                  0,
                  Math.min(100, Number(item.taxConfig.gstInputCreditPct ?? 70))
                ),
                incomeTaxEnabled: Boolean(item.taxConfig.incomeTaxEnabled ?? true),
              }
            : undefined,
        assetGrowth:
          item.assetGrowth && typeof item.assetGrowth === 'object'
            ? item.assetGrowth
            : undefined,
        loanTranches: Array.isArray(item.loanTranches)
          ? item.loanTranches
          : undefined,
        scheduledEvents: Array.isArray(item.scheduledEvents)
          ? item.scheduledEvents
          : undefined,
        diligence:
          item.diligence && typeof item.diligence === 'object'
            ? item.diligence
            : undefined,
        revenueLines: Array.isArray(item.revenueLines)
          ? item.revenueLines
          : undefined,
        createdAt: item.createdAt || now,
        updatedAt: now,
        isSample: false,
        employees: Array.isArray(item.employees)
          ? item.employees.map((e: any) => ({
              id: typeof e.id === 'string' ? e.id : uid('emp'),
              title: typeof e.title === 'string' ? e.title : 'Employee',
              count: Math.max(0, Number(e.count) || 0),
              monthlySalaryPerEmployee: Math.max(0, Number(e.monthlySalaryPerEmployee) || 0),
              benefitsAndTaxPct: Math.max(0, Number(e.benefitsAndTaxPct) || 0),
              department:
                e.department === 'cogs' || e.department === 'marketing' ? e.department : 'opex',
              notes: typeof e.notes === 'string' ? e.notes : undefined,
            }))
          : [],
        sections: item.sections.map((sec: any) => ({
          id: typeof sec.id === 'string' ? sec.id : uid('sec'),
          title: typeof sec.title === 'string' ? sec.title : 'Untitled Section',
          subtitle: typeof sec.subtitle === 'string' ? sec.subtitle : '',
          kind: sec.kind || 'custom',
          fields: Array.isArray(sec.fields)
            ? sec.fields.map((f: any) => ({
                id: typeof f.id === 'string' ? f.id : uid('fld'),
                key: f.key,
                label: typeof f.label === 'string' ? f.label : 'Unnamed Field',
                value: Number.isFinite(Number(f.value)) ? Number(f.value) : 0,
                unit: f.unit || 'currency',
                frequency: f.frequency || 'monthly',
                bucket: f.bucket || 'info_driver',
                metadata: {
                  description: f.metadata?.description || '',
                  categoryTag: f.metadata?.categoryTag || 'Custom',
                  keyword: f.metadata?.keyword,
                  owner: f.metadata?.owner,
                  customTags: f.metadata?.customTags,
                  isCore: Boolean(f.metadata?.isCore),
                },
              }))
            : [],
        })),
        scaleConfig: {
          minCashReserveMonths: Number(item.scaleConfig?.minCashReserveMonths ?? 3),
          reinvestPercentOfSurplus: Number(item.scaleConfig?.reinvestPercentOfSurplus ?? 50),
          allocationGrowthAdsPct: Number(item.scaleConfig?.allocationGrowthAdsPct ?? 60),
          allocationProductOpsPct: Number(item.scaleConfig?.allocationProductOpsPct ?? 25),
          allocationDebtPrepayPct: Number(item.scaleConfig?.allocationDebtPrepayPct ?? 15),
          cacInflationPct: Number(item.scaleConfig?.cacInflationPct ?? 10),
          economiesOfScalePct: Number(item.scaleConfig?.economiesOfScalePct ?? 2),
          projectionMonths: Number(item.scaleConfig?.projectionMonths ?? 24),
        },
      };
    };

    // Case 1: Full workspace backup { businesses: [...] }
    if (Array.isArray(parsed.businesses)) {
      const list = parsed.businesses.map(normalizeBusiness).filter(Boolean) as BusinessModel[];
      if (list.length === 0) {
        return { ok: false, businesses: [], error: 'No valid business objects found in JSON.' };
      }
      return { ok: true, businesses: list };
    }

    // Case 2: Exported single business { business: {...} } or direct BusinessModel {...}
    const candidate = parsed.business && typeof parsed.business === 'object' ? parsed.business : parsed;
    const single = normalizeBusiness(candidate);
    if (!single) {
      return {
        ok: false,
        businesses: [],
        error: 'JSON does not match the BizPulse BusinessModel schema (missing sections array).',
      };
    }
    return { ok: true, businesses: [single] };
  } catch (err) {
    return {
      ok: false,
      businesses: [],
      error: err instanceof Error ? err.message : 'Invalid JSON syntax.',
    };
  }
}

/* ---------------- LOCAL VERSION SNAPSHOTS ---------------- */

const SNAPSHOTS_STORAGE_KEY = 'bizpulse_snapshots_v1';
const MAX_SNAPSHOTS = 30;

export interface BusinessSnapshot {
  id: string;
  businessId: string;
  businessName: string;
  label: string;
  savedAt: string;
  netRevenueMonthly: number;
  netProfitMonthly: number;
  model: BusinessModel;
}

export function loadSnapshots(): BusinessSnapshot[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BusinessSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function saveBusinessSnapshot(
  model: BusinessModel,
  netRevenueMonthly: number,
  netProfitMonthly: number,
  label?: string
): BusinessSnapshot[] {
  const existing = loadSnapshots();
  const clonedModel = JSON.parse(JSON.stringify(model)) as BusinessModel;
  const snap: BusinessSnapshot = {
    id: uid('snap'),
    businessId: model.id,
    businessName: model.name,
    label: label?.trim() || 'Checkpoint',
    savedAt: new Date().toISOString(),
    netRevenueMonthly: Math.round(netRevenueMonthly),
    netProfitMonthly: Math.round(netProfitMonthly),
    model: clonedModel,
  };
  const next = [snap, ...existing].slice(0, MAX_SNAPSHOTS);
  try {
    localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.error('Failed to persist snapshot to localStorage', err);
  }
  return next;
}

export function deleteBusinessSnapshot(snapshotId: string): BusinessSnapshot[] {
  const next = loadSnapshots().filter((s) => s.id !== snapshotId);
  try {
    localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
