import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAiSaasBusiness,
  createAirbnbHostBusiness,
  createBusinessFromTemplate,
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
} from '../src/data/sampleBusinesses';
import { evaluateBusinessModel } from '../src/engine/evaluator';
import { generatePredictionReport } from '../src/engine/predictor';
import { buildCmaExcelWorkbookXml } from '../src/utils/excelExport';
import {
  deleteBusinessSnapshot,
  loadSnapshots,
  loadStore,
  parseImportedBusinessesJson,
  saveBusinessSnapshot,
  STORAGE_KEY,
} from '../src/utils/storage';

test('Multi-SKU revenue adds P_i * Q_i independently without cross-multiplying', () => {
  const biz = { ...createAirbnbHostBusiness(), revenueLines: [] };
  const baseEv = evaluateBusinessModel(biz);

  const multi = {
    ...biz,
    revenueLines: [
      {
        id: 'sku_villa',
        name: '2BHK Luxury Villa',
        unitPrice: 8000,
        monthlyUnits: 10,
        directCogsPerUnit: 800,
      },
    ],
  };
  const multiEv = evaluateBusinessModel(multi);

  assert.equal(Math.round(multiEv.grossProductRevenueMonthly - baseEv.grossProductRevenueMonthly), 80000);
  assert.equal(Math.round(multiEv.directCogsMonthly - baseEv.directCogsMonthly), 8000);
});

test('Working capital reserve is never double-counted in cash runway', () => {
  const biz = createBusinessFromTemplate({
    name: 'Runway Test Co',
    industry: 'Services',
    description: '',
    preset: 'blank',
    taxConfig: { gstEnabled: false, incomeTaxEnabled: false },
  });
  const cap = biz.sections.find((s) => s.kind === 'capital')!;
  const opex = biz.sections.find((s) => s.kind === 'opex')!;

  cap.fields.find((f) => f.bucket === 'equity_capital')!.value = 1000000;
  cap.fields.find((f) => f.bucket === 'one_time_capex')!.value = 400000;
  cap.fields.find((f) => f.bucket === 'managed_asset')!.value = 300000;
  opex.fields.find((f) => f.bucket === 'opex')!.value = 100000;

  const ev = evaluateBusinessModel(biz);
  assert.equal(ev.initialCashSurplus, 600000);
  assert.equal(ev.unallocatedCashBuffer, 300000);
  // Runway must be 600,000 / 100,000 = 6.0 months, NOT (600,000 + 300,000) / 100,000 = 9.0
  assert.equal(ev.runwayMonths, 6);
});

test('Duplicate debt_rate_annual fields average instead of summing (10% + 10% != 20%)', () => {
  const biz = createAirbnbHostBusiness();
  const cap = biz.sections.find((s) => s.kind === 'capital')!;
  cap.fields.push({
    id: 'dup_rate',
    label: 'Second Rate',
    value: 11,
    unit: 'percent',
    frequency: 'rate',
    bucket: 'debt_rate_annual',
    metadata: { description: '', categoryTag: 'Debt Terms' },
  });

  const ev = evaluateBusinessModel(biz);
  assert.equal(ev.duplicateRateFieldWarning, true);
  assert.equal(ev.annualInterestRatePct, 11);
});

test('Multi-tranche loans amortize independently by tranche tenure', () => {
  const biz = createPgHouseRentalBusiness();
  biz.loanTranches = [
    {
      id: 'tr_short',
      name: '12M Appliance Loan',
      principal: 120000,
      annualInterestRatePct: 12,
      tenureMonths: 12,
    },
  ];
  const ev = evaluateBusinessModel(biz);
  const m12 = ev.diligence.diligenceSchedule36m[11];
  const m13 = ev.diligence.diligenceSchedule36m[12];
  const m25 = ev.diligence.diligenceSchedule36m[24];

  assert.ok(m12.loanPrincipal > m13.loanPrincipal);
  assert.equal(Math.round(m25.loanInterest), 0);
  assert.equal(Math.round(m25.loanPrincipal), 0);
  assert.equal(Math.round(m25.endingLoanBalance), 0);
});

test('Scheduled expansion events and seasonality update the 36-month cash ledger', () => {
  const base = { ...createSoftwareAgencyBusiness(), scheduledEvents: [] };
  const evBase = evaluateBusinessModel(base);

  const expanded = {
    ...base,
    diligence: {
      ...(base.diligence ?? {}),
      seasonalityProfile: 'retail_festive' as const,
    },
    scheduledEvents: [
      {
        id: 'evt_hire',
        month: 10,
        title: 'Open 2nd Pod',
        oneTimeCapex: 300000,
        monthlyRevenueBoost: 250000,
        monthlyOpexDelta: 90000,
        monthlyDirectCostDelta: 20000,
      },
    ],
  };
  const evExp = evaluateBusinessModel(expanded);

  const m9 = evExp.diligence.diligenceSchedule36m[8];
  const m10 = evExp.diligence.diligenceSchedule36m[9];
  const m15 = evExp.diligence.diligenceSchedule36m[14];

  assert.ok(m10.freeCashFlowAfterDebt < m9.freeCashFlowAfterDebt);
  assert.ok(m15.netRevenue > evBase.diligence.diligenceSchedule36m[14].netRevenue);
});

test('GST and Income Tax toggles flow cleanly across P&L and cash flow', () => {
  const shop = createCommercialShopRentalBusiness();
  const onEv = evaluateBusinessModel(shop);
  assert.equal(onEv.gstEnabled, true);
  assert.equal(onEv.incomeTaxEnabled, true);
  assert.ok(onEv.outputGstMonthly > 0);
  assert.ok(onEv.taxMonthly > 0);

  const offEv = evaluateBusinessModel({
    ...shop,
    taxConfig: { gstEnabled: false, gstRatePct: 18, gstInputCreditPct: 75, incomeTaxEnabled: false },
  });
  assert.equal(offEv.outputGstMonthly, 0);
  assert.equal(offEv.netGstPayableMonthly, 0);
  assert.equal(offEv.taxMonthly, 0);
  assert.ok(offEv.netProfitMonthly > onEv.netProfitMonthly);
});

test('Excel CMA workbook generator exports 5 valid SpreadsheetML worksheets', () => {
  const shop = createCommercialShopRentalBusiness();
  const ev = evaluateBusinessModel(shop);
  const xml = buildCmaExcelWorkbookXml(shop, ev);

  assert.ok(xml.includes('ss:Name="1. Executive Summary"'));
  assert.ok(xml.includes('ss:Name="2. Waterfall &amp; Inputs"'));
  assert.ok(xml.includes('ss:Name="3. 36M Cash &amp; Debt CMA"'));
  assert.ok(xml.includes('ss:Name="4. Balance Sheet Y1-Y3"'));
  assert.ok(xml.includes('ss:Name="5. Multi-Year Growth"'));
  assert.ok(xml.includes('</Workbook>'));
});

test('All 11 built-in sample models evaluate cleanly with zero funding shortfalls or NaN', () => {
  const models = [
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

  for (const m of models) {
    const ev = evaluateBusinessModel(m);
    const rep = generatePredictionReport(m, ev);
    const warnings = Object.values(ev.sectionResults).flatMap((sr) => sr.warnings);
    assert.ok(Number.isFinite(ev.netRevenueMonthly), `${m.id} netRevenueMonthly finite`);
    assert.ok(Number.isFinite(ev.netProfitMonthly), `${m.id} netProfitMonthly finite`);
    assert.ok(Number.isFinite(ev.diligence.peakTotalCapitalRequired), `${m.id} peakTotalCapitalRequired finite`);
    assert.ok(Number.isFinite(ev.assetGrowth.yearEndTotalWealthCreated), `${m.id} yearEndTotalWealthCreated finite`);
    assert.equal(ev.duplicateRateFieldWarning, false, `${m.id} should not duplicate scalar rate fields`);
    assert.equal(ev.workingCapitalShortfall, 0, `${m.id} should not have Day-1 working capital shortfall`);
    assert.equal(Math.round(ev.diligence.fundingGap), 0, `${m.id} should have zero 36M ramp funding gap`);
    assert.deepEqual(warnings, [], `${m.id} should have zero section warnings`);
    assert.ok(rep.healthScore >= 0 && rep.healthScore <= 100, `${m.id} healthScore in 0..100`);
    assert.equal(ev.diligence.diligenceSchedule36m.length, 36, `${m.id} has 36 diligence rows`);
  }
});

test('Housing Rental and AI SaaS new presets exercise multi-tranche debt, GST exemptions, AI COGS, and scheduled expansion', () => {
  const housing = createResidentialHousingRentalBusiness();
  const housingEv = evaluateBusinessModel(housing);
  assert.equal(housingEv.gstEnabled, false);
  assert.equal(housingEv.loanPrincipal, 6000000);
  assert.ok(housingEv.diligence.dscr !== null && housingEv.diligence.dscr >= 1.25);
  assert.equal(housingEv.assetGrowth.config.enabled, true);

  const aiSaas = createAiSaasBusiness();
  const aiEv = evaluateBusinessModel(aiSaas);
  assert.equal(aiEv.gstEnabled, true);
  assert.equal(aiEv.gstRatePct, 18);
  assert.ok(aiEv.grossMarginPct > 60 && aiEv.grossMarginPct < 85);
  assert.ok(aiEv.ltvToCacRatio >= 4);
  const m6 = aiEv.diligence.diligenceSchedule36m[5];
  const m16 = aiEv.diligence.diligenceSchedule36m[15];
  assert.ok(m16.netRevenue > m6.netRevenue);
});

test('Startup ramp reaches 100% by configured rampUpMonths endpoint (50% -> 75% -> 100%)', () => {
  const biz = createBusinessFromTemplate({
    name: 'Ramp Check Co',
    industry: 'SaaS',
    description: '',
    preset: 'ai_saas',
  });
  biz.diligence = {
    ...(biz.diligence ?? {}),
    seasonalityProfile: 'flat',
    rampUpMonths: 3,
    startingVolumePct: 50,
  };
  const ev = evaluateBusinessModel(biz);
  const s = ev.diligence.diligenceSchedule36m;
  assert.equal(Math.round(s[0].rampPct), 50);
  assert.equal(Math.round(s[1].rampPct), 75);
  assert.equal(Math.round(s[2].rampPct), 100);
  assert.equal(Math.round(s[3].rampPct), 100);
});

test('Steady-state P&L and 36-month cash/debt ledger reconcile cleanly across all 36 months', () => {
  const models = [
    createFullShowcaseBusiness(),
    createResidentialHousingRentalBusiness(),
    createAiSaasBusiness(),
    createCloudKitchenIndiaBusiness(),
  ];

  for (const biz of models) {
    const ev = evaluateBusinessModel(biz);

    // P&L waterfall identities
    assert.ok(
      Math.abs(ev.grossProfitMonthly - (ev.netRevenueMonthly - ev.totalCogsMonthly)) < 0.01,
      `${biz.id} Gross Profit identity`
    );
    assert.ok(
      Math.abs(
        ev.ebitdaMonthly -
          (ev.grossProfitMonthly - ev.totalMarketingMonthly - ev.totalOpexMonthly)
      ) < 0.01,
      `${biz.id} EBITDA identity`
    );
    assert.ok(
      Math.abs(ev.ebitMonthly - (ev.ebitdaMonthly - ev.depreciationMonthly)) < 0.01,
      `${biz.id} EBIT identity`
    );
    assert.ok(
      Math.abs(
        ev.netProfitMonthly -
          (ev.ebitMonthly - ev.monthlyLoanInterestAvg - ev.taxMonthly)
      ) < 0.01,
      `${biz.id} Net Profit identity`
    );

    // 36-month rolling cash & debt reconciliation
    let prevCash = ev.day1CashAfterCapexGst;
    let prevDebt = ev.loanPrincipal;
    for (const row of ev.diligence.diligenceSchedule36m) {
      assert.ok(
        Math.abs(
          row.ebitda - (row.netRevenue - row.cogs - row.marketing - row.opex)
        ) < 0.01,
        `${biz.id} M${row.month} EBITDA mismatch`
      );
      assert.ok(
        Math.abs(row.ebit - (row.ebitda - row.depreciation)) < 0.01,
        `${biz.id} M${row.month} EBIT mismatch`
      );
      assert.ok(
        Math.abs(
          row.netProfit - (row.ebit - row.loanInterest - row.taxPaid)
        ) < 0.01,
        `${biz.id} M${row.month} Net Profit mismatch`
      );
      assert.ok(
        Math.abs(
          row.endingCashBalance - (prevCash + row.freeCashFlowAfterDebt)
        ) < 0.01,
        `${biz.id} M${row.month} cash roll-forward mismatch`
      );
      assert.ok(
        Math.abs(row.endingLoanBalance - (prevDebt - row.loanPrincipal)) < 0.01,
        `${biz.id} M${row.month} debt balance mismatch`
      );
      prevCash = row.endingCashBalance;
      prevDebt = row.endingLoanBalance;
    }
  }
});

test('Local version snapshots persist deep clones and delete cleanly', () => {
  const mem = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() {
      return mem.size;
    },
  };

  const biz = createAiSaasBusiness();
  const ev = evaluateBusinessModel(biz);
  const saved = saveBusinessSnapshot(biz, ev.netRevenueMonthly, ev.netProfitMonthly, 'Before price change');
  assert.equal(saved.length, 1);
  assert.equal(saved[0].label, 'Before price change');

  // Mutating original model must not mutate saved snapshot clone
  biz.name = 'Mutated';
  const loaded = loadSnapshots();
  assert.equal(loaded[0].model.name, 'CopilotDesk AI — Vertical B2B AI SaaS (Sample)');

  const remaining = deleteBusinessSnapshot(saved[0].id);
  assert.equal(remaining.length, 0);
});

test('Full showcase preset exercises all 22 field buckets, 3 employee depts, custom section, loan tranche & scheduled expansions', () => {
  const biz = createFullShowcaseBusiness();
  const ev = evaluateBusinessModel(biz);

  const expectedBuckets = [
    'equity_capital',
    'debt_principal',
    'debt_rate_annual',
    'debt_tenure_months',
    'one_time_capex',
    'managed_asset',
    'revenue_price',
    'revenue_volume',
    'revenue_recurring',
    'revenue_contra_rate',
    'retention_months',
    'cogs_direct',
    'cogs_rate',
    'marketing_ad_spend',
    'marketing_paid_customers',
    'marketing_cac_direct',
    'marketing_commission_rate',
    'opex',
    'depreciation_life_years',
    'depreciation_manual',
    'tax_rate',
    'info_driver',
  ];
  const actualBuckets = new Set(biz.sections.flatMap((s) => s.fields.map((f) => f.bucket)));
  for (const b of expectedBuckets) {
    assert.ok(actualBuckets.has(b as typeof biz.sections[number]['fields'][number]['bucket']), `Missing bucket ${b}`);
  }

  const depts = new Set((biz.employees ?? []).map((e) => e.department));
  assert.deepEqual([...depts].sort(), ['cogs', 'marketing', 'opex']);
  assert.ok(biz.sections.some((s) => s.kind === 'custom'));
  assert.equal(biz.loanTranches?.length, 1);
  assert.equal(biz.scheduledEvents?.length, 2);
  assert.equal(biz.revenueLines?.length, 2);
  assert.equal(ev.assetGrowth.config.enabled, true);
  assert.equal(ev.gstEnabled, true);
  assert.equal(ev.workingCapitalShortfall, 0);
  assert.equal(Math.round(ev.diligence.fundingGap), 0);
});

test('Live store keeps only Sahyadri showcase sample while preserving user models and backup JSON imports cleanly', async () => {
  const fs = await import('node:fs');
  const mem = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() {
      return mem.size;
    },
  };

  // Fresh install seeds only Sahyadri showcase sample
  const fresh = loadStore();
  assert.deepEqual(
    fresh.businesses.map((b) => b.id),
    ['sample_full_showcase']
  );

  // Returning user with old built-in samples + a custom user business keeps user business and prunes old samples
  mem.clear();
  const userBiz = createBusinessFromTemplate({
    name: 'My Custom Studio',
    industry: 'Services',
    description: '',
    preset: 'service',
  });
  mem.set(
    STORAGE_KEY,
    JSON.stringify({
      schemaVersion: '1.0.0',
      activeBusinessId: 'sample_ai_saas',
      businesses: [createAiSaasBusiness(), createCloudKitchenIndiaBusiness(), userBiz],
      lastSavedAt: new Date().toISOString(),
    })
  );
  const migrated = loadStore();
  assert.equal(migrated.businesses.filter((b) => b.isSample).length, 1);
  assert.equal(migrated.businesses.find((b) => b.isSample)?.id, 'sample_full_showcase');
  assert.ok(migrated.businesses.some((b) => b.id === userBiz.id && !b.isSample));
  assert.equal(migrated.activeBusinessId, 'sample_full_showcase');

  // Verify repository backup JSON contains all 12 examples and parses via importer
  const rawBackup = fs.readFileSync('backups/sample-businesses-backup.json', 'utf8');
  const parsed = parseImportedBusinessesJson(rawBackup);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.businesses.length, 12);
});

test('Compatible unit & frequency conversions honor years/months, annual volume/customers, and per-customer ad spend', () => {
  const base = createBusinessFromTemplate({
    name: 'Conversion Base',
    industry: 'Services',
    description: '',
    preset: 'blank',
    taxConfig: { gstEnabled: false, incomeTaxEnabled: false },
  });

  const cap = base.sections.find((s) => s.kind === 'capital')!;
  const rev = base.sections.find((s) => s.kind === 'revenue')!;
  const mkt = base.sections.find((s) => s.kind === 'marketing')!;
  const tax = base.sections.find((s) => s.kind === 'tax_efficiency')!;

  cap.fields.find((f) => f.bucket === 'equity_capital')!.value = 500000;
  cap.fields.find((f) => f.bucket === 'debt_principal')!.value = 600000;
  cap.fields.find((f) => f.bucket === 'debt_rate_annual')!.value = 12;
  cap.fields.find((f) => f.bucket === 'one_time_capex')!.value = 300000;

  const tenureField = cap.fields.find((f) => f.bucket === 'debt_tenure_months')!;
  tenureField.value = 60;
  tenureField.unit = 'months';

  const priceField = rev.fields.find((f) => f.bucket === 'revenue_price')!;
  priceField.value = 1000;
  const volField = rev.fields.find((f) => f.bucket === 'revenue_volume')!;
  volField.value = 100;
  volField.frequency = 'monthly';
  const retField = rev.fields.find((f) => f.bucket === 'retention_months')!;
  retField.value = 24;
  retField.unit = 'months';

  const custField = mkt.fields.find((f) => f.bucket === 'marketing_paid_customers')!;
  custField.value = 10;
  custField.frequency = 'monthly';
  const adField = mkt.fields.find((f) => f.bucket === 'marketing_ad_spend')!;
  adField.value = 200;
  adField.frequency = 'per_customer';

  const depField = tax.fields.find((f) => f.bucket === 'depreciation_life_years')!;
  depField.value = 5;
  depField.unit = 'years';

  const evMonthly = evaluateBusinessModel(base);
  assert.equal(Math.round(evMonthly.adSpendMonthly), 2000); // 10 customers * 200 (not 100 units * 200)

  // Clone and express equivalent values using Years & Annual frequencies
  const converted = JSON.parse(JSON.stringify(base)) as typeof base;
  const cCap = converted.sections.find((s) => s.kind === 'capital')!;
  const cRev = converted.sections.find((s) => s.kind === 'revenue')!;
  const cMkt = converted.sections.find((s) => s.kind === 'marketing')!;
  const cTax = converted.sections.find((s) => s.kind === 'tax_efficiency')!;

  const cTenure = cCap.fields.find((f) => f.bucket === 'debt_tenure_months')!;
  cTenure.value = 5;
  cTenure.unit = 'years';

  const cVol = cRev.fields.find((f) => f.bucket === 'revenue_volume')!;
  cVol.value = 1200;
  cVol.frequency = 'annual';

  const cRet = cRev.fields.find((f) => f.bucket === 'retention_months')!;
  cRet.value = 2;
  cRet.unit = 'years';

  const cCust = cMkt.fields.find((f) => f.bucket === 'marketing_paid_customers')!;
  cCust.value = 120;
  cCust.frequency = 'annual';

  const cDep = cTax.fields.find((f) => f.bucket === 'depreciation_life_years')!;
  cDep.value = 60;
  cDep.unit = 'months';

  const evConverted = evaluateBusinessModel(converted);

  assert.equal(evConverted.loanTenureMonths, 60);
  assert.equal(Math.round(evConverted.monthlyLoanEmi), Math.round(evMonthly.monthlyLoanEmi));
  assert.equal(evConverted.monthlyUnits, 100);
  assert.equal(evConverted.netRevenueMonthly, evMonthly.netRevenueMonthly);
  assert.equal(evConverted.customerLifespanMonths, 24);
  assert.equal(evConverted.paidCustomersAcquiredMonthly, 10);
  assert.equal(Math.round(evConverted.adSpendMonthly), 2000);
  assert.equal(Math.round(evConverted.depreciationMonthly), 5000); // 300k / (60 months = 5 yrs * 12)
  assert.equal(Math.round(evConverted.depreciationMonthly), Math.round(evMonthly.depreciationMonthly));
  assert.equal(Math.round(evConverted.ltv), Math.round(evMonthly.ltv));
});
