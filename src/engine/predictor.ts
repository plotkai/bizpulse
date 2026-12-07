import { BusinessArchetype, BusinessModel, FinancialEvaluation } from '../types/model';
import { evaluateBusinessModel } from './evaluator';

export interface CompletenessCheck {
  id: string;
  label: string;
  filled: boolean;
  detail: string;
}

export interface ScenarioMonth {
  month: number;
  conservativeRevenue: number;
  conservativeNetProfit: number;
  baseRevenue: number;
  baseEbitda: number;
  baseNetProfit: number;
  optimisticRevenue: number;
  optimisticNetProfit: number;
  cumulativeEquityRecovery: number;
  rampedCashBalance: number;
}

export interface ScenarioSummary {
  name: 'Conservative' | 'Base Expected' | 'Optimistic';
  year1Revenue: number;
  year1Ebitda: number;
  year1NetProfit: number;
  year2Revenue: number;
  year2Ebitda: number;
  year2NetProfit: number;
  month24MonthlyRevenue: number;
  month24MonthlyNetProfit: number;
}

export interface SensitivityItem {
  lever: string;
  changeLabel: string;
  newMonthlyNetProfit: number;
  deltaMonthlyNetProfit: number;
  deltaAnnualNetProfit: number;
}

export interface BusinessPredictionReport {
  completenessPct: number;
  isFullyFilled: boolean;
  checks: CompletenessCheck[];
  healthScore: number;
  healthRating:
    | 'Strong & Scalable'
    | 'Healthy & Viable'
    | 'Needs Optimization'
    | 'High Risk / Loss-Making';
  subScores: {
    profitability: number;
    unitEconomics: number;
    capitalEfficiency: number;
    liquiditySafety: number;
  };
  archetypeLabel: string;
  strengths: string[];
  risks: string[];
  recommendations: string[];
  timeline24m: ScenarioMonth[];
  scenarios: ScenarioSummary[];
  sensitivity: SensitivityItem[];
  equityBreakEvenMonth: number | null;
}

const ARCHETYPE_LABELS: Record<BusinessArchetype, string> = {
  saas: 'SaaS / Subscription Software',
  services: 'Agency / Studio / Professional Services',
  hospitality: 'Hospitality / Rentals / Fitness Studio',
  retail_fb: 'D2C / Retail / Food & Cloud Kitchen',
  marketplace: 'Marketplace / Platform',
  general: 'General Operating Business',
};

const GROSS_MARGIN_BENCHMARKS: Record<
  BusinessArchetype,
  { high: number; mid: number; min: number }
> = {
  saas: { high: 70, mid: 55, min: 35 },
  marketplace: { high: 65, mid: 45, min: 25 },
  services: { high: 52, mid: 36, min: 22 },
  hospitality: { high: 55, mid: 38, min: 24 },
  retail_fb: { high: 36, mid: 25, min: 15 },
  general: { high: 45, mid: 30, min: 18 },
};

function cloneWithAdjustedBucket(
  model: BusinessModel,
  adjust: {
    priceMult?: number;
    volumeMult?: number;
    cogsMult?: number;
    adsMult?: number;
    opexMult?: number;
    employeeMult?: number;
  }
): BusinessModel {
  return {
    ...model,
    employees: (model.employees ?? []).map((emp) => ({
      ...emp,
      monthlySalaryPerEmployee:
        emp.monthlySalaryPerEmployee * (adjust.employeeMult ?? 1),
    })),
    revenueLines: (model.revenueLines ?? []).map((line) => ({
      ...line,
      unitPrice: line.unitPrice * (adjust.priceMult ?? 1),
      monthlyUnits: line.monthlyUnits * (adjust.volumeMult ?? 1),
      directCogsPerUnit: line.directCogsPerUnit * (adjust.cogsMult ?? 1),
    })),
    sections: model.sections.map((sec) => ({
      ...sec,
      fields: sec.fields.map((f) => {
        let mult = 1;
        if (f.bucket === 'revenue_price' && adjust.priceMult !== undefined) {
          mult = adjust.priceMult;
        } else if (
          f.bucket === 'revenue_volume' &&
          adjust.volumeMult !== undefined
        ) {
          mult = adjust.volumeMult;
        } else if (
          f.bucket === 'cogs_direct' &&
          adjust.cogsMult !== undefined
        ) {
          mult = adjust.cogsMult;
        } else if (
          f.bucket === 'marketing_ad_spend' &&
          adjust.adsMult !== undefined
        ) {
          mult = adjust.adsMult;
        } else if (f.bucket === 'opex' && adjust.opexMult !== undefined) {
          mult = adjust.opexMult;
        }
        return mult === 1 ? f : { ...f, value: f.value * mult };
      }),
    })),
  };
}

export function generatePredictionReport(
  model: BusinessModel,
  ev: FinancialEvaluation
): BusinessPredictionReport {
  const sym = model.currency.symbol;
  const archetype = ev.diligence.archetype;
  const gmBench = GROSS_MARGIN_BENCHMARKS[archetype];

  // 1. DATA COMPLETENESS
  const checks: CompletenessCheck[] = [
    {
      id: 'chk_cap',
      label: 'Capital, Investment & Setup',
      filled: ev.totalFunding > 0 || ev.oneTimeSetupCost > 0,
      detail:
        ev.totalFunding > 0
          ? `${sym}${ev.totalFunding.toFixed(0)} funding · ${
              ev.diligence.fundingGap > 0
                ? `${sym}${ev.diligence.fundingGap.toFixed(0)} ramp gap`
                : 'Ramp funded'
            }`
          : 'Enter equity investment, loan, or setup costs',
    },
    {
      id: 'chk_rev',
      label: 'Ticket Pricing & Sales Volume',
      filled: ev.ticketPrice > 0 && ev.monthlyUnits > 0,
      detail:
        ev.ticketPrice > 0 && ev.monthlyUnits > 0
          ? `${sym}${ev.ticketPrice.toFixed(0)} avg × ${ev.monthlyUnits} units/mo`
          : 'Enter ticket price and monthly unit volume',
    },
    {
      id: 'chk_cogs',
      label: 'Direct Costs & COGS',
      filled: ev.totalCogsMonthly > 0,
      detail:
        ev.totalCogsMonthly > 0
          ? `${sym}${ev.totalCogsMonthly.toFixed(0)}/mo (${ev.grossMarginPct.toFixed(1)}% GM · ${ev.contributionMarginPct.toFixed(1)}% CM)`
          : 'No direct COGS entered yet',
    },
    {
      id: 'chk_mkt',
      label: 'Ads, Marketing & CAC',
      filled: ev.totalMarketingMonthly > 0 || ev.paidCustomersAcquiredMonthly > 0,
      detail:
        ev.totalMarketingMonthly > 0
          ? `${sym}${ev.totalMarketingMonthly.toFixed(0)}/mo · CAC ${sym}${ev.blendedCac.toFixed(0)}`
          : 'No paid ads or acquisition targets entered',
    },
    {
      id: 'chk_opex',
      label: 'OpEx & Employee Salaries',
      filled: ev.totalOpexMonthly > 0 || ev.totalPayrollMonthly > 0,
      detail:
        ev.totalOpexMonthly > 0 || ev.totalPayrollMonthly > 0
          ? `${ev.totalHeadcount} staff · ${sym}${ev.totalOpexMonthly.toFixed(0)}/mo OpEx`
          : 'Enter salaries or operating overheads',
    },
    {
      id: 'chk_tax',
      label: 'Taxes, Depreciation & Working Capital',
      filled: ev.taxRatePct > 0 || ev.depreciationMonthly > 0,
      detail: `${ev.taxRatePct.toFixed(1)}% tax · CCC ${ev.diligence.cashConversionCycleDays}d`,
    },
  ];

  const filledCount = checks.filter((c) => c.filled).length;
  const completenessPct = Math.round((filledCount / checks.length) * 100);
  const isFullyFilled = checks[0].filled && checks[1].filled && checks[4].filled;

  // 2. INDUSTRY-CALIBRATED HEALTH SCORE (0 - 100)
  let profitability = 0;
  if (ev.netRevenueMonthly > 0) {
    if (ev.grossMarginPct >= gmBench.high) profitability += 9;
    else if (ev.grossMarginPct >= gmBench.mid) profitability += 6;
    else if (ev.grossMarginPct >= gmBench.min) profitability += 3;

    if (ev.ebitdaMarginPct >= 20) profitability += 8;
    else if (ev.ebitdaMarginPct >= 10) profitability += 5;
    else if (ev.ebitdaMarginPct > 0) profitability += 2;

    if (ev.netProfitMarginPct >= 14) profitability += 8;
    else if (ev.netProfitMarginPct >= 6) profitability += 5;
    else if (ev.netProfitMarginPct > 0) profitability += 2;
  }

  let unitEconomics = 0;
  if (ev.contributionMarginPct >= 50) unitEconomics += 10;
  else if (ev.contributionMarginPct >= 30) unitEconomics += 7;
  else if (ev.contributionMarginPct > 15) unitEconomics += 4;
  else if (ev.contributionMarginPct > 0) unitEconomics += 2;

  if (ev.blendedCac > 0) {
    if (ev.ltvToCacRatio >= 4) unitEconomics += 15;
    else if (ev.ltvToCacRatio >= 3) unitEconomics += 12;
    else if (ev.ltvToCacRatio >= 2) unitEconomics += 7;
    else if (ev.ltvToCacRatio >= 1.2) unitEconomics += 3;
  } else if (ev.netRevenueMonthly > 0 && ev.contributionMarginPct > 0) {
    // Organic model: credit capped at 10/15 unless strong contribution & payback exist (no free 15/15 loophole!)
    unitEconomics += ev.contributionMarginPct >= 40 ? 10 : 6;
  }

  let capitalEfficiency = 0;
  if (ev.roamPct >= 25) capitalEfficiency += 9;
  else if (ev.roamPct >= 15) capitalEfficiency += 6;
  else if (ev.roamPct > 0) capitalEfficiency += 3;

  const paybackM = ev.diligence.equityPaybackMonth36 ?? ev.paybackPeriodOnInvestmentMonths;
  if (paybackM !== null && paybackM > 0) {
    if (paybackM <= 15) capitalEfficiency += 8;
    else if (paybackM <= 24) capitalEfficiency += 6;
    else if (paybackM <= 36) capitalEfficiency += 3;
    else capitalEfficiency += 1;
  } else if (ev.equityCapital <= 0 && ev.netProfitMonthly > 0) {
    capitalEfficiency += 6;
  }

  if (ev.diligence.npv36m > 0) {
    capitalEfficiency +=
      ev.diligence.irrAnnualPct !== null && ev.diligence.irrAnnualPct >= 25 ? 8 : 5;
  }

  let liquiditySafety = 0;
  // Ramp & Valley-of-Death Funded (8 pts)
  if (ev.initialCashSurplus >= 0 && ev.diligence.fundingGap === 0) {
    liquiditySafety += 8;
  } else if (ev.initialCashSurplus > 0) {
    liquiditySafety += 3;
  }
  // DSCR / Debt Safety (9 pts)
  if (ev.loanPrincipal <= 0) {
    if (ev.freeCashFlowAfterDebtMonthly > 0) liquiditySafety += 9;
  } else if (ev.diligence.dscr !== null) {
    if (ev.diligence.dscr >= 1.75) liquiditySafety += 9;
    else if (ev.diligence.dscr >= 1.4) liquiditySafety += 7;
    else if (ev.diligence.dscr >= 1.15) liquiditySafety += 4;
    else if (ev.diligence.dscr >= 1.0) liquiditySafety += 1;
  }
  // Margin of Safety above Break-Even (8 pts)
  if (ev.marginOfSafetyPct !== null) {
    if (ev.marginOfSafetyPct >= 30) liquiditySafety += 8;
    else if (ev.marginOfSafetyPct >= 15) liquiditySafety += 5;
    else if (ev.marginOfSafetyPct >= 0) liquiditySafety += 2;
  }

  const healthScore = Math.min(
    100,
    profitability + unitEconomics + capitalEfficiency + liquiditySafety
  );
  const healthRating: BusinessPredictionReport['healthRating'] =
    healthScore >= 75
      ? 'Strong & Scalable'
      : healthScore >= 55
      ? 'Healthy & Viable'
      : healthScore >= 35
      ? 'Needs Optimization'
      : 'High Risk / Loss-Making';

  // 3. BANKABLE & DILIGENCE DIAGNOSIS
  const strengths: string[] = [];
  const risks: string[] = [];
  const recommendations: string[] = [];

  if (ev.grossMarginPct >= gmBench.mid) {
    strengths.push(
      `Healthy Gross Margin (${ev.grossMarginPct.toFixed(1)}%) and Variable Contribution Margin (${ev.contributionMarginPct.toFixed(1)}%) for ${ARCHETYPE_LABELS[archetype]}.`
    );
  } else if (ev.netRevenueMonthly > 0) {
    risks.push(
      `Gross Margin (${ev.grossMarginPct.toFixed(1)}%) is below the ${gmBench.mid}% target for ${ARCHETYPE_LABELS[archetype]}.`
    );
    recommendations.push(
      'Increase average ticket via bundles/tiered SKUs or trim direct material and platform commission rates.'
    );
  }

  if (ev.diligence.dscr !== null) {
    if (ev.diligence.dscr >= 1.5) {
      strengths.push(
        `Bankable Debt Coverage: DSCR is ${ev.diligence.dscr.toFixed(2)}x (≥ 1.50x MSME bank benchmark) with ${ev.diligence.interestCoverage?.toFixed(1) ?? '—'}x interest cover.`
      );
    } else {
      risks.push(
        `Tight Debt Coverage: DSCR is ${ev.diligence.dscr.toFixed(2)}x (banks typically require ≥ 1.25x–1.50x for term/Mudra loans).`
      );
      recommendations.push(
        'Extend loan tenure, reduce debt principal with more owner equity, or boost EBITDA before applying for bank credit.'
      );
    }
  }

  if (ev.diligence.fundingGap > 0) {
    risks.push(
      `Valley-of-Death Cash Shortfall: During the ${ev.diligence.assumptions.rampUpMonths}-month startup ramp and ${ev.diligence.cashConversionCycleDays}-day cash cycle, peak cash need hits Month ${ev.diligence.valleyOfDeathMonth ?? 1} leaving a ${sym}${ev.diligence.fundingGap.toFixed(0)} funding gap.`
    );
    recommendations.push(
      `Raise ${sym}${ev.diligence.fundingGap.toFixed(0)} extra buffer before launch or negotiate stricter supplier AP / advance customer billing.`
    );
  } else if (ev.freeCashFlowAfterDebtMonthly > 0) {
    strengths.push(
      `Ramp Fully Funded: Zero capital shortfall across the 36-month startup ramp; generates ${sym}${ev.freeCashFlowAfterDebtMonthly.toFixed(0)}/mo steady-state FCF.`
    );
  }

  if (ev.blendedCac > 0 && ev.ltvToCacRatio >= 3) {
    strengths.push(
      `LTV:CAC ratio is ${ev.ltvToCacRatio.toFixed(2)}x with ${ev.cacPaybackMonths.toFixed(1)}-month payback (${ev.ordersPerCustomerPerMonth} orders/cust/mo).`
    );
  } else if (ev.blendedCac > 0) {
    risks.push(
      `LTV:CAC is ${ev.ltvToCacRatio.toFixed(2)}x (below 3.0x benchmark), limiting safe paid ad scaling.`
    );
    recommendations.push(
      'Increase repeat purchase frequency/retention or optimize ad funnels before scaling acquisition spend.'
    );
  }

  if (ev.marginOfSafetyPct !== null && ev.marginOfSafetyPct < 15) {
    risks.push(
      `Slim Margin of Safety (${ev.marginOfSafetyPct.toFixed(1)}%): A small dip in monthly demand pushes the business below operating break-even.`
    );
  } else if (ev.marginOfSafetyPct !== null && ev.marginOfSafetyPct >= 30) {
    strengths.push(
      `Resilient Margin of Safety: Volume sits ${ev.marginOfSafetyPct.toFixed(1)}% above operating break-even.`
    );
  }

  if (ev.diligence.cashConversionCycleDays > 30) {
    risks.push(
      `Long Cash Conversion Cycle (${ev.diligence.cashConversionCycleDays} days): ${sym}${ev.diligence.steadyStateWorkingCapitalTieUp.toFixed(0)} stays locked in receivables/stock.`
    );
    recommendations.push(
      'Shorten AR collection terms (upfront retainers / milestone billing) to free trapped working capital.'
    );
  }

  if (ev.capacityUtilizationPct !== null && ev.capacityUtilizationPct >= 90) {
    risks.push(
      `Near/Above Physical Capacity (${ev.capacityUtilizationPct.toFixed(0)}% of ${ev.diligence.assumptions.maxMonthlyCapacityUnits} max monthly units) — revenue upside requires adding units/staff.`
    );
  }

  if (ev.diligence.npv36m > 0 && ev.diligence.irrAnnualPct !== null) {
    strengths.push(
      `36-Month Equity NPV is +${sym}${ev.diligence.npv36m.toFixed(0)} (${ev.diligence.irrAnnualPct.toFixed(1)}% annualized IRR vs ${ev.diligence.assumptions.discountRateAnnualPct}% hurdle rate).`
    );
  } else if (ev.equityCapital > 0) {
    risks.push(
      `36-Month Equity NPV is ${sym}${ev.diligence.npv36m.toFixed(0)} at a ${ev.diligence.assumptions.discountRateAnnualPct}% hurdle rate — equity recovery takes longer than 36 months.`
    );
  }

  if (ev.totalHeadcount > 0 && ev.payrollPctOfRevenue > 45 && archetype !== 'services') {
    risks.push(
      `Payroll consumes ${ev.payrollPctOfRevenue.toFixed(1)}% of net revenue (${ev.totalHeadcount} staff).`
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'Preserve cash buffer above your Valley-of-Death peak need and reinvest 40–60% of post-debt surplus within your capacity ceiling.'
    );
  }

  // 4. 24-MONTH MULTI-SCENARIO FORECAST (Incorporating startup ramp & ramped cash balance!)
  const conservativeModel = cloneWithAdjustedBucket(
    {
      ...model,
      diligence: {
        ...ev.diligence.assumptions,
        rampUpMonths: Math.min(12, ev.diligence.assumptions.rampUpMonths + 2),
        startingVolumePct: Math.max(25, ev.diligence.assumptions.startingVolumePct - 10),
      },
      scaleConfig: {
        ...model.scaleConfig,
        projectionMonths: 24,
        reinvestPercentOfSurplus: Math.max(
          0,
          model.scaleConfig.reinvestPercentOfSurplus * 0.5
        ),
        cacInflationPct: model.scaleConfig.cacInflationPct + 15,
      },
    },
    { volumeMult: 0.85, adsMult: 1.1 }
  );

  const baseModel: BusinessModel = {
    ...model,
    scaleConfig: { ...model.scaleConfig, projectionMonths: 24 },
  };

  const optimisticModel = cloneWithAdjustedBucket(
    {
      ...model,
      diligence: {
        ...ev.diligence.assumptions,
        rampUpMonths: Math.max(1, ev.diligence.assumptions.rampUpMonths - 1),
        startingVolumePct: Math.min(90, ev.diligence.assumptions.startingVolumePct + 10),
      },
      scaleConfig: {
        ...model.scaleConfig,
        projectionMonths: 24,
        reinvestPercentOfSurplus: Math.min(
          85,
          model.scaleConfig.reinvestPercentOfSurplus + 15
        ),
        cacInflationPct: Math.max(0, model.scaleConfig.cacInflationPct - 8),
        economiesOfScalePct: model.scaleConfig.economiesOfScalePct + 2,
      },
    },
    { volumeMult: 1.15, cogsMult: 0.95 }
  );

  const evalCons = evaluateBusinessModel(conservativeModel);
  const evalBase = evaluateBusinessModel(baseModel);
  const evalOpt = evaluateBusinessModel(optimisticModel);

  const consTimeline = evalCons.scaleEvaluation.timeline;
  const baseTimeline = evalBase.scaleEvaluation.timeline;
  const optTimeline = evalOpt.scaleEvaluation.timeline;
  const dilSchedule = ev.diligence.diligenceSchedule36m;

  let cumulativeCash = -ev.equityCapital;
  let equityBreakEvenMonth: number | null = ev.equityCapital <= 0 ? 0 : null;

  const timeline24m: ScenarioMonth[] = baseTimeline.map((bPt, idx) => {
    const cPt = consTimeline[idx] ?? bPt;
    const oPt = optTimeline[idx] ?? bPt;
    const dRow = dilSchedule[idx];

    // Blend startup ramp discount in early ramp months with scale curve so Year 1 isn't artificially inflated
    const rampFactor = dRow ? dRow.rampPct / 100 : 1;
    const baseRevRamped = bPt.scaledRevenue * rampFactor;
    const consRevRamped = cPt.scaledRevenue * (evalCons.diligence.diligenceSchedule36m[idx]?.rampPct ?? 100) / 100;
    const optRevRamped = oPt.scaledRevenue * (evalOpt.diligence.diligenceSchedule36m[idx]?.rampPct ?? 100) / 100;

    const monthlyFcf = dRow
      ? dRow.freeCashFlowAfterDebt + Math.max(0, bPt.scaledNetProfit - ev.netProfitMonthly)
      : bPt.scaledNetProfit + ev.depreciationMonthly - ev.monthlyLoanPrincipalAvg;

    cumulativeCash += monthlyFcf;
    if (equityBreakEvenMonth === null && cumulativeCash >= 0) {
      equityBreakEvenMonth = bPt.month;
    }

    return {
      month: bPt.month,
      conservativeRevenue: consRevRamped,
      conservativeNetProfit: cPt.scaledNetProfit * (evalCons.diligence.diligenceSchedule36m[idx]?.rampPct ?? 100) / 100,
      baseRevenue: baseRevRamped,
      baseEbitda: dRow ? dRow.ebitda + Math.max(0, bPt.scaledEbitda - ev.ebitdaMonthly) : bPt.scaledEbitda,
      baseNetProfit: dRow ? dRow.netProfit + Math.max(0, bPt.scaledNetProfit - ev.netProfitMonthly) : bPt.scaledNetProfit,
      optimisticRevenue: optRevRamped,
      optimisticNetProfit: oPt.scaledNetProfit,
      cumulativeEquityRecovery: cumulativeCash,
      rampedCashBalance: dRow ? dRow.endingCashBalance : ev.initialCashSurplus,
    };
  });

  const summarizeScenario = (
    name: ScenarioSummary['name'],
    evalObj: FinancialEvaluation
  ): ScenarioSummary => {
    const sc = evalObj.scaleEvaluation.timeline;
    const dl = evalObj.diligence.diligenceSchedule36m;
    const revAt = (i: number) => ((dl[i]?.rampPct ?? 100) / 100) * (sc[i]?.scaledRevenue ?? 0);
    const ebitdaAt = (i: number) =>
      (dl[i]?.ebitda ?? 0) + Math.max(0, (sc[i]?.scaledEbitda ?? 0) - evalObj.ebitdaMonthly);
    const netAt = (i: number) =>
      (dl[i]?.netProfit ?? 0) + Math.max(0, (sc[i]?.scaledNetProfit ?? 0) - evalObj.netProfitMonthly);

    let y1Rev = 0,
      y1Eb = 0,
      y1Net = 0;
    let y2Rev = 0,
      y2Eb = 0,
      y2Net = 0;
    for (let i = 0; i < 12; i++) {
      y1Rev += revAt(i);
      y1Eb += ebitdaAt(i);
      y1Net += netAt(i);
    }
    for (let i = 12; i < 24; i++) {
      y2Rev += revAt(i);
      y2Eb += ebitdaAt(i);
      y2Net += netAt(i);
    }
    return {
      name,
      year1Revenue: y1Rev,
      year1Ebitda: y1Eb,
      year1NetProfit: y1Net,
      year2Revenue: y2Rev,
      year2Ebitda: y2Eb,
      year2NetProfit: y2Net,
      month24MonthlyRevenue: revAt(23),
      month24MonthlyNetProfit: netAt(23),
    };
  };

  const scenarios: ScenarioSummary[] = [
    summarizeScenario('Conservative', evalCons),
    summarizeScenario('Base Expected', evalBase),
    summarizeScenario('Optimistic', evalOpt),
  ];

  // 5. SENSITIVITY ANALYSIS
  const runSens = (
    lever: string,
    changeLabel: string,
    adjust: Parameters<typeof cloneWithAdjustedBucket>[1]
  ): SensitivityItem => {
    const res = evaluateBusinessModel(cloneWithAdjustedBucket(model, adjust));
    const delta = res.netProfitMonthly - ev.netProfitMonthly;
    return {
      lever,
      changeLabel,
      newMonthlyNetProfit: res.netProfitMonthly,
      deltaMonthlyNetProfit: delta,
      deltaAnnualNetProfit: delta * 12,
    };
  };

  const sensitivity: SensitivityItem[] = [
    runSens('Ticket Price', '+10% Pricing', { priceMult: 1.1 }),
    runSens('Sales Volume', '+15% Orders', { volumeMult: 1.15 }),
    runSens('Direct COGS', '−10% Unit Cost', { cogsMult: 0.9 }),
    runSens('Marketing Ads', '−15% Ad Spend', { adsMult: 0.85 }),
    runSens('Payroll & OpEx', '−10% Overhead', {
      opexMult: 0.9,
      employeeMult: 0.9,
    }),
    runSens('Downside Stress', '−15% Volume & +10% COGS', {
      volumeMult: 0.85,
      cogsMult: 1.1,
    }),
  ];

  return {
    completenessPct,
    isFullyFilled,
    checks,
    healthScore,
    healthRating,
    subScores: {
      profitability,
      unitEconomics,
      capitalEfficiency,
      liquiditySafety,
    },
    archetypeLabel: ARCHETYPE_LABELS[archetype],
    strengths,
    risks,
    recommendations,
    timeline24m,
    scenarios,
    sensitivity,
    equityBreakEvenMonth,
  };
}
