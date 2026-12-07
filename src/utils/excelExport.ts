import { BusinessModel, FinancialEvaluation } from '../types/model';

function escXml(val: string | number): string {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

type CellVal =
  | string
  | number
  | { v: string | number; style?: 'Header' | 'Bold' | 'Currency' | 'Percent' | 'Number' };

function renderRow(cells: CellVal[]): string {
  const xmlCells = cells
    .map((c) => {
      const obj = typeof c === 'object' && c !== null ? c : { v: c };
      const styleAttr = obj.style ? ` ss:StyleID="${obj.style}"` : '';
      if (typeof obj.v === 'number' && Number.isFinite(obj.v)) {
        return `<Cell${styleAttr}><Data ss:Type="Number">${obj.v}</Data></Cell>`;
      }
      return `<Cell${styleAttr}><Data ss:Type="String">${escXml(obj.v ?? '')}</Data></Cell>`;
    })
    .join('');
  return `<Row>${xmlCells}</Row>`;
}

function buildWorksheet(name: string, rows: CellVal[][]): string {
  const safeName = escXml(name.slice(0, 31));
  return `<Worksheet ss:Name="${safeName}"><Table>${rows
    .map(renderRow)
    .join('')}</Table></Worksheet>`;
}

export function buildCmaExcelWorkbookXml(
  business: BusinessModel,
  ev: FinancialEvaluation
): string {
  const dil = ev.diligence;
  const ag = ev.assetGrowth;

  // SHEET 1: Executive Summary & Bank Ratios
  const sheet1: CellVal[][] = [
    [{ v: `BizPulse CMA / Financial Summary — ${business.name}`, style: 'Header' }],
    ['Industry / Archetype', business.industry, 'Generated', new Date().toISOString().slice(0, 10)],
    ['Currency', 'INR (Rs)', 'GST Applied', ev.gstEnabled ? `${ev.gstRatePct}% (${ev.gstInputCreditPct}% ITC)` : 'No'],
    ['Income Tax Applied', ev.incomeTaxEnabled ? `${ev.taxRatePct}%` : 'Disabled (0%)', 'Seasonality', dil.assumptions.seasonalityProfile || 'flat'],
    [],
    [{ v: 'Key Financial & Bankability Metrics', style: 'Header' }, { v: 'Value', style: 'Header' }, { v: 'Notes / Benchmark', style: 'Header' }],
    ['Total Owner Equity (Day 0)', { v: Math.round(ev.equityCapital), style: 'Currency' }, 'Cash invested by owners'],
    ['Total Loan Principal', { v: Math.round(ev.loanPrincipal), style: 'Currency' }, `${ev.annualInterestRatePct.toFixed(2)}% p.a. · ${ev.loanTenureMonths} mo`],
    ['Setup / Construction CapEx (Depreciable)', { v: Math.round(ev.oneTimeSetupCost), style: 'Currency' }, 'Depreciated over useful life'],
    ['Land / Working Capital Assets (Non-Depreciable)', { v: Math.round(ev.workingCapitalReserve), style: 'Currency' }, 'Included in ROAM & Property Appreciation'],
    ['Monthly Net Revenue (Ex-GST)', { v: Math.round(ev.netRevenueMonthly), style: 'Currency' }, `Annualized: Rs ${Math.round(ev.netRevenueAnnual).toLocaleString('en-IN')}`],
    ['Gross Profit (Monthly)', { v: Math.round(ev.grossProfitMonthly), style: 'Currency' }, `${ev.grossMarginPct.toFixed(1)}% Gross Margin`],
    ['EBITDA (Monthly)', { v: Math.round(ev.ebitdaMonthly), style: 'Currency' }, `${ev.ebitdaMarginPct.toFixed(1)}% EBITDA Margin`],
    ['Net Profit (Monthly)', { v: Math.round(ev.netProfitMonthly), style: 'Currency' }, `${ev.netProfitMarginPct.toFixed(1)}% Net Margin`],
    ['Free Cash Flow After Debt (Monthly)', { v: Math.round(ev.freeCashFlowAfterDebtMonthly), style: 'Currency' }, 'Spendable monthly cash surplus'],
    ['Bank DSCR (Debt Service Coverage)', dil.dscr !== null ? +dil.dscr.toFixed(2) : 'Debt-Free', dil.bankabilityVerdict],
    ['Interest Coverage Ratio (EBIT / Interest)', dil.interestCoverage !== null ? +dil.interestCoverage.toFixed(2) : 'Debt-Free', 'Target >= 2.0x'],
    ['Operating Break-Even Units / Mo', ev.breakEvenUnitsMonthly !== null ? Math.ceil(ev.breakEvenUnitsMonthly) : 'N/A', `Margin of Safety: ${ev.marginOfSafetyPct?.toFixed(1) ?? 'N/A'}%`],
    ['Cash Break-Even Units / Mo', ev.cashBreakEvenUnitsMonthly !== null ? Math.ceil(ev.cashBreakEvenUnitsMonthly) : 'N/A', 'Covers Operating + EMI principal'],
    ['Cash Conversion Cycle (Days)', dil.cashConversionCycleDays, `WC Tie-up: Rs ${Math.round(dil.steadyStateWorkingCapitalTieUp).toLocaleString('en-IN')}`],
    ['Peak Total Capital Required (Valley of Death)', { v: Math.round(dil.peakTotalCapitalRequired), style: 'Currency' }, dil.fundingGap > 0 ? `Shortfall Rs ${Math.round(dil.fundingGap).toLocaleString('en-IN')}` : 'Fully Funded'],
    ['36-Month Equity Payback Month', dil.equityPaybackMonth36 ?? '> 36 mo', `36M NPV: Rs ${Math.round(dil.npv36m).toLocaleString('en-IN')}`],
    ['36-Month Annualized IRR (%)', dil.irrAnnualPct !== null ? `${dil.irrAnnualPct.toFixed(1)}%` : 'N/A', `Hurdle Rate: ${dil.assumptions.discountRateAnnualPct}%`],
    ['ROAM (Return on Managed Assets %)', `${ev.roamPct.toFixed(1)}%`, `Denominator: Setup CapEx + Working/Land Reserve (Asset Turn ${ev.assetTurnoverAnnual.toFixed(2)}x; distinct from GAAP ROA)`],
    ['Gross / Net Rental Yield (%)', `${ag.grossRentalYieldPct.toFixed(1)}% / ${ag.netRentalYieldPct.toFixed(1)}%`, `${ag.config.horizonYears}Y CAGR: ${ag.totalReturnCagrPct.toFixed(1)}%`],
    ['Planning Methodology Note', 'Scenario Projection', 'Assumes user inputs; GST & tax use blended estimates & straight-line D&A (verify statutory filings with CA)'],
  ];

  // SHEET 2: P&L Waterfall & Line Items
  const sheet2: CellVal[][] = [
    [{ v: 'P&L Monthly & Annual Waterfall', style: 'Header' }, { v: 'Monthly (INR)', style: 'Header' }, { v: 'Annualized (INR)', style: 'Header' }, { v: 'Formula / Notes', style: 'Header' }],
    ...ev.pnlWaterfall.map((st) => [
      { v: st.label, style: 'Bold' as const },
      { v: Math.round(st.result), style: 'Currency' as const },
      { v: Math.round(st.result * 12), style: 'Currency' as const },
      st.formula,
    ]),
    [],
    [{ v: 'Employee Salary Roster', style: 'Header' }, { v: 'Dept', style: 'Header' }, { v: 'Count', style: 'Header' }, { v: 'Total Monthly Cost', style: 'Header' }],
    ...(business.employees ?? []).map((emp) => [
      emp.title,
      emp.department.toUpperCase(),
      emp.count,
      { v: Math.round(emp.count * emp.monthlySalaryPerEmployee * (1 + emp.benefitsAndTaxPct / 100)), style: 'Currency' as const },
    ]),
    [],
    [{ v: 'Additional Loan Tranches', style: 'Header' }, { v: 'Principal', style: 'Header' }, { v: 'Rate %', style: 'Header' }, { v: 'Tenure (Mo)', style: 'Header' }],
    ...(business.loanTranches ?? []).map((tr) => [
      tr.name,
      { v: Math.round(tr.principal), style: 'Currency' as const },
      tr.annualInterestRatePct,
      tr.tenureMonths,
    ]),
    [],
    [{ v: 'Scheduled Future Hires / Expansions', style: 'Header' }, { v: 'Month', style: 'Header' }, { v: 'One-Time CapEx', style: 'Header' }, { v: 'Monthly Rev / OpEx Delta', style: 'Header' }],
    ...(business.scheduledEvents ?? []).map((evt) => [
      evt.title,
      evt.month,
      { v: Math.round(evt.oneTimeCapex), style: 'Currency' as const },
      `+Rev ${Math.round(evt.monthlyRevenueBoost)} / +OpEx ${Math.round(evt.monthlyOpexDelta)}`,
    ]),
  ];

  // SHEET 3: 36-Month CMA Cash Flow & Debt Schedule
  const sheet3: CellVal[][] = [
    [
      { v: 'Month', style: 'Header' },
      { v: 'Ramp %', style: 'Header' },
      { v: 'Net Revenue', style: 'Header' },
      { v: 'COGS', style: 'Header' },
      { v: 'Marketing', style: 'Header' },
      { v: 'OpEx', style: 'Header' },
      { v: 'EBITDA', style: 'Header' },
      { v: 'D&A', style: 'Header' },
      { v: 'Loan Interest', style: 'Header' },
      { v: 'Loan Principal', style: 'Header' },
      { v: 'Income Tax', style: 'Header' },
      { v: 'WC Change', style: 'Header' },
      { v: 'FCF After Debt', style: 'Header' },
      { v: 'Ending Cash', style: 'Header' },
      { v: 'Ending Debt', style: 'Header' },
      { v: 'DSCR', style: 'Header' },
    ],
    ...dil.diligenceSchedule36m.map((r) => [
      `M${r.month}`,
      +r.rampPct.toFixed(1),
      Math.round(r.netRevenue),
      Math.round(r.cogs),
      Math.round(r.marketing),
      Math.round(r.opex),
      Math.round(r.ebitda),
      Math.round(r.depreciation),
      Math.round(r.loanInterest),
      Math.round(r.loanPrincipal),
      Math.round(r.taxPaid),
      Math.round(r.workingCapitalChange),
      Math.round(r.freeCashFlowAfterDebt),
      Math.round(r.endingCashBalance),
      Math.round(r.endingLoanBalance),
      r.dscrMonthly !== null ? +r.dscrMonthly.toFixed(2) : 'N/A',
    ]),
  ];

  // SHEET 4: Projected Year-End Balance Sheet Snapshot (Y1, Y2, Y3)
  const sch = dil.diligenceSchedule36m;
  const yearSnapshot = (yearIdx: number) => {
    const endMonth = yearIdx * 12;
    const row = sch[endMonth - 1] ?? sch[sch.length - 1];
    const yearRows = sch.slice((yearIdx - 1) * 12, endMonth);
    const cumDep = sch.slice(0, endMonth).reduce((a, r) => a + r.depreciation, 0);
    const extraCapex = (business.scheduledEvents ?? [])
      .filter((e) => e.month <= endMonth)
      .reduce((a, e) => a + e.oneTimeCapex, 0);
    const netFixedAssets = Math.max(0, ev.oneTimeSetupCost + extraCapex - cumDep);
    const landAndNonDepAssets = ev.workingCapitalReserve;
    const cash = Math.round(row?.endingCashBalance ?? 0);
    const ar = Math.round((row?.netRevenue ?? 0) * (dil.assumptions.arDays / 30));
    const inv = Math.round(
      Math.max(0, (row?.cogs ?? 0) - ev.payrollCogsMonthly) * (dil.assumptions.inventoryDays / 30)
    );
    const ap = Math.round(
      (Math.max(0, (row?.cogs ?? 0) - ev.payrollCogsMonthly) +
        Math.max(0, (row?.opex ?? 0) - ev.payrollOpexMonthly)) *
        (dil.assumptions.apDays / 30)
    );
    const totalAssets = cash + ar + inv + netFixedAssets + landAndNonDepAssets;
    const debt = Math.round(row?.endingLoanBalance ?? 0);
    const cumNetProfit = sch.slice(0, endMonth).reduce((a, r) => a + r.netProfit, 0);
    const equityPlusRetained = Math.round(ev.equityCapital + cumNetProfit);
    const yearNetProfit = Math.round(yearRows.reduce((a, r) => a + r.netProfit, 0));
    const yearRev = Math.round(yearRows.reduce((a, r) => a + r.netRevenue, 0));
    return {
      yearRev,
      yearNetProfit,
      cash,
      ar,
      inv,
      netFixedAssets: Math.round(netFixedAssets),
      landAndNonDepAssets: Math.round(landAndNonDepAssets),
      totalAssets: Math.round(totalAssets),
      debt,
      ap,
      equityPlusRetained,
      totalLiabEq: Math.round(debt + ap + equityPlusRetained),
    };
  };
  const bs1 = yearSnapshot(1);
  const bs2 = yearSnapshot(2);
  const bs3 = yearSnapshot(3);

  const sheet4: CellVal[][] = [
    [{ v: 'Projected Balance Sheet & Annual P&L Summary (INR)', style: 'Header' }, { v: 'Year 1', style: 'Header' }, { v: 'Year 2', style: 'Header' }, { v: 'Year 3', style: 'Header' }],
    ['Annual Net Revenue', bs1.yearRev, bs2.yearRev, bs3.yearRev],
    ['Annual Net Profit', bs1.yearNetProfit, bs2.yearNetProfit, bs3.yearNetProfit],
    [],
    [{ v: 'ASSETS', style: 'Bold' }, '', '', ''],
    ['Cash & Bank Balance', bs1.cash, bs2.cash, bs3.cash],
    ['Accounts Receivable (Debtors)', bs1.ar, bs2.ar, bs3.ar],
    ['Inventory / Stock', bs1.inv, bs2.inv, bs3.inv],
    ['Net Fixed Assets (CapEx less D&A)', bs1.netFixedAssets, bs2.netFixedAssets, bs3.netFixedAssets],
    ['Land & Non-Depreciating Assets', bs1.landAndNonDepAssets, bs2.landAndNonDepAssets, bs3.landAndNonDepAssets],
    [{ v: 'Total Assets (Estimated)', style: 'Bold' }, bs1.totalAssets, bs2.totalAssets, bs3.totalAssets],
    [],
    [{ v: 'LIABILITIES & EQUITY', style: 'Bold' }, '', '', ''],
    ['Term Loan Balance Outstanding', bs1.debt, bs2.debt, bs3.debt],
    ['Accounts Payable (Creditors)', bs1.ap, bs2.ap, bs3.ap],
    ['Owner Equity + Retained Earnings', bs1.equityPlusRetained, bs2.equityPlusRetained, bs3.equityPlusRetained],
    [{ v: 'Total Liabilities + Equity', style: 'Bold' }, bs1.totalLiabEq, bs2.totalLiabEq, bs3.totalLiabEq],
  ];

  // SHEET 5: Multi-Year Property & Lease Growth
  const sheet5: CellVal[][] = [
    [
      { v: 'Year', style: 'Header' },
      { v: 'Annual Rent / Revenue', style: 'Header' },
      { v: 'Operating Costs', style: 'Header' },
      { v: 'Net Profit', style: 'Header' },
      { v: 'Annual FCF', style: 'Header' },
      { v: 'Cumulative Cash', style: 'Header' },
      { v: 'Appreciated Asset Value', style: 'Header' },
      { v: 'Loan Left', style: 'Header' },
      { v: 'Total Net Wealth', style: 'Header' },
    ],
    ...ag.timelineYears.map((y) => [
      `Year ${y.year}`,
      Math.round(y.annualNetRevenue),
      Math.round(y.annualOperatingCosts),
      Math.round(y.annualNetProfit),
      Math.round(y.annualFreeCashFlow),
      Math.round(y.cumulativeFreeCashFlow),
      Math.round(y.projectedAssetValue),
      Math.round(y.remainingDebt),
      Math.round(y.totalWealthValue),
    ]),
  ];

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#312E81" ss:Pattern="Solid"/></Style>
  <Style ss:ID="Bold"><Font ss:Bold="1"/></Style>
  <Style ss:ID="Currency"><NumberFormat ss:Format="#,##0"/></Style>
  <Style ss:ID="Number"><NumberFormat ss:Format="#,##0"/></Style>
  <Style ss:ID="Percent"><NumberFormat ss:Format="0.0%"/></Style>
 </Styles>
 ${buildWorksheet('1. Executive Summary', sheet1)}
 ${buildWorksheet('2. Waterfall & Inputs', sheet2)}
 ${buildWorksheet('3. 36M Cash & Debt CMA', sheet3)}
 ${buildWorksheet('4. Balance Sheet Y1-Y3', sheet4)}
 ${buildWorksheet('5. Multi-Year Growth', sheet5)}
</Workbook>`;
}

export function downloadExcelCmaFile(
  filename: string,
  business: BusinessModel,
  ev: FinancialEvaluation
): void {
  const xml = buildCmaExcelWorkbookXml(business, ev);
  const blob = new Blob([xml], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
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
