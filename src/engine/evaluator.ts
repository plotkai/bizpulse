import {
  BusinessModel,
  CalculationStep,
  FieldBucket,
  FinancialEvaluation,
  ModelField,
  ModelSection,
  ScaleMonthPoint,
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

function toOneTime(field: ModelField): number {
  const v = Number.isFinite(field.value) ? field.value : 0;
  if (field.frequency === 'one_time') return v;
  if (field.frequency === 'annual') return v;
  if (field.frequency === 'monthly') return v;
  return v;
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

function computeLoanEmi(principal: number, annualRatePct: number, tenureMonths: number): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r <= 0) {
    return principal / tenureMonths;
  }
  const factor = Math.pow(1 + r, tenureMonths);
  return (principal * r * factor) / (factor - 1);
}

export function evaluateBusinessModel(model: BusinessModel): FinancialEvaluation {
  const allFields = collectFields(model.sections);

  // 1. CAPITAL, SETUP & DEBT
  const equityCapital = allFields
    .filter((f) => f.bucket === 'equity_capital')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const loanPrincipal = allFields
    .filter((f) => f.bucket === 'debt_principal')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const annualInterestRatePct = Math.max(0, sumRawBucket(allFields, 'debt_rate_annual'));
  const loanTenureMonths = Math.max(0, sumRawBucket(allFields, 'debt_tenure_months'));

  const oneTimeSetupCost = allFields
    .filter((f) => f.bucket === 'one_time_capex')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const workingCapitalAndManagedExtra = allFields
    .filter((f) => f.bucket === 'managed_asset')
    .reduce((acc, f) => acc + toOneTime(f), 0);

  const totalFunding = equityCapital + loanPrincipal;
  const initialCashSurplus = totalFunding - oneTimeSetupCost;
  const workingCapitalReserve = workingCapitalAndManagedExtra;
  const totalManagedAssets = Math.max(
    0,
    oneTimeSetupCost + workingCapitalReserve
  );

  const monthlyLoanEmi = computeLoanEmi(loanPrincipal, annualInterestRatePct, loanTenureMonths);
  const totalLoanPayments = loanTenureMonths > 0 ? monthlyLoanEmi * loanTenureMonths : 0;
  const totalLoanInterest = Math.max(0, totalLoanPayments - loanPrincipal);
  const monthlyLoanInterestAvg =
    loanTenureMonths > 0 ? totalLoanInterest / loanTenureMonths : 0;
  const monthlyLoanPrincipalAvg =
    loanTenureMonths > 0 ? loanPrincipal / loanTenureMonths : 0;

  // 2. REVENUE & UNIT VOLUME
  const ticketPrice = Math.max(0, sumRawBucket(allFields, 'revenue_price'));
  const monthlyUnits = Math.max(0, sumRawBucket(allFields, 'revenue_volume'));
  const customerLifespanMonths = Math.max(
    1,
    sumRawBucket(allFields, 'retention_months') || 1
  );

  const grossProductRevenueMonthly = ticketPrice * monthlyUnits;

  const additionalRecurringRevenueMonthly = allFields
    .filter((f) => f.bucket === 'revenue_recurring')
    .reduce((acc, f) => acc + toMonthly(f, monthlyUnits, monthlyUnits, grossProductRevenueMonthly), 0);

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
  const effectiveAov = safeDiv(netRevenueMonthly, monthlyUnits, ticketPrice);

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

  // 4. COGS & GROSS MARGIN
  const directCogsMonthly = allFields
    .filter((f) => f.bucket === 'cogs_direct')
    .reduce((acc, f) => acc + toMonthly(f, monthlyUnits, monthlyUnits, netRevenueMonthly), 0);

  const cogsRatePct = Math.max(0, sumRawBucket(allFields, 'cogs_rate'));
  const variableFeeCogsMonthly = netRevenueMonthly * (cogsRatePct / 100);

  const totalCogsMonthly =
    directCogsMonthly + variableFeeCogsMonthly + payrollCogsMonthly;
  const totalCogsAnnual = totalCogsMonthly * 12;
  const cogsPerUnit = safeDiv(totalCogsMonthly, monthlyUnits, 0);

  const grossProfitMonthly = netRevenueMonthly - totalCogsMonthly;
  const grossProfitAnnual = grossProfitMonthly * 12;
  const grossMarginPct = safeDiv(grossProfitMonthly, netRevenueMonthly, 0) * 100;

  // 4. MARKETING, ADS & CAC
  const adSpendMonthlyRaw = allFields
    .filter((f) => f.bucket === 'marketing_ad_spend')
    .reduce((acc, f) => acc + toMonthly(f, monthlyUnits, monthlyUnits, netRevenueMonthly), 0);

  const paidCustomersRaw = Math.max(
    0,
    sumRawBucket(allFields, 'marketing_paid_customers')
  );
  const directCacInput = Math.max(
    0,
    sumRawBucket(allFields, 'marketing_cac_direct')
  );

  // Resolve Ad Spend vs Paid Customers vs Direct CAC cleanly
  let adSpendMonthly = adSpendMonthlyRaw;
  let paidCustomersAcquiredMonthly = paidCustomersRaw;

  if (paidCustomersAcquiredMonthly === 0 && directCacInput > 0 && adSpendMonthly > 0) {
    paidCustomersAcquiredMonthly = adSpendMonthly / directCacInput;
  } else if (adSpendMonthly === 0 && directCacInput > 0 && paidCustomersAcquiredMonthly > 0) {
    adSpendMonthly = directCacInput * paidCustomersAcquiredMonthly;
  } else if (adSpendMonthly === 0 && directCacInput > 0 && paidCustomersAcquiredMonthly === 0) {
    paidCustomersAcquiredMonthly = monthlyUnits;
    adSpendMonthly = directCacInput * paidCustomersAcquiredMonthly;
  }

  const salesCommissionRatePct = Math.max(
    0,
    sumRawBucket(allFields, 'marketing_commission_rate')
  );
  const salesCommissionMonthly =
    netRevenueMonthly * (salesCommissionRatePct / 100);

  const otherMarketingMonthly = 0; // folded into marketing_ad_spend buckets for simplicity
  const totalMarketingMonthly =
    adSpendMonthly + salesCommissionMonthly + payrollMarketingMonthly;

  const customerBaseForBlended =
    paidCustomersAcquiredMonthly > 0 ? paidCustomersAcquiredMonthly : monthlyUnits;

  const paidCac =
    paidCustomersAcquiredMonthly > 0
      ? safeDiv(adSpendMonthly, paidCustomersAcquiredMonthly, 0)
      : directCacInput;

  const blendedCac =
    customerBaseForBlended > 0
      ? safeDiv(totalMarketingMonthly, customerBaseForBlended, 0)
      : directCacInput;

  const roas = adSpendMonthly > 0 ? safeDiv(netRevenueMonthly, adSpendMonthly, 0) : 0;

  const contributionMarginPerUnit =
    effectiveAov - cogsPerUnit - safeDiv(salesCommissionMonthly, monthlyUnits, 0);
  const contributionMarginPct =
    effectiveAov > 0 ? safeDiv(contributionMarginPerUnit, effectiveAov, 0) * 100 : 0;

  const monthlyGrossProfitPerUnit = safeDiv(grossProfitMonthly, monthlyUnits, 0);
  const ltv = Math.max(0, monthlyGrossProfitPerUnit * customerLifespanMonths);
  const ltvToCacRatio = blendedCac > 0 ? safeDiv(ltv, blendedCac, 0) : 0;
  const cacPaybackMonths =
    monthlyGrossProfitPerUnit > 0 && blendedCac > 0
      ? blendedCac / monthlyGrossProfitPerUnit
      : 0;

  // 5. OPERATING EXPENSES (OPEX)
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

  // 6. EBITDA, DEPRECIATION, EBIT, INTEREST, TAX, NET PROFIT & ROAM
  const ebitdaMonthly = grossProfitMonthly - totalMarketingMonthly - totalOpexMonthly;
  const ebitdaAnnual = ebitdaMonthly * 12;
  const ebitdaMarginPct = safeDiv(ebitdaMonthly, netRevenueMonthly, 0) * 100;

  const depLifeYears = sumRawBucket(allFields, 'depreciation_life_years');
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
  const taxRatePct = Math.min(100, Math.max(0, sumRawBucket(allFields, 'tax_rate')));
  const taxMonthly = ebtMonthly > 0 ? ebtMonthly * (taxRatePct / 100) : 0;
  const taxAnnual = taxMonthly * 12;

  const netProfitMonthly = ebtMonthly - taxMonthly;
  const netProfitAnnual = netProfitMonthly * 12;
  const netProfitMarginPct = safeDiv(netProfitMonthly, netRevenueMonthly, 0) * 100;

  // CASH FLOW, BREAK-EVEN & CAPITAL EFFICIENCY
  const operatingCashFlowMonthly = netProfitMonthly + depreciationMonthly;
  const freeCashFlowAfterDebtMonthly =
    operatingCashFlowMonthly - monthlyLoanPrincipalAvg;

  const burnRateMonthly =
    freeCashFlowAfterDebtMonthly < 0 ? Math.abs(freeCashFlowAfterDebtMonthly) : 0;
  const runwayMonths =
    burnRateMonthly > 0
      ? Math.max(0, (initialCashSurplus + workingCapitalReserve) / burnRateMonthly)
      : null;

  // Fixed monthly burden before units = OpEx + AdSpend + LoanEMI (or Interest+Principal)
  const fixedMonthlyBurden = totalOpexMonthly + adSpendMonthly + monthlyLoanEmi;
  const breakEvenUnitsMonthly =
    contributionMarginPerUnit > 0
      ? fixedMonthlyBurden / contributionMarginPerUnit
      : null;
  const breakEvenRevenueMonthly =
    breakEvenUnitsMonthly !== null ? breakEvenUnitsMonthly * effectiveAov : null;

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
  // ROAM = Net Profit Margin * Asset Turnover = Annual Net Profit / Total Managed Assets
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

  // BUILD PER-SECTION CALCULATIONS
  const sectionResults: Record<string, SectionCalculationResult> = {};

  for (const section of model.sections) {
    sectionResults[section.id] = buildSectionCalculations(section, {
      equityCapital,
      loanPrincipal,
      totalFunding,
      oneTimeSetupCost,
      workingCapitalReserve,
      totalManagedAssets: effectiveManagedAssets,
      initialCashSurplus,
      annualInterestRatePct,
      loanTenureMonths,
      monthlyLoanEmi,
      monthlyLoanInterestAvg,
      monthlyLoanPrincipalAvg,
      totalLoanInterest,
      ticketPrice,
      monthlyUnits,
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
      cogsPerUnit,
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
      currencySymbol: model.currency.symbol,
    });
  }

  // FULL P&L WATERFALL STEPS
  const pnlWaterfall: CalculationStep[] = [
    {
      id: 'wf_gross_rev',
      label: 'Gross Revenue (Monthly)',
      keyword: 'Gross Revenue',
      formula: 'Ticket Price × Monthly Units + Recurring Revenue',
      expression: `${model.currency.symbol}${ticketPrice.toFixed(0)} × ${monthlyUnits} + ${model.currency.symbol}${additionalRecurringRevenueMonthly.toFixed(0)}`,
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
      expression: `${model.currency.symbol}${totalGrossRevenueMonthly.toFixed(0)} × ${discountRefundRatePct.toFixed(1)}%`,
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
      expression: `${model.currency.symbol}${totalGrossRevenueMonthly.toFixed(0)} − ${model.currency.symbol}${discountRefundAmountMonthly.toFixed(0)}`,
      result: netRevenueMonthly,
      unit: 'currency',
      highlight: 'accent',
      explanation: 'Actual top-line revenue retained by the business.',
    },
    {
      id: 'wf_cogs',
      label: 'Less: Cost of Goods Sold (COGS)',
      keyword: 'COGS',
      formula: 'Direct Unit/Material Costs + Payment Fees + Direct Delivery Payroll',
      expression: `${model.currency.symbol}${directCogsMonthly.toFixed(0)} + ${model.currency.symbol}${variableFeeCogsMonthly.toFixed(0)} + ${model.currency.symbol}${payrollCogsMonthly.toFixed(0)}`,
      result: -totalCogsMonthly,
      unit: 'currency',
      highlight: 'negative',
      explanation: 'Direct variable costs and fulfillment payroll required to deliver orders.',
    },
    {
      id: 'wf_gross_profit',
      label: 'Gross Profit',
      keyword: 'Gross Margin',
      formula: 'Net Revenue − Total COGS',
      expression: `${model.currency.symbol}${netRevenueMonthly.toFixed(0)} − ${model.currency.symbol}${totalCogsMonthly.toFixed(0)} (${grossMarginPct.toFixed(1)}%)`,
      result: grossProfitMonthly,
      unit: 'currency',
      highlight: grossProfitMonthly >= 0 ? 'positive' : 'negative',
      explanation: `Gross Margin is ${grossMarginPct.toFixed(1)}%. Funds marketing, overheads, debt, and profit.`,
    },
    {
      id: 'wf_marketing',
      label: 'Less: Marketing, Ads, Sales Commission & Growth Team',
      keyword: 'CAC',
      formula: 'Ad Spend + Sales Commissions + Sales/Marketing Payroll',
      expression: `${model.currency.symbol}${adSpendMonthly.toFixed(0)} + ${model.currency.symbol}${salesCommissionMonthly.toFixed(0)} + ${model.currency.symbol}${payrollMarketingMonthly.toFixed(0)}`,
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
      expression: `${model.currency.symbol}${payrollOpexMonthly.toFixed(0)} payroll + ${model.currency.symbol}${opexFieldsMonthly.toFixed(0)} overhead`,
      result: -totalOpexMonthly,
      unit: 'currency',
      highlight: 'negative',
      explanation: 'Ongoing payroll and overhead needed to keep the business running.',
    },
    {
      id: 'wf_ebitda',
      label: 'EBITDA (Operating Cash Earnings)',
      keyword: 'EBITDA',
      formula: 'Gross Profit − Marketing & Ads − OpEx',
      expression: `${model.currency.symbol}${grossProfitMonthly.toFixed(0)} − ${model.currency.symbol}${totalMarketingMonthly.toFixed(0)} − ${model.currency.symbol}${totalOpexMonthly.toFixed(0)}`,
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
      expression: `${model.currency.symbol}${autoDepMonthly.toFixed(0)} + ${model.currency.symbol}${depManualMonthly.toFixed(0)}`,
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
      expression: `${model.currency.symbol}${ebitdaMonthly.toFixed(0)} − ${model.currency.symbol}${depreciationMonthly.toFixed(0)}`,
      result: ebitMonthly,
      unit: 'currency',
      highlight: ebitMonthly >= 0 ? 'positive' : 'negative',
      explanation: `EBIT Margin is ${ebitMarginPct.toFixed(1)}%.`,
    },
    {
      id: 'wf_interest',
      label: 'Less: Loan Interest Expense',
      keyword: 'EMI / Debt Service',
      formula: 'Total Loan Interest ÷ Tenure Months',
      expression: `${model.currency.symbol}${totalLoanInterest.toFixed(0)} ÷ ${loanTenureMonths || 1} mo`,
      result: -monthlyLoanInterestAvg,
      unit: 'currency',
      highlight: monthlyLoanInterestAvg > 0 ? 'negative' : 'neutral',
      explanation: 'Financing cost of debt capital.',
    },
    {
      id: 'wf_tax',
      label: 'Less: Corporate Income Tax',
      keyword: 'Net Profit',
      formula: 'Max(0, EBT) × Tax Rate %',
      expression: `${model.currency.symbol}${Math.max(0, ebtMonthly).toFixed(0)} × ${taxRatePct.toFixed(1)}%`,
      result: -taxMonthly,
      unit: 'currency',
      highlight: taxMonthly > 0 ? 'negative' : 'neutral',
      explanation: 'Estimated monthly income tax provision on positive pre-tax profit.',
    },
    {
      id: 'wf_net_profit',
      label: 'Net Profit (Bottom Line)',
      keyword: 'Net Profit',
      formula: 'EBIT − Interest − Taxes',
      expression: `${model.currency.symbol}${ebitMonthly.toFixed(0)} − ${model.currency.symbol}${monthlyLoanInterestAvg.toFixed(0)} − ${model.currency.symbol}${taxMonthly.toFixed(0)}`,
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
      expression: `${model.currency.symbol}${netProfitMonthly.toFixed(0)} + ${model.currency.symbol}${depreciationMonthly.toFixed(0)} − ${model.currency.symbol}${monthlyLoanPrincipalAvg.toFixed(0)}`,
      result: freeCashFlowAfterDebtMonthly,
      unit: 'currency',
      highlight: freeCashFlowAfterDebtMonthly >= 0 ? 'positive' : 'negative',
      explanation: 'True monthly spendable cash surplus available for reserve building, owner payout, or reinvestment.',
    },
  ];

  // SCALE & REINVESTMENT EVALUATION
  const scaleEvaluation = evaluateScalePotential(model, {
    netRevenueMonthly,
    totalCogsMonthly,
    totalMarketingMonthly,
    totalOpexMonthly,
    monthlyLoanEmi,
    monthlyLoanPrincipalAvg,
    monthlyLoanInterestAvg,
    depreciationMonthly,
    freeCashFlowAfterDebtMonthly,
    initialCashSurplus,
    workingCapitalReserve,
    grossMarginPct,
    effectiveAov,
    cogsPerUnit,
    salesCommissionRatePct,
    taxRatePct,
    monthlyUnits,
    paidCac,
    blendedCac,
    ltvToCacRatio,
    customerLifespanMonths,
    netProfitMonthly,
    ebitdaMonthly,
    loanPrincipal,
  });

  return {
    equityCapital,
    loanPrincipal,
    totalFunding,
    oneTimeSetupCost,
    workingCapitalReserve,
    totalManagedAssets: effectiveManagedAssets,
    initialCashSurplus,
    annualInterestRatePct,
    loanTenureMonths,
    monthlyLoanEmi,
    monthlyLoanInterestAvg,
    monthlyLoanPrincipalAvg,
    totalLoanInterest,
    ticketPrice,
    monthlyUnits,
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
    grossProfitMonthly,
    grossProfitAnnual,
    grossMarginPct,
    contributionMarginPerUnit,
    contributionMarginPct,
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
    paybackPeriodOnInvestmentMonths,
    assetTurnoverAnnual,
    roamPct,
    roiAnnualPct,
    roicAnnualPct,
    sectionResults,
    pnlWaterfall,
    scaleEvaluation,
  };
}

function evaluateScalePotential(
  model: BusinessModel,
  m: {
    netRevenueMonthly: number;
    totalCogsMonthly: number;
    totalMarketingMonthly: number;
    totalOpexMonthly: number;
    monthlyLoanEmi: number;
    monthlyLoanPrincipalAvg: number;
    monthlyLoanInterestAvg: number;
    depreciationMonthly: number;
    freeCashFlowAfterDebtMonthly: number;
    initialCashSurplus: number;
    workingCapitalReserve: number;
    grossMarginPct: number;
    effectiveAov: number;
    cogsPerUnit: number;
    salesCommissionRatePct: number;
    taxRatePct: number;
    monthlyUnits: number;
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
  const currentInitialReserve = Math.max(0, m.initialCashSurplus + m.workingCapitalReserve);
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
    if (m.grossMarginPct < 40) {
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
        `Your cash buffer (${sym}${currentInitialReserve.toFixed(
          0
        )}) already exceeds your ${cfg.minCashReserveMonths}-month safety threshold (${sym}${requiredSafetyReserve.toFixed(
          0
        )}), so reinvestment can begin immediately.`
      );
    } else {
      readinessExplanation.push(
        `You only need ~${monthsToBuildSafetyReserve.toFixed(
          1
        )} months of surplus to reach your ${cfg.minCashReserveMonths}-month safety reserve (${sym}${requiredSafetyReserve.toFixed(
          0
        )}), after which compounding starts.`
      );
    }
    if (effectiveAcquisitionCac > 0) {
      readinessExplanation.push(
        `With LTV:CAC at ${m.ltvToCacRatio.toFixed(2)}x and Gross Margin at ${m.grossMarginPct.toFixed(
          1
        )}%, every ${sym}1 reinvested in acquisition generates high-margin compounding returns.`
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
    incrementalCustomersPerMonth * m.effectiveAov;

  // Simulate N months (baseline vs profit-reinvested compounding)
  const months = Math.min(36, Math.max(6, cfg.projectionMonths || 24));
  const timeline: ScaleMonthPoint[] = [];

  let cumulativeCashReserve = currentInitialReserve;
  let remainingDebt = m.loanPrincipal;
  let totalProductInvested = 0;
  const activeCohorts: { remainingMonths: number; units: number }[] = [];
  let projectedCumulativeProfitGain = 0;

  for (let month = 1; month <= months; month++) {
    // Active incremental units from prior reinvested cohorts
    let activeIncrementalUnits = 0;
    for (let i = activeCohorts.length - 1; i >= 0; i--) {
      if (activeCohorts[i].remainingMonths > 0) {
        activeIncrementalUnits += activeCohorts[i].units;
        activeCohorts[i].remainingMonths -= 1;
      } else {
        activeCohorts.splice(i, 1);
      }
    }

    const totalUnitsThisMonth = m.monthlyUnits + activeIncrementalUnits;
    const scaleFactor =
      m.monthlyUnits > 0 ? totalUnitsThisMonth / m.monthlyUnits : 1;

    // Economies of scale reduce unit COGS slightly as scaleFactor grows
    const cogsImprovement = Math.min(
      0.2,
      Math.max(0, (scaleFactor - 1) * (cfg.economiesOfScalePct / 100) + (totalProductInvested > 0 ? 0.01 : 0))
    );
    const effectiveUnitCogs = m.cogsPerUnit * (1 - cogsImprovement);

    // Semi-stepped OpEx: OpEx grows gently (20% elasticity) with scale so operating leverage is realistic
    const scaledOpex = m.totalOpexMonthly * (1 + Math.max(0, scaleFactor - 1) * 0.2);

    const scaledRevenue = totalUnitsThisMonth * m.effectiveAov;
    const scaledCogs =
      totalUnitsThisMonth * effectiveUnitCogs +
      scaledRevenue * (m.salesCommissionRatePct / 100);
    const scaledGrossProfit = scaledRevenue - scaledCogs;
    const scaledEbitda =
      scaledGrossProfit - m.totalMarketingMonthly - scaledOpex;
    const scaledEbit = scaledEbitda - m.depreciationMonthly;

    const currentInterest =
      remainingDebt > 0 ? m.monthlyLoanInterestAvg * Math.min(1, remainingDebt / Math.max(1, m.loanPrincipal)) : 0;
    const scaledEbt = scaledEbit - currentInterest;
    const scaledTax = scaledEbt > 0 ? scaledEbt * (m.taxRatePct / 100) : 0;
    const scaledNetProfit = scaledEbt - scaledTax;

    const principalDue =
      remainingDebt > 0 ? Math.min(remainingDebt, m.monthlyLoanPrincipalAvg) : 0;
    const monthCashFlow =
      scaledNetProfit + m.depreciationMonthly - principalDue;
    remainingDebt = Math.max(0, remainingDebt - principalDue);

    // Decide how much of this month's surplus gets reinvested vs held in cash reserve
    let reinvestedCapital = 0;
    let newPaidCustomersFromReinvest = 0;

    // Effective CAC grows modestly with scale (diminishing ad returns)
    const effectiveCacThisMonth =
      effectiveAcquisitionCac *
      (1 + Math.max(0, scaleFactor - 1) * (cfg.cacInflationPct / 100));

    if (monthCashFlow > 0) {
      if (cumulativeCashReserve < requiredSafetyReserve) {
        const needed = requiredSafetyReserve - cumulativeCashReserve;
        const toReserve = Math.min(needed, monthCashFlow);
        cumulativeCashReserve += toReserve;
        const excessAfterReserve = monthCashFlow - toReserve;
        if (excessAfterReserve > 0 && hasMarginalUnitEconomics) {
          reinvestedCapital =
            excessAfterReserve * (cfg.reinvestPercentOfSurplus / 100);
          cumulativeCashReserve += excessAfterReserve - reinvestedCapital;
        }
      } else if (hasMarginalUnitEconomics) {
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
        activeCohorts.push({
          remainingMonths: Math.max(1, Math.round(m.customerLifespanMonths)),
          units: newPaidCustomersFromReinvest,
        });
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
        label: 'Day-1 Cash Buffer After One-Time Setup',
        formula: 'Total Capital − One-Time Setup / CapEx',
        expression: `${sym}${ctx.totalFunding.toFixed(0)} − ${sym}${ctx.oneTimeSetupCost.toFixed(0)}`,
        result: ctx.initialCashSurplus,
        unit: 'currency',
        highlight: ctx.initialCashSurplus >= 0 ? 'positive' : 'negative',
        explanation: 'Remaining cash available on Day 1 after paying one-time setup expenses.',
      },
      {
        id: 'cap_emi',
        label: 'Monthly Loan Payment (EMI)',
        keyword: 'EMI / Debt Service',
        formula: 'Amortized Monthly Principal + Interest over Tenure',
        expression: `${sym}${ctx.loanPrincipal.toFixed(0)} @ ${ctx.annualInterestRatePct}% for ${ctx.loanTenureMonths} mo`,
        result: ctx.monthlyLoanEmi,
        unit: 'currency',
        highlight: ctx.monthlyLoanEmi > 0 ? 'neutral' : 'neutral',
        explanation: `Includes ~${sym}${ctx.monthlyLoanInterestAvg.toFixed(
          0
        )}/mo interest and ~${sym}${ctx.monthlyLoanPrincipalAvg.toFixed(0)}/mo principal.`,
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
        explanation: 'Asset base used in the Return on Assets Managed (ROAM) efficiency ratio.',
      }
    );

    if (ctx.initialCashSurplus < 0) {
      warnings.push(
        `Funding shortfall of ${sym}${Math.abs(ctx.initialCashSurplus).toFixed(
          0
        )}: One-time setup exceeds Equity + Loan.`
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
        label: 'Gross Monthly Revenue',
        keyword: 'Gross Revenue',
        formula: '(Ticket Price × Monthly Units) + Secondary Recurring Revenue',
        expression: `(${sym}${ctx.ticketPrice.toFixed(2)} × ${ctx.monthlyUnits}) + ${sym}${ctx.additionalRecurringRevenueMonthly.toFixed(0)}`,
        result: ctx.totalGrossRevenueMonthly,
        unit: 'currency',
        highlight: 'neutral',
        explanation: 'Total gross sales before discounts and refunds.',
      },
      {
        id: 'rev_net',
        label: 'Net Monthly Revenue',
        keyword: 'Net Revenue',
        formula: 'Gross Revenue × (1 − Discount/Refund %)',
        expression: `${sym}${ctx.totalGrossRevenueMonthly.toFixed(0)} × (1 − ${ctx.discountRefundRatePct}%)`,
        result: ctx.netRevenueMonthly,
        unit: 'currency',
        highlight: 'accent',
        explanation: 'Realized monthly top-line revenue.',
      },
      {
        id: 'rev_annual',
        label: 'Annualized Run-Rate Revenue (ARR)',
        formula: 'Net Monthly Revenue × 12',
        expression: `${sym}${ctx.netRevenueMonthly.toFixed(0)} × 12`,
        result: ctx.netRevenueAnnual,
        unit: 'currency',
        highlight: 'positive',
        explanation: 'Projected 12-month revenue at current run-rate.',
      },
      {
        id: 'rev_aov',
        label: 'Effective Realized Ticket / Unit Value',
        formula: 'Net Monthly Revenue ÷ Monthly Units',
        expression: `${sym}${ctx.netRevenueMonthly.toFixed(0)} ÷ ${ctx.monthlyUnits || 1}`,
        result: ctx.effectiveAov,
        unit: 'currency',
        highlight: 'neutral',
        explanation: 'Net revenue earned per unit/order after refunds and add-ons.',
      }
    );

    if (ctx.monthlyUnits <= 0) {
      warnings.push('Monthly unit volume is 0 — enter expected monthly orders/customers.');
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
        label: 'Total Monthly COGS',
        keyword: 'COGS',
        formula: 'Direct Fulfillment/Product COGS + Payment Processing Fees',
        expression: `${sym}${ctx.directCogsMonthly.toFixed(0)} + ${sym}${ctx.variableFeeCogsMonthly.toFixed(0)}`,
        result: ctx.totalCogsMonthly,
        unit: 'currency',
        highlight: 'negative',
        explanation: `Per-unit COGS averages ${sym}${ctx.cogsPerUnit.toFixed(2)}.`,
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
        explanation: 'Profit generated directly by sales before marketing & overheads.',
      },
      {
        id: 'cogs_gm',
        label: 'Gross Margin %',
        keyword: 'Gross Margin',
        formula: '(Gross Profit ÷ Net Revenue) × 100',
        expression: `(${sym}${ctx.grossProfitMonthly.toFixed(0)} ÷ ${sym}${ctx.netRevenueMonthly.toFixed(0)}) × 100`,
        result: ctx.grossMarginPct,
        unit: 'percent',
        highlight: ctx.grossMarginPct >= 50 ? 'positive' : ctx.grossMarginPct >= 30 ? 'neutral' : 'negative',
        explanation: 'Higher gross margin gives stronger room for ads, salaries, and reinvestment.',
      },
      {
        id: 'cogs_cm',
        label: 'Contribution Margin per Unit',
        keyword: 'Contribution Margin',
        formula: 'Effective Ticket − COGS/Unit − Commission/Unit',
        expression: `${sym}${ctx.effectiveAov.toFixed(2)} − ${sym}${ctx.cogsPerUnit.toFixed(2)} − ${sym}${safeDiv(ctx.salesCommissionMonthly, ctx.monthlyUnits, 0).toFixed(2)}`,
        result: ctx.contributionMarginPerUnit,
        unit: 'currency',
        highlight: ctx.contributionMarginPerUnit > 0 ? 'positive' : 'negative',
        explanation: `Contribution Margin % is ${ctx.contributionMarginPct.toFixed(1)}%.`,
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
        formula: 'Paid Ads Spend + Sales Commissions',
        expression: `${sym}${ctx.adSpendMonthly.toFixed(0)} + ${sym}${ctx.salesCommissionMonthly.toFixed(0)}`,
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
        expression: `${sym}${ctx.totalMarketingMonthly.toFixed(0)} ÷ ${(ctx.paidCustomersAcquiredMonthly || ctx.monthlyUnits).toFixed(0)}`,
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
        formula: '(Gross Profit/Unit × Lifespan) ÷ Blended CAC',
        expression: `${sym}${ctx.ltv.toFixed(0)} LTV ÷ ${sym}${ctx.blendedCac.toFixed(0)} CAC`,
        result: ctx.ltvToCacRatio,
        unit: 'ratio',
        highlight: ctx.ltvToCacRatio >= 3 ? 'positive' : ctx.ltvToCacRatio >= 1.5 ? 'neutral' : 'negative',
        explanation: `CAC Payback Period is ${ctx.cacPaybackMonths.toFixed(1)} months.`,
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
        formula: 'OpEx Payroll + Rent + Software + Admin + Custom OpEx',
        expression: `${sym}${ctx.payrollOpexMonthly.toFixed(0)} payroll + ${section.fields.length} overhead items`,
        result: ctx.totalOpexMonthly,
        unit: 'currency',
        highlight: 'negative',
        explanation: `Annualized OpEx is ${sym}${ctx.totalOpexAnnual.toFixed(0)}.`,
      },
      {
        id: 'opex_ratio',
        label: 'OpEx % of Net Revenue',
        formula: '(Monthly OpEx ÷ Net Monthly Revenue) × 100',
        expression: `(${sym}${ctx.totalOpexMonthly.toFixed(0)} ÷ ${sym}${ctx.netRevenueMonthly.toFixed(0)}) × 100`,
        result: ctx.opexPctOfRevenue,
        unit: 'percent',
        highlight: ctx.opexPctOfRevenue <= 35 ? 'positive' : 'neutral',
        explanation: 'Shows overhead weight relative to revenue.',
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
        explanation: `EBITDA Margin is ${ctx.ebitdaMarginPct.toFixed(1)}%.`,
      },
      {
        id: 'opex_breakeven',
        label: 'Monthly Break-Even Units',
        keyword: 'Break-Even',
        formula: '(OpEx + Ad Spend + Loan EMI) ÷ Contribution Margin/Unit',
        expression: `${sym}${(ctx.totalOpexMonthly + ctx.adSpendMonthly + ctx.monthlyLoanEmi).toFixed(0)} ÷ ${sym}${ctx.contributionMarginPerUnit.toFixed(2)}`,
        result: ctx.breakEvenUnitsMonthly ?? 0,
        unit: 'count',
        highlight: 'accent',
        explanation:
          ctx.breakEvenRevenueMonthly !== null
            ? `Break-even monthly revenue is ${sym}${ctx.breakEvenRevenueMonthly.toFixed(0)}.`
            : 'Contribution margin must be positive to compute break-even.',
      }
    );

    if (ctx.breakEvenUnitsMonthly !== null && ctx.monthlyUnits < ctx.breakEvenUnitsMonthly) {
      warnings.push(
        `Current volume (${ctx.monthlyUnits}) is below break-even (${Math.ceil(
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
        label: 'Monthly Net Profit (After Interest & Tax)',
        keyword: 'Net Profit',
        formula: '(EBIT − Interest) − Corporate Tax',
        expression: `${sym}${ctx.ebtMonthly.toFixed(0)} − ${sym}${ctx.taxMonthly.toFixed(0)} (${ctx.taxRatePct}%)`,
        result: ctx.netProfitMonthly,
        unit: 'currency',
        highlight: ctx.netProfitMonthly >= 0 ? 'positive' : 'negative',
        explanation: `Net Profit Margin is ${ctx.netProfitMarginPct.toFixed(1)}% | Annual Net Profit: ${sym}${ctx.netProfitAnnual.toFixed(0)}.`,
      },
      {
        id: 'tax_roam',
        label: 'ROAM (Return on Assets Managed)',
        keyword: 'ROAM',
        formula: 'Net Profit Margin % × Asset Turnover (Annual Net Profit ÷ Managed Assets)',
        expression: `${ctx.netProfitMarginPct.toFixed(1)}% × ${ctx.assetTurnoverAnnual.toFixed(2)}x`,
        result: ctx.roamPct,
        unit: 'percent',
        highlight: ctx.roamPct >= 15 ? 'positive' : ctx.roamPct > 0 ? 'neutral' : 'negative',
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
        highlight: ctx.roiAnnualPct >= 20 ? 'positive' : ctx.roiAnnualPct > 0 ? 'neutral' : 'negative',
        explanation:
          ctx.paybackPeriodOnInvestmentMonths !== null
            ? `Initial equity payback period: ${ctx.paybackPeriodOnInvestmentMonths.toFixed(1)} months.`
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

  // Custom user-added section: summarize the fields inside this section dynamically
  const monthlyImpact = section.fields.reduce((acc, f) => {
    const amt = toMonthly(f, ctx.monthlyUnits, ctx.paidCustomersAcquiredMonthly || ctx.monthlyUnits, ctx.netRevenueMonthly);
    if (f.bucket === 'revenue_recurring' || f.bucket === 'revenue_price') return acc + amt;
    if (f.bucket === 'cogs_direct' || f.bucket === 'marketing_ad_spend' || f.bucket === 'opex' || f.bucket === 'depreciation_manual') {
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
      explanation: 'All fields in this custom section automatically flow into the global P&L based on their metadata bucket.',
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
