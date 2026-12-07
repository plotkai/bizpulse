export type FieldUnit = 'currency' | 'percent' | 'count' | 'months' | 'ratio' | 'years';

export type FieldFrequency =
  | 'one_time'
  | 'monthly'
  | 'annual'
  | 'per_unit'
  | 'per_customer'
  | 'rate';

export type FieldBucket =
  | 'equity_capital'
  | 'debt_principal'
  | 'debt_rate_annual'
  | 'debt_tenure_months'
  | 'one_time_capex'
  | 'managed_asset'
  | 'revenue_price'
  | 'revenue_volume'
  | 'revenue_recurring'
  | 'revenue_contra_rate'
  | 'retention_months'
  | 'cogs_direct'
  | 'cogs_rate'
  | 'marketing_ad_spend'
  | 'marketing_paid_customers'
  | 'marketing_cac_direct'
  | 'marketing_commission_rate'
  | 'opex'
  | 'depreciation_life_years'
  | 'depreciation_manual'
  | 'tax_rate'
  | 'info_driver';

export interface FieldMetadata {
  description: string;
  categoryTag: string;
  keyword?: string;
  owner?: string;
  customTags?: Record<string, string>;
  isCore?: boolean;
}

export interface ModelField {
  id: string;
  key?: string;
  label: string;
  value: number;
  unit: FieldUnit;
  frequency: FieldFrequency;
  bucket: FieldBucket;
  metadata: FieldMetadata;
}

export type SectionKind =
  | 'capital'
  | 'revenue'
  | 'cogs'
  | 'marketing'
  | 'opex'
  | 'tax_efficiency'
  | 'custom';

export interface ModelSection {
  id: string;
  title: string;
  subtitle: string;
  kind: SectionKind;
  fields: ModelField[];
}

export interface ScaleConfig {
  minCashReserveMonths: number;
  reinvestPercentOfSurplus: number;
  allocationGrowthAdsPct: number;
  allocationProductOpsPct: number;
  allocationDebtPrepayPct: number;
  cacInflationPct: number;
  economiesOfScalePct: number;
  projectionMonths: number;
}

export type EmployeeDepartment = 'opex' | 'cogs' | 'marketing';

export interface EmployeeRole {
  id: string;
  title: string;
  count: number;
  monthlySalaryPerEmployee: number;
  benefitsAndTaxPct: number;
  department: EmployeeDepartment;
  notes?: string;
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
}

export type BusinessArchetype =
  | 'general'
  | 'saas'
  | 'services'
  | 'retail_fb'
  | 'hospitality'
  | 'marketplace';

export interface RevenueLineItem {
  id: string;
  name: string;
  unitPrice: number;
  monthlyUnits: number;
  directCogsPerUnit: number;
  isRecurring?: boolean;
}

export type SeasonalityProfile =
  | 'flat'
  | 'retail_festive'
  | 'hospitality_peak'
  | 'agri_harvest';

export interface LoanTranche {
  id: string;
  name: string;
  principal: number;
  annualInterestRatePct: number;
  tenureMonths: number;
}

export interface ScheduledExpansionEvent {
  id: string;
  month: number;
  title: string;
  oneTimeCapex: number;
  monthlyOpexDelta: number;
  monthlyRevenueBoost: number;
  monthlyDirectCostDelta: number;
}

export interface DiligenceAssumptions {
  archetype: BusinessArchetype;
  rampUpMonths: number;
  startingVolumePct: number;
  arDays: number;
  inventoryDays: number;
  apDays: number;
  maxMonthlyCapacityUnits: number;
  ordersPerCustomerPerMonth: number;
  discountRateAnnualPct: number;
  seasonalityProfile?: SeasonalityProfile;
}

export interface DiligenceMonthRow {
  month: number;
  rampPct: number;
  unitsSold: number;
  netRevenue: number;
  cogs: number;
  marketing: number;
  opex: number;
  ebitda: number;
  depreciation: number;
  ebit: number;
  loanInterest: number;
  loanPrincipal: number;
  lossCarryForwardRemaining: number;
  taxPaid: number;
  netProfit: number;
  workingCapitalChange: number;
  operatingCashFlow: number;
  freeCashFlowAfterDebt: number;
  endingCashBalance: number;
  endingLoanBalance: number;
  dscrMonthly: number | null;
}

export interface DiligenceSummary {
  archetype: BusinessArchetype;
  assumptions: DiligenceAssumptions;
  dscr: number | null;
  interestCoverage: number | null;
  month1LoanInterest: number;
  month1LoanPrincipal: number;
  cashConversionCycleDays: number;
  steadyStateWorkingCapitalTieUp: number;
  peakCashDeficit: number;
  peakTotalCapitalRequired: number;
  fundingGap: number;
  valleyOfDeathMonth: number | null;
  cashFlowPositiveMonth: number | null;
  equityPaybackMonth36: number | null;
  npv36m: number;
  irrAnnualPct: number | null;
  bankabilityVerdict: 'Bankable' | 'Borderline' | 'Unbankable' | 'Debt-Free';
  diligenceSchedule36m: DiligenceMonthRow[];
}

export interface BusinessTaxConfig {
  gstEnabled: boolean;
  gstRatePct: number;
  gstInputCreditPct: number;
  incomeTaxEnabled: boolean;
}

export interface AssetGrowthConfig {
  enabled: boolean;
  annualRentEscalationPct: number;
  annualPropertyAppreciationPct: number;
  annualOpexInflationPct: number;
  horizonYears: number;
}

export interface AssetGrowthYearPoint {
  year: number;
  annualNetRevenue: number;
  annualOperatingCosts: number;
  annualNetProfit: number;
  annualFreeCashFlow: number;
  cumulativeFreeCashFlow: number;
  projectedAssetValue: number;
  remainingDebt: number;
  totalWealthValue: number;
}

export interface AssetGrowthEvaluation {
  config: AssetGrowthConfig;
  initialAssetBase: number;
  grossRentalYieldPct: number;
  netRentalYieldPct: number;
  year5AnnualRent: number;
  year5AssetValue: number;
  yearEndAnnualRent: number;
  yearEndAssetValue: number;
  yearEndCumulativeCashFlow: number;
  yearEndTotalWealthCreated: number;
  totalReturnCagrPct: number;
  timelineYears: AssetGrowthYearPoint[];
}

export interface BusinessModel {
  schemaVersion: string;
  id: string;
  name: string;
  industry: string;
  description: string;
  currency: CurrencyConfig;
  taxConfig?: Partial<BusinessTaxConfig>;
  assetGrowth?: Partial<AssetGrowthConfig>;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
  employees?: EmployeeRole[];
  revenueLines?: RevenueLineItem[];
  loanTranches?: LoanTranche[];
  scheduledEvents?: ScheduledExpansionEvent[];
  diligence?: Partial<DiligenceAssumptions>;
  sections: ModelSection[];
  scaleConfig: ScaleConfig;
}

export interface CalculationStep {
  id: string;
  label: string;
  keyword?: string;
  formula: string;
  expression: string;
  result: number;
  unit: 'currency' | 'percent' | 'count' | 'months' | 'ratio';
  highlight?: 'positive' | 'negative' | 'neutral' | 'accent';
  explanation: string;
}

export interface SectionCalculationResult {
  sectionId: string;
  title: string;
  primaryMetricLabel: string;
  primaryMetricValue: number;
  primaryMetricUnit: 'currency' | 'percent' | 'count' | 'months' | 'ratio';
  steps: CalculationStep[];
  warnings: string[];
}

export interface ScaleMonthPoint {
  month: number;
  baselineRevenue: number;
  baselineNetProfit: number;
  scaledRevenue: number;
  scaledEbitda: number;
  scaledNetProfit: number;
  reinvestedCapital: number;
  cumulativeCashReserve: number;
  activeCustomers: number;
  newPaidCustomersFromReinvest: number;
  effectiveCac: number;
}

export interface ScaleEvaluation {
  eligibleToScale: boolean;
  readinessTier: 'ready' | 'cautious' | 'not_ready';
  readinessHeadline: string;
  readinessExplanation: string[];
  monthlySurplusAfterDebt: number;
  requiredSafetyReserve: number;
  currentInitialReserve: number;
  monthsToBuildSafetyReserve: number;
  monthlyReinvestableBudget: number;
  growthAdsBudget: number;
  productOpsBudget: number;
  debtPrepayBudget: number;
  incrementalCustomersPerMonth: number;
  incrementalMonthlyRevenuePerCycle: number;
  projectedMonth12Revenue: number;
  projectedMonth12NetProfit: number;
  projectedMonthEndRevenue: number;
  projectedMonthEndNetProfit: number;
  projectedCumulativeProfitGain: number;
  timeline: ScaleMonthPoint[];
}

export interface FinancialEvaluation {
  // Capital & Debt
  equityCapital: number;
  loanPrincipal: number;
  totalFunding: number;
  oneTimeSetupCost: number;
  workingCapitalReserve: number;
  totalManagedAssets: number;
  initialCashSurplus: number;
  unallocatedCashBuffer: number;
  workingCapitalShortfall: number;
  annualInterestRatePct: number;
  loanTenureMonths: number;
  monthlyLoanEmi: number;
  monthlyLoanInterestAvg: number;
  monthlyLoanPrincipalAvg: number;
  totalLoanInterest: number;

  // Revenue & Unit Drivers
  ticketPrice: number;
  monthlyUnits: number;
  multiSkuRevenueMonthly: number;
  multiSkuUnitsMonthly: number;
  multiSkuCogsMonthly: number;
  ordersPerCustomerPerMonth: number;
  uniqueActiveCustomersMonthly: number;
  grossProductRevenueMonthly: number;
  additionalRecurringRevenueMonthly: number;
  totalGrossRevenueMonthly: number;
  discountRefundRatePct: number;
  discountRefundAmountMonthly: number;
  netRevenueMonthly: number;
  netRevenueAnnual: number;
  effectiveAov: number;
  customerLifespanMonths: number;

  // COGS & Gross Margin
  directCogsMonthly: number;
  variableFeeCogsMonthly: number;
  totalCogsMonthly: number;
  totalCogsAnnual: number;
  cogsPerUnit: number;
  variableCostPerUnit: number;
  grossProfitMonthly: number;
  grossProfitAnnual: number;
  grossMarginPct: number;
  contributionMarginPerUnit: number;
  contributionMarginPct: number;
  multipleRevenuePriceWarning: boolean;
  duplicateRateFieldWarning: boolean;

  // Marketing, Ads & CAC
  adSpendMonthly: number;
  otherMarketingMonthly: number;
  salesCommissionMonthly: number;
  totalMarketingMonthly: number;
  paidCustomersAcquiredMonthly: number;
  blendedCac: number;
  paidCac: number;
  roas: number;
  ltv: number;
  ltvToCacRatio: number;
  cacPaybackMonths: number;

  // OpEx, Payroll & EBITDA
  totalHeadcount: number;
  totalPayrollMonthly: number;
  totalPayrollAnnual: number;
  payrollCogsMonthly: number;
  payrollMarketingMonthly: number;
  payrollOpexMonthly: number;
  payrollPctOfRevenue: number;
  revenuePerEmployeeMonthly: number;
  totalOpexMonthly: number;
  totalOpexAnnual: number;
  opexPctOfRevenue: number;
  ebitdaMonthly: number;
  ebitdaAnnual: number;
  ebitdaMarginPct: number;

  // D&A, EBIT, Interest, Tax, Net Profit
  depreciationMonthly: number;
  depreciationAnnual: number;
  ebitMonthly: number;
  ebitAnnual: number;
  ebitMarginPct: number;
  ebtMonthly: number;
  taxRatePct: number;
  configuredTaxRatePct: number;
  incomeTaxEnabled: boolean;
  gstEnabled: boolean;
  gstRatePct: number;
  gstInputCreditPct: number;
  capexGstPaidDay0: number;
  outputGstMonthly: number;
  inputGstCreditMonthly: number;
  netGstPayableMonthly: number;
  grossCustomerBilledInclGstMonthly: number;
  day1CashAfterCapexGst: number;
  taxMonthly: number;
  taxAnnual: number;
  netProfitMonthly: number;
  netProfitAnnual: number;
  netProfitMarginPct: number;

  // Cash Flow, Break-Even & Capital Efficiency (ROAM / ROI)
  operatingCashFlowMonthly: number;
  freeCashFlowAfterDebtMonthly: number;
  burnRateMonthly: number;
  runwayMonths: number | null; // null means profitable / infinite runway
  breakEvenUnitsMonthly: number | null;
  breakEvenRevenueMonthly: number | null;
  cashBreakEvenUnitsMonthly: number | null;
  cashBreakEvenRevenueMonthly: number | null;
  marginOfSafetyPct: number | null;
  capacityUtilizationPct: number | null;
  paybackPeriodOnInvestmentMonths: number | null;
  assetTurnoverAnnual: number;
  roamPct: number; // Return on Assets Managed = Net Profit Margin * Asset Turnover (or Annual Net Profit / Managed Assets)
  roiAnnualPct: number; // Annual Net Profit / Equity Capital
  roicAnnualPct: number; // Annual EBIT*(1-t) / (Equity + Debt)

  // Per-section breakdown, diligence & full waterfall
  sectionResults: Record<string, SectionCalculationResult>;
  pnlWaterfall: CalculationStep[];
  scaleEvaluation: ScaleEvaluation;
  diligence: DiligenceSummary;
  assetGrowth: AssetGrowthEvaluation;
}
