import {
  AssetGrowthConfig,
  AssetGrowthEvaluation,
  AssetGrowthYearPoint,
  BusinessArchetype,
  BusinessModel,
  BusinessTaxConfig,
  CalculationStep,
  DiligenceAssumptions,
  DiligenceMonthRow,
  DiligenceSummary,
  FieldBucket,
  FinancialEvaluation,
  LoanTranche,
  ModelField,
  ModelSection,
  ScaleMonthPoint,
  ScheduledExpansionEvent,
  SeasonalityProfile,
  SectionCalculationResult,
} from '../types/model';
import { safeDiv } from '../utils/format';

function collectFields(sections: ModelSection[]): ModelField[] {
  return sections.flatMap((s) => s.fields);
}

function sumRawBucket(fields: ModelField[], bucket: FieldBucket): number {
  return fields
    .filter((f) => f.bucket === bucket)
    .reduce((acc, f) => acc + (Number.isFinite(f.value) ? f.value : 0), 0);
}

function toMonthsValue(field: ModelField): number {
  const v = Number.isFinite(field.value) ? field.value : 0;
  return field.unit === 'years' ? v * 12 : v;
}

function toYearsValue(field: ModelField): number {
  const v = Number.isFinite(field.value) ? field.value : 0;
  return field.unit === 'months' ? v / 12 : v;
}

function toMonthlyCount(field: ModelField): number {
  const v = Number.isFinite(field.value) ? field.value : 0;
  return field.frequency === 'annual' ? v / 12 : v;
}

/** Avoids summing duplicate rate/tenure fields (e.g. 10% + 10% = 20%); averages non-zero fields instead. */
function scalarBucket(
  fields: ModelField[],
  bucket: FieldBucket,
  normalize: (f: ModelField) => number = (f) => f.value
): { value: number; hasDuplicate: boolean } {
  const matching = fields.filter((f) => f.bucket === bucket && Number.isFinite(f.value));
  const hasDuplicate = matching.length > 1;
  if (matching.length === 0) return { value: 0, hasDuplicate: false };
  const resolved = matching.map((f) => ({ raw: f, val: normalize(f) }));
  const nonZero = resolved.filter((x) => x.val > 0);
  const pool = nonZero.length > 0 ? nonZero : resolved;
  const avg = pool.reduce((a, x) => a + x.val, 0) / pool.length;
  return { value: avg, hasDuplicate };
}

const SEASONALITY_CURVES: Record<SeasonalityProfile, number[]> = {
  flat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  retail_festive: [0.92, 0.88, 0.94, 0.90, 0.88, 0.85, 0.84, 0.92, 1.04, 1.28, 1.32, 1.23],
  hospitality_peak: [1.22, 1.15, 1.02, 0.88, 0.78, 0.72, 0.72, 0.80, 0.95, 1.14, 1.28, 1.34],
  agri_harvest: [0.95, 1.10, 1.35, 1.25, 0.85, 0.75, 0.75, 0.80, 0.95, 1.20, 1.15, 0.90],
};

function seasonalityMultiplierForMonth(profile: SeasonalityProfile | undefined, month1Based: number): number {
  const curve = SEASONALITY_CURVES[profile ?? 'flat'] ?? SEASONALITY_CURVES.flat;
  return curve[(month1Based - 1) % 12] ?? 1;
}

function toOneTime(field: ModelField): number {
  return Number.isFinite(field.value) ? field.value : 0;
}

function toMonthly(
  field: ModelField,
  monthlyUnits: number,
  paidCustomers: number,
  netRevenueMonthly = 0
): number {
  const v = Number.isFinite(field.value) ? field.value : 0;
  switch (field.frequency) {
    case 'monthly':
      return v;
    case 'annual':
      return v / 12;
    case 'per_unit':
      return v * monthlyUnits;
    case 'per_customer':
      return v * paidCustomers;
    case 'rate':
      return (v / 100) * netRevenueMonthly;
    case 'one_time':
    default:
      return 0;
  }
}

function computeLoanEmi(
  principal: number,
  annualRatePct: number,
  tenureMonths: number
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r <= 0) {
    return principal / tenureMonths;
  }
  const factor = Math.pow(1 + r, tenureMonths);
  return (principal * r * factor) / (factor - 1);
}

function inferArchetype(industry: string): BusinessArchetype {
  const s = (industry || '').toLowerCase();
  if (/saas|software\s*product|subscription|app/.test(s)) return 'saas';
  if (/agency|studio|consult|legal|design|service/.test(s)) return 'services';
  if (/airbnb|rental|hotel|pilates|gym|salon|clinic|hospitality|wellness/.test(s))
    return 'hospitality';
  if (/marketplace|platform|aggregator/.test(s)) return 'marketplace';
  if (/kitchen|food|coffee|d2c|retail|ecommerce|e-commerce|bakery|store/.test(s))
    return 'retail_fb';
  return 'general';
}

export function resolveTaxConfig(model: BusinessModel): BusinessTaxConfig {
  const t = model.taxConfig ?? {};
  return {
    gstEnabled: Boolean(t.gstEnabled ?? false),
    gstRatePct: Math.max(0, Math.min(28, t.gstRatePct ?? 18)),
    gstInputCreditPct: Math.max(0, Math.min(100, t.gstInputCreditPct ?? 75)),
    incomeTaxEnabled: t.incomeTaxEnabled !== undefined ? Boolean(t.incomeTaxEnabled) : true,
  };
}

export function resolveAssetGrowthConfig(model: BusinessModel): AssetGrowthConfig {
  const s = (model.industry || '').toLowerCase();
  const isRealEstate = /real\s*estate|property|shop|commercial|pg|hostel|rental|farm|agri|land|airbnb/.test(
    s
  );
  const g = model.assetGrowth ?? {};
  return {
    enabled: g.enabled !== undefined ? Boolean(g.enabled) : isRealEstate,
    annualRentEscalationPct: Math.max(0, Math.min(30, g.annualRentEscalationPct ?? 5)),
    annualPropertyAppreciationPct: Math.max(
      -10,
      Math.min(30, g.annualPropertyAppreciationPct ?? (isRealEstate ? 7 : 0))
    ),
    annualOpexInflationPct: Math.max(0, Math.min(20, g.annualOpexInflationPct ?? 4)),
    horizonYears: Math.max(3, Math.min(20, Math.round(g.horizonYears ?? 10))),
  };
}

export function evaluateAssetGrowth(
  model: BusinessModel,
  p: {
    totalManagedAssets: number;
    totalFunding: number;
    netRevenueAnnual: number;
    ebitdaAnnual: number;
    totalOperatingCostAnnual: number;
    depreciationAnnual: number;
    loanPrincipal: number;
    annualInterestRatePct: number;
    loanTenureMonths: number;
    monthlyLoanEmi: number;
    resolvedTranches: {
      principal: number;
      annualInterestRatePct: number;
      tenureMonths: number;
      emi: number;
    }[];
    taxRatePct: number;
  }
): AssetGrowthEvaluation {
  const config = resolveAssetGrowthConfig(model);
  const initialAssetBase =
    p.totalManagedAssets > 0 ? p.totalManagedAssets : p.totalFunding;
  const grossRentalYieldPct =
    initialAssetBase > 0 ? (p.netRevenueAnnual / initialAssetBase) * 100 : 0;
  const netRentalYieldPct =
    initialAssetBase > 0 ? (p.ebitdaAnnual / initialAssetBase) * 100 : 0;

  const timelineYears: AssetGrowthYearPoint[] = [];
  const trancheState = p.resolvedTranches.map((tr) => ({
    remainingDebt: tr.principal,
    monthlyRate: tr.annualInterestRatePct / 100 / 12,
    tenureMonths: tr.tenureMonths,
    emi: tr.emi,
  }));
  let totalMonthsElapsed = 0;
  let cumulativeFreeCashFlow = 0;

  for (let y = 1; y <= config.horizonYears; y++) {
    const revMult = Math.pow(1 + config.annualRentEscalationPct / 100, y - 1);
    const costMult = Math.pow(1 + config.annualOpexInflationPct / 100, y - 1);

    const annualNetRevenue = p.netRevenueAnnual * revMult;
    const annualOperatingCosts = p.totalOperatingCostAnnual * costMult;
    const annualEbitda = annualNetRevenue - annualOperatingCosts;
    const annualEbit = annualEbitda - p.depreciationAnnual;

    let yearInterest = 0;
    let yearPrincipal = 0;
    for (let m = 1; m <= 12; m++) {
      totalMonthsElapsed++;
      for (const tr of trancheState) {
        if (
          tr.remainingDebt > 0.01 &&
          tr.tenureMonths > 0 &&
          totalMonthsElapsed <= tr.tenureMonths
        ) {
          const mInt = tr.remainingDebt * tr.monthlyRate;
          const mPrin = Math.min(
            tr.remainingDebt,
            Math.max(0, tr.emi - mInt)
          );
          yearInterest += mInt;
          yearPrincipal += mPrin;
          tr.remainingDebt = Math.max(0, tr.remainingDebt - mPrin);
        }
      }
    }
    const remainingDebt = trancheState.reduce((a, t) => a + t.remainingDebt, 0);

    const annualEbt = annualEbit - yearInterest;
    const annualTax = annualEbt > 0 ? annualEbt * (p.taxRatePct / 100) : 0;
    const annualNetProfit = annualEbt - annualTax;
    const annualFreeCashFlow =
      annualNetProfit + p.depreciationAnnual - yearPrincipal;
    cumulativeFreeCashFlow += annualFreeCashFlow;

    const projectedAssetValue =
      initialAssetBase * Math.pow(1 + config.annualPropertyAppreciationPct / 100, y);
    const totalWealthValue =
      cumulativeFreeCashFlow + projectedAssetValue - remainingDebt;

    timelineYears.push({
      year: y,
      annualNetRevenue,
      annualOperatingCosts,
      annualNetProfit,
      annualFreeCashFlow,
      cumulativeFreeCashFlow,
      projectedAssetValue,
      remainingDebt,
      totalWealthValue,
    });
  }

  const y5 = timelineYears[Math.min(4, timelineYears.length - 1)];
  const yEnd = timelineYears[timelineYears.length - 1];
  const initialEquityInAssets = Math.max(
    1,
    initialAssetBase > p.loanPrincipal
      ? initialAssetBase - p.loanPrincipal
      : initialAssetBase
  );
  const finalWealth = yEnd ? yEnd.totalWealthValue : initialEquityInAssets;
  const totalReturnCagrPct =
    initialEquityInAssets > 0 && finalWealth > 0 && config.horizonYears > 0
      ? (Math.pow(finalWealth / initialEquityInAssets, 1 / config.horizonYears) - 1) *
        100
      : 0;

  return {
    config,
    initialAssetBase,
    grossRentalYieldPct,
    netRentalYieldPct,
    year5AnnualRent: y5 ? y5.annualNetRevenue : p.netRevenueAnnual,
    year5AssetValue: y5 ? y5.projectedAssetValue : initialAssetBase,
    yearEndAnnualRent: yEnd ? yEnd.annualNetRevenue : p.netRevenueAnnual,
    yearEndAssetValue: yEnd ? yEnd.projectedAssetValue : initialAssetBase,
    yearEndCumulativeCashFlow: yEnd ? yEnd.cumulativeFreeCashFlow : 0,
    yearEndTotalWealthCreated: yEnd ? yEnd.totalWealthValue : initialAssetBase,
    totalReturnCagrPct,
    timelineYears,
  };
}

export function resolveDiligenceAssumptions(model: BusinessModel): DiligenceAssumptions {
  const archetype = model.diligence?.archetype ?? inferArchetype(model.industry);
  const d = model.diligence ?? {};
  return {
    archetype,
    rampUpMonths: Math.max(0, Math.min(24, d.rampUpMonths ?? 3)),
    startingVolumePct: Math.max(10, Math.min(100, d.startingVolumePct ?? 50)),
    arDays: Math.max(0, Math.min(180, d.arDays ?? (archetype === 'services' ? 30 : 7))),
    inventoryDays: Math.max(
      0,
      Math.min(180, d.inventoryDays ?? (archetype === 'retail_fb' ? 12 : 0))
    ),
    apDays: Math.max(0, Math.min(180, d.apDays ?? 10)),
    maxMonthlyCapacityUnits: Math.max(0, d.maxMonthlyCapacityUnits ?? 0),
    ordersPerCustomerPerMonth: Math.max(
      0.1,
      Math.min(30, d.ordersPerCustomerPerMonth ?? 1)
    ),
    discountRateAnnualPct: Math.max(
      1,
      Math.min(40, d.discountRateAnnualPct ?? 14)
    ),
    seasonalityProfile: d.seasonalityProfile ?? 'flat',
  };
}

function solveMonthlyIrrPctAnnualized(cashFlows: number[]): number | null {
  if (cashFlows.length < 2 || cashFlows[0] >= 0) return null;
  const sum = cashFlows.reduce((a, b) => a + b, 0);
  if (sum <= 0) {
    // Still try negative range down to -8% monthly (~ -63% annual)
  }

  const npvAt = (r: number) =>
    cashFlows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + r, t), 0);

  let lo = -0.15;
  let hi = 0.5;
  const fLo = npvAt(lo);
  const fHi = npvAt(hi);
  if (fLo * fHi > 0) return null;

  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npvAt(mid);
    if (Math.abs(fMid) < 1e-4) {
      return (Math.pow(1 + mid, 12) - 1) * 100;
    }
    if (fLo * fMid <= 0) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  const rMid = (lo + hi) / 2;
  return (Math.pow(1 + rMid, 12) - 1) * 100;
}

export function evaluateBusinessModel(model: BusinessModel): FinancialEvaluation {
  const allFields = collectFields(model.sections);
  const assumptions = resolveDiligenceAssumptions(model);
  const taxCfg = resolveTaxConfig(model);

  // 1. CAPITAL, SETUP & DEBT (Zero double-counting of Working Capital Reserve)
  const equityCapital = allFields
    .filter((f) => f.bucket === 'equity_capital')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const primaryLoanPrincipal = allFields
    .filter((f) => f.bucket === 'debt_principal')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const rateRes = scalarBucket(allFields, 'debt_rate_annual');
  const tenureRes = scalarBucket(allFields, 'debt_tenure_months', toMonthsValue);
  const primaryAnnualRate = Math.max(0, rateRes.value);
  const primaryTenureMonths = Math.max(0, tenureRes.value);

  const extraTranches: LoanTranche[] = (model.loanTranches ?? []).filter(
    (t) => t.principal > 0 && t.tenureMonths > 0
  );
  const resolvedTranches = [
    ...(primaryLoanPrincipal > 0
      ? [
          {
            principal: primaryLoanPrincipal,
            annualInterestRatePct: primaryAnnualRate,
            tenureMonths: primaryTenureMonths,
            emi: computeLoanEmi(primaryLoanPrincipal, primaryAnnualRate, primaryTenureMonths),
          },
        ]
      : []),
    ...extraTranches.map((tr) => ({
      principal: Math.max(0, tr.principal),
      annualInterestRatePct: Math.max(0, tr.annualInterestRatePct),
      tenureMonths: Math.max(1, tr.tenureMonths),
      emi: computeLoanEmi(
        Math.max(0, tr.principal),
        Math.max(0, tr.annualInterestRatePct),
        Math.max(1, tr.tenureMonths)
      ),
    })),
  ];

  const loanPrincipal = resolvedTranches.reduce((a, t) => a + t.principal, 0);
  const annualInterestRatePct =
    loanPrincipal > 0
      ? resolvedTranches.reduce((a, t) => a + t.principal * t.annualInterestRatePct, 0) /
        loanPrincipal
      : primaryAnnualRate;
  const loanTenureMonths =
    resolvedTranches.length > 0
      ? Math.max(...resolvedTranches.map((t) => t.tenureMonths))
      : primaryTenureMonths;

  const oneTimeSetupCost = allFields
    .filter((f) => f.bucket === 'one_time_capex')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const workingCapitalReserve = allFields
    .filter((f) => f.bucket === 'managed_asset')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const totalFunding = equityCapital + loanPrincipal;
  // Day-1 liquid cash remaining after CapEx (earmarked working capital stays inside this pool, not added on top!)
  const initialCashSurplus = totalFunding - oneTimeSetupCost;
  const unallocatedCashBuffer = initialCashSurplus - workingCapitalReserve;
  const workingCapitalShortfall = Math.max(
    0,
    workingCapitalReserve - Math.max(0, initialCashSurplus)
  );
  const totalManagedAssets = Math.max(0, oneTimeSetupCost + workingCapitalReserve);

  const monthlyLoanEmi = resolvedTranches.reduce((a, t) => a + t.emi, 0);
  const totalLoanPayments = resolvedTranches.reduce(
    (a, t) => a + (t.tenureMonths > 0 ? t.emi * t.tenureMonths : 0),
    0
  );
  const totalLoanInterest = Math.max(0, totalLoanPayments - loanPrincipal);
  const monthlyLoanInterestAvg = resolvedTranches.reduce((a, t) => {
    const tInt = Math.max(0, t.emi * t.tenureMonths - t.principal);
    return a + (t.tenureMonths > 0 ? tInt / t.tenureMonths : 0);
  }, 0);
  const monthlyLoanPrincipalAvg = resolvedTranches.reduce(
    (a, t) => a + (t.tenureMonths > 0 ? t.principal / t.tenureMonths : 0),
    0
  );

  // Month 1 exact reducing-balance split across all active tranches
  const month1LoanInterest = resolvedTranches.reduce((a, t) => {
    const r = t.annualInterestRatePct / 100 / 12;
    return a + (t.principal > 0 && t.tenureMonths > 0 ? t.principal * r : 0);
  }, 0);
  const month1LoanPrincipal = resolvedTranches.reduce((a, t) => {
    const r = t.annualInterestRatePct / 100 / 12;
    const m1Int = t.principal > 0 && t.tenureMonths > 0 ? t.principal * r : 0;
    const m1Prin =
      t.principal > 0 && t.tenureMonths > 0
        ? Math.min(t.principal, Math.max(0, t.emi - m1Int))
        : 0;
    return a + m1Prin;
  }, 0);

  // 2. REVENUE & MULTI-SKU UNIT VOLUME (Fixes (P1+P2)*(Q1+Q2) bug!)
  const priceFields = allFields.filter((f) => f.bucket === 'revenue_price');
  const volumeFields = allFields.filter((f) => f.bucket === 'revenue_volume');
  const multipleRevenuePriceWarning =
    priceFields.length > 1 || volumeFields.length > 1;

  let coreMonthlyUnits = 0;
  let coreProductRevenueMonthly = 0;
  let ticketPrice = 0;

  if (priceFields.length > 1 && priceFields.length === volumeFields.length) {
    // Pair fields index-by-index instead of cross-multiplying sums
    for (let i = 0; i < priceFields.length; i++) {
      const p = Math.max(0, Number.isFinite(priceFields[i].value) ? priceFields[i].value : 0);
      const q = Math.max(0, toMonthlyCount(volumeFields[i]));
      coreProductRevenueMonthly += p * q;
      coreMonthlyUnits += q;
    }
    ticketPrice = safeDiv(coreProductRevenueMonthly, coreMonthlyUnits, 0);
  } else {
    ticketPrice = Math.max(
      0,
      priceFields.length > 1
        ? priceFields.reduce((a, f) => a + (Number.isFinite(f.value) ? f.value : 0), 0) /
            priceFields.length
        : sumRawBucket(allFields, 'revenue_price')
    );
    coreMonthlyUnits = Math.max(
      0,
      volumeFields.reduce((a, f) => a + toMonthlyCount(f), 0)
    );
    coreProductRevenueMonthly = ticketPrice * coreMonthlyUnits;
  }

  // Dedicated Multi-SKU additional revenue lines
  const revenueLines = model.revenueLines ?? [];
  const multiSkuUnitsMonthly = revenueLines.reduce(
    (acc, line) => acc + Math.max(0, Number.isFinite(line.monthlyUnits) ? line.monthlyUnits : 0),
    0
  );
  const multiSkuRevenueMonthly = revenueLines.reduce(
    (acc, line) =>
      acc +
      Math.max(0, Number.isFinite(line.unitPrice) ? line.unitPrice : 0) *
        Math.max(0, Number.isFinite(line.monthlyUnits) ? line.monthlyUnits : 0),
    0
  );
  const multiSkuCogsMonthly = revenueLines.reduce(
    (acc, line) =>
      acc +
      Math.max(0, Number.isFinite(line.directCogsPerUnit) ? line.directCogsPerUnit : 0) *
        Math.max(0, Number.isFinite(line.monthlyUnits) ? line.monthlyUnits : 0),
    0
  );

  const monthlyUnits = coreMonthlyUnits + multiSkuUnitsMonthly;
  ticketPrice =
    monthlyUnits > 0
      ? safeDiv(coreProductRevenueMonthly + multiSkuRevenueMonthly, monthlyUnits, ticketPrice)
      : ticketPrice;

  const grossProductRevenueMonthly =
    coreProductRevenueMonthly + multiSkuRevenueMonthly;

  const customerLifespanMonths = Math.max(
    1,
    allFields
      .filter((f) => f.bucket === 'retention_months')
      .reduce((acc, f) => acc + toMonthsValue(f), 0) || 1
  );

  const additionalRecurringRevenueMonthly = allFields
    .filter((f) => f.bucket === 'revenue_recurring')
    .reduce(
      (acc, f) =>
        acc + toMonthly(f, monthlyUnits, monthlyUnits, grossProductRevenueMonthly),
      0
    );

  const totalGrossRevenueMonthly =
    grossProductRevenueMonthly + additionalRecurringRevenueMonthly;

  const discountRefundRatePct = Math.min(
    100,
    Math.max(0, sumRawBucket(allFields, 'revenue_contra_rate'))
  );
  const discountRefundAmountMonthly =
    totalGrossRevenueMonthly * (discountRefundRatePct / 100);
  const netRevenueMonthly = Math.max(
    0,
    totalGrossRevenueMonthly - discountRefundAmountMonthly
  );
  const netRevenueAnnual = netRevenueMonthly * 12;

  const netProductRevenueMonthly =
    grossProductRevenueMonthly * (1 - discountRefundRatePct / 100);
  const netRecurringRevenueMonthly =
    additionalRecurringRevenueMonthly * (1 - discountRefundRatePct / 100);

  const effectiveAov = safeDiv(netRevenueMonthly, monthlyUnits, ticketPrice);
  const netProductPricePerUnit = safeDiv(
    netProductRevenueMonthly,
    monthlyUnits,
    ticketPrice * (1 - discountRefundRatePct / 100)
  );

  const capacityUtilizationPct =
    assumptions.maxMonthlyCapacityUnits > 0
      ? (monthlyUnits / assumptions.maxMonthlyCapacityUnits) * 100
      : null;

  // 3. EMPLOYEE PAYROLL ROSTER (split by department: COGS, Marketing, OpEx)
  const employees = model.employees ?? [];
  const roleMonthlyCost = (emp: (typeof employees)[number]) =>
    Math.max(0, emp.count) *
    Math.max(0, emp.monthlySalaryPerEmployee) *
    (1 + Math.max(0, emp.benefitsAndTaxPct) / 100);

  const totalHeadcount = employees.reduce(
    (acc, emp) => acc + Math.max(0, emp.count),
    0
  );
  const payrollCogsMonthly = employees
    .filter((emp) => emp.department === 'cogs')
    .reduce((acc, emp) => acc + roleMonthlyCost(emp), 0);
  const payrollMarketingMonthly = employees
    .filter((emp) => emp.department === 'marketing')
    .reduce((acc, emp) => acc + roleMonthlyCost(emp), 0);
  const payrollOpexMonthly = employees
    .filter((emp) => emp.department === 'opex')
    .reduce((acc, emp) => acc + roleMonthlyCost(emp), 0);
  const totalPayrollMonthly =
    payrollCogsMonthly + payrollMarketingMonthly + payrollOpexMonthly;
  const totalPayrollAnnual = totalPayrollMonthly * 12;
  const payrollPctOfRevenue =
    safeDiv(totalPayrollMonthly, netRevenueMonthly, 0) * 100;
  const revenuePerEmployeeMonthly =
    totalHeadcount > 0 ? safeDiv(netRevenueMonthly, totalHeadcount, 0) : 0;

  // 4. COGS, VARIABLE CONTRIBUTION & GROSS MARGIN
  // Only apply primary per-unit COGS to primary units + extra SKUs that do NOT define their own directCogsPerUnit
  const multiSkuUnitsWithoutOwnCogs = revenueLines
    .filter((line) => !(Number.isFinite(line.directCogsPerUnit) && line.directCogsPerUnit > 0))
    .reduce(
      (acc, line) =>
        acc + Math.max(0, Number.isFinite(line.monthlyUnits) ? line.monthlyUnits : 0),
      0
    );
  const cogsDirectUnitBase = coreMonthlyUnits + multiSkuUnitsWithoutOwnCogs;

  const directCogsFieldsMonthly = allFields
    .filter((f) => f.bucket === 'cogs_direct')
    .reduce(
      (acc, f) =>
        acc + toMonthly(f, cogsDirectUnitBase, cogsDirectUnitBase, netRevenueMonthly),
      0
    );
  const directCogsMonthly = directCogsFieldsMonthly + multiSkuCogsMonthly;

  const cogsRatePct = Math.max(0, sumRawBucket(allFields, 'cogs_rate'));
  const variableFeeCogsMonthly = netRevenueMonthly * (cogsRatePct / 100);

  // Separate truly variable COGS from semi-fixed delivery payroll
  const variableCogsMonthly = directCogsMonthly + variableFeeCogsMonthly;
  const totalCogsMonthly = variableCogsMonthly + payrollCogsMonthly;
  const totalCogsAnnual = totalCogsMonthly * 12;
  const variableCostPerUnit = safeDiv(variableCogsMonthly, monthlyUnits, 0);
  const cogsPerUnit = safeDiv(totalCogsMonthly, monthlyUnits, 0);

  const grossProfitMonthly = netRevenueMonthly - totalCogsMonthly;
  const grossProfitAnnual = grossProfitMonthly * 12;
  const grossMarginPct = safeDiv(grossProfitMonthly, netRevenueMonthly, 0) * 100;

  // 5. MARKETING, ADS, CUSTOMERS & FIXED LTV
  const paidCustomersRaw = Math.max(
    0,
    allFields
      .filter((f) => f.bucket === 'marketing_paid_customers')
      .reduce((acc, f) => acc + toMonthlyCount(f), 0)
  );
  const adPerCustomerBase =
    paidCustomersRaw > 0
      ? paidCustomersRaw
      : monthlyUnits / assumptions.ordersPerCustomerPerMonth;

  const adSpendMonthlyRaw = allFields
    .filter((f) => f.bucket === 'marketing_ad_spend')
    .reduce(
      (acc, f) =>
        acc + toMonthly(f, monthlyUnits, adPerCustomerBase, netRevenueMonthly),
      0
    );

  const directCacInput = Math.max(
    0,
    sumRawBucket(allFields, 'marketing_cac_direct')
  );

  let adSpendMonthly = adSpendMonthlyRaw;
  let paidCustomersAcquiredMonthly = paidCustomersRaw;

  if (paidCustomersAcquiredMonthly === 0 && directCacInput > 0 && adSpendMonthly > 0) {
    paidCustomersAcquiredMonthly = adSpendMonthly / directCacInput;
  } else if (adSpendMonthly === 0 && directCacInput > 0 && paidCustomersAcquiredMonthly > 0) {
    adSpendMonthly = directCacInput * paidCustomersAcquiredMonthly;
  } else if (adSpendMonthly === 0 && directCacInput > 0 && paidCustomersAcquiredMonthly === 0) {
    paidCustomersAcquiredMonthly =
      monthlyUnits / assumptions.ordersPerCustomerPerMonth;
    adSpendMonthly = directCacInput * paidCustomersAcquiredMonthly;
  }

  const salesCommissionRatePct = Math.max(
    0,
    sumRawBucket(allFields, 'marketing_commission_rate')
  );
  const salesCommissionMonthly =
    netRevenueMonthly * (salesCommissionRatePct / 100);

  const otherMarketingMonthly = 0;
  const totalMarketingMonthly =
    adSpendMonthly + salesCommissionMonthly + payrollMarketingMonthly;

  const uniqueActiveCustomersMonthly =
    monthlyUnits > 0
      ? monthlyUnits / assumptions.ordersPerCustomerPerMonth
      : paidCustomersAcquiredMonthly;

  const customerBaseForBlended =
    paidCustomersAcquiredMonthly > 0
      ? paidCustomersAcquiredMonthly
      : uniqueActiveCustomersMonthly;

  const paidCac =
    paidCustomersAcquiredMonthly > 0
      ? safeDiv(adSpendMonthly, paidCustomersAcquiredMonthly, 0)
      : directCacInput;

  const blendedCac =
    customerBaseForBlended > 0
      ? safeDiv(totalMarketingMonthly, customerBaseForBlended, 0)
      : directCacInput;

  const roas = adSpendMonthly > 0 ? safeDiv(netRevenueMonthly, adSpendMonthly, 0) : 0;

  // Textbook variable contribution margin per unit (excluding fixed delivery payroll!)
  const variableProductFeeAndCommPct = (cogsRatePct + salesCommissionRatePct) / 100;
  const directVariableUnitCost = safeDiv(directCogsMonthly, monthlyUnits, 0);
  const contributionMarginPerUnit =
    monthlyUnits > 0
      ? netProductPricePerUnit * (1 - variableProductFeeAndCommPct) -
        directVariableUnitCost
      : 0;
  const contributionMarginPct =
    netProductPricePerUnit > 0
      ? safeDiv(contributionMarginPerUnit, netProductPricePerUnit, 0) * 100
      : 0;

  // Customer LTV properly uses net contribution after COGS & sales commissions × orders/customer/mo × lifespan
  const netContributionAfterDeliveryAndCommMonthly =
    grossProfitMonthly - salesCommissionMonthly;
  const monthlyGrossProfitPerActiveCustomer =
    uniqueActiveCustomersMonthly > 0
      ? netContributionAfterDeliveryAndCommMonthly / uniqueActiveCustomersMonthly
      : 0;
  const ltv = Math.max(
    0,
    monthlyGrossProfitPerActiveCustomer * customerLifespanMonths
  );
  const ltvToCacRatio = blendedCac > 0 ? safeDiv(ltv, blendedCac, 0) : 0;
  const cacPaybackMonths =
    monthlyGrossProfitPerActiveCustomer > 0 && blendedCac > 0
      ? blendedCac / monthlyGrossProfitPerActiveCustomer
      : 0;

  // 6. OPERATING EXPENSES (OPEX)
  const opexFieldsMonthly = allFields
    .filter((f) => f.bucket === 'opex')
    .reduce(
      (acc, f) =>
        acc + toMonthly(f, monthlyUnits, customerBaseForBlended, netRevenueMonthly),
      0
    );
  const totalOpexMonthly = opexFieldsMonthly + payrollOpexMonthly;
  const totalOpexAnnual = totalOpexMonthly * 12;
  const opexPctOfRevenue = safeDiv(totalOpexMonthly, netRevenueMonthly, 0) * 100;

  // 7. EBITDA, DEPRECIATION, EBIT, INTEREST, TAX, NET PROFIT & ROAM
  const ebitdaMonthly =
    grossProfitMonthly - totalMarketingMonthly - totalOpexMonthly;
  const ebitdaAnnual = ebitdaMonthly * 12;
  const ebitdaMarginPct = safeDiv(ebitdaMonthly, netRevenueMonthly, 0) * 100;

  const depLifeRes = scalarBucket(allFields, 'depreciation_life_years', toYearsValue);
  const depLifeYears = depLifeRes.value;
  const depManualMonthly = allFields
    .filter((f) => f.bucket === 'depreciation_manual')
    .reduce(
      (acc, f) =>
        acc + toMonthly(f, monthlyUnits, customerBaseForBlended, netRevenueMonthly),
      0
    );
  const autoDepMonthly =
    depLifeYears > 0 ? oneTimeSetupCost / (depLifeYears * 12) : 0;
  const depreciationMonthly = autoDepMonthly + depManualMonthly;
  const depreciationAnnual = depreciationMonthly * 12;

  const ebitMonthly = ebitdaMonthly - depreciationMonthly;
  const ebitAnnual = ebitMonthly * 12;
  const ebitMarginPct = safeDiv(ebitMonthly, netRevenueMonthly, 0) * 100;

  const ebtMonthly = ebitMonthly - monthlyLoanInterestAvg;
  const taxRes = scalarBucket(allFields, 'tax_rate');
  const configuredTaxRatePct = Math.min(100, Math.max(0, taxRes.value));
  const duplicateRateFieldWarning =
    rateRes.hasDuplicate || tenureRes.hasDuplicate || depLifeRes.hasDuplicate || taxRes.hasDuplicate;
  const taxRatePct = taxCfg.incomeTaxEnabled ? configuredTaxRatePct : 0;
  const taxMonthly = ebtMonthly > 0 ? ebtMonthly * (taxRatePct / 100) : 0;
  const taxAnnual = taxMonthly * 12;

  // GST compliance & Input Tax Credit (ITC) pass-through cash flows (excluding 0%-GST Property/Exempt Tax & Payroll)
  const gstEnabled = taxCfg.gstEnabled;
  const gstRatePct = gstEnabled ? taxCfg.gstRatePct : 0;
  const gstInputCreditPct = gstEnabled ? taxCfg.gstInputCreditPct : 0;

  const capexGstPaidDay0 = gstEnabled
    ? oneTimeSetupCost * (gstRatePct / 100) * (gstInputCreditPct / 100)
    : 0;
  const day1CashAfterCapexGst = initialCashSurplus - capexGstPaidDay0;

  const outputGstMonthly = gstEnabled ? netRevenueMonthly * (gstRatePct / 100) : 0;
  const grossCustomerBilledInclGstMonthly = netRevenueMonthly + outputGstMonthly;

  const nonGstOpexMonthly = allFields
    .filter(
      (f) =>
        f.bucket === 'opex' &&
        (f.metadata.categoryTag === 'Property Tax' || f.metadata.categoryTag === 'Exempt Tax')
    )
    .reduce(
      (acc, f) =>
        acc + toMonthly(f, monthlyUnits, customerBaseForBlended, netRevenueMonthly),
      0
    );
  const gstEligibleExpensesMonthly =
    directCogsMonthly +
    variableFeeCogsMonthly +
    adSpendMonthly +
    Math.max(0, totalOpexMonthly - payrollOpexMonthly - nonGstOpexMonthly);
  const inputGstCreditMonthly = gstEnabled
    ? gstEligibleExpensesMonthly * (gstRatePct / 100) * (gstInputCreditPct / 100)
    : 0;
  const netGstPayableMonthly = gstEnabled
    ? Math.max(0, outputGstMonthly - inputGstCreditMonthly)
    : 0;

  const netProfitMonthly = ebtMonthly - taxMonthly;
  const netProfitAnnual = netProfitMonthly * 12;
  const netProfitMarginPct = safeDiv(netProfitMonthly, netRevenueMonthly, 0) * 100;

  // 8. CASH FLOW, OPERATING BREAK-EVEN vs CASH BREAK-EVEN & MARGIN OF SAFETY
  const operatingCashFlowMonthly = netProfitMonthly + depreciationMonthly;
  const freeCashFlowAfterDebtMonthly =
    operatingCashFlowMonthly - monthlyLoanPrincipalAvg;

  const burnRateMonthly =
    freeCashFlowAfterDebtMonthly < 0 ? Math.abs(freeCashFlowAfterDebtMonthly) : 0;
  // Use day1CashAfterCapexGst (net of Day-0 CapEx GST outflow if GST+ITC applies)
  const runwayMonths =
    burnRateMonthly > 0
      ? Math.max(0, day1CashAfterCapexGst / burnRateMonthly)
      : null;

  // Recurring net contribution reduces fixed overhead before counting unit sales needed
  const recurringNetContribution =
    netRecurringRevenueMonthly * (1 - variableProductFeeAndCommPct);

  // Accounting Operating Break-Even (EBIT = 0, excludes principal repayment, includes D&A + interest)
  const operatingFixedBurden = Math.max(
    0,
    totalOpexMonthly +
      adSpendMonthly +
      payrollMarketingMonthly +
      payrollCogsMonthly +
      depreciationMonthly +
      monthlyLoanInterestAvg -
      recurringNetContribution
  );
  const breakEvenUnitsMonthly =
    contributionMarginPerUnit > 0
      ? operatingFixedBurden / contributionMarginPerUnit
      : null;
  const breakEvenRevenueMonthly =
    breakEvenUnitsMonthly !== null
      ? breakEvenUnitsMonthly * netProductPricePerUnit + netRecurringRevenueMonthly
      : null;

  // Cash Break-Even (Operating Cash Flow = Loan EMI -> FCF = 0)
  const cashFixedBurden = Math.max(
    0,
    totalOpexMonthly +
      adSpendMonthly +
      payrollMarketingMonthly +
      payrollCogsMonthly +
      monthlyLoanEmi -
      recurringNetContribution
  );
  const cashBreakEvenUnitsMonthly =
    contributionMarginPerUnit > 0
      ? cashFixedBurden / contributionMarginPerUnit
      : null;
  const cashBreakEvenRevenueMonthly =
    cashBreakEvenUnitsMonthly !== null
      ? cashBreakEvenUnitsMonthly * netProductPricePerUnit + netRecurringRevenueMonthly
      : null;

  const marginOfSafetyPct =
    breakEvenUnitsMonthly !== null && monthlyUnits > 0
      ? ((monthlyUnits - breakEvenUnitsMonthly) / monthlyUnits) * 100
      : null;

  const paybackPeriodOnInvestmentMonths =
    equityCapital > 0 && freeCashFlowAfterDebtMonthly > 0
      ? equityCapital / freeCashFlowAfterDebtMonthly
      : null;

  const effectiveManagedAssets =
    totalManagedAssets > 0 ? totalManagedAssets : totalFunding;

  const assetTurnoverAnnual =
    effectiveManagedAssets > 0
      ? safeDiv(netRevenueAnnual, effectiveManagedAssets, 0)
      : 0;
  const roamPct =
    effectiveManagedAssets > 0
      ? (netProfitAnnual / effectiveManagedAssets) * 100
      : 0;

  const roiAnnualPct =
    equityCapital > 0 ? (netProfitAnnual / equityCapital) * 100 : 0;
  const roicAnnualPct =
    totalFunding > 0
      ? ((ebitAnnual * (1 - taxRatePct / 100)) / totalFunding) * 100
      : 0;

  // 9. BANK-LOAN & INVESTOR DILIGENCE (36M Ramp + Seasonality + Scheduled Expansions + Working Capital CCC + Multi-Tranche Debt + GST ITC)
  const diligence = evaluateDiligence36m({
    assumptions,
    equityCapital,
    loanPrincipal,
    totalFunding,
    oneTimeSetupCost,
    initialCashSurplus,
    day1CashAfterCapexGst,
    capexGstPaidDay0,
    gstEnabled,
    gstRatePct,
    gstInputCreditPct,
    resolvedTranches,
    scheduledEvents: model.scheduledEvents ?? [],
    depLifeYears,
    annualInterestRatePct,
    loanTenureMonths,
    monthlyLoanEmi,
    month1LoanInterest,
    month1LoanPrincipal,
    monthlyUnits,
    netProductPricePerUnit,
    netRecurringRevenueMonthly,
    directCogsMonthly,
    cogsRatePct,
    salesCommissionRatePct,
    payrollCogsMonthly,
    adSpendMonthly,
    payrollMarketingMonthly,
    totalOpexMonthly,
    payrollOpexMonthly,
    depreciationMonthly,
    taxRatePct,
    ebitdaMonthly,
    ebitMonthly,
    netProfitMonthly,
    monthlyLoanInterestAvg,
  });

  // BUILD PER-SECTION CALCULATIONS
  const sectionResults: Record<string, SectionCalculationResult> = {};
  for (const section of model.sections) {
    sectionResults[section.id] = buildSectionCalculations(section, {
      equityCapital,
      loanPrincipal,
      totalFunding,
      trancheCount: resolvedTranches.length,
      duplicateRateFieldWarning,
      scheduledEventsCount: (model.scheduledEvents ?? []).length,
      oneTimeSetupCost,
      workingCapitalReserve,
      unallocatedCashBuffer,
      workingCapitalShortfall,
      totalManagedAssets: effectiveManagedAssets,
      initialCashSurplus,
      day1CashAfterCapexGst,
      capexGstPaidDay0,
      gstEnabled,
      gstRatePct,
      gstInputCreditPct,
      outputGstMonthly,
      inputGstCreditMonthly,
      netGstPayableMonthly,
      grossCustomerBilledInclGstMonthly,
      incomeTaxEnabled: taxCfg.incomeTaxEnabled,
      configuredTaxRatePct,
      annualInterestRatePct,
      loanTenureMonths,
      monthlyLoanEmi,
      monthlyLoanInterestAvg,
      monthlyLoanPrincipalAvg,
      month1LoanInterest,
      month1LoanPrincipal,
      totalLoanInterest,
      ticketPrice,
      monthlyUnits,
      multiSkuRevenueMonthly,
      multiSkuUnitsMonthly,
      grossProductRevenueMonthly,
      additionalRecurringRevenueMonthly,
      totalGrossRevenueMonthly,
      discountRefundRatePct,
      discountRefundAmountMonthly,
      netRevenueMonthly,
      netRevenueAnnual,
      effectiveAov,
      customerLifespanMonths,
      ordersPerCustomerPerMonth: assumptions.ordersPerCustomerPerMonth,
      uniqueActiveCustomersMonthly,
      maxMonthlyCapacityUnits: assumptions.maxMonthlyCapacityUnits,
      capacityUtilizationPct,
      multipleRevenuePriceWarning,
      directCogsMonthly,
      variableFeeCogsMonthly,
      variableCogsMonthly,
      totalCogsMonthly,
      cogsPerUnit,
      variableCostPerUnit,
      grossProfitMonthly,
      grossMarginPct,
      contributionMarginPerUnit,
      contributionMarginPct,
      adSpendMonthly,
      salesCommissionMonthly,
      totalMarketingMonthly,
      paidCustomersAcquiredMonthly,
      paidCac,
      blendedCac,
      roas,
      ltv,
      ltvToCacRatio,
      cacPaybackMonths,
      totalOpexMonthly,
      totalOpexAnnual,
      opexPctOfRevenue,
      totalHeadcount,
      totalPayrollMonthly,
      payrollOpexMonthly,
      payrollCogsMonthly,
      payrollMarketingMonthly,
      revenuePerEmployeeMonthly,
      breakEvenUnitsMonthly,
      breakEvenRevenueMonthly,
      cashBreakEvenUnitsMonthly,
      cashBreakEvenRevenueMonthly,
      marginOfSafetyPct,
      ebitdaMonthly,
      ebitdaMarginPct,
      depreciationMonthly,
      ebitMonthly,
      ebitMarginPct,
      ebtMonthly,
      taxRatePct,
      taxMonthly,
      netProfitMonthly,
      netProfitAnnual,
      netProfitMarginPct,
      operatingCashFlowMonthly,
      freeCashFlowAfterDebtMonthly,
      assetTurnoverAnnual,
      roamPct,
      roiAnnualPct,
      roicAnnualPct,
      paybackPeriodOnInvestmentMonths,
      dscr: diligence.dscr,
      fundingGap: diligence.fundingGap,
      cashConversionCycleDays: diligence.cashConversionCycleDays,
      currencySymbol: model.currency.symbol,
    });
  }

  // FULL P&L WATERFALL STEPS
  const sym = model.currency.symbol;
  const pnlWaterfall: CalculationStep[] = [
    {
      id: 'wf_gross_rev',
      label: 'Gross Revenue (Monthly)',
      keyword: 'Gross Revenue',
      formula: 'Product/Offer Sales + Recurring Revenue',
      expression: `${sym}${grossProductRevenueMonthly.toFixed(0)} + ${sym}${additionalRecurringRevenueMonthly.toFixed(0)}`,
      result: totalGrossRevenueMonthly,
      unit: 'currency',
      highlight: 'neutral',
      explanation: 'Top-line monthly billing before promotional discounts or customer refunds.',
    },
    {
      id: 'wf_discounts',
      label: 'Less: Discounts & Refunds',
      keyword: 'Net Revenue',
      formula: 'Gross Revenue × Refund/Discount Rate %',
      expression: `${sym}${totalGrossRevenueMonthly.toFixed(0)} × ${discountRefundRatePct.toFixed(1)}%`,
      result: -discountRefundAmountMonthly,
      unit: 'currency',
      highlight: discountRefundAmountMonthly > 0 ? 'negative' : 'neutral',
      explanation: 'Revenue leakage from refunds, returns, or promotional discounting.',
    },
    {
      id: 'wf_net_rev',
      label: 'Net Revenue (Monthly)',
      keyword: 'Net Revenue',
      formula: 'Gross Revenue − Discounts & Refunds',
      expression: `${sym}${totalGrossRevenueMonthly.toFixed(0)} − ${sym}${discountRefundAmountMonthly.toFixed(0)}`,
      result: netRevenueMonthly,
      unit: 'currency',
      highlight: 'accent',
      explanation: 'Actual top-line revenue retained by the business.',
    },
    {
      id: 'wf_var_cogs',
      label: 'Less: Variable Direct COGS & Fees',
      keyword: 'COGS',
      formula: 'Direct Materials/Fulfillment + Payment/Platform Fees',
      expression: `${sym}${directCogsMonthly.toFixed(0)} + ${sym}${variableFeeCogsMonthly.toFixed(0)}`,
      result: -variableCogsMonthly,
      unit: 'currency',
      highlight: 'negative',
      explanation: 'Strictly variable fulfillment costs that scale directly with orders.',
    },
    {
      id: 'wf_deliv_payroll',
      label: 'Less: Direct Delivery Payroll (COGS Dept)',
      keyword: 'COGS',
      formula: 'Kitchen / Engineering / Caretaker / Delivery Staff Payroll',
      expression: `${sym}${payrollCogsMonthly.toFixed(0)}/mo fixed delivery team`,
      result: -payrollCogsMonthly,
      unit: 'currency',
      highlight: payrollCogsMonthly > 0 ? 'negative' : 'neutral',
      explanation: 'Full-time delivery/service team inside COGS (fixed during slow ramp months).',
    },
    {
      id: 'wf_gross_profit',
      label: 'Gross Profit',
      keyword: 'Gross Margin',
      formula: 'Net Revenue − Variable COGS − Delivery Payroll',
      expression: `${sym}${netRevenueMonthly.toFixed(0)} − ${sym}${totalCogsMonthly.toFixed(0)} (${grossMarginPct.toFixed(1)}%)`,
      result: grossProfitMonthly,
      unit: 'currency',
      highlight: grossProfitMonthly >= 0 ? 'positive' : 'negative',
      explanation: `Gross Margin is ${grossMarginPct.toFixed(1)}% (Variable Contribution Margin is ${contributionMarginPct.toFixed(1)}%).`,
    },
    {
      id: 'wf_marketing',
      label: 'Less: Marketing, Ads, Sales Commission & Growth Team',
      keyword: 'CAC',
      formula: 'Ad Spend + Sales Commissions + Sales/Marketing Payroll',
      expression: `${sym}${adSpendMonthly.toFixed(0)} + ${sym}${salesCommissionMonthly.toFixed(0)} + ${sym}${payrollMarketingMonthly.toFixed(0)}`,
      result: -totalMarketingMonthly,
      unit: 'currency',
      highlight: 'negative',
      explanation: 'Customer acquisition, commissions, and growth staff spend.',
    },
    {
      id: 'wf_opex',
      label: 'Less: Operating Expenses (OpEx)',
      keyword: 'OpEx',
      formula: 'OpEx Employee Payroll + Rent, SaaS, Admin & Custom Overheads',
      expression: `${sym}${payrollOpexMonthly.toFixed(0)} payroll + ${sym}${opexFieldsMonthly.toFixed(0)} overhead`,
      result: -totalOpexMonthly,
      unit: 'currency',
      highlight: 'negative',
      explanation: 'Ongoing payroll and fixed overhead needed to keep the business running.',
    },
    {
      id: 'wf_ebitda',
      label: 'EBITDA (Operating Cash Earnings)',
      keyword: 'EBITDA',
      formula: 'Gross Profit − Marketing & Ads − OpEx',
      expression: `${sym}${grossProfitMonthly.toFixed(0)} − ${sym}${totalMarketingMonthly.toFixed(0)} − ${sym}${totalOpexMonthly.toFixed(0)}`,
      result: ebitdaMonthly,
      unit: 'currency',
      highlight: ebitdaMonthly >= 0 ? 'positive' : 'negative',
      explanation: `EBITDA Margin is ${ebitdaMarginPct.toFixed(1)}%. Core operational earning power before D&A, interest, and taxes.`,
    },
    {
      id: 'wf_da',
      label: 'Less: Depreciation & Amortization (D&A)',
      keyword: 'EBIT',
      formula: 'One-Time CapEx ÷ Useful Life Months + Manual D&A',
      expression: `${sym}${autoDepMonthly.toFixed(0)} + ${sym}${depManualMonthly.toFixed(0)}`,
      result: -depreciationMonthly,
      unit: 'currency',
      highlight: 'neutral',
      explanation: 'Non-cash accounting allocation of setup/equipment cost over its useful life.',
    },
    {
      id: 'wf_ebit',
      label: 'EBIT (Operating Profit)',
      keyword: 'EBIT',
      formula: 'EBITDA − Depreciation & Amortization',
      expression: `${sym}${ebitdaMonthly.toFixed(0)} − ${sym}${depreciationMonthly.toFixed(0)}`,
      result: ebitMonthly,
      unit: 'currency',
      highlight: ebitMonthly >= 0 ? 'positive' : 'negative',
      explanation: `EBIT Margin is ${ebitMarginPct.toFixed(1)}%.`,
    },
    {
      id: 'wf_interest',
      label: 'Less: Loan Interest Expense (Avg / Mo)',
      keyword: 'EMI / Debt Service',
      formula: 'Total Loan Interest ÷ Tenure Months',
      expression:
        loanPrincipal > 0
          ? `${sym}${totalLoanInterest.toFixed(0)} ÷ ${loanTenureMonths || 1} mo (M1 exact: ${sym}${month1LoanInterest.toFixed(0)})`
          : `${sym}0`,
      result: -monthlyLoanInterestAvg,
      unit: 'currency',
      highlight: monthlyLoanInterestAvg > 0 ? 'negative' : 'neutral',
      explanation: 'Financing cost of debt capital (reducing-balance Month 1 interest shown for tax accuracy).',
    },
    {
      id: 'wf_tax',
      label: taxCfg.incomeTaxEnabled
        ? 'Less: Corporate Income Tax'
        : 'Income Tax (Disabled in Manage Business)',
      keyword: 'Net Profit',
      formula: 'Max(0, EBT) × Effective Tax Rate %',
      expression: taxCfg.incomeTaxEnabled
        ? `${sym}${Math.max(0, ebtMonthly).toFixed(0)} × ${taxRatePct.toFixed(1)}%`
        : 'Income Tax toggle is OFF (0% applied)',
      result: -taxMonthly,
      unit: 'currency',
      highlight: taxMonthly > 0 ? 'negative' : 'neutral',
      explanation: taxCfg.incomeTaxEnabled
        ? 'Estimated monthly income tax provision on positive pre-tax profit.'
        : 'Enable Income Tax in Manage Businesses to apply Section 6 tax rate.',
    },
    ...(gstEnabled
      ? [
          {
            id: 'wf_gst_info',
            label: `GST Pass-Through (${gstRatePct}% · ${gstInputCreditPct}% ITC)`,
            formula: 'Output GST Collected − Input Tax Credit (Non-P&L Remittance)',
            expression: `${sym}${outputGstMonthly.toFixed(0)} collected − ${sym}${inputGstCreditMonthly.toFixed(0)} ITC`,
            result: netGstPayableMonthly,
            unit: 'currency' as const,
            highlight: 'neutral' as const,
            explanation: `Customer invoice total incl. GST: ${sym}${grossCustomerBilledInclGstMonthly.toFixed(0)}/mo. Net GST remitted monthly after ITC (CapEx ITC ${sym}${capexGstPaidDay0.toFixed(0)} recovered in early months).`,
          },
        ]
      : []),
    {
      id: 'wf_net_profit',
      label: 'Net Profit (Bottom Line)',
      keyword: 'Net Profit',
      formula: 'EBIT − Interest − Taxes',
      expression: `${sym}${ebitMonthly.toFixed(0)} − ${sym}${monthlyLoanInterestAvg.toFixed(0)} − ${sym}${taxMonthly.toFixed(0)}`,
      result: netProfitMonthly,
      unit: 'currency',
      highlight: netProfitMonthly >= 0 ? 'positive' : 'negative',
      explanation: `Net Profit Margin is ${netProfitMarginPct.toFixed(1)}%.`,
    },
    {
      id: 'wf_fcf',
      label: 'Free Cash Flow (After Debt Principal)',
      keyword: 'Free Cash Flow',
      formula: 'Net Profit + D&A (non-cash) − Monthly Loan Principal',
      expression: `${sym}${netProfitMonthly.toFixed(0)} + ${sym}${depreciationMonthly.toFixed(0)} − ${sym}${monthlyLoanPrincipalAvg.toFixed(0)}`,
      result: freeCashFlowAfterDebtMonthly,
      unit: 'currency',
      highlight: freeCashFlowAfterDebtMonthly >= 0 ? 'positive' : 'negative',
      explanation:
        diligence.dscr !== null
          ? `True monthly cash surplus after loan principal. DSCR = ${diligence.dscr.toFixed(2)}x.`
          : 'True monthly spendable cash surplus available for reserve building, owner payout, or reinvestment.',
    },
  ];

  // 10. SCALE & REINVESTMENT EVALUATION (No double-counted commissions, after-tax shield, capacity cap)
  const scaleEvaluation = evaluateScalePotential(model, {
    netRevenueMonthly,
    netRevenueAnnual,
    netProductPricePerUnit,
    netRecurringRevenueMonthly,
    directCogsMonthly,
    variableCogsMonthly,
    payrollCogsMonthly,
    totalCogsMonthly,
    adSpendMonthly,
    payrollMarketingMonthly,
    salesCommissionMonthly,
    totalMarketingMonthly,
    totalOpexMonthly,
    monthlyLoanEmi,
    monthlyLoanPrincipalAvg,
    monthlyLoanInterestAvg,
    annualInterestRatePct,
    loanTenureMonths,
    depreciationMonthly,
    freeCashFlowAfterDebtMonthly,
    initialCashSurplus,
    grossMarginPct,
    effectiveAov,
    variableCostPerUnit,
    cogsPerUnit,
    cogsRatePct,
    salesCommissionRatePct,
    taxRatePct,
    monthlyUnits,
    ordersPerCustomerPerMonth: assumptions.ordersPerCustomerPerMonth,
    maxMonthlyCapacityUnits: assumptions.maxMonthlyCapacityUnits,
    paidCac,
    blendedCac,
    ltvToCacRatio,
    customerLifespanMonths,
    netProfitMonthly,
    ebitdaMonthly,
    loanPrincipal,
  });

  // 11. MULTI-YEAR ASSET & LEASE GROWTH (Rent escalation + property/land appreciation)
  const assetGrowth = evaluateAssetGrowth(model, {
    totalManagedAssets: effectiveManagedAssets,
    totalFunding,
    netRevenueAnnual,
    ebitdaAnnual,
    totalOperatingCostAnnual:
      (totalCogsMonthly + totalMarketingMonthly + totalOpexMonthly) * 12,
    depreciationAnnual,
    loanPrincipal,
    annualInterestRatePct,
    loanTenureMonths,
    monthlyLoanEmi,
    resolvedTranches,
    taxRatePct,
  });

  return {
    equityCapital,
    loanPrincipal,
    totalFunding,
    oneTimeSetupCost,
    workingCapitalReserve,
    totalManagedAssets: effectiveManagedAssets,
    initialCashSurplus,
    unallocatedCashBuffer,
    workingCapitalShortfall,
    annualInterestRatePct,
    loanTenureMonths,
    monthlyLoanEmi,
    monthlyLoanInterestAvg,
    monthlyLoanPrincipalAvg,
    totalLoanInterest,
    ticketPrice,
    monthlyUnits,
    multiSkuRevenueMonthly,
    multiSkuUnitsMonthly,
    multiSkuCogsMonthly,
    ordersPerCustomerPerMonth: assumptions.ordersPerCustomerPerMonth,
    uniqueActiveCustomersMonthly,
    grossProductRevenueMonthly,
    additionalRecurringRevenueMonthly,
    totalGrossRevenueMonthly,
    discountRefundRatePct,
    discountRefundAmountMonthly,
    netRevenueMonthly,
    netRevenueAnnual,
    effectiveAov,
    customerLifespanMonths,
    directCogsMonthly,
    variableFeeCogsMonthly,
    totalCogsMonthly,
    totalCogsAnnual,
    cogsPerUnit,
    variableCostPerUnit,
    grossProfitMonthly,
    grossProfitAnnual,
    grossMarginPct,
    contributionMarginPerUnit,
    contributionMarginPct,
    multipleRevenuePriceWarning,
    duplicateRateFieldWarning,
    adSpendMonthly,
    otherMarketingMonthly,
    salesCommissionMonthly,
    totalMarketingMonthly,
    paidCustomersAcquiredMonthly,
    blendedCac,
    paidCac,
    roas,
    ltv,
    ltvToCacRatio,
    cacPaybackMonths,
    totalHeadcount,
    totalPayrollMonthly,
    totalPayrollAnnual,
    payrollCogsMonthly,
    payrollMarketingMonthly,
    payrollOpexMonthly,
    payrollPctOfRevenue,
    revenuePerEmployeeMonthly,
    totalOpexMonthly,
    totalOpexAnnual,
    opexPctOfRevenue,
    ebitdaMonthly,
    ebitdaAnnual,
    ebitdaMarginPct,
    depreciationMonthly,
    depreciationAnnual,
    ebitMonthly,
    ebitAnnual,
    ebitMarginPct,
    ebtMonthly,
    taxRatePct,
    configuredTaxRatePct,
    incomeTaxEnabled: taxCfg.incomeTaxEnabled,
    gstEnabled,
    gstRatePct,
    gstInputCreditPct,
    capexGstPaidDay0,
    outputGstMonthly,
    inputGstCreditMonthly,
    netGstPayableMonthly,
    grossCustomerBilledInclGstMonthly,
    day1CashAfterCapexGst,
    taxMonthly,
    taxAnnual,
    netProfitMonthly,
    netProfitAnnual,
    netProfitMarginPct,
    operatingCashFlowMonthly,
    freeCashFlowAfterDebtMonthly,
    burnRateMonthly,
    runwayMonths,
    breakEvenUnitsMonthly,
    breakEvenRevenueMonthly,
    cashBreakEvenUnitsMonthly,
    cashBreakEvenRevenueMonthly,
    marginOfSafetyPct,
    capacityUtilizationPct,
    paybackPeriodOnInvestmentMonths,
    assetTurnoverAnnual,
    roamPct,
    roiAnnualPct,
    roicAnnualPct,
    sectionResults,
    pnlWaterfall,
    scaleEvaluation,
    diligence,
    assetGrowth,
  };
}

function evaluateDiligence36m(p: {
  assumptions: DiligenceAssumptions;
  equityCapital: number;
  loanPrincipal: number;
  totalFunding: number;
  oneTimeSetupCost: number;
  initialCashSurplus: number;
  day1CashAfterCapexGst: number;
  capexGstPaidDay0: number;
  gstEnabled: boolean;
  gstRatePct: number;
  gstInputCreditPct: number;
  resolvedTranches: {
    principal: number;
    annualInterestRatePct: number;
    tenureMonths: number;
    emi: number;
  }[];
  scheduledEvents: ScheduledExpansionEvent[];
  depLifeYears: number;
  annualInterestRatePct: number;
  loanTenureMonths: number;
  monthlyLoanEmi: number;
  month1LoanInterest: number;
  month1LoanPrincipal: number;
  monthlyUnits: number;
  netProductPricePerUnit: number;
  netRecurringRevenueMonthly: number;
  directCogsMonthly: number;
  cogsRatePct: number;
  salesCommissionRatePct: number;
  payrollCogsMonthly: number;
  adSpendMonthly: number;
  payrollMarketingMonthly: number;
  totalOpexMonthly: number;
  payrollOpexMonthly: number;
  depreciationMonthly: number;
  taxRatePct: number;
  ebitdaMonthly: number;
  ebitMonthly: number;
  netProfitMonthly: number;
  monthlyLoanInterestAvg: number;
}): DiligenceSummary {
  const { assumptions } = p;

  const cashConversionCycleDays =
    assumptions.arDays + assumptions.inventoryDays - assumptions.apDays;

  const steadyVariableCogsAndOpex =
    p.directCogsMonthly +
    (p.netProductPricePerUnit * p.monthlyUnits + p.netRecurringRevenueMonthly) *
      (p.cogsRatePct / 100);
  const steadyNetRev =
    p.netProductPricePerUnit * p.monthlyUnits + p.netRecurringRevenueMonthly;
  const steadyOutputGst = p.gstEnabled ? steadyNetRev * (p.gstRatePct / 100) : 0;
  const steadyAr = (steadyNetRev + steadyOutputGst) * (assumptions.arDays / 30);
  const steadyInv = steadyVariableCogsAndOpex * (assumptions.inventoryDays / 30);
  const steadyAp =
    (steadyVariableCogsAndOpex + Math.max(0, p.totalOpexMonthly - p.payrollOpexMonthly)) *
    (assumptions.apDays / 30);
  const steadyStateWorkingCapitalTieUp = steadyAr + steadyInv - steadyAp;

  // Simulate 36 months with startup ramp, reducing-balance EMI, working capital deltas, GST ITC recovery & tax loss carry-forward
  const schedule: DiligenceMonthRow[] = [];
  const trancheStates = p.resolvedTranches.map((tr) => ({
    remainingDebt: tr.principal,
    monthlyRate: tr.annualInterestRatePct / 100 / 12,
    tenureMonths: tr.tenureMonths,
    emi: tr.emi,
  }));
  let lossCarryForward = 0;
  let prevWc = 0;
  let itcPool = p.capexGstPaidDay0;
  let cashFromZeroFunding = -(p.oneTimeSetupCost + p.capexGstPaidDay0);
  let endingCash = p.day1CashAfterCapexGst;
  let minZeroFundedCash = cashFromZeroFunding;
  let valleyOfDeathMonth: number | null = p.day1CashAfterCapexGst < 0 ? 0 : null;
  let cashFlowPositiveMonth: number | null = null;
  let equityPaybackMonth36: number | null = p.equityCapital <= 0 ? 0 : null;
  let cumulativeEquityCash = -p.equityCapital - p.capexGstPaidDay0;
  const equityCashFlows: number[] = [-p.equityCapital - p.capexGstPaidDay0];

  for (let m = 1; m <= 36; m++) {
    let rampPct = 1;
    if (assumptions.rampUpMonths > 0 && m <= assumptions.rampUpMonths) {
      const start = assumptions.startingVolumePct / 100;
      if (assumptions.rampUpMonths === 1) {
        rampPct = start;
      } else {
        rampPct = start + (1 - start) * ((m - 1) / (assumptions.rampUpMonths - 1));
      }
    }

    const seasonMult = seasonalityMultiplierForMonth(assumptions.seasonalityProfile, m);
    const activeExpansions = p.scheduledEvents.filter((ev) => ev.month <= m);
    const eventCapexThisMonth = p.scheduledEvents
      .filter((ev) => ev.month === m)
      .reduce((a, ev) => a + Math.max(0, ev.oneTimeCapex), 0);
    const extraCapexDepMonthly =
      p.depLifeYears > 0
        ? activeExpansions.reduce((a, ev) => a + Math.max(0, ev.oneTimeCapex), 0) /
          (p.depLifeYears * 12)
        : 0;
    const eventRevBoost = activeExpansions.reduce(
      (a, ev) => a + (Number.isFinite(ev.monthlyRevenueBoost) ? ev.monthlyRevenueBoost : 0),
      0
    );
    const eventOpexDelta = activeExpansions.reduce(
      (a, ev) => a + (Number.isFinite(ev.monthlyOpexDelta) ? ev.monthlyOpexDelta : 0),
      0
    );
    const eventDirectCostDelta = activeExpansions.reduce(
      (a, ev) => a + (Number.isFinite(ev.monthlyDirectCostDelta) ? ev.monthlyDirectCostDelta : 0),
      0
    );

    const rawUnits = p.monthlyUnits * rampPct * seasonMult;
    const unitsSold =
      assumptions.maxMonthlyCapacityUnits > 0
        ? Math.min(rawUnits, assumptions.maxMonthlyCapacityUnits)
        : rawUnits;
    const unitRatio = p.monthlyUnits > 0 ? unitsSold / p.monthlyUnits : rampPct * seasonMult;

    const netRevenue =
      unitsSold * p.netProductPricePerUnit +
      p.netRecurringRevenueMonthly * unitRatio +
      eventRevBoost;

    const varCogs =
      p.directCogsMonthly * unitRatio +
      netRevenue * (p.cogsRatePct / 100) +
      eventDirectCostDelta;
    const cogs = varCogs + p.payrollCogsMonthly;

    const commission = netRevenue * (p.salesCommissionRatePct / 100);
    const marketing = p.adSpendMonthly + p.payrollMarketingMonthly + commission;
    const opex = p.totalOpexMonthly + eventOpexDelta;

    const monthDep = p.depreciationMonthly + extraCapexDepMonthly;
    const ebitda = netRevenue - cogs - marketing - opex;
    const ebit = ebitda - monthDep;

    // Exact multi-tranche reducing-balance debt schedule
    let loanInterest = 0;
    let loanPrincipal = 0;
    for (const tr of trancheStates) {
      if (tr.remainingDebt > 0.01 && tr.tenureMonths > 0 && m <= tr.tenureMonths) {
        const mInt = tr.remainingDebt * tr.monthlyRate;
        const mPrin = Math.min(tr.remainingDebt, Math.max(0, tr.emi - mInt));
        loanInterest += mInt;
        loanPrincipal += mPrin;
        tr.remainingDebt = Math.max(0, tr.remainingDebt - mPrin);
      }
    }
    const remainingDebt = trancheStates.reduce((a, t) => a + t.remainingDebt, 0);

    const ebt = ebit - loanInterest;
    let taxPaid = 0;
    if (ebt < 0) {
      lossCarryForward += Math.abs(ebt);
    } else {
      const taxable = Math.max(0, ebt - lossCarryForward);
      lossCarryForward = Math.max(0, lossCarryForward - ebt);
      taxPaid = taxable * (p.taxRatePct / 100);
    }

    const netProfit = ebt - taxPaid;

    // Working capital cash cycle delta (includes Output GST billed on credit sales when GST is enabled)
    const monthOutputGst = p.gstEnabled ? netRevenue * (p.gstRatePct / 100) : 0;
    const monthInputGst = p.gstEnabled
      ? (varCogs + p.adSpendMonthly + Math.max(0, opex - p.payrollOpexMonthly)) *
        (p.gstRatePct / 100) *
        (p.gstInputCreditPct / 100)
      : 0;
    const eventCapexGst =
      p.gstEnabled && eventCapexThisMonth > 0
        ? eventCapexThisMonth * (p.gstRatePct / 100) * (p.gstInputCreditPct / 100)
        : 0;
    itcPool += eventCapexGst;

    let itcRecoveredThisMonth = 0;
    const netGstLiability = monthOutputGst - monthInputGst;
    if (netGstLiability < 0) {
      itcPool += Math.abs(netGstLiability);
    } else if (itcPool > 0) {
      itcRecoveredThisMonth = Math.min(itcPool, netGstLiability);
      itcPool -= itcRecoveredThisMonth;
    }

    const ar = (netRevenue + monthOutputGst) * (assumptions.arDays / 30);
    const inv = varCogs * (assumptions.inventoryDays / 30);
    const ap =
      (varCogs + Math.max(0, opex - p.payrollOpexMonthly)) *
      (assumptions.apDays / 30);
    const netWc = ar + inv - ap;
    const workingCapitalChange = netWc - prevWc;
    prevWc = netWc;

    const operatingCashFlow =
      netProfit + monthDep - workingCapitalChange + itcRecoveredThisMonth;
    const freeCashFlowAfterDebt =
      operatingCashFlow - loanPrincipal - eventCapexThisMonth - eventCapexGst;

    endingCash += freeCashFlowAfterDebt;
    cashFromZeroFunding += freeCashFlowAfterDebt;

    if (cashFromZeroFunding < minZeroFundedCash) {
      minZeroFundedCash = cashFromZeroFunding;
      valleyOfDeathMonth = m;
    }
    if (cashFlowPositiveMonth === null && freeCashFlowAfterDebt > 0) {
      cashFlowPositiveMonth = m;
    }

    cumulativeEquityCash += freeCashFlowAfterDebt;
    if (equityPaybackMonth36 === null && cumulativeEquityCash >= 0) {
      equityPaybackMonth36 = m;
    }
    equityCashFlows.push(freeCashFlowAfterDebt);

    const emiActual = loanInterest + loanPrincipal;
    const dscrMonthly =
      emiActual > 0
        ? Math.max(0, (ebitda - taxPaid - workingCapitalChange) / emiActual)
        : null;

    schedule.push({
      month: m,
      rampPct: rampPct * seasonMult * 100,
      unitsSold,
      netRevenue,
      cogs,
      marketing,
      opex,
      ebitda,
      depreciation: monthDep,
      ebit,
      loanInterest,
      loanPrincipal,
      lossCarryForwardRemaining: lossCarryForward,
      taxPaid,
      netProfit,
      workingCapitalChange,
      operatingCashFlow,
      freeCashFlowAfterDebt,
      endingCashBalance: endingCash,
      endingLoanBalance: remainingDebt,
      dscrMonthly,
    });
  }

  const peakTotalCapitalRequired = Math.max(0, -minZeroFundedCash);
  const fundingGap = Math.max(0, peakTotalCapitalRequired - p.totalFunding);
  const minActualEndingCash = Math.min(
    p.day1CashAfterCapexGst,
    ...schedule.map((r) => r.endingCashBalance)
  );
  const peakCashDeficit = minActualEndingCash < 0 ? Math.abs(minActualEndingCash) : 0;

  // Steady-state DSCR & Interest Coverage
  const dscr =
    p.monthlyLoanEmi > 0
      ? Math.max(
          0,
          (p.netProfitMonthly + p.depreciationMonthly + p.monthlyLoanInterestAvg) /
            p.monthlyLoanEmi
        )
      : null;

  const interestCoverage =
    p.month1LoanInterest > 0
      ? p.ebitMonthly / p.month1LoanInterest
      : p.monthlyLoanInterestAvg > 0
      ? p.ebitMonthly / p.monthlyLoanInterestAvg
      : null;

  let bankabilityVerdict: DiligenceSummary['bankabilityVerdict'] = 'Debt-Free';
  if (p.loanPrincipal > 0 && dscr !== null) {
    if (dscr >= 1.5 && fundingGap <= 0) {
      bankabilityVerdict = 'Bankable';
    } else if (dscr >= 1.15) {
      bankabilityVerdict = 'Borderline';
    } else {
      bankabilityVerdict = 'Unbankable';
    }
  }

  const rMonthlyDiscount =
    Math.pow(1 + assumptions.discountRateAnnualPct / 100, 1 / 12) - 1;
  const npv36m = equityCashFlows.reduce(
    (acc, cf, t) => acc + cf / Math.pow(1 + rMonthlyDiscount, t),
    0
  );
  const irrAnnualPct = solveMonthlyIrrPctAnnualized(equityCashFlows);

  return {
    archetype: assumptions.archetype,
    assumptions,
    dscr,
    interestCoverage,
    month1LoanInterest: p.month1LoanInterest,
    month1LoanPrincipal: p.month1LoanPrincipal,
    cashConversionCycleDays,
    steadyStateWorkingCapitalTieUp,
    peakCashDeficit,
    peakTotalCapitalRequired,
    fundingGap,
    valleyOfDeathMonth: peakTotalCapitalRequired > 0 ? valleyOfDeathMonth : null,
    cashFlowPositiveMonth,
    equityPaybackMonth36,
    npv36m,
    irrAnnualPct,
    bankabilityVerdict,
    diligenceSchedule36m: schedule,
  };
}

function evaluateScalePotential(
  model: BusinessModel,
  m: {
    netRevenueMonthly: number;
    netRevenueAnnual: number;
    netProductPricePerUnit: number;
    netRecurringRevenueMonthly: number;
    directCogsMonthly: number;
    variableCogsMonthly: number;
    payrollCogsMonthly: number;
    totalCogsMonthly: number;
    adSpendMonthly: number;
    payrollMarketingMonthly: number;
    salesCommissionMonthly: number;
    totalMarketingMonthly: number;
    totalOpexMonthly: number;
    monthlyLoanEmi: number;
    monthlyLoanPrincipalAvg: number;
    monthlyLoanInterestAvg: number;
    annualInterestRatePct: number;
    loanTenureMonths: number;
    depreciationMonthly: number;
    freeCashFlowAfterDebtMonthly: number;
    initialCashSurplus: number;
    grossMarginPct: number;
    effectiveAov: number;
    variableCostPerUnit: number;
    cogsPerUnit: number;
    cogsRatePct: number;
    salesCommissionRatePct: number;
    taxRatePct: number;
    monthlyUnits: number;
    ordersPerCustomerPerMonth: number;
    maxMonthlyCapacityUnits: number;
    paidCac: number;
    blendedCac: number;
    ltvToCacRatio: number;
    customerLifespanMonths: number;
    netProfitMonthly: number;
    ebitdaMonthly: number;
    loanPrincipal: number;
  }
) {
  const cfg = model.scaleConfig;
  const sym = model.currency.symbol;
  const monthlyOperatingOutflow =
    m.totalCogsMonthly + m.totalMarketingMonthly + m.totalOpexMonthly + m.monthlyLoanEmi;
  const requiredSafetyReserve = cfg.minCashReserveMonths * monthlyOperatingOutflow;
  // Use liquid post-CapEx cash reserve without double counting workingCapitalReserve
  const currentInitialReserve = Math.max(0, m.initialCashSurplus);
  const reserveGap = Math.max(0, requiredSafetyReserve - currentInitialReserve);

  const monthsToBuildSafetyReserve =
    reserveGap === 0
      ? 0
      : m.freeCashFlowAfterDebtMonthly > 0
      ? reserveGap / m.freeCashFlowAfterDebtMonthly
      : Infinity;

  const effectiveAcquisitionCac = m.paidCac > 0 ? m.paidCac : m.blendedCac;
  const hasGoodUnitEconomics =
    effectiveAcquisitionCac === 0 || m.ltvToCacRatio >= 2.5;
  const hasMarginalUnitEconomics =
    effectiveAcquisitionCac === 0 || m.ltvToCacRatio >= 1.5;

  let readinessTier: 'ready' | 'cautious' | 'not_ready' = 'not_ready';
  let readinessHeadline = 'Not Ready to Reinvest Yet';
  const readinessExplanation: string[] = [];

  if (m.freeCashFlowAfterDebtMonthly <= 0) {
    readinessTier = 'not_ready';
    readinessHeadline = 'Fix Unit Economics & Cash Burn Before Scaling';
    readinessExplanation.push(
      `Your Free Cash Flow after debt service is ${sym}${m.freeCashFlowAfterDebtMonthly.toFixed(
        0
      )}/month. Reinvesting right now is not self-funded — it would increase cash burn.`
    );
    if (m.grossMarginPct < 35) {
      readinessExplanation.push(
        `Gross Margin is ${m.grossMarginPct.toFixed(
          1
        )}%. Consider raising Ticket Price or lowering direct COGS before increasing ad spend.`
      );
    }
    if (effectiveAcquisitionCac > 0 && m.ltvToCacRatio < 2.0) {
      readinessExplanation.push(
        `LTV:CAC is ${m.ltvToCacRatio.toFixed(
          2
        )}x (healthy target is ≥ 3.0x). Improve retention or reduce CAC.`
      );
    }
  } else if (!hasMarginalUnitEconomics) {
    readinessTier = 'not_ready';
    readinessHeadline = 'LTV:CAC Too Low for Paid Reinvestment';
    readinessExplanation.push(
      `Although current cash flow is positive (${sym}${m.freeCashFlowAfterDebtMonthly.toFixed(
        0
      )}/mo), your LTV:CAC ratio is ${m.ltvToCacRatio.toFixed(
        2
      )}x. Scaling paid ads under 1.5x LTV:CAC destroys capital efficiency.`
    );
  } else if (hasGoodUnitEconomics && monthsToBuildSafetyReserve <= 3) {
    readinessTier = 'ready';
    readinessHeadline = 'Strong Reinvestment Engine — Ready to Scale from Profit';
    readinessExplanation.push(
      `Your business generates ${sym}${m.freeCashFlowAfterDebtMonthly.toFixed(
        0
      )}/month in free cash surplus after taxes and debt service.`
    );
    if (reserveGap === 0) {
      readinessExplanation.push(
        `Your Day-1 post-setup cash (${sym}${currentInitialReserve.toFixed(
          0
        )}) exceeds your ${cfg.minCashReserveMonths}-month safety threshold (${sym}${requiredSafetyReserve.toFixed(
          0
        )}), so compounding can begin immediately.`
      );
    } else {
      readinessExplanation.push(
        `You need ~${monthsToBuildSafetyReserve.toFixed(
          1
        )} months of surplus to fund your ${cfg.minCashReserveMonths}-month safety reserve (${sym}${requiredSafetyReserve.toFixed(
          0
        )}) before scaling.`
      );
    }
    if (m.maxMonthlyCapacityUnits > 0) {
      readinessExplanation.push(
        `Growth is capped at ${m.maxMonthlyCapacityUnits} monthly units (physical/team capacity ceiling) until you expand assets or staff.`
      );
    }
  } else {
    readinessTier = 'cautious';
    readinessHeadline = 'Profitable — Build Cash Buffer & Watch CAC Before Aggressive Scale';
    readinessExplanation.push(
      `Monthly surplus is positive (${sym}${m.freeCashFlowAfterDebtMonthly.toFixed(
        0
      )}/mo), but ${
        reserveGap > 0
          ? `it takes ${monthsToBuildSafetyReserve.toFixed(
              1
            )} months to fund your ${cfg.minCashReserveMonths}-month safety reserve`
          : `your LTV:CAC (${m.ltvToCacRatio.toFixed(2)}x) is below the 2.5x fast-scale benchmark`
      }.`
    );
    readinessExplanation.push(
      `Keep reinvestment conservative (${Math.min(
        cfg.reinvestPercentOfSurplus,
        35
      )}%) until reserves are full and LTV:CAC strengthens.`
    );
  }

  const eligibleToScale = readinessTier !== 'not_ready';
  const totalAlloc =
    cfg.allocationGrowthAdsPct +
      cfg.allocationProductOpsPct +
      cfg.allocationDebtPrepayPct || 100;
  const growthShare = cfg.allocationGrowthAdsPct / totalAlloc;
  const productShare = cfg.allocationProductOpsPct / totalAlloc;
  const debtShare = cfg.allocationDebtPrepayPct / totalAlloc;

  const monthlyReinvestableBudget =
    m.freeCashFlowAfterDebtMonthly > 0
      ? m.freeCashFlowAfterDebtMonthly * (cfg.reinvestPercentOfSurplus / 100)
      : 0;
  const growthAdsBudget = monthlyReinvestableBudget * growthShare;
  const productOpsBudget = monthlyReinvestableBudget * productShare;
  const debtPrepayBudget = monthlyReinvestableBudget * debtShare;

  const incrementalCustomersPerMonth =
    effectiveAcquisitionCac > 0 ? growthAdsBudget / effectiveAcquisitionCac : 0;
  const incrementalMonthlyRevenuePerCycle =
    incrementalCustomersPerMonth * m.ordersPerCustomerPerMonth * m.netProductPricePerUnit;

  // Simulate N months (baseline vs profit-reinvested compounding)
  const months = Math.min(36, Math.max(6, cfg.projectionMonths || 24));
  const timeline: ScaleMonthPoint[] = [];

  let cumulativeCashReserve = currentInitialReserve;
  let remainingDebt = m.loanPrincipal;
  let totalProductInvested = 0;
  let lossCarryForward = 0;
  const monthlyDebtRate = m.annualInterestRatePct / 100 / 12;

  // Baseline marketing EXCLUDES commissions so commissions are never double-counted
  const baselineFixedMarketing = m.adSpendMonthly + m.payrollMarketingMonthly;
  const baselineDirectUnitCost = safeDiv(m.directCogsMonthly, m.monthlyUnits, 0);

  // Active incremental customer cohorts decay smoothly by geometric retention
  const retentionRatePerMonth =
    m.customerLifespanMonths > 1 ? 1 - 1 / m.customerLifespanMonths : 0;
  let activeIncrementalCustomers = 0;
  let projectedCumulativeProfitGain = 0;
  let pendingGrowthSpendNextMonth = 0;

  for (let month = 1; month <= months; month++) {
    // Carry forward retained customers from prior cohorts (smooth decay instead of cliff)
    activeIncrementalCustomers = activeIncrementalCustomers * retentionRatePerMonth;
    const incrementalUnits = activeIncrementalCustomers * m.ordersPerCustomerPerMonth;

    const uncappedUnits = m.monthlyUnits + incrementalUnits;
    const totalUnitsThisMonth =
      m.maxMonthlyCapacityUnits > 0
        ? Math.min(uncappedUnits, m.maxMonthlyCapacityUnits)
        : uncappedUnits;

    const scaleFactor =
      m.monthlyUnits > 0 ? totalUnitsThisMonth / m.monthlyUnits : 1;

    // Smooth economies of scale + continuous product/ops efficiency curve (capped at 18%)
    const productEfficiencyGain =
      m.netRevenueAnnual > 0
        ? Math.min(0.05, (totalProductInvested / m.netRevenueAnnual) * 0.12)
        : 0;
    const cogsImprovement = Math.min(
      0.18,
      Math.max(0, (scaleFactor - 1) * (cfg.economiesOfScalePct / 100) + productEfficiencyGain)
    );
    const effectiveDirectUnitCost = baselineDirectUnitCost * (1 - cogsImprovement);

    // Step-up delivery labor as volume scales (65% elasticity above baseline so growth isn't free!)
    const scaledDeliveryPayroll =
      m.payrollCogsMonthly * (1 + Math.max(0, scaleFactor - 1) * 0.65);
    // Semi-stepped OpEx: OpEx grows gently (25% elasticity)
    const scaledOpex =
      m.totalOpexMonthly * (1 + Math.max(0, scaleFactor - 1) * 0.25);

    const scaledRevenue =
      totalUnitsThisMonth * m.netProductPricePerUnit + m.netRecurringRevenueMonthly;

    const scaledVarCogs =
      totalUnitsThisMonth * effectiveDirectUnitCost +
      scaledRevenue * (m.cogsRatePct / 100);
    const scaledCogs = scaledVarCogs + scaledDeliveryPayroll;

    const scaledGrossProfit = scaledRevenue - scaledCogs;
    const scaledCommissions = scaledRevenue * (m.salesCommissionRatePct / 100);
    // Deduct reinvested growth ads as pre-tax marketing spend (fixes after-tax shield bug!)
    const thisMonthMarketing =
      baselineFixedMarketing + scaledCommissions + pendingGrowthSpendNextMonth;

    const scaledEbitda = scaledGrossProfit - thisMonthMarketing - scaledOpex;
    const scaledEbit = scaledEbitda - m.depreciationMonthly;

    let currentInterest = 0;
    let principalDue = 0;
    if (remainingDebt > 0.01 && m.loanTenureMonths > 0 && month <= m.loanTenureMonths) {
      currentInterest = remainingDebt * monthlyDebtRate;
      principalDue = Math.min(
        remainingDebt,
        Math.max(0, m.monthlyLoanEmi - currentInterest)
      );
      remainingDebt = Math.max(0, remainingDebt - principalDue);
    }

    const scaledEbt = scaledEbit - currentInterest;
    let scaledTax = 0;
    if (scaledEbt < 0) {
      lossCarryForward += Math.abs(scaledEbt);
    } else {
      const taxable = Math.max(0, scaledEbt - lossCarryForward);
      lossCarryForward = Math.max(0, lossCarryForward - scaledEbt);
      scaledTax = taxable * (m.taxRatePct / 100);
    }
    const scaledNetProfit = scaledEbt - scaledTax;

    const monthCashFlow = scaledNetProfit + m.depreciationMonthly - principalDue;

    let reinvestedCapital = 0;
    let newPaidCustomersFromReinvest = 0;
    pendingGrowthSpendNextMonth = 0;

    const effectiveCacThisMonth =
      effectiveAcquisitionCac *
      (1 + Math.max(0, scaleFactor - 1) * (cfg.cacInflationPct / 100));

    const atCapacityCeiling =
      m.maxMonthlyCapacityUnits > 0 && totalUnitsThisMonth >= m.maxMonthlyCapacityUnits;

    if (monthCashFlow > 0) {
      if (cumulativeCashReserve < requiredSafetyReserve) {
        const needed = requiredSafetyReserve - cumulativeCashReserve;
        const toReserve = Math.min(needed, monthCashFlow);
        cumulativeCashReserve += toReserve;
        const excessAfterReserve = monthCashFlow - toReserve;
        if (excessAfterReserve > 0 && hasMarginalUnitEconomics && !atCapacityCeiling) {
          reinvestedCapital =
            excessAfterReserve * (cfg.reinvestPercentOfSurplus / 100);
          cumulativeCashReserve += excessAfterReserve - reinvestedCapital;
        }
      } else if (hasMarginalUnitEconomics && !atCapacityCeiling) {
        reinvestedCapital = monthCashFlow * (cfg.reinvestPercentOfSurplus / 100);
        cumulativeCashReserve += monthCashFlow - reinvestedCapital;
      } else {
        cumulativeCashReserve += monthCashFlow;
      }
    } else {
      cumulativeCashReserve = Math.max(0, cumulativeCashReserve + monthCashFlow);
    }

    if (reinvestedCapital > 0) {
      const monthGrowthBudget = reinvestedCapital * growthShare;
      const monthProductBudget = reinvestedCapital * productShare;
      const monthDebtBudget = reinvestedCapital * debtShare;

      totalProductInvested += monthProductBudget;
      if (remainingDebt > 0 && monthDebtBudget > 0) {
        remainingDebt = Math.max(0, remainingDebt - monthDebtBudget);
      } else {
        cumulativeCashReserve += monthDebtBudget;
      }

      if (effectiveCacThisMonth > 0 && monthGrowthBudget > 0) {
        newPaidCustomersFromReinvest = monthGrowthBudget / effectiveCacThisMonth;
        activeIncrementalCustomers += newPaidCustomersFromReinvest;
        pendingGrowthSpendNextMonth = monthGrowthBudget;
      }
    }

    projectedCumulativeProfitGain += scaledNetProfit - m.netProfitMonthly;

    timeline.push({
      month,
      baselineRevenue: m.netRevenueMonthly,
      baselineNetProfit: m.netProfitMonthly,
      scaledRevenue,
      scaledEbitda,
      scaledNetProfit,
      reinvestedCapital,
      cumulativeCashReserve,
      activeCustomers: totalUnitsThisMonth,
      newPaidCustomersFromReinvest,
      effectiveCac: effectiveCacThisMonth,
    });
  }

  const m12 = timeline[Math.min(11, timeline.length - 1)];
  const mEnd = timeline[timeline.length - 1];

  return {
    eligibleToScale,
    readinessTier,
    readinessHeadline,
    readinessExplanation,
    monthlySurplusAfterDebt: m.freeCashFlowAfterDebtMonthly,
    requiredSafetyReserve,
    currentInitialReserve,
    monthsToBuildSafetyReserve,
    monthlyReinvestableBudget,
    growthAdsBudget,
    productOpsBudget,
    debtPrepayBudget,
    incrementalCustomersPerMonth,
    incrementalMonthlyRevenuePerCycle,
    projectedMonth12Revenue: m12 ? m12.scaledRevenue : m.netRevenueMonthly,
    projectedMonth12NetProfit: m12 ? m12.scaledNetProfit : m.netProfitMonthly,
    projectedMonthEndRevenue: mEnd ? mEnd.scaledRevenue : m.netRevenueMonthly,
    projectedMonthEndNetProfit: mEnd ? mEnd.scaledNetProfit : m.netProfitMonthly,
    projectedCumulativeProfitGain,
    timeline,
  };
}

function buildSectionCalculations(
  section: ModelSection,
  ctx: Record<string, any>
): SectionCalculationResult {
  const sym: string = ctx.currencySymbol;
  const steps: CalculationStep[] = [];
  const warnings: string[] = [];

  if (section.kind === 'capital') {
    steps.push(
      {
        id: 'cap_funding',
        label: 'Total Launch Capital (Equity + Loan)',
        formula: 'Initial Equity Investment + Business Loan Principal',
        expression: `${sym}${ctx.equityCapital.toFixed(0)} + ${sym}${ctx.loanPrincipal.toFixed(0)}`,
        result: ctx.totalFunding,
        unit: 'currency',
        highlight: 'accent',
        explanation: 'Total cash raised to fund startup setup and initial working capital.',
      },
      {
        id: 'cap_surplus',
        label: ctx.gstEnabled && ctx.capexGstPaidDay0 > 0
          ? 'Day-1 Cash Remaining (After CapEx & GST ITC)'
          : 'Day-1 Cash Remaining After Setup CapEx',
        formula: ctx.gstEnabled && ctx.capexGstPaidDay0 > 0
          ? 'Total Capital − Setup CapEx − Upfront CapEx GST Paid'
          : 'Total Capital − One-Time Setup / CapEx',
        expression: ctx.gstEnabled && ctx.capexGstPaidDay0 > 0
          ? `${sym}${ctx.totalFunding.toFixed(0)} − ${sym}${ctx.oneTimeSetupCost.toFixed(0)} − ${sym}${ctx.capexGstPaidDay0.toFixed(0)} GST`
          : `${sym}${ctx.totalFunding.toFixed(0)} − ${sym}${ctx.oneTimeSetupCost.toFixed(0)}`,
        result: ctx.gstEnabled && ctx.capexGstPaidDay0 > 0 ? ctx.day1CashAfterCapexGst : ctx.initialCashSurplus,
        unit: 'currency',
        highlight: ctx.day1CashAfterCapexGst >= 0 ? 'positive' : 'negative',
        explanation:
          ctx.gstEnabled && ctx.capexGstPaidDay0 > 0
            ? `Upfront CapEx GST (${sym}${ctx.capexGstPaidDay0.toFixed(0)}) enters your Input Tax Credit pool and lowers cash paid to Govt in early months.`
            : ctx.workingCapitalReserve > 0
            ? `Includes ${sym}${ctx.workingCapitalReserve.toFixed(0)} earmarked for stock/deposits (${sym}${ctx.unallocatedCashBuffer.toFixed(0)} unallocated float).`
            : 'Remaining liquid cash on Day 1 after paying one-time setup expenses.',
      },
      {
        id: 'cap_emi',
        label: 'Monthly Loan Payment (EMI) & DSCR',
        keyword: 'DSCR',
        formula: 'Amortized Monthly Principal + Interest over Tenure',
        expression:
          ctx.loanPrincipal > 0
            ? `${sym}${ctx.loanPrincipal.toFixed(0)} @ ${ctx.annualInterestRatePct}% · M1 Int: ${sym}${ctx.month1LoanInterest.toFixed(0)}`
            : 'Debt-free model',
        result: ctx.monthlyLoanEmi,
        unit: 'currency',
        highlight: 'neutral',
        explanation:
          ctx.dscr !== null
            ? `DSCR = ${ctx.dscr.toFixed(2)}x (Banks want ≥ 1.50x) | M1 Interest: ${sym}${ctx.month1LoanInterest.toFixed(0)}, Principal: ${sym}${ctx.month1LoanPrincipal.toFixed(0)}.`
            : 'No debt servicing burden — 100% equity funded.',
      },
      {
        id: 'cap_assets',
        label: 'Total Managed Assets (Base for ROAM)',
        keyword: 'ROAM',
        formula: 'One-Time CapEx/Setup + Working Capital & Managed Assets',
        expression: `${sym}${ctx.oneTimeSetupCost.toFixed(0)} + ${sym}${ctx.workingCapitalReserve.toFixed(0)}`,
        result: ctx.totalManagedAssets,
        unit: 'currency',
        highlight: 'neutral',
        explanation: `Cash Conversion Cycle: ${ctx.cashConversionCycleDays} days | Asset base for ROAM.`,
      }
    );

    if (ctx.initialCashSurplus < 0) {
      warnings.push(
        `Day-1 Funding Shortfall of ${sym}${Math.abs(ctx.initialCashSurplus).toFixed(0)}: Setup CapEx exceeds Equity + Loan.`
      );
    } else if (ctx.workingCapitalShortfall > 0) {
      warnings.push(
        `Working capital reserve (${sym}${ctx.workingCapitalReserve.toFixed(0)}) exceeds Day-1 remaining cash (${sym}${ctx.initialCashSurplus.toFixed(0)}) by ${sym}${ctx.workingCapitalShortfall.toFixed(0)}.`
      );
    }
    if (ctx.fundingGap > 0) {
      warnings.push(
        `36-Month Ramp Deficit: You need ${sym}${ctx.fundingGap.toFixed(0)} more funding to survive early ramp-up & working capital lockup without running dry.`
      );
    }
    if (ctx.dscr !== null && ctx.dscr < 1.25) {
      warnings.push(
        `DSCR is ${ctx.dscr.toFixed(2)}x (below 1.25x banking comfort threshold) — loan repayment is tight relative to operating cash flow.`
      );
    }
    if (ctx.duplicateRateFieldWarning) {
      warnings.push(
        'Multiple loan rate, tenure, asset life, or tax rate fields detected — averaged instead of summed. Use Additional Loan Tranches below for separate loans.'
      );
    }

    return {
      sectionId: section.id,
      title: section.title,
      primaryMetricLabel: 'Day-1 Cash After Setup',
      primaryMetricValue: ctx.initialCashSurplus,
      primaryMetricUnit: 'currency',
      steps,
      warnings,
    };
  }

  if (section.kind === 'revenue') {
    steps.push(
      {
        id: 'rev_gross',
        label: 'Gross Monthly Revenue (All Offers)',
        keyword: 'Gross Revenue',
        formula: 'Core Offer + Additional SKU Lines + Recurring Revenue',
        expression: `${sym}${ctx.grossProductRevenueMonthly.toFixed(0)} (${ctx.monthlyUnits} units) + ${sym}${ctx.additionalRecurringRevenueMonthly.toFixed(0)}`,
        result: ctx.totalGrossRevenueMonthly,
        unit: 'currency',
        highlight: 'neutral',
        explanation: 'Total gross sales before discounts and refunds.',
      },
      {
        id: 'rev_net',
        label: ctx.gstEnabled ? 'Net Monthly Revenue (Ex-GST)' : 'Net Monthly Revenue',
        keyword: 'Net Revenue',
        formula: 'Gross Revenue × (1 − Discount/Refund %)',
        expression: `${sym}${ctx.totalGrossRevenueMonthly.toFixed(0)} × (1 − ${ctx.discountRefundRatePct}%)`,
        result: ctx.netRevenueMonthly,
        unit: 'currency',
        highlight: 'accent',
        explanation: ctx.gstEnabled
          ? `Realized P&L revenue before GST. Customer invoices total ${sym}${ctx.grossCustomerBilledInclGstMonthly.toFixed(0)}/mo incl. ${ctx.gstRatePct}% Output GST (${sym}${ctx.outputGstMonthly.toFixed(0)}).`
          : 'Realized monthly top-line revenue.',
      },
      ...(ctx.gstEnabled
        ? [
            {
              id: 'rev_gst_billed',
              label: `Customer Invoice Total (Incl. ${ctx.gstRatePct}% GST)`,
              formula: 'Net Revenue + Output GST Collected',
              expression: `${sym}${ctx.netRevenueMonthly.toFixed(0)} + ${sym}${ctx.outputGstMonthly.toFixed(0)} GST`,
              result: ctx.grossCustomerBilledInclGstMonthly,
              unit: 'currency' as const,
              highlight: 'neutral' as const,
              explanation: `GST collected from customers goes to the government (after subtracting Input Tax Credit) and is excluded from business revenue.`,
            },
          ]
        : []),
      {
        id: 'rev_annual',
        label: 'Annualized Run-Rate Revenue (ARR)',
        formula: 'Net Monthly Revenue × 12',
        expression: `${sym}${ctx.netRevenueMonthly.toFixed(0)} × 12`,
        result: ctx.netRevenueAnnual,
        unit: 'currency',
        highlight: 'positive',
        explanation: 'Projected 12-month revenue at current steady-state run-rate.',
      },
      {
        id: 'rev_aov',
        label: 'Blended Realized Ticket & Active Customers',
        formula: 'Net Revenue ÷ Total Monthly Units',
        expression: `${sym}${ctx.netRevenueMonthly.toFixed(0)} ÷ ${ctx.monthlyUnits || 1} (${ctx.ordersPerCustomerPerMonth}x/cust)`,
        result: ctx.effectiveAov,
        unit: 'currency',
        highlight: 'neutral',
        explanation:
          ctx.capacityUtilizationPct !== null
            ? `Serving ~${ctx.uniqueActiveCustomersMonthly.toFixed(0)} unique customers/mo · ${ctx.capacityUtilizationPct.toFixed(0)}% of ${ctx.maxMonthlyCapacityUnits}-unit capacity.`
            : `Serving ~${ctx.uniqueActiveCustomersMonthly.toFixed(0)} unique customers/mo at ${ctx.ordersPerCustomerPerMonth} orders/customer.`,
      }
    );

    if (ctx.monthlyUnits <= 0) {
      warnings.push('Monthly unit volume is 0 — enter expected monthly orders/customers.');
    }
    if (ctx.multipleRevenuePriceWarning) {
      warnings.push(
        'Multiple Ticket Price/Volume fields detected: positional array pairing is only a fallback and can mismatch if reordered. Move extra offers into ID-backed "All Products, Plans & Tiers" instead.'
      );
    }
    if (ctx.capacityUtilizationPct !== null && ctx.capacityUtilizationPct > 100) {
      warnings.push(
        `Capacity Exceeded: ${ctx.monthlyUnits} units exceeds your ${ctx.maxMonthlyCapacityUnits}-unit monthly capacity ceiling (${ctx.capacityUtilizationPct.toFixed(0)}%).`
      );
    }

    return {
      sectionId: section.id,
      title: section.title,
      primaryMetricLabel: 'Net Monthly Revenue',
      primaryMetricValue: ctx.netRevenueMonthly,
      primaryMetricUnit: 'currency',
      steps,
      warnings,
    };
  }

  if (section.kind === 'cogs') {
    steps.push(
      {
        id: 'cogs_total',
        label: 'Total Monthly COGS (Variable + Delivery Payroll)',
        keyword: 'COGS',
        formula: 'Direct COGS + Platform/Payment Fees + COGS Payroll',
        expression: `${sym}${ctx.directCogsMonthly.toFixed(0)} + ${sym}${ctx.variableFeeCogsMonthly.toFixed(0)} + ${sym}${ctx.payrollCogsMonthly.toFixed(0)}`,
        result: ctx.totalCogsMonthly,
        unit: 'currency',
        highlight: 'negative',
        explanation: ctx.gstEnabled
          ? ctx.gstInputCreditPct > 0
            ? `True variable cost/unit: ${sym}${ctx.variableCostPerUnit.toFixed(2)}. Variable COGS unlocks ~${sym}${((ctx.directCogsMonthly + ctx.variableFeeCogsMonthly) * (ctx.gstRatePct / 100) * (ctx.gstInputCreditPct / 100)).toFixed(0)}/mo Input GST Credit (ITC).`
            : `True variable cost/unit: ${sym}${ctx.variableCostPerUnit.toFixed(2)}. (Under 5% GST w/o ITC, input GST is not credited.)`
          : `True variable cost/unit is ${sym}${ctx.variableCostPerUnit.toFixed(2)}; blended with delivery payroll it is ${sym}${ctx.cogsPerUnit.toFixed(2)}/unit.`,
      },
      {
        id: 'cogs_gp',
        label: 'Monthly Gross Profit',
        keyword: 'Gross Margin',
        formula: 'Net Monthly Revenue − Total Monthly COGS',
        expression: `${sym}${ctx.netRevenueMonthly.toFixed(0)} − ${sym}${ctx.totalCogsMonthly.toFixed(0)}`,
        result: ctx.grossProfitMonthly,
        unit: 'currency',
        highlight: ctx.grossProfitMonthly >= 0 ? 'positive' : 'negative',
        explanation: 'Profit generated directly by sales before marketing & OpEx.',
      },
      {
        id: 'cogs_gm',
        label: 'Gross Margin %',
        keyword: 'Gross Margin',
        formula: '(Gross Profit ÷ Net Revenue) × 100',
        expression: `(${sym}${ctx.grossProfitMonthly.toFixed(0)} ÷ ${sym}${ctx.netRevenueMonthly.toFixed(0)}) × 100`,
        result: ctx.grossMarginPct,
        unit: 'percent',
        highlight:
          ctx.grossMarginPct >= 50
            ? 'positive'
            : ctx.grossMarginPct >= 30
            ? 'neutral'
            : 'negative',
        explanation: 'Higher gross margin gives stronger room for ads, salaries, and reinvestment.',
      },
      {
        id: 'cogs_cm',
        label: 'True Variable Contribution Margin / Unit',
        keyword: 'Contribution Margin',
        formula: 'Net Unit Price − Variable Direct COGS − Variable % Fees & Commission',
        expression: `${ctx.contributionMarginPct.toFixed(1)}% of net unit ticket`,
        result: ctx.contributionMarginPerUnit,
        unit: 'currency',
        highlight: ctx.contributionMarginPerUnit > 0 ? 'positive' : 'negative',
        explanation: 'Excludes fixed delivery salaries so Break-Even math stays exact.',
      }
    );

    if (ctx.grossMarginPct < 25 && ctx.netRevenueMonthly > 0) {
      warnings.push('Gross Margin is below 25% — very tight cushion for ads and OpEx.');
    }

    return {
      sectionId: section.id,
      title: section.title,
      primaryMetricLabel: 'Gross Margin',
      primaryMetricValue: ctx.grossMarginPct,
      primaryMetricUnit: 'percent',
      steps,
      warnings,
    };
  }

  if (section.kind === 'marketing') {
    steps.push(
      {
        id: 'mkt_total',
        label: 'Total Monthly Marketing & Acquisition Spend',
        formula: 'Paid Ads Spend + Sales Commissions + Marketing Payroll',
        expression: `${sym}${ctx.adSpendMonthly.toFixed(0)} + ${sym}${ctx.salesCommissionMonthly.toFixed(0)} + ${sym}${ctx.payrollMarketingMonthly.toFixed(0)}`,
        result: ctx.totalMarketingMonthly,
        unit: 'currency',
        highlight: 'neutral',
        explanation: 'Total budget deployed to acquire and convert customers.',
      },
      {
        id: 'mkt_cac',
        label: 'Customer Acquisition Cost (Blended CAC)',
        keyword: 'CAC',
        formula: 'Total Marketing Spend ÷ New Customers Acquired',
        expression: `${sym}${ctx.totalMarketingMonthly.toFixed(0)} ÷ ${(ctx.paidCustomersAcquiredMonthly || ctx.uniqueActiveCustomersMonthly).toFixed(1)}`,
        result: ctx.blendedCac,
        unit: 'currency',
        highlight: 'accent',
        explanation: `Paid Ad CAC alone is ${sym}${ctx.paidCac.toFixed(2)}.`,
      },
      {
        id: 'mkt_roas',
        label: 'Return on Ad Spend (ROAS)',
        keyword: 'ROAS',
        formula: 'Net Monthly Revenue ÷ Monthly Paid Ad Spend',
        expression: `${sym}${ctx.netRevenueMonthly.toFixed(0)} ÷ ${sym}${ctx.adSpendMonthly.toFixed(0)}`,
        result: ctx.roas,
        unit: 'ratio',
        highlight: ctx.roas >= 3 ? 'positive' : ctx.roas >= 1.5 ? 'neutral' : 'negative',
        explanation: `Top-line revenue returned per ${sym}1 spent on ads.`,
      },
      {
        id: 'mkt_ltv_cac',
        label: 'LTV : CAC Ratio & CAC Payback',
        keyword: 'LTV:CAC',
        formula: '(Net Profit/Cust/Mo × Lifespan) ÷ Blended CAC',
        expression: `${sym}${ctx.ltv.toFixed(0)} LTV ÷ ${sym}${ctx.blendedCac.toFixed(0)} CAC`,
        result: ctx.ltvToCacRatio,
        unit: 'ratio',
        highlight:
          ctx.ltvToCacRatio >= 3
            ? 'positive'
            : ctx.ltvToCacRatio >= 1.5
            ? 'neutral'
            : 'negative',
        explanation: `CAC Payback Period is ${ctx.cacPaybackMonths.toFixed(1)} months (using ${ctx.ordersPerCustomerPerMonth} orders/customer/mo).`,
      }
    );

    if (ctx.blendedCac > 0 && ctx.ltvToCacRatio < 2.0) {
      warnings.push(`LTV:CAC is ${ctx.ltvToCacRatio.toFixed(2)}x (healthy target ≥ 3.0x).`);
    }

    return {
      sectionId: section.id,
      title: section.title,
      primaryMetricLabel: 'Blended CAC',
      primaryMetricValue: ctx.blendedCac,
      primaryMetricUnit: 'currency',
      steps,
      warnings,
    };
  }

  if (section.kind === 'opex') {
    steps.push(
      {
        id: 'opex_payroll',
        label: `Employee Payroll (${ctx.totalHeadcount} staff)`,
        keyword: 'OpEx',
        formula: 'Sum of (Headcount × Monthly Salary × (1 + Benefits %))',
        expression: `OpEx: ${sym}${ctx.payrollOpexMonthly.toFixed(0)} · COGS: ${sym}${ctx.payrollCogsMonthly.toFixed(0)} · Mktg: ${sym}${ctx.payrollMarketingMonthly.toFixed(0)}`,
        result: ctx.totalPayrollMonthly,
        unit: 'currency',
        highlight: 'neutral',
        explanation:
          ctx.totalHeadcount > 0
            ? `Revenue per employee is ${sym}${ctx.revenuePerEmployeeMonthly.toFixed(0)}/mo.`
            : 'Add employee roles below to compute detailed payroll by department.',
      },
      {
        id: 'opex_monthly',
        label: 'Total Monthly Operating Expenses (OpEx)',
        keyword: 'OpEx',
        formula: 'OpEx Payroll + Rent, Software, Admin & Custom OpEx',
        expression: `${sym}${ctx.payrollOpexMonthly.toFixed(0)} payroll + ${section.fields.length} overhead items`,
        result: ctx.totalOpexMonthly,
        unit: 'currency',
        highlight: 'negative',
        explanation:
          ctx.gstEnabled && ctx.gstInputCreditPct > 0
            ? `Annualized OpEx: ${sym}${ctx.totalOpexAnnual.toFixed(0)}. Non-payroll bills generate ~${sym}${(Math.max(0, ctx.totalOpexMonthly - ctx.payrollOpexMonthly) * (ctx.gstRatePct / 100) * (ctx.gstInputCreditPct / 100)).toFixed(0)}/mo GST ITC (salaries attract 0% GST).`
            : `Annualized OpEx is ${sym}${ctx.totalOpexAnnual.toFixed(0)}.`,
      },
      {
        id: 'opex_ebitda',
        label: 'EBITDA (After OpEx & Marketing)',
        keyword: 'EBITDA',
        formula: 'Gross Profit − Marketing − OpEx',
        expression: `${sym}${ctx.grossProfitMonthly.toFixed(0)} − ${sym}${ctx.totalMarketingMonthly.toFixed(0)} − ${sym}${ctx.totalOpexMonthly.toFixed(0)}`,
        result: ctx.ebitdaMonthly,
        unit: 'currency',
        highlight: ctx.ebitdaMonthly >= 0 ? 'positive' : 'negative',
        explanation: `EBITDA Margin is ${ctx.ebitdaMarginPct.toFixed(1)}% | OpEx % of Sales: ${ctx.opexPctOfRevenue.toFixed(1)}%.`,
      },
      {
        id: 'opex_breakeven',
        label: 'Operating vs Cash Break-Even Units',
        keyword: 'Break-Even',
        formula: 'Fixed Operating Burden (after Recurring Margin) ÷ Variable CM/Unit',
        expression:
          ctx.cashBreakEvenUnitsMonthly !== null
            ? `Cash BE: ${Math.ceil(ctx.cashBreakEvenUnitsMonthly)} units | Op BE: ${Math.ceil(ctx.breakEvenUnitsMonthly ?? 0)} units`
            : 'Negative contribution margin',
        result: ctx.breakEvenUnitsMonthly ?? 0,
        unit: 'count',
        highlight: 'accent',
        explanation:
          ctx.marginOfSafetyPct !== null
            ? `Margin of Safety: ${ctx.marginOfSafetyPct.toFixed(1)}% above operating break-even (${sym}${(ctx.breakEvenRevenueMonthly ?? 0).toFixed(0)}/mo).`
            : 'Positive variable contribution margin required.',
      }
    );

    if (ctx.breakEvenUnitsMonthly !== null && ctx.monthlyUnits < ctx.breakEvenUnitsMonthly) {
      warnings.push(
        `Current volume (${ctx.monthlyUnits}) is below operating break-even (${Math.ceil(
          ctx.breakEvenUnitsMonthly
        )} units/mo).`
      );
    }

    return {
      sectionId: section.id,
      title: section.title,
      primaryMetricLabel: 'EBITDA (Monthly)',
      primaryMetricValue: ctx.ebitdaMonthly,
      primaryMetricUnit: 'currency',
      steps,
      warnings,
    };
  }

  if (section.kind === 'tax_efficiency') {
    steps.push(
      {
        id: 'tax_ebit',
        label: 'EBIT (Operating Profit after D&A)',
        keyword: 'EBIT',
        formula: 'EBITDA − Monthly Depreciation & Amortization',
        expression: `${sym}${ctx.ebitdaMonthly.toFixed(0)} − ${sym}${ctx.depreciationMonthly.toFixed(0)}`,
        result: ctx.ebitMonthly,
        unit: 'currency',
        highlight: ctx.ebitMonthly >= 0 ? 'positive' : 'negative',
        explanation: `EBIT Margin is ${ctx.ebitMarginPct.toFixed(1)}%.`,
      },
      {
        id: 'tax_net',
        label: ctx.incomeTaxEnabled
          ? 'Monthly Net Profit (After Interest & Tax)'
          : 'Monthly Net Profit (Income Tax Disabled)',
        keyword: 'Net Profit',
        formula: '(EBIT − Interest) − Corporate Tax',
        expression: ctx.incomeTaxEnabled
          ? `${sym}${ctx.ebtMonthly.toFixed(0)} − ${sym}${ctx.taxMonthly.toFixed(0)} (${ctx.taxRatePct}%)`
          : `${sym}${ctx.ebtMonthly.toFixed(0)} − ${sym}0 (Income Tax OFF in Manage Business)`,
        result: ctx.netProfitMonthly,
        unit: 'currency',
        highlight: ctx.netProfitMonthly >= 0 ? 'positive' : 'negative',
        explanation: `Net Profit Margin is ${ctx.netProfitMarginPct.toFixed(1)}% | Annual Net Profit: ${sym}${ctx.netProfitAnnual.toFixed(0)}.`,
      },
      ...(ctx.gstEnabled
        ? [
            {
              id: 'tax_gst_net',
              label: `Monthly Net GST Payable (${ctx.gstRatePct}% · ${ctx.gstInputCreditPct}% ITC)`,
              formula: 'Output GST Collected − Input GST Credit (Expenses)',
              expression: `${sym}${ctx.outputGstMonthly.toFixed(0)} Output − ${sym}${ctx.inputGstCreditMonthly.toFixed(0)} ITC`,
              result: ctx.netGstPayableMonthly,
              unit: 'currency' as const,
              highlight: 'neutral' as const,
              explanation:
                ctx.capexGstPaidDay0 > 0
                  ? `Remitted to Govt monthly after using up your ${sym}${ctx.capexGstPaidDay0.toFixed(0)} Day-0 CapEx GST credit.`
                  : 'Net GST collected and remitted to Govt monthly (excluded from P&L revenue/profit).',
            },
          ]
        : []),
      {
        id: 'tax_roam',
        label: 'ROAM (Return on Assets Managed)',
        keyword: 'ROAM',
        formula: 'Net Profit Margin % × Asset Turnover (Annual Net Profit ÷ Managed Assets)',
        expression: `${ctx.netProfitMarginPct.toFixed(1)}% × ${ctx.assetTurnoverAnnual.toFixed(2)}x`,
        result: ctx.roamPct,
        unit: 'percent',
        highlight:
          ctx.roamPct >= 15 ? 'positive' : ctx.roamPct > 0 ? 'neutral' : 'negative',
        explanation: `Asset Turnover is ${ctx.assetTurnoverAnnual.toFixed(2)}x on ${sym}${ctx.totalManagedAssets.toFixed(0)} managed assets.`,
      },
      {
        id: 'tax_roi',
        label: 'Annual ROI on Initial Equity & Payback',
        keyword: 'ROI',
        formula: 'Annual Net Profit ÷ Initial Equity Capital × 100',
        expression: `${sym}${ctx.netProfitAnnual.toFixed(0)} ÷ ${sym}${ctx.equityCapital.toFixed(0)}`,
        result: ctx.roiAnnualPct,
        unit: 'percent',
        highlight:
          ctx.roiAnnualPct >= 20 ? 'positive' : ctx.roiAnnualPct > 0 ? 'neutral' : 'negative',
        explanation:
          ctx.paybackPeriodOnInvestmentMonths != null
            ? `Steady-state equity payback: ${ctx.paybackPeriodOnInvestmentMonths.toFixed(1)} months (see Report tab for ramped 36M IRR/NPV).`
            : 'Positive free cash flow needed to calculate equity payback.',
      }
    );

    return {
      sectionId: section.id,
      title: section.title,
      primaryMetricLabel: 'ROAM (Annual)',
      primaryMetricValue: ctx.roamPct,
      primaryMetricUnit: 'percent',
      steps,
      warnings,
    };
  }

  // Custom user-added section: summarize all P&L and capital impacts cleanly
  const monthlyImpact = section.fields.reduce((acc, f) => {
    const amt = toMonthly(
      f,
      ctx.monthlyUnits,
      ctx.paidCustomersAcquiredMonthly || ctx.uniqueActiveCustomersMonthly,
      ctx.netRevenueMonthly
    );
    if (f.bucket === 'revenue_recurring' || f.bucket === 'revenue_price') return acc + amt;
    if (
      f.bucket === 'cogs_direct' ||
      f.bucket === 'marketing_ad_spend' ||
      f.bucket === 'opex' ||
      f.bucket === 'depreciation_manual'
    ) {
      return acc - amt;
    }
    return acc;
  }, 0);

  const oneTimeSum = section.fields
    .filter((f) => f.frequency === 'one_time')
    .reduce((acc, f) => acc + (Number.isFinite(f.value) ? f.value : 0), 0);

  steps.push(
    {
      id: `${section.id}_monthly`,
      label: 'Net Monthly P&L Contribution from Section',
      formula: 'Revenue Additions − Cost Additions (Monthlyized)',
      expression: `${section.fields.length} custom fields evaluated`,
      result: monthlyImpact,
      unit: 'currency',
      highlight: monthlyImpact >= 0 ? 'positive' : 'negative',
      explanation:
        'All fields in this custom section automatically flow into the global P&L based on their metadata bucket.',
    },
    {
      id: `${section.id}_onetime`,
      label: 'One-Time / Capital Items in Section',
      formula: 'Sum of One-Time Fields',
      expression: `One-time capital, setup, or managed asset items`,
      result: oneTimeSum,
      unit: 'currency',
      highlight: 'neutral',
      explanation: 'One-time items flow into Setup CapEx, Funding, or Managed Assets (ROAM).',
    }
  );

  return {
    sectionId: section.id,
    title: section.title,
    primaryMetricLabel: 'Monthly Net Impact',
    primaryMetricValue: monthlyImpact,
    primaryMetricUnit: 'currency',
    steps,
    warnings,
  };
}
