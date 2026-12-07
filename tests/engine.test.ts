import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAirbnbHostBusiness,
  createBusinessFromTemplate,
  createCloudKitchenIndiaBusiness,
  createCommercialShopRentalBusiness,
  createInheritedFarmlandLeaseBusiness,
  createMusicStudioBusiness,
  createPgHouseRentalBusiness,
  createSampleBusiness,
  createSoftwareAgencyBusiness,
  createWellnessStudioBusiness,
} from '../src/data/sampleBusinesses';
import { evaluateBusinessModel } from '../src/engine/evaluator';
import { generatePredictionReport } from '../src/engine/predictor';
import { buildCmaExcelWorkbookXml } from '../src/utils/excelExport';

test('Multi-SKU revenue adds P_i * Q_i independently without cross-multiplying', () => {
  const biz = createAirbnbHostBusiness();
  const baseEv = evaluateBusinessModel(biz);

  biz.revenueLines = [
    {
      id: 'sku_villa',
      name: '2BHK Luxury Villa',
      unitPrice: 8000,
      monthlyUnits: 10,
      directCogsPerUnit: 800,
    },
  ];
  const multiEv = evaluateBusinessModel(biz);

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
  const base = createSoftwareAgencyBusiness();
  const evBase = evaluateBusinessModel(base);

  const expanded = createSoftwareAgencyBusiness();
  expanded.diligence = {
    ...(expanded.diligence ?? {}),
    seasonalityProfile: 'retail_festive',
  };
  expanded.scheduledEvents = [
    {
      id: 'evt_hire',
      month: 10,
      title: 'Open 2nd Pod',
      oneTimeCapex: 300000,
      monthlyRevenueBoost: 250000,
      monthlyOpexDelta: 90000,
      monthlyDirectCostDelta: 20000,
    },
  ];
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

test('All 9 built-in sample models evaluate without NaN/Infinity and produce valid health scores', () => {
  const models = [
    createCloudKitchenIndiaBusiness(),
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
    assert.ok(Number.isFinite(ev.netRevenueMonthly), `${m.id} netRevenueMonthly finite`);
    assert.ok(Number.isFinite(ev.netProfitMonthly), `${m.id} netProfitMonthly finite`);
    assert.ok(Number.isFinite(ev.diligence.peakTotalCapitalRequired), `${m.id} peakTotalCapitalRequired finite`);
    assert.ok(Number.isFinite(ev.assetGrowth.yearEndTotalWealthCreated), `${m.id} yearEndTotalWealthCreated finite`);
    assert.ok(rep.healthScore >= 0 && rep.healthScore <= 100, `${m.id} healthScore in 0..100`);
    assert.equal(ev.diligence.diligenceSchedule36m.length, 36, `${m.id} has 36 diligence rows`);
  }
});
