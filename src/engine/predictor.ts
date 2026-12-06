import { BusinessModel, FinancialEvaluation } from '../types/model';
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
  healthRating: 'Strong & Scalable' | 'Healthy & Viable' | 'Needs Optimization' | 'High Risk / Loss-Making';
  subScores: {
    profitability: number;
    unitEconomics: number;
    capitalEfficiency: number;
    liquiditySafety: number;
  };
  strengths: string[];
  risks: string[];
  recommendations: string[];
  timeline24m: ScenarioMonth[];
  scenarios: ScenarioSummary[];
  sensitivity: SensitivityItem[];
  equityBreakEvenMonth: number | null;
}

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

  // 1. DATA COMPLETENESS
  const checks: CompletenessCheck[] = [
    {
      id: 'chk_cap',
      label: 'Capital, Investment & Setup',
      filled: ev.totalFunding > 0 || ev.oneTimeSetupCost > 0,
      detail:
        ev.totalFunding > 0
          ? `${sym}${ev.totalFunding.toFixed(0)} funding configured`
          : 'Enter equity investment, loan, or setup costs',
    },
    {
      id: 'chk_rev',
      label: 'Ticket Pricing & Sales Volume',
      filled: ev.ticketPrice > 0 && ev.monthlyUnits > 0,
      detail:
        ev.ticketPrice > 0 && ev.monthlyUnits > 0
          ? `${sym}${ev.ticketPrice.toFixed(0)} × ${ev.monthlyUnits} units/mo`
          : 'Enter ticket price and monthly unit volume',
    },
    {
      id: 'chk_cogs',
      label: 'Direct Costs & COGS',
      filled: ev.totalCogsMonthly > 0,
      detail:
        ev.totalCogsMonthly > 0
          ? `${sym}${ev.totalCogsMonthly.toFixed(0)}/mo (${ev.grossMarginPct.toFixed(1)}% GM)`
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
      label: 'Taxes & Depreciation',
      filled: ev.taxRatePct > 0 || ev.depreciationMonthly > 0,
      detail:
        ev.taxRatePct > 0 || ev.depreciationMonthly > 0
          ? `${ev.taxRatePct.toFixed(1)}% tax · ${sym}${ev.depreciationMonthly.toFixed(0)}/mo D&A`
          : 'Configure tax rate or asset depreciation life',
    },
  ];

  const filledCount = checks.filter((c) => c.filled).length;
  const completenessPct = Math.round((filledCount / checks.length) * 100);
  const isFullyFilled =
    checks[0].filled && checks[1].filled && checks[4].filled;

  // 2. HEALTH SCORE (0 - 100)
  let profitability = 0;
  if (ev.netRevenueMonthly > 0) {
    if (ev.grossMarginPct >= 60) profitability += 10;
    else if (ev.grossMarginPct >= 40) profitability += 7;
    else if (ev.grossMarginPct >= 20) profitability += 4;

    if (ev.ebitdaMarginPct >= 20) profitability += 8;
    else if (ev.ebitdaMarginPct >= 10) profitability += 5;
    else if (ev.ebitdaMarginPct > 0) profitability += 2;

    if (ev.netProfitMarginPct >= 15) profitability += 7;
    else if (ev.netProfitMarginPct >= 5) profitability += 4;
    else if (ev.netProfitMarginPct > 0) profitability += 2;
  }

  let unitEconomics = 0;
  if (ev.contributionMarginPct >= 50) unitEconomics += 10;
  else if (ev.contributionMarginPct >= 30) unitEconomics += 6;
  else if (ev.contributionMarginPct > 0) unitEconomics += 3;

  if (ev.blendedCac === 0 && ev.netRevenueMonthly > 0) {
    unitEconomics += 15;
  } else if (ev.ltvToCacRatio >= 4) {
    unitEconomics += 15;
  } else if (ev.ltvToCacRatio >= 3) {
    unitEconomics += 12;
  } else if (ev.ltvToCacRatio >= 2) {
    unitEconomics += 7;
  } else if (ev.ltvToCacRatio >= 1) {
    unitEconomics += 3;
  }

  let capitalEfficiency = 0;
  if (ev.roamPct >= 30) capitalEfficiency += 13;
  else if (ev.roamPct >= 15) capitalEfficiency += 10;
  else if (ev.roamPct > 0) capitalEfficiency += 5;

  if (ev.paybackPeriodOnInvestmentMonths !== null) {
    if (ev.paybackPeriodOnInvestmentMonths <= 12) capitalEfficiency += 12;
    else if (ev.paybackPeriodOnInvestmentMonths <= 24) capitalEfficiency += 9;
    else if (ev.paybackPeriodOnInvestmentMonths <= 36) capitalEfficiency += 5;
    else capitalEfficiency += 2;
  }

  let liquiditySafety = 0;
  if (ev.initialCashSurplus > 0) liquiditySafety += 8;
  if (ev.freeCashFlowAfterDebtMonthly > 0) liquiditySafety += 9;
  if (
    ev.breakEvenUnitsMonthly !== null &&
    ev.monthlyUnits >= ev.breakEvenUnitsMonthly * 1.25
  ) {
    liquiditySafety += 8;
  } else if (
    ev.breakEvenUnitsMonthly !== null &&
    ev.monthlyUnits >= ev.breakEvenUnitsMonthly
  ) {
    liquiditySafety += 4;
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

  // 3. DIAGNOSIS
  const strengths: string[] = [];
  const risks: string[] = [];
  const recommendations: string[] = [];

  if (ev.grossMarginPct >= 50) {
    strengths.push(
      `Strong Gross Margin (${ev.grossMarginPct.toFixed(1)}%) creates healthy room for customer acquisition and team payroll.`
    );
  } else if (ev.netRevenueMonthly > 0) {
    risks.push(
      `Gross Margin (${ev.grossMarginPct.toFixed(1)}%) is lean — direct costs absorb most of each sale.`
    );
    recommendations.push(
      'Increase ticket price via bundling/upsells or negotiate lower unit COGS/fulfillment rates.'
    );
  }

  if (ev.blendedCac > 0 && ev.ltvToCacRatio >= 3) {
    strengths.push(
      `LTV:CAC ratio is ${ev.ltvToCacRatio.toFixed(2)}x with ${ev.cacPaybackMonths.toFixed(1)}-month CAC payback.`
    );
  } else if (ev.blendedCac > 0) {
    risks.push(
      `LTV:CAC is ${ev.ltvToCacRatio.toFixed(2)}x (below 3.0x benchmark), limiting safe paid ad scaling.`
    );
    recommendations.push(
      'Improve retention/repeat purchases or optimize ad creatives to bring Blended CAC down.'
    );
  }

  if (ev.ebitdaMonthly > 0 && ev.freeCashFlowAfterDebtMonthly > 0) {
    strengths.push(
      `Positive Free Cash Flow (${sym}${ev.freeCashFlowAfterDebtMonthly.toFixed(0)}/mo after debt) supports self-funded reinvestment.`
    );
  } else {
    risks.push(
      `Post-debt Free Cash Flow is ${sym}${ev.freeCashFlowAfterDebtMonthly.toFixed(0)}/mo — business currently consumes cash or barely breaks even.`
    );
    recommendations.push(
      'Reduce fixed OpEx/headcount ramp or reach break-even volume before taking on additional debt or ad spend.'
    );
  }

  if (ev.roamPct >= 20) {
    strengths.push(
      `High ROAM (${ev.roamPct.toFixed(1)}%) and ${ev.assetTurnoverAnnual.toFixed(2)}x asset turnover show productive use of capital.`
    );
  }

  if (ev.breakEvenUnitsMonthly !== null && ev.monthlyUnits < ev.breakEvenUnitsMonthly) {
    risks.push(
      `Current sales (${ev.monthlyUnits} units/mo) sit below the ${Math.ceil(ev.breakEvenUnitsMonthly)}-unit break-even threshold.`
    );
  }

  if (ev.totalHeadcount > 0 && ev.payrollPctOfRevenue > 40) {
    risks.push(
      `Payroll consumes ${ev.payrollPctOfRevenue.toFixed(1)}% of net revenue (${ev.totalHeadcount} staff).`
    );
    recommendations.push(
      'Delay new hires until revenue per employee rises or automate repetitive fulfillment tasks.'
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'Maintain cash reserve discipline and reinvest 40–60% of post-debt surplus into your highest-ROAS acquisition channels.'
    );
  }

  // 4. 24-MONTH MULTI-SCENARIO FORECAST
  const conservativeModel = cloneWithAdjustedBucket(
    {
      ...model,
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

  let cumulativeCash = -ev.equityCapital;
  let equityBreakEvenMonth: number | null = ev.equityCapital <= 0 ? 0 : null;

  const timeline24m: ScenarioMonth[] = baseTimeline.map((bPt, idx) => {
    const cPt = consTimeline[idx] ?? bPt;
    const oPt = optTimeline[idx] ?? bPt;

    const monthlyFcf =
      bPt.scaledNetProfit + ev.depreciationMonthly - ev.monthlyLoanPrincipalAvg;
    cumulativeCash += monthlyFcf;
    if (equityBreakEvenMonth === null && cumulativeCash >= 0) {
      equityBreakEvenMonth = bPt.month;
    }

    return {
      month: bPt.month,
      conservativeRevenue: cPt.scaledRevenue,
      conservativeNetProfit: cPt.scaledNetProfit,
      baseRevenue: bPt.scaledRevenue,
      baseEbitda: bPt.scaledEbitda,
      baseNetProfit: bPt.scaledNetProfit,
      optimisticRevenue: oPt.scaledRevenue,
      optimisticNetProfit: oPt.scaledNetProfit,
      cumulativeEquityRecovery: cumulativeCash,
    };
  });

  const summarize = (
    name: ScenarioSummary['name'],
    pts: typeof baseTimeline
  ): ScenarioSummary => {
    const y1 = pts.slice(0, 12);
    const y2 = pts.slice(12, 24);
    const last = pts[pts.length - 1];
    return {
      name,
      year1Revenue: y1.reduce((a, p) => a + p.scaledRevenue, 0),
      year1Ebitda: y1.reduce((a, p) => a + p.scaledEbitda, 0),
      year1NetProfit: y1.reduce((a, p) => a + p.scaledNetProfit, 0),
      year2Revenue: y2.reduce((a, p) => a + p.scaledRevenue, 0),
      year2Ebitda: y2.reduce((a, p) => a + p.scaledEbitda, 0),
      year2NetProfit: y2.reduce((a, p) => a + p.scaledNetProfit, 0),
      month24MonthlyRevenue: last ? last.scaledRevenue : 0,
      month24MonthlyNetProfit: last ? last.scaledNetProfit : 0,
    };
  };

  const scenarios: ScenarioSummary[] = [
    summarize('Conservative', consTimeline),
    summarize('Base Expected', baseTimeline),
    summarize('Optimistic', optTimeline),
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
    strengths,
    risks,
    recommendations,
    timeline24m,
    scenarios,
    sensitivity,
    equityBreakEvenMonth,
  };
}
