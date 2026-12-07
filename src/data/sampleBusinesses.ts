import {
  AssetGrowthConfig,
  BusinessArchetype,
  BusinessModel,
  BusinessTaxConfig,
  CurrencyConfig,
  DiligenceAssumptions,
  EmployeeRole,
  LoanTranche,
  ModelSection,
  RevenueLineItem,
  ScheduledExpansionEvent,
} from '../types/model';
import { uid } from '../utils/format';

export type BusinessPreset =
  | 'blank'
  | 'full_showcase'
  | 'saas'
  | 'ai_saas'
  | 'service'
  | 'sample_d2c'
  | 'cloud_kitchen_india'
  | 'software_agency'
  | 'music_studio'
  | 'wellness_studio'
  | 'airbnb_host'
  | 'pg_house_rental'
  | 'housing_rental'
  | 'commercial_shop_rental'
  | 'farmland_lease';

function buildStandardSections(preset: BusinessPreset): ModelSection[] {
  if (preset === 'full_showcase') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle:
          'Equity, primary loan + solar top-up tranche, timber construction CapEx, freehold land cost, capacity driver & working capital.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Founder & Angel Equity Capital',
            value: 3500000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: {
              description: 'Upfront founder & angel cash equity invested on Day 1.',
              categoryTag: 'Equity',
              keyword: 'ROI',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Primary Term Loan Principal (Resort Buildout)',
            value: 4500000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: {
              description: 'Primary bank term loan (paired with ₹10L Solar Microgrid tranche below).',
              categoryTag: 'Debt',
              keyword: 'EMI / Debt Service',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Primary Loan Annual Interest Rate (%)',
            value: 9.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: {
              description: 'Annual reducing-balance interest rate on the primary term loan.',
              categoryTag: 'Debt Terms',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Primary Loan Tenure (Months)',
            value: 84,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: {
              description: '7-year (84 months) amortization schedule for primary debt.',
              categoryTag: 'Debt Terms',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Timber Eco-Cottages & Interiors Construction (CapEx)',
            value: 3600000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: {
              description: 'Depreciable resort cottages, decks, plumbing & bespoke furniture buildout.',
              categoryTag: 'Construction',
              keyword: 'CapEx',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Craft Cafe Kitchen, Coffee Roaster & Permits (Setup)',
            value: 800000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: {
              description: 'Espresso bar, woodfired oven, FSSAI/tourism permits & pre-launch setup.',
              categoryTag: 'Setup CapEx',
              keyword: 'CapEx',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Freehold Hilltop Land Acquisition (1.5 Acres)',
            value: 2800000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: {
              description: 'Non-depreciable freehold land included in ROAM asset base & 10Y appreciation.',
              categoryTag: 'Land Cost',
              keyword: 'ROAM',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Working Capital & Day-1 Operations Reserve',
            value: 1000000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: {
              description: 'Dedicated liquidity reserve for Day-1 GST settlement, pantry stock & seasonal ramp.',
              categoryTag: 'Working Capital',
              keyword: 'Runway',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Property Units (8 Cottages/Domes + 6 Cafe Tables)',
            value: 14,
            unit: 'count',
            frequency: 'one_time',
            bucket: 'info_driver',
            metadata: {
              description: 'Informational capacity reference tracked alongside 1,450 monthly bookable units.',
              categoryTag: 'Capacity Info',
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue',
        subtitle:
          'Primary cottage night tier here; Stargazing Domes & Craft Cafe in Products, Plans, or Tiers + corporate retreats & OTA discounts.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Forest Cottage Tariff / Night (SKU #1)',
            value: 7500,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: {
              description: 'Average nightly rack rate for luxury forest cottages before OTA/loyalty discounts.',
              categoryTag: 'Pricing',
              keyword: 'Net Revenue',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Forest Cottage Nights Booked / Month (SKU #1)',
            value: 145,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: {
              description: 'Steady-state occupied cottage nights per month (~60% occupancy on 8 keys).',
              categoryTag: 'Volume',
              keyword: 'Gross Revenue',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Corporate Offsite & Private Workshop Retainers',
            value: 180000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: {
              description: 'Recurring B2B team offsites, curated tasting menus & weekend buyout retainers.',
              categoryTag: 'Recurring B2B',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'OTA Commissions, Early-Bird Discounts & Refunds (%)',
            value: 7,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: {
              description: 'Contra-revenue deducted from gross bookings for MakeMyTrip/Airbnb fees & promo codes.',
              categoryTag: 'Contra-Revenue',
              keyword: 'Net Revenue',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Guest Repeat Stay & Referral Lifespan (Months)',
            value: 18,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: {
              description: 'Average active relationship window across repeat weekend visits & referrals.',
              categoryTag: 'Retention',
              keyword: 'LTV',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Cost of Delivery)',
        subtitle:
          'Per-night cottage housekeeping, monthly specialty coffee/linen restock, Razorpay fees & culinary/hospitality team payroll.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Housekeeping, Breakfast & Amenities / Cottage Night (SKU #1)',
            value: 1450,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: {
              description: 'Direct per-night variable cost for Forest Cottage stays (SKU #1).',
              categoryTag: 'Direct COGS',
              keyword: 'COGS',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Shared Coffee Bean Micro-Lots, Toiletries & Linen Par',
            value: 65000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'cogs_direct',
            metadata: {
              description: 'Monthly shared consumables across cottages, domes & cafe operations.',
              categoryTag: 'Shared Consumables',
              keyword: 'COGS',
            },
          },
          {
            id: uid('fld'),
            label: 'Payment Gateway & Card POS Charges (%)',
            value: 2.2,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: {
              description: 'Razorpay / UPI merchant MDR & POS settlement fee as % of net revenue.',
              categoryTag: 'Payment Fees',
              keyword: 'Gross Margin',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition',
        subtitle:
          'Performance travel ads, new direct guests, welcome-kit direct CAC, travel-agent commission & growth lead payroll.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'Meta, Google Travel & Creator Retreat Ad Spend',
            value: 135000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: {
              description: 'Paid performance campaigns driving direct resort & cafe bookings.',
              categoryTag: 'Paid Ads',
              keyword: 'CAC',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'New Direct Booking Guests Acquired / Month',
            value: 90,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: {
              description: 'First-time paying guests acquired via paid digital campaigns per month.',
              categoryTag: 'Acquisition',
              keyword: 'CAC',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Benchmark / Direct Guest Acquisition Target (Per Customer)',
            value: 1500,
            unit: 'currency',
            frequency: 'per_customer',
            bucket: 'marketing_cac_direct',
            metadata: {
              description: 'Target direct CAC ceiling / reference per new guest (used when ad spend or volume is zeroed).',
              categoryTag: 'CAC Target',
              keyword: 'CAC',
            },
          },
          {
            id: uid('fld'),
            label: 'Travel Curator & Corporate Partner Commission (%)',
            value: 4,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: {
              description: 'Referral payout to boutique travel planners & offsite coordinators.',
              categoryTag: 'Commissions',
              keyword: 'Contribution Margin',
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx & Overhead)',
        subtitle:
          'Monthly grid/solar utilities & trail maintenance, annual NOC/insurance, 0%-GST Gram Panchayat property tax & GM payroll.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Electricity, Filtered Spring Water & Fiber Internet',
            value: 72000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: {
              description: 'Monthly resort + roastery power, backup diesel & leased-line internet.',
              categoryTag: 'Utilities',
              keyword: 'OpEx',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Landscaping, Security, Pest Control & PMS Software',
            value: 48000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: {
              description: 'Ongoing grounds maintenance, night security & hospitality SaaS stack.',
              categoryTag: 'Operations',
              keyword: 'EBITDA',
            },
          },
          {
            id: uid('fld'),
            label: 'Annual FSSAI, Pollution Control, Fire NOC & Insurance',
            value: 144000,
            unit: 'currency',
            frequency: 'annual',
            bucket: 'opex',
            metadata: {
              description: 'Annual statutory compliance, public liability insurance & fire audit (₹12k/mo).',
              categoryTag: 'Compliance',
              keyword: 'OpEx',
            },
          },
          {
            id: uid('fld'),
            label: 'Annual Gram Panchayat Property Tax & Land Cess (0% GST)',
            value: 60000,
            unit: 'currency',
            frequency: 'annual',
            bucket: 'opex',
            metadata: {
              description: 'Municipal property tax (automatically excluded from GST ITC calculation).',
              categoryTag: 'Property Tax',
              keyword: 'OpEx',
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle:
          '20Y building CapEx depreciation (land undepreciated), booking-tech amortization, 25% corporate tax & 10Y asset appreciation.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Cottages & Kitchen Useful Life (Years)',
            value: 20,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: {
              description: 'Depreciates ₹47L construction & setup CapEx over 20 years (freehold land stays undepreciated).',
              categoryTag: 'Asset Life',
              keyword: 'EBIT',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Booking Engine, Brand IP & Trail Signage Amortization',
            value: 8000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'depreciation_manual',
            metadata: {
              description: 'Additional non-cash monthly intangible amortization added above auto CapEx D&A.',
              categoryTag: 'Amortization',
              keyword: 'EBIT',
            },
          },
          {
            id: uid('fld'),
            label: 'Corporate / Partnership Income Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: {
              description: 'Effective Indian corporate/LLP income tax applied on positive EBT.',
              categoryTag: 'Tax',
              keyword: 'Net Profit',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '7. Solar EV Charging & Souvenir Corner (Custom Section)',
        subtitle:
          'Demonstrates custom user sections: ancillary revenue, direct cost & EV charger CapEx flow automatically into P&L & ROAM.',
        kind: 'custom',
        fields: [
          {
            id: uid('fld'),
            label: 'EV Fast-Charging Kiosk & Estate Coffee Tin Sales',
            value: 55000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: {
              description: 'Ancillary revenue from highway EV guests & packaged estate coffee tins.',
              categoryTag: 'Ancillary Revenue',
            },
          },
          {
            id: uid('fld'),
            label: 'Craft Merchandise Packaging & EV Grid Top-Up Cost',
            value: 18000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'cogs_direct',
            metadata: {
              description: 'Direct cost of coffee tin packaging & supplemental EV grid draw.',
              categoryTag: 'Ancillary COGS',
            },
          },
          {
            id: uid('fld'),
            label: '2x DC Fast EV Chargers & Boutique Display Kiosk (CapEx)',
            value: 300000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: {
              description: 'One-time setup CapEx inside a custom section (included in Day-1 CapEx & D&A).',
              categoryTag: 'Custom CapEx',
            },
          },
        ],
      },
    ];
  }

  if (preset === 'housing_rental') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Housing equity, primary home loan, depreciable building/interiors CapEx, and UDS land value.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Owner Equity (Down Payment, Stamp Duty & Registration)',
            value: 6300000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Owner equity funding flat down payments (~50% LTV), stamp duty, and registration.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Primary Home / Housing Term Loan Principal',
            value: 5500000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: '15-year bank housing loan across 3 residential apartment units.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Home Loan Annual Interest Rate (%)',
            value: 8.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Floating/linked Indian residential housing loan rate.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Home Loan Tenure (Months)',
            value: 180,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: '15-year (180 months) residential mortgage schedule.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Building Structure, Modular Woodwork & Appliances (CapEx)',
            value: 6800000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: 'Depreciable apartment super-structure share, modular kitchen, wardrobes & split ACs.', categoryTag: 'Construction', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Undivided Land Share (UDS) & Society Corpus Float',
            value: 4900000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Non-depreciating Undivided Land Share (₹45L) + society sinking corpus float (₹4L).', categoryTag: 'Land Cost', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: '2BHK primary rent, 3BHK duplex & EV parking tiers (below), and 11-month leave & license lock-in.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: '2BHK Family Apartment Monthly Rent',
            value: 32000,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Semi-furnished 2BHK residential apartment monthly rent.', categoryTag: 'Pricing', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Leased 2BHK Apartment Units',
            value: 2,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: 'Two 2BHK family apartments (3BHK duplex & EV parking modeled in Products & Tiers).', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Society Maintenance & Piped Gas Recovery',
            value: 9000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Monthly society RWA CAM & piped PNG recovery passed to owner.', categoryTag: 'Recurring', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Vacancy Buffer Between 11-Month Leases (%)',
            value: 4.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'Allowance for ~2 weeks repainting & tenant switchover gap.', categoryTag: 'Vacancy Allowance', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Average Family Tenant Stay Duration (Months)',
            value: 24,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Typical 2-year renewal across two 11-month residential agreements.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Unit-level RWA maintenance, minor plumbing/electrical fixes, and collection fees.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'RWA Society Maintenance & Minor Upkeep per Flat',
            value: 1800,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Monthly society upkeep and owner-side wear-and-tear share per 2BHK.', categoryTag: 'Direct COGS', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Rent Collection / NEFT Management Fee (%)',
            value: 0.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'Property management receipt & tracking fee.', categoryTag: 'Transaction Fee', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'NoBroker/MyGate tenant listings and amortized leasing brokerage.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'NoBroker / MyGate Society Tenant Listings',
            value: 2500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Amortized portal listing boost during tenant turnover.', categoryTag: 'Listings', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'New Tenant Leases Signed / Month (Amortized)',
            value: 0.5,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'Turnover leasing frequency across 3 flats + parking bays.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Residential Broker Commission Amortized (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: 'Half-month brokerage amortized across 24-month average stay.', categoryTag: 'Commission', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Municipal house tax, repainting sinking fund, insurance & leave-and-license compliance.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Municipal House Property Tax & Society Sinking Fund',
            value: 6500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Annualized municipal house tax & structural corpus fund (0% GST).', categoryTag: 'Property Tax', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Repainting Reserve, AC Servicing & Home Insurance',
            value: 4500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Monthly reserve for between-tenant painting & appliance service.', categoryTag: 'Maintenance', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'e-Registration, Police Verification & CA Filing',
            value: 2000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Leave-and-license stamp duty, police NOC, and ITR bookkeeping.', categoryTag: 'Compliance', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Building useful life (UDS land stays undepreciated), u/s 24 effective tax, & 10Y growth.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Apartment Structure Useful Life (Years)',
            value: 30,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Depreciates ₹68L building & woodwork CapEx over 30 years.', categoryTag: 'Building D&A', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Income Tax Rate After Sec 24(b) (%)',
            value: 18,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Effective tax under Income from House Property after 30% std deduction.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'ai_saas') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Founder pre-seed equity, zero debt, initial AI MVP build CapEx, and token/runway buffer.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Initial Equity Investment (Founders + Pre-Seed)',
            value: 1800000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Founder equity & micro pre-seed funding product build + GTM runway.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Venture / Working Capital Debt Principal',
            value: 0,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'Equity-funded SaaS launch (add credit line anytime).', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Optional Debt Interest Rate (%)',
            value: 11.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Reference bank rate if debt added.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Optional Loan Tenure (Months)',
            value: 36,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: 'Reference debt amortization tenure.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'MVP Build, IP, Pvt Ltd & Launch Compliance (CapEx)',
            value: 450000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: 'Initial MacBooks, brand/domain IP, Pvt Ltd & GST registration, landing UI.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'LLM Token Prepaid Float & Runway Reserve (Managed Assets)',
            value: 750000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'OpenAI/Anthropic/Vertex credits and payroll float for ROAM.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Starter Solo AI tier here; Pro Team & Enterprise custom plans in Products, Plans, or Tiers.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Starter Solo AI Workspace Plan (Monthly)',
            value: 1499,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Entry self-serve AI copilot tier for founders & operators.', categoryTag: 'Subscription', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Starter Plan Paying Workspaces',
            value: 190,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: 'Active monthly Starter seats (Pro & Enterprise tiers in Products & Tiers).', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Overage AI Token Packs & Custom Integrations',
            value: 55000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Pay-as-you-go token packs, SSO add-ons, and webhook setups.', categoryTag: 'Add-On', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Annual Prepay Discounts & Trial Refunds (%)',
            value: 4.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: '20% annual billing discount blend + 14-day refund reserve.', categoryTag: 'Contra-Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Average SaaS Customer Lifespan (Months)',
            value: 14,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Implies ~7.1% blended monthly logo churn across SMB & Pro plans.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'LLM API inference tokens, vector DB hosting, payment fees, and ML engineer COGS.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'LLM API Inference Tokens (Gemini/OpenAI/Claude) per Seat',
            value: 220,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Variable model inference token cost per Starter workspace.', categoryTag: 'Direct COGS', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Vector DB, Embeddings & Object Storage per Seat',
            value: 60,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Pinecone/pgvector storage, S3 uploads, and Redis rate-limiting.', categoryTag: 'Direct COGS', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Razorpay / Stripe International FX & Settlement Fee (%)',
            value: 2.6,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'Subscription billing gateway + SaaS inward FX charges.', categoryTag: 'Transaction Fee', keyword: 'Gross Margin', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Search/YouTube AI tutorials, ProductHunt launches, DevRel salary & affiliate rev-share.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'Google Search, YouTube AI Demos & Meta Retargeting',
            value: 95000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'High-intent search terms, AI workflow reels & waitlist launches.', categoryTag: 'Paid Ads', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'New Paid SaaS Accounts Acquired / Month',
            value: 34,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'New Starter/Pro/Enterprise workspaces converting monthly.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Creator Affiliate & Agency Partner Rev-Share (%)',
            value: 4.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: 'Recurring affiliate commission paid to AI newsletter/YouTube creators.', categoryTag: 'Commission', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Core product & DevRel/ML payroll roster, GPU staging, observability, and compliance.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Cloud Staging GPUs, LangSmith, Sentry & CI/CD Stack',
            value: 38000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Non-production dev clusters, prompt eval tracing, Vercel & GitHub.', categoryTag: 'SaaS / Tools', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Coworking Desks, Privacy/DPDP Legal & CA Bookkeeping',
            value: 34000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: '4 coworking seats, SaaS MSAs/DPA compliance & monthly GST returns.', categoryTag: 'Compliance', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'IP/hardware amortization life, 25% corporate tax, 18% GST + 80% ITC.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Hardware & IP Amortization Life (Years)',
            value: 3,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Amortizes ₹4.5L setup & workstation CapEx over 3 years.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Corporate Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Indian domestic IT/SaaS corporate tax rate.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'pg_house_rental') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'PG furnishing, bunk beds, CCTV/WiFi CapEx, setup loan, and maintenance reserve.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Initial Equity Investment (Owner Capital)',
            value: 450000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Owner savings for house rental deposit, beds, and interiors.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Furnishing & Appliance Loan Principal',
            value: 250000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'Personal/MSME loan for washing machine, geysers, RO, and WiFi.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Annual Interest Rate (%)',
            value: 10.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Annual reducing-balance loan interest rate.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Tenure (Months)',
            value: 24,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: '2-year repayment schedule.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'One-Time Beds, Interiors, CCTV & House Deposit',
            value: 520000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: '12 beds, wardrobes, mattresses, kitchen setup, and rental deposit.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Working Capital & Linen Float (Managed Assets)',
            value: 120000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Emergency repair & initial utility buffer.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Monthly bed rent across 12 PG beds, tiffin/laundry add-ons, and tenant stay duration.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Monthly Rent per PG Bed / Room Share',
            value: 10500,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Twin-sharing AC/non-AC PG bed rent per tenant per month.', categoryTag: 'Bed Rent', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Occupied Twin-Sharing Beds (8 Beds @ ~100% Occ.)',
            value: 8,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: 'Twin-sharing beds occupied (3 single premium rooms modeled in Products & Tiers).', categoryTag: 'Occupancy', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Laundry, Tiffin & Electricity Sub-Meter Add-Ons',
            value: 11000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Monthly AC power recovery and optional laundry/meal charges.', categoryTag: 'Ancillary', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Vacancy / Referral Discounts (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'Long-stay or referral move-in discount allowance.', categoryTag: 'Contra-Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Average Tenant Stay Duration (Months)',
            value: 10,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Average months a student or IT professional stays.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Meals/housekeeping per bed, UPI fees, and caretaker/cook salary.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Food Ration, Cleaning & Consumables per Bed',
            value: 1650,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Breakfast/tiffin ingredients, room cleaning supplies per tenant.', categoryTag: 'Direct Cost', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Rent Collection / UPI / Portal Fee (%)',
            value: 0.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'Digital payment gateway or collection app fee.', categoryTag: 'Transaction Fee', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'NoBroker/MagicBricks listings, local college boards, and tenant replacement cost.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'NoBroker, Google Maps & Local Listing Ads',
            value: 4500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Monthly promoted PG listings and local search visibility.', categoryTag: 'Listings', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'New Tenant Beds Filled / Month',
            value: 2,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'Monthly move-ins replacing departing tenants.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Tenant Referral / Broker Commission (%)',
            value: 1.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: 'Amortized brokerage or referral payout on rent.', categoryTag: 'Commission', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Master house lease rent, caretaker payroll, power, water, and broadband.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Master House / Floor Lease Rent',
            value: 34000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Monthly lease paid to property owner (₹0 if self-owned floor).', categoryTag: 'Lease Rent', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Electricity, Water Tanker & High-Speed Fiber',
            value: 12500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Shared floor utilities and 300 Mbps backup broadband.', categoryTag: 'Utilities', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Plumbing, Appliance & Whitewash Upkeep',
            value: 3500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Monthly preventive maintenance reserve.', categoryTag: 'Maintenance', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Furniture depreciation life, income tax slab, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Furnishing & Appliance Useful Life (Years)',
            value: 5,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Useful life of beds, appliances, and interior setup.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Income Tax Rate (%)',
            value: 20,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Owner tax slab on net rental business profit.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'commercial_shop_rental') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Commercial plot land value (non-depreciating), shop construction cost, and term loan.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Owner Equity Investment (Down Payment + Capital)',
            value: 4700000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Owner equity funding ~57% of land + construction project.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Commercial Property & Construction Term Loan',
            value: 3500000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: '10-year bank commercial construction/LRD term loan.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Annual Interest Rate (%)',
            value: 9.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Secured commercial real-estate loan interest rate.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Tenure (Months)',
            value: 120,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: '10-year (120 months) bank amortization tenure.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Shop Building Construction, Shutters & Approvals (CapEx)',
            value: 3200000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: 'Ground + 1st floor 4-shop RCC buildout, electric load & approvals (depreciates over building life).', categoryTag: 'Construction', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Commercial Plot Land Cost (Non-Depreciating Asset)',
            value: 4500000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Freehold commercial plot purchase + stamp duty (included in ROAM & appreciation, never depreciated).', categoryTag: 'Land Cost', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Monthly shop rents across 4 retail units, CAM recovery, and multi-year lease lock-in.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Ground-Floor Main Road Retail Shop Rent',
            value: 32000,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Prime ground-floor corner retail shop rent (clinic/pharmacy).', categoryTag: 'Shop Rent', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Leased Ground-Floor Shops (Plus 2 Suites in Tiers)',
            value: 2,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: '2 occupied ground-floor retail units (2 first-floor suites in Products & Tiers).', categoryTag: 'Leased Units', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Common Area Maintenance (CAM) & Facade Signage Fee',
            value: 6000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Monthly shared corridor lighting, signage & guard recovery.', categoryTag: 'CAM Recovery', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Long-Term Vacancy Buffer / Rent Rebate (%)',
            value: 3.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'Allowance for tenant churn gap between 3–5 year leases.', categoryTag: 'Vacancy Allowance', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Average Tenant Lease Tenure (Months)',
            value: 36,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Standard 3-year Indian commercial retail lease lock-in.', categoryTag: 'Lease Term', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Unit-level shop upkeep, water/common utilities, and rent collection cost.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Direct Shop Maintenance & Utility Support per Unit',
            value: 1200,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Rolling shutter servicing, common corridor cleaning & water.', categoryTag: 'Direct Maintenance', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Lease Management / Collection Fee (%)',
            value: 0.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'NEFT/billing reconciliation and property manager cut.', categoryTag: 'Admin Fee', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Commercial leasing listings and amortized tenant brokerage.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'Commercial Property Portal & To-Let Signage',
            value: 1500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Amortized 99acres/MagicBricks commercial listing budget.', categoryTag: 'Leasing Ads', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Commercial Broker Commission Amortized (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: '1-month rent brokerage spread across 36-month lease (~2.8%).', categoryTag: 'Brokerage', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Municipal property tax, building insurance, structural sinking fund & CA compliance.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Municipal Commercial Property Tax & Fire Insurance',
            value: 5500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Annualized municipal property tax + building structure insurance.', categoryTag: 'Property Tax', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Exterior Paint, Structural Reserve & CA Accounting',
            value: 3500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Sinking fund for exterior repairs and GST/TDS filings.', categoryTag: 'Compliance', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Building useful life (land never depreciates), income tax rate & multi-year yield.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Shop Building Depreciation Life (Years)',
            value: 30,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Depreciates the ₹32L construction cost over 30 years (land stays undepreciated).', categoryTag: 'Building D&A', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Income Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Tax on net rental income after municipal tax, 30% standard/D&A & loan interest.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'farmland_lease') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Inherited farmland valuation (non-depreciating land asset), fencing/borewell upkeep, zero debt.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Inherited Farmland Contributed Asset Equity (10 Acres)',
            value: 15000000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Notional equity value of inherited agricultural land (balances Land Asset on Balance Sheet without artificial shortfall).', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Fresh Cash Invested by Owner (Fencing & Buffer)',
            value: 150000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Fresh out-of-pocket cash put in for boundary fencing/solar pump overhaul & working float.', categoryTag: 'Cash Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Agricultural Loan Principal',
            value: 0,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'Debt-free inherited land.', categoryTag: 'Debt', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Boundary Fencing & Borewell Renovation (CapEx)',
            value: 90000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: 'Wire fencing, gate, and borewell motor servicing before leasing.', categoryTag: 'Upkeep CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Inherited Farmland Market Valuation (10 Acres @ ₹15L/Acre)',
            value: 15000000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Current market value of inherited land included in ROAM & appreciation forecast.', categoryTag: 'Inherited Land', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Annual per-acre cash lease (monthlyized), border orchard share, and tenant continuity.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Irrigated Crop Land Lease per Acre / Mo',
            value: 3800,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Canal-irrigated crop lease rate per acre (4 orchard/vegetable acres in Products & Tiers).', categoryTag: 'Acre Lease', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Leased Irrigated Crop Acres (6 of 10 Acres)',
            value: 6,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: '6 irrigated grain/cotton acres + 4 orchard/greenhouse acres in tiers = 10 acres total.', categoryTag: 'Acreage', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Boundary Mango/Timber Tree & Canal Share',
            value: 2500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Annualized border orchard / timber harvest share.', categoryTag: 'Side Produce', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Monsoon / Crop Failure Concession Allowance (%)',
            value: 3.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'Occasional lease relief during bad monsoon years.', categoryTag: 'Concession', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Average Farmer Tenant Relationship (Months)',
            value: 36,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Multi-season tenant retention on fertile irrigated land.', categoryTag: 'Continuity', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Owner share of irrigation pump servicing and canal water cess per acre.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Canal Cess & Pump Upkeep Share per Acre',
            value: 220,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Owner-borne irrigation motor and water channel maintenance.', categoryTag: 'Irrigation', keyword: 'COGS', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Word-of-mouth village lease renewals (zero ad spend).',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'Lease Agreement Stamp Paper & Local Agent Fee',
            value: 500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Amortized annual lease agreement & local facilitator cost.', categoryTag: 'Lease Admin', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Land revenue tax, periodic boundary visits, and fencing repairs.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Land Revenue Cess (Laggaan), Fencing & Travel Visits',
            value: 3500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Annualized land records upkeep, fencing patches, and inspection visits.', categoryTag: 'Land Upkeep', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Fencing depreciation & Section 10(1) agricultural tax exemption (Income Tax OFF).',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Fencing & Pump Useful Life (Years)',
            value: 8,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Depreciates ₹90K fencing/pump CapEx only (land appreciates).', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Agricultural Income Tax Rate (%) — Exempt u/s 10(1)',
            value: 0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Indian agricultural land lease income is exempt u/s 10(1) of Income Tax Act.', categoryTag: 'Exempt Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'airbnb_host') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Furnishing CapEx, rental security deposits, setup loan, and linen/supply reserve.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Initial Equity Investment (Founder Capital)',
            value: 1100000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Owner capital for security deposits and interior styling.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Furnishing & Appliance Loan Principal',
            value: 550000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'MSME / NBFC loan for ACs, beds, appliances, and smart locks.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Annual Interest Rate (%)',
            value: 11.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Annual interest rate on furnishing loan.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Tenure (Months)',
            value: 36,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: '3-year loan repayment duration.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'One-Time Furnishing, Smart Locks & Lease Deposits',
            value: 1350000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: '3-unit furniture, ACs, decor, smart locks, kitchenware, and deposits (~₹4.5L/unit).', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Linen Stock & Cash Buffer (Managed Assets)',
            value: 250000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Backup hotel-grade linens and maintenance float for ROAM.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Average nightly rate (ADR), booked nights across 3 listings, cleaning fees, and discounts.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: '1BHK Boutique Lofts Nightly ADR (2 Units)',
            value: 4300,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Average nightly rate across two 1BHK Airbnb lofts (2BHK Penthouse in Tiers).', categoryTag: 'Nightly ADR', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Monthly Booked Nights — 1BHK Lofts (44 Nights)',
            value: 44,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: 'Occupied nights for the two 1BHK units (+ 20 penthouse nights in Tiers = 64 nights).', categoryTag: 'Occupancy', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Guest Cleaning Fees, Airport Transfers & Add-Ons',
            value: 30000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Turnover cleaning fees, early check-in, and airport cab markups.', categoryTag: 'Ancillary', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Weekly / Monthly Stay Discounts & Cancellations (%)',
            value: 5.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'Long-stay promo discounts and partial cancellation adjustments.', categoryTag: 'Contra-Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Guest Repeat / Referral Lifespan (Months)',
            value: 3.5,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Average repeat or direct referral stays over lifecycle.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Turnover housekeeping, laundry, Airbnb host fees, and caretaker payroll.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Turnover Cleaning & Commercial Laundry per Night',
            value: 550,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Housekeeping turnover and linen wash per occupied night.', categoryTag: 'Turnover', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Welcome Basket, Coffee & Toiletries per Night',
            value: 150,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Bath amenities, tea/coffee sachets, bottled water.', categoryTag: 'Consumables', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Airbnb Host Service Fee & UPI/Gateway Fee (%)',
            value: 3.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'Airbnb 3% split-fee host charge plus direct Razorpay/UPI fee.', categoryTag: 'Platform Fee', keyword: 'Gross Margin', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Airbnb promos, Instagram travel reels, direct booking ads, and concierge referrals.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'Instagram Travel Reels & Direct Booking Ads',
            value: 18000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Meta/Google ads driving direct WhatsApp repeat bookings & promos.', categoryTag: 'Paid Ads', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'New Unique Guest Bookings / Month',
            value: 18,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'Distinct guest stays booked per month (~3.5 nights/stay).', categoryTag: 'Bookings', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Travel / Concierge Referral Commission (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: 'Commission to corporate/travel planners for direct stays.', categoryTag: 'Commission', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Caretaker (COGS), Co-Host (OpEx), apartment lease rents, electricity, and STR tools.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Master Lease Rent (3 Airbnb Apartments)',
            value: 95000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Monthly rent (~₹31.6K/unit) across 3 furnished apartments.', categoryTag: 'Lease Rent', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Fiber Wi-Fi, AC Electricity, Water & Society Dues',
            value: 22000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Power, broadband, and society maintenance across 3 units.', categoryTag: 'Utilities', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'PriceLabs, Channel Manager & Smart Lock SaaS',
            value: 4500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Dynamic pricing, automated check-in codes, guest messaging.', categoryTag: 'Software', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Repairs, Pest Control, Insurance & CA',
            value: 8500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Plumbing/AC servicing, deep clean, and GST/CA filing.', categoryTag: 'G&A', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Furniture useful life, Indian tax rate, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Furniture & Setup Useful Life (Years)',
            value: 5,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Amortizes ₹13.5L furnishing & setup over 5 years.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Income / Corporate Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Indian MSME / domestic corporate effective tax rate.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'software_agency') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Agency working capital, developer laptops CapEx, and optional credit line.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Initial Equity Investment (Founder Capital)',
            value: 1400000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Founder seed capital covering workstations + Net-35 invoice ramp buffer without cash crunch.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Business Credit / Loan Principal',
            value: 0,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'Optional MSME working capital facility.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Annual Interest Rate (%)',
            value: 11.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Annual borrowing rate if loan used.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Tenure (Months)',
            value: 24,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: 'Loan repayment duration.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'One-Time Setup (MacBooks, Incorporation, Website)',
            value: 350000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: 'Developer workstations, Pvt Ltd registration, GST, brand site.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Client Receivables & Cash Buffer (Managed Assets)',
            value: 450000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Net-30 invoice float and payroll buffer for ROAM.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Monthly sprint retainers, active clients, DevOps/AMC add-ons, and retention.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Full-Stack Product Sprint Retainer (Core)',
            value: 165000,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Monthly full-stack engineering & design retainer (AI/Cloud pods modeled in Products & Tiers).', categoryTag: 'Pricing', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Active Product Sprint Clients / Month',
            value: 4,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: '4 sprint retainer clients (+ 2 Dedicated AI/Cloud Pod retainers in Tiers = 6 active clients).', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'AMC, Cloud Hosting & DevOps Retainers',
            value: 110000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Recurring post-launch maintenance & SLA retainers.', categoryTag: 'Recurring', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Scope Discounts & Write-Offs (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'Upfront milestone discounts or unbilled buffer.', categoryTag: 'Contra-Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Average Client Retention (Months)',
            value: 9,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Average engagement duration per client.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Project cloud/API licenses, FX/payment fees, and delivery engineering payroll.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Project Cloud, Staging & API Licenses per Client',
            value: 7500,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Staging servers, AI APIs, stock assets per active client.', categoryTag: 'Delivery Tech', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Razorpay / Skydo / FX Processing Fee (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'Invoice payment and inward FX settlement fees.', categoryTag: 'Transaction Fee', keyword: 'Gross Margin', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'LinkedIn/Clutch outbound, content marketing, and BD partner commissions.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'LinkedIn Ads, Clutch & Outbound Tools',
            value: 45000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'B2B lead generation, Apollo/LinkedIn Sales Nav, portfolio ads.', categoryTag: 'Paid B2B', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'New Clients Closed / Month',
            value: 1.5,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'Average new agency clients won monthly.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Partner / BD Referral Commission (%)',
            value: 4.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: 'Finder fee / sales commission on net revenue.', categoryTag: 'Commission', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Developers & designer (COGS), tech lead (OpEx), coworking space, and SaaS stack.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Studio / Coworking Desks (6 Seats)',
            value: 42000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Hybrid team workspace (~₹7,000/seat) in Bengaluru/Pune/NCR.', categoryTag: 'Facilities', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'GitHub, Figma, Linear, Slack & Internal SaaS',
            value: 22000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Internal productivity, CI/CD, and cloud tools.', categoryTag: 'Software', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'CA, GST Compliance, Legal MSAs & Insurance',
            value: 15000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Contracts, bookkeeping, and compliance.', categoryTag: 'G&A', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Hardware useful life, Indian corporate tax rate, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Hardware & Setup Useful Life (Years)',
            value: 3,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Laptops and workstations depreciated over 3 years.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Corporate Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Indian MSME / domestic corporate effective tax rate.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'music_studio') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Acoustic room buildout, console/microphone CapEx, gear loan, and working capital.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Initial Equity Investment (Founder Capital)',
            value: 950000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Founder equity for acoustic buildout, console, and festive ramp-up cash reserve.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Audio Gear & Studio Loan Principal',
            value: 500000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'Term loan for monitors, preamps, mics, and isolation booth.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Annual Interest Rate (%)',
            value: 11.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Annual interest rate on equipment loan.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Tenure (Months)',
            value: 36,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: '3-year EMI tenure.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'One-Time Acoustic Buildout, Console & Mics (CapEx)',
            value: 1050000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: 'Soundproofing, vocal booth, studio monitors, audio interface, mics, deposit.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Cash Reserve & Gear Buffer (Managed Assets)',
            value: 150000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Operating reserve and spare cables/accessories for ROAM.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Full track production/mixing packages, hourly booth bookings, and repeat artist retention.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Full Song Arrangement, Vocal Tracking & Mix Package',
            value: 19000,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Full track arrangement, recording & mix/master (Mix-only & Podcast bundles in Tiers).', categoryTag: 'Pricing', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Full Track Productions per Month',
            value: 10,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: 'Full production tracks (+ 6 mix-only & 12 podcast bundles in Products & Tiers).', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Hourly Dry Studio Hire & Label Retainers',
            value: 38000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Commercial ad-agency hourly booth bookings and voice-over retainers.', categoryTag: 'Studio Hire', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Indie Artist Package Discounts (%)',
            value: 3.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'Multi-track EP bundle discounts.', categoryTag: 'Contra-Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Artist Repeat Lifespan (Months)',
            value: 6,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Average months an artist returns for singles/projects.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Session musicians, freelance stem tuning, payment fees, and audio engineer payroll.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Session Musicians & Cloud Stem Storage per Track',
            value: 1800,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Live guitar/flute session players and master archival per project.', categoryTag: 'Session Cost', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Payment Gateway / Booking Fee (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'UPI / Razorpay / card fee.', categoryTag: 'Transaction Fee', keyword: 'Gross Margin', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Instagram/YouTube artist reels, label outreach, and A&R commissions.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'Instagram, YouTube & Google Local Ads',
            value: 18000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Targeted ads to indie musicians, ad agencies, and podcasters.', categoryTag: 'Paid Ads', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'New Artists / Clients Acquired per Month',
            value: 9,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'First-time artists and commercial brands booked each month.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'A&R / Agency Referral Commission (%)',
            value: 5.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: 'Commission on commercial jingle or label referrals.', categoryTag: 'Commission', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Sound engineers (COGS), studio manager (OpEx), soundproofed rent, AC power, and DAW/plugins.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Acoustic Studio Space Rent',
            value: 54000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Commercial studio unit rent and society maintenance.', categoryTag: 'Rent', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Electricity (Silent AC & Studio Rigs) + Internet',
            value: 14000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'High-capacity silent HVAC, power backup, fiber internet.', categoryTag: 'Utilities', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'DAW, UAD / Waves Plugins & Cloud Backup',
            value: 5500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Pro Tools, Splice, Slate/Plugin Alliance, Google Workspace.', categoryTag: 'Software', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Gear Servicing, Accounting & Insurance',
            value: 4500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Mic calibration, GST/CA compliance, equipment insurance.', categoryTag: 'G&A', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Acoustic/gear depreciation life, tax rate, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Studio Gear & Acoustic Useful Life (Years)',
            value: 5,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Amortizes ₹10.5L studio build & hardware over 5 years.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Corporate Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Effective business tax rate on EBT.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'wellness_studio') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Boutique studio buildout, Reformer equipment loan, and working capital.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            label: 'Initial Equity Investment (Founder Capital)',
            value: 1800000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Founder equity covering Reformer buildout plus 5-month launch ramp buffer.', categoryTag: 'Equity', keyword: 'ROI', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Reformer Equipment Loan Principal',
            value: 800000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'Financing for Reformer machines and studio interior.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Annual Interest Rate (%)',
            value: 11.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Annual equipment loan interest rate.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Loan Tenure (Months)',
            value: 48,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: '4-year loan repayment term.', categoryTag: 'Debt Terms', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'One-Time Studio Build, Reformers & Lease Deposit',
            value: 1800000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: '8 Reformer machines, hardwood flooring, mirrors, lighting, security deposit.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Retail Stock & Cash Buffer (Managed Assets)',
            value: 350000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Grip socks/apparel stock and studio reserve for ROAM.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Monthly studio memberships, active members, private 1:1 sessions, and retention.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            label: 'Unlimited Group Reformer Membership',
            value: 6500,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Prime-slot unlimited Reformer pass (Off-Peak & Private 1:1 Rehab packs in Tiers).', categoryTag: 'Membership', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Active Unlimited Reformer Members',
            value: 55,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: '55 Unlimited Reformer members (+ 28 Off-Peak & 9 Private 1:1 clients in Tiers = 92 active).', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Grip-Sock, Activewear Retail & Nutrition Bar',
            value: 42000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'In-studio apparel, grip socks, and matcha/protein retail.', categoryTag: 'Add-Ons', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Intro Trial Discounts & Membership Freezes (%)',
            value: 4.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'First-month trial discounts and travel pauses.', categoryTag: 'Contra-Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Average Member Lifespan (Months)',
            value: 8,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Average retention before churn.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Class consumables, UPI/card fees, and certified instructor payroll.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            label: 'Towel Service, Infused Water & Retail COGS / Member',
            value: 220,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Laundry, amenities, and retail wholesale cost.', categoryTag: 'Amenities', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Booking & Razorpay/UPI Fee (%)',
            value: 2.2,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'Payment gateway and Mindbody processing fees.', categoryTag: 'Transaction Fee', keyword: 'Gross Margin', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Hyperlocal Instagram/Google ads and new member acquisition.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            label: 'Local Instagram & Google Maps Ads',
            value: 55000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Neighborhood intro-pack campaigns in Bandra/Indiranagar/Delhi.', categoryTag: 'Paid Ads', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'New Members Acquired / Month',
            value: 24,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'New members converted from intro packs.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Instructors (COGS), studio manager (OpEx), boutique rent, utilities, and booking SaaS.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            label: 'Boutique Studio Rent & Maintenance',
            value: 165000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: '1,400 sq.ft high-street/commercial studio space.', categoryTag: 'Rent', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Electricity (AC), Housekeeping & Water',
            value: 28000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'HVAC, nightly studio sanitization, power backup.', categoryTag: 'Facilities', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Booking SaaS, WhatsApp CRM & Music License',
            value: 12000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Class scheduling app and commercial music license.', categoryTag: 'Software', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Insurance, GST & CA Bookkeeping',
            value: 12000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Studio liability insurance and monthly compliance.', categoryTag: 'G&A', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Equipment useful life, Indian tax rate, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            label: 'Reformer & Buildout Useful Life (Years)',
            value: 5,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Amortizes ₹18L studio buildout over 5 years.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            label: 'Effective Corporate Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Effective tax rate on EBT.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'cloud_kitchen_india') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Founder equity, Mudra/bank term loan, commercial kitchen setup CapEx, and managed assets.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            key: 'initial_investment',
            label: 'Initial Equity Investment (Founder Capital)',
            value: 600000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: {
              description: 'Founder savings / seed equity invested on Day 0.',
              categoryTag: 'Equity',
              keyword: 'ROI',
              owner: 'Founders',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'loan_principal',
            label: 'Business Loan (Mudra / MSME Term Loan)',
            value: 400000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: {
              description: 'Bank / NBFC equipment & working capital loan.',
              categoryTag: 'Debt',
              keyword: 'EMI / Debt Service',
              owner: 'Finance',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'loan_interest_rate',
            label: 'Loan Annual Interest Rate (%)',
            value: 11.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: {
              description: 'Typical Indian MSME / Mudra loan annual rate.',
              categoryTag: 'Debt Terms',
              keyword: 'EMI / Debt Service',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'loan_tenure_months',
            label: 'Loan Tenure (Months)',
            value: 36,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: {
              description: '3-year EMI repayment tenure.',
              categoryTag: 'Debt Terms',
              keyword: 'EMI / Debt Service',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'one_time_setup',
            label: 'One-Time Kitchen Setup, Equipment & Licenses',
            value: 650000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: {
              description: 'Burners, exhaust hood, deep freezers, POS, FSSAI/GST registration, rental deposit.',
              categoryTag: 'CapEx',
              keyword: 'ROAM',
              customTags: { Licenses: 'FSSAI + Fire + GST', Deposit: '₹1,50,000' },
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'managed_assets',
            label: 'Working Capital & Raw Material Stock (Managed Assets)',
            value: 150000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: {
              description: 'Dry rations, packaging stock, and operating cash float for ROAM.',
              categoryTag: 'Assets',
              keyword: 'ROAM',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Average order value (Swiggy/Zomato/Direct), daily order volume, corporate catering, and discounts.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            key: 'ticket_price',
            label: 'Signature Biryani & Curry Combo (Aggregator)',
            value: 350,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: {
              description: 'Core Swiggy/Zomato meal combo (Direct ONDC Bowls & Party Packs in Products & Tiers).',
              categoryTag: 'Pricing',
              keyword: 'Gross Revenue',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'monthly_units',
            label: 'Signature Combo Orders / Month (~35/day)',
            value: 1050,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: {
              description: '1,050 Signature Combos (+ 380 Direct Bowls & 160 Family Packs in Tiers = 1,590 orders/mo).',
              categoryTag: 'Volume',
              keyword: 'Gross Revenue',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'upsell_revenue',
            label: 'Corporate Tiffin / Party Catering Orders',
            value: 40000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: {
              description: 'Direct B2B office lunch boxes & bulk weekend catering (zero aggregator fee).',
              categoryTag: 'B2B Direct',
              keyword: 'Net Revenue',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'refund_discount_rate',
            label: 'Aggregator Promo Discounts & Refunds (%)',
            value: 5.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: {
              description: 'Coupon discounts, merchant-funded offers, and order cancellations.',
              categoryTag: 'Contra-Revenue',
              keyword: 'Net Revenue',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'customer_lifespan',
            label: 'Average Customer Lifespan (Months)',
            value: 4.5,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: {
              description: 'Repeat ordering lifespan for local neighborhood diners.',
              categoryTag: 'Retention',
              keyword: 'LTV',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Food ingredients, tamper-proof packaging, wastage, and Swiggy/Zomato commissions.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            key: 'product_cogs',
            label: 'Food Ingredients & Raw Material per Order',
            value: 105,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: {
              description: 'Grains, dairy, protein, spices, and cooking oil (~29% food cost).',
              categoryTag: 'Food Cost',
              keyword: 'COGS',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'shipping_per_unit',
            label: 'Tamper-Proof Containers, Bags & Cutlery per Order',
            value: 15,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: {
              description: 'Microwave-safe food boxes, sealing tape, carry bag, napkins.',
              categoryTag: 'Packaging',
              keyword: 'COGS',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Kitchen Spoilage & Wastage Allowance per Order',
            value: 6,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: {
              description: 'Perishable ingredient spoilage and portion variance buffer.',
              categoryTag: 'Waste Control',
              keyword: 'COGS',
              isCore: false,
            },
          },
          {
            id: uid('fld'),
            key: 'payment_fee_rate',
            label: 'Blended Aggregator Commission & UPI/PG Fee (%)',
            value: 18.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: {
              description: 'Weighted blend: ~22% on Swiggy/Zomato orders and ~2% on direct WhatsApp/ONDC orders.',
              categoryTag: 'Aggregator Fee',
              keyword: 'Gross Margin',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Swiggy/Zomato CPC ads, Instagram local campaigns, and new customer acquisition.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            key: 'ads_spend',
            label: 'Swiggy / Zomato CPC Ads & Featured Visibility',
            value: 26000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: {
              description: 'In-app ad clicks and carousel placement to drive new food orders.',
              categoryTag: 'Aggregator Ads',
              keyword: 'ROAS',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'content_agency',
            label: 'Instagram, WhatsApp & Local Flyers',
            value: 9000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: {
              description: 'Hyperlocal Meta ads, QR menu inserts for direct re-orders.',
              categoryTag: 'Direct Growth',
              keyword: 'CAC',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'paid_customers',
            label: 'New Customers Acquired per Month',
            value: 450,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: {
              description: 'New unique diners ordering for the first time each month.',
              categoryTag: 'Acquisition',
              keyword: 'CAC',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'sales_commission',
            label: 'Food Blogger / Referral Commission (%)',
            value: 1.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: {
              description: 'Local creator affiliate codes and corporate referral incentives.',
              categoryTag: 'Commission',
              keyword: 'Contribution Margin',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Kitchen staff salaries (COGS & OpEx), kitchen rent, commercial LPG/power, and POS software.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            key: 'opex_rent',
            label: 'Cloud Kitchen Rent & Common Maintenance',
            value: 42000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: {
              description: '350–450 sq.ft commercial kitchen space in delivery hub.',
              categoryTag: 'Rent',
              keyword: 'OpEx',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            label: 'Commercial LPG Cylinders, Electricity & Water',
            value: 16000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: {
              description: 'Cooking gas, cold storage power, and water filtration.',
              categoryTag: 'Utilities',
              keyword: 'OpEx',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'opex_software',
            label: 'PetPooja / UrbanPiper POS, Internet & CCTV',
            value: 4000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: {
              description: 'Aggregator menu sync POS, broadband, and kitchen cameras.',
              categoryTag: 'Software',
              keyword: 'OpEx',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'opex_admin',
            label: 'CA Bookkeeping, Pest Control & FSSAI Compliance',
            value: 3500,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: {
              description: 'Monthly GST filing, deep cleaning, and pest control contract.',
              categoryTag: 'Compliance',
              keyword: 'OpEx',
              isCore: true,
            },
          },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Kitchen equipment useful life, Indian corporate/MSME tax rate, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            key: 'dep_life',
            label: 'Kitchen Equipment Useful Life (Years)',
            value: 5,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: {
              description: 'Amortizes ₹6.5L kitchen setup & equipment over 5 years.',
              categoryTag: 'Depreciation',
              keyword: 'EBIT',
              isCore: true,
            },
          },
          {
            id: uid('fld'),
            key: 'tax_rate',
            label: 'Effective Income / Corporate Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: {
              description: 'Indian MSME / domestic corporate effective tax rate (~25%).',
              categoryTag: 'Tax',
              keyword: 'Net Profit',
              isCore: true,
            },
          },
        ],
      },
    ];
  }

  if (preset === 'sample_d2c') {
    return [
      {
        id: 'sec_capital',
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Startup funding, one-time setup CapEx, business loan terms, and managed assets for ROAM.',
        kind: 'capital',
        fields: [
          {
            id: uid('fld'),
            key: 'initial_investment',
            label: 'Initial Equity Investment',
            value: 1000000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'equity_capital',
            metadata: { description: 'Founder / angel cash injected at day 0.', categoryTag: 'Equity', keyword: 'ROI', owner: 'Founders', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'loan_principal',
            label: 'Business Loan Principal',
            value: 500000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'debt_principal',
            metadata: { description: 'MSME / Mudra term loan for roastery & inventory.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', owner: 'Finance', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'loan_interest_rate',
            label: 'Loan Annual Interest Rate (%)',
            value: 11.5,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'debt_rate_annual',
            metadata: { description: 'Annualized interest rate on the business loan.', categoryTag: 'Debt Terms', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'loan_tenure_months',
            label: 'Loan Tenure (Months)',
            value: 36,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'debt_tenure_months',
            metadata: { description: 'Repayment duration in months.', categoryTag: 'Debt Terms', keyword: 'EMI / Debt Service', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'one_time_setup',
            label: 'One-Time Setup, Roastery & Branding (CapEx)',
            value: 750000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'one_time_capex',
            metadata: { description: 'Roaster setup, packaging plates, D2C store build, FSSAI/GST.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'managed_assets',
            label: 'Working Capital & Inventory (Managed Assets)',
            value: 450000,
            unit: 'currency',
            frequency: 'one_time',
            bucket: 'managed_asset',
            metadata: { description: 'Green bean stock + packaging + cash float used in ROAM.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true },
          },
        ],
      },
      {
        id: 'sec_revenue',
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Unit ticket pricing, monthly sales volume, B2B office coffee, retention, and COD/returns.',
        kind: 'revenue',
        fields: [
          {
            id: uid('fld'),
            key: 'ticket_price',
            label: 'Single-Origin Chikmagalur Roast (250g Box)',
            value: 590,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'revenue_price',
            metadata: { description: 'Signature 250g specialty coffee pouch (Cold Brew Kits & Samplers in Products & Tiers).', categoryTag: 'Pricing', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'monthly_units',
            label: 'Single-Origin Roast Boxes Sold / Month',
            value: 760,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'revenue_volume',
            metadata: { description: '760 single-origin pouches (+ 270 Cold Brew Kits & 120 Samplers in Tiers = 1,150 total boxes).', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'upsell_revenue',
            label: 'Office Coffee / B2B Cafe Subscriptions',
            value: 75000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'revenue_recurring',
            metadata: { description: 'Monthly recurring office & boutique cafe bean contracts.', categoryTag: 'Recurring', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'refund_discount_rate',
            label: 'Discounts, Coupons & COD RTO Rate (%)',
            value: 5.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'revenue_contra_rate',
            metadata: { description: 'First-order coupons and COD return-to-origin leakage.', categoryTag: 'Contra-Revenue', keyword: 'Net Revenue', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'customer_lifespan',
            label: 'Average Customer Lifespan (Months)',
            value: 5.5,
            unit: 'months',
            frequency: 'one_time',
            bucket: 'retention_months',
            metadata: { description: 'Average number of months a subscriber keeps reordering.', categoryTag: 'Retention', keyword: 'LTV', isCore: true },
          },
        ],
      },
      {
        id: 'sec_cogs',
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Specialty coffee beans, Shiprocket/Delhivery courier, and Razorpay/COD fees.',
        kind: 'cogs',
        fields: [
          {
            id: uid('fld'),
            key: 'product_cogs',
            label: 'Chikmagalur Arabica Beans & Pouch Cost / Unit',
            value: 160,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Estate green beans, roasting loss, and valve pouches per order.', categoryTag: 'Direct Material', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'shipping_per_unit',
            label: 'Pan-India Courier (Shiprocket / Delhivery) & Box',
            value: 75,
            unit: 'currency',
            frequency: 'per_unit',
            bucket: 'cogs_direct',
            metadata: { description: 'Corrugated mailer box and pan-India courier shipping.', categoryTag: 'Fulfillment', keyword: 'COGS', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'payment_fee_rate',
            label: 'Razorpay / UPI / COD Collection Fee (%)',
            value: 2.4,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'cogs_rate',
            metadata: { description: 'Blended payment gateway & COD handling charge.', categoryTag: 'Transaction Fee', keyword: 'Gross Margin', isCore: true },
          },
        ],
      },
      {
        id: 'sec_marketing',
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Meta/Google performance ads, creator UGC, and new customer acquisition.',
        kind: 'marketing',
        fields: [
          {
            id: uid('fld'),
            key: 'ads_spend',
            label: 'Monthly Paid Ads (Meta / Google)',
            value: 95000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Direct performance marketing ad spend across India.', categoryTag: 'Paid Ads', keyword: 'ROAS', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'content_agency',
            label: 'Creator UGC, WhatsApp & Email Retention',
            value: 25000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'marketing_ad_spend',
            metadata: { description: 'Reels creators and WhatsApp reorder automation.', categoryTag: 'Growth', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'paid_customers',
            label: 'New Customers Acquired per Month',
            value: 340,
            unit: 'count',
            frequency: 'monthly',
            bucket: 'marketing_paid_customers',
            metadata: { description: 'New first-time coffee buyers acquired each month.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'sales_commission',
            label: 'Affiliate / Creator Commission (%)',
            value: 2.0,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'marketing_commission_rate',
            metadata: { description: 'Affiliate code payout on net sales.', categoryTag: 'Commission', keyword: 'Contribution Margin', isCore: true },
          },
        ],
      },
      {
        id: 'sec_opex',
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Employee salary roster, roastery rent, Shopify/ERP tools, and compliance.',
        kind: 'opex',
        fields: [
          {
            id: uid('fld'),
            key: 'opex_rent',
            label: 'Roastery / Warehouse Rent & Power',
            value: 35000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Small commercial roastery space, power, and internet.', categoryTag: 'Facilities', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'opex_software',
            label: 'Shopify, GoKwik, WhatsApp & ERP Tools',
            value: 12000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'E-commerce storefront, checkout, CRM, Zoho Books.', categoryTag: 'Software', keyword: 'OpEx', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'opex_admin',
            label: 'CA, GST Filing, FSSAI & Insurance',
            value: 10000,
            unit: 'currency',
            frequency: 'monthly',
            bucket: 'opex',
            metadata: { description: 'Bookkeeping, compliance, and stock insurance.', categoryTag: 'G&A', keyword: 'OpEx', isCore: true },
          },
        ],
      },
      {
        id: 'sec_tax',
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Asset useful life, Indian corporate tax rate, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          {
            id: uid('fld'),
            key: 'dep_life',
            label: 'Roastery & Setup Useful Life (Years)',
            value: 5,
            unit: 'years',
            frequency: 'one_time',
            bucket: 'depreciation_life_years',
            metadata: { description: 'Amortizes ₹7.5L setup CapEx over 5 years.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true },
          },
          {
            id: uid('fld'),
            key: 'tax_rate',
            label: 'Effective Corporate Tax Rate (%)',
            value: 25,
            unit: 'percent',
            frequency: 'rate',
            bucket: 'tax_rate',
            metadata: { description: 'Indian MSME / corporate effective tax rate.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true },
          },
        ],
      },
    ];
  }

  if (preset === 'saas') {
    return [
      {
        id: uid('sec'),
        title: '1. Capital, Initial Investment, Setup & Loans',
        subtitle: 'Seed equity, setup costs, optional debt, and managed assets.',
        kind: 'capital',
        fields: [
          { id: uid('fld'), label: 'Initial Equity Investment', value: 1200000, unit: 'currency', frequency: 'one_time', bucket: 'equity_capital', metadata: { description: 'Founder / angel seed capital.', categoryTag: 'Equity', keyword: 'ROI', isCore: true } },
          { id: uid('fld'), label: 'Business Loan Principal', value: 0, unit: 'currency', frequency: 'one_time', bucket: 'debt_principal', metadata: { description: 'Optional debt facility.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true } },
          { id: uid('fld'), label: 'Loan Annual Interest Rate (%)', value: 11, unit: 'percent', frequency: 'rate', bucket: 'debt_rate_annual', metadata: { description: 'Annual interest rate.', categoryTag: 'Debt Terms', isCore: true } },
          { id: uid('fld'), label: 'Loan Tenure (Months)', value: 36, unit: 'months', frequency: 'one_time', bucket: 'debt_tenure_months', metadata: { description: 'Loan term in months.', categoryTag: 'Debt Terms', isCore: true } },
          { id: uid('fld'), label: 'One-Time Product Build & Legal Setup', value: 400000, unit: 'currency', frequency: 'one_time', bucket: 'one_time_capex', metadata: { description: 'Initial engineering, Pvt Ltd, branding.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true } },
          { id: uid('fld'), label: 'Working Capital Buffer (Managed Assets)', value: 500000, unit: 'currency', frequency: 'one_time', bucket: 'managed_asset', metadata: { description: 'Operating cash buffer.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true } },
        ],
      },
      {
        id: uid('sec'),
        title: '2. Ticket Pricing, Volume & Revenue Engine',
        subtitle: 'Monthly SaaS subscription price (ARPA), paying accounts, and retention.',
        kind: 'revenue',
        fields: [
          { id: uid('fld'), label: 'Monthly Subscription Price (ARPA)', value: 2499, unit: 'currency', frequency: 'per_unit', bucket: 'revenue_price', metadata: { description: 'Average monthly subscription per Indian SMB account.', categoryTag: 'Pricing', keyword: 'Gross Revenue', isCore: true } },
          { id: uid('fld'), label: 'Active Paying Accounts', value: 260, unit: 'count', frequency: 'monthly', bucket: 'revenue_volume', metadata: { description: 'Monthly active paying SaaS customers.', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true } },
          { id: uid('fld'), label: 'Onboarding & API Add-on Revenue', value: 65000, unit: 'currency', frequency: 'monthly', bucket: 'revenue_recurring', metadata: { description: 'Custom integrations and priority SLA tiers.', categoryTag: 'Recurring', isCore: true } },
          { id: uid('fld'), label: 'Annual Plan Discounts & Refunds (%)', value: 3.0, unit: 'percent', frequency: 'rate', bucket: 'revenue_contra_rate', metadata: { description: 'Annual prepay discounts and refunds.', categoryTag: 'Contra-Revenue', isCore: true } },
          { id: uid('fld'), label: 'Customer Lifespan (Months)', value: 16, unit: 'months', frequency: 'one_time', bucket: 'retention_months', metadata: { description: 'Average active subscription duration.', categoryTag: 'Retention', keyword: 'LTV', isCore: true } },
        ],
      },
      {
        id: uid('sec'),
        title: '3. Direct Costs & COGS (Gross Margin)',
        subtitle: 'Cloud hosting per customer, API/WhatsApp usage, and Razorpay fees.',
        kind: 'cogs',
        fields: [
          { id: uid('fld'), label: 'Cloud & API Hosting per Account', value: 260, unit: 'currency', frequency: 'per_unit', bucket: 'cogs_direct', metadata: { description: 'AWS/GCP compute and WhatsApp/SMS API per account.', categoryTag: 'Infra', keyword: 'COGS', isCore: true } },
          { id: uid('fld'), label: 'Payment Gateway Fee (%)', value: 2.2, unit: 'percent', frequency: 'rate', bucket: 'cogs_rate', metadata: { description: 'Razorpay / Cashfree recurring fee.', categoryTag: 'Transaction Fee', keyword: 'Gross Margin', isCore: true } },
        ],
      },
      {
        id: uid('sec'),
        title: '4. Ads, Marketing & Customer Acquisition (CAC)',
        subtitle: 'Search/LinkedIn ads, outbound, and new accounts acquired.',
        kind: 'marketing',
        fields: [
          { id: uid('fld'), label: 'Paid Ads & Outbound Spend', value: 85000, unit: 'currency', frequency: 'monthly', bucket: 'marketing_ad_spend', metadata: { description: 'Google Search, LinkedIn ads, B2B webinars.', categoryTag: 'Paid Ads', keyword: 'ROAS', isCore: true } },
          { id: uid('fld'), label: 'New Paid Accounts / Month', value: 24, unit: 'count', frequency: 'monthly', bucket: 'marketing_paid_customers', metadata: { description: 'New SaaS customers closed per month.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true } },
          { id: uid('fld'), label: 'Sales / Channel Commission (%)', value: 5.0, unit: 'percent', frequency: 'rate', bucket: 'marketing_commission_rate', metadata: { description: 'Inside sales commission on net sales.', categoryTag: 'Commission', isCore: true } },
        ],
      },
      {
        id: uid('sec'),
        title: '5. Operating Expenses (OpEx) & Employee Salaries',
        subtitle: 'Employee salary roster, SaaS stack, and G&A.',
        kind: 'opex',
        fields: [
          { id: uid('fld'), label: 'Workspace, Dev Tools, CA & Compliance', value: 45000, unit: 'currency', frequency: 'monthly', bucket: 'opex', metadata: { description: 'Coworking seats, GitHub/Figma, bookkeeping.', categoryTag: 'G&A', keyword: 'OpEx', isCore: true } },
        ],
      },
      {
        id: uid('sec'),
        title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
        subtitle: 'Amortization life, Indian tax rate, and ROAM.',
        kind: 'tax_efficiency',
        fields: [
          { id: uid('fld'), label: 'CapEx Amortization Life (Years)', value: 3, unit: 'years', frequency: 'one_time', bucket: 'depreciation_life_years', metadata: { description: 'Software/setup amortization years.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true } },
          { id: uid('fld'), label: 'Effective Tax Rate (%)', value: 25, unit: 'percent', frequency: 'rate', bucket: 'tax_rate', metadata: { description: 'Indian MSME / corporate tax rate on EBT.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true } },
        ],
      },
    ];
  }

  const isService = preset === 'service';
  return [
    {
      id: uid('sec'),
      title: '1. Capital, Initial Investment, Setup & Loans',
      subtitle: 'Startup funding, one-time setup, loan terms, and managed assets.',
      kind: 'capital',
      fields: [
        { id: uid('fld'), label: 'Initial Equity Investment', value: isService ? 500000 : 0, unit: 'currency', frequency: 'one_time', bucket: 'equity_capital', metadata: { description: 'Owner cash invested at start.', categoryTag: 'Equity', keyword: 'ROI', isCore: true } },
        { id: uid('fld'), label: 'Business Loan Principal', value: isService ? 300000 : 0, unit: 'currency', frequency: 'one_time', bucket: 'debt_principal', metadata: { description: 'Loan amount borrowed.', categoryTag: 'Debt', keyword: 'EMI / Debt Service', isCore: true } },
        { id: uid('fld'), label: 'Loan Annual Interest Rate (%)', value: isService ? 11.0 : 0, unit: 'percent', frequency: 'rate', bucket: 'debt_rate_annual', metadata: { description: 'Annual loan interest %.', categoryTag: 'Debt Terms', isCore: true } },
        { id: uid('fld'), label: 'Loan Tenure (Months)', value: isService ? 24 : 12, unit: 'months', frequency: 'one_time', bucket: 'debt_tenure_months', metadata: { description: 'Repayment period in months.', categoryTag: 'Debt Terms', isCore: true } },
        { id: uid('fld'), label: 'One-Time Setup Cost', value: isService ? 400000 : 0, unit: 'currency', frequency: 'one_time', bucket: 'one_time_capex', metadata: { description: 'Rental deposit, fixtures, licensing, launch setup.', categoryTag: 'CapEx', keyword: 'ROAM', isCore: true } },
        { id: uid('fld'), label: 'Working Capital / Managed Assets', value: isService ? 200000 : 0, unit: 'currency', frequency: 'one_time', bucket: 'managed_asset', metadata: { description: 'Cash buffer, equipment, or receivables for ROAM.', categoryTag: 'Assets', keyword: 'ROAM', isCore: true } },
      ],
    },
    {
      id: uid('sec'),
      title: '2. Ticket Pricing, Volume & Revenue Engine',
      subtitle: 'Ticket pricing, monthly volume, recurring add-ons, and retention.',
      kind: 'revenue',
      fields: [
        { id: uid('fld'), label: 'Ticket Price', value: isService ? 3500 : 0, unit: 'currency', frequency: 'per_unit', bucket: 'revenue_price', metadata: { description: 'Average ticket / invoice per order or client.', categoryTag: 'Pricing', keyword: 'Gross Revenue', isCore: true } },
        { id: uid('fld'), label: 'Monthly Units / Clients Served', value: isService ? 95 : 0, unit: 'count', frequency: 'monthly', bucket: 'revenue_volume', metadata: { description: 'Number of sales/bookings per month.', categoryTag: 'Volume', keyword: 'Gross Revenue', isCore: true } },
        { id: uid('fld'), label: 'Discounts / Refunds (%)', value: isService ? 2 : 0, unit: 'percent', frequency: 'rate', bucket: 'revenue_contra_rate', metadata: { description: 'Percentage deducted for refunds or discounts.', categoryTag: 'Contra-Revenue', isCore: true } },
        { id: uid('fld'), label: 'Customer Lifespan (Months)', value: isService ? 4 : 1, unit: 'months', frequency: 'one_time', bucket: 'retention_months', metadata: { description: 'Average repeat engagement duration in months.', categoryTag: 'Retention', keyword: 'LTV', isCore: true } },
      ],
    },
    {
      id: uid('sec'),
      title: '3. Direct Costs & COGS (Gross Margin)',
      subtitle: 'Direct material, contractor delivery, and payment processing costs.',
      kind: 'cogs',
      fields: [
        { id: uid('fld'), label: 'Direct Delivery / Material Cost per Unit', value: isService ? 850 : 0, unit: 'currency', frequency: 'per_unit', bucket: 'cogs_direct', metadata: { description: 'Variable cost directly tied to each unit/client.', categoryTag: 'Direct COGS', keyword: 'COGS', isCore: true } },
        { id: uid('fld'), label: 'Payment Gateway / UPI Fee (%)', value: isService ? 2.0 : 0, unit: 'percent', frequency: 'rate', bucket: 'cogs_rate', metadata: { description: 'Card / UPI / processor fees.', categoryTag: 'Transaction Fee', isCore: true } },
      ],
    },
    {
      id: uid('sec'),
      title: '4. Ads, Marketing & Customer Acquisition (CAC)',
      subtitle: 'Ad spend, new customer volume, and CAC metrics.',
      kind: 'marketing',
      fields: [
        { id: uid('fld'), label: 'Monthly Ads & Marketing Spend', value: isService ? 32000 : 0, unit: 'currency', frequency: 'monthly', bucket: 'marketing_ad_spend', metadata: { description: 'Local ads, promos, and lead generation spend.', categoryTag: 'Paid Ads', keyword: 'ROAS', isCore: true } },
        { id: uid('fld'), label: 'New Customers Acquired / Month', value: isService ? 35 : 0, unit: 'count', frequency: 'monthly', bucket: 'marketing_paid_customers', metadata: { description: 'New customers acquired monthly.', categoryTag: 'Acquisition', keyword: 'CAC', isCore: true } },
      ],
    },
    {
      id: uid('sec'),
      title: '5. Operating Expenses (OpEx) & Employee Salaries',
      subtitle: 'Employee salary roster, rent, utilities, and software overheads.',
      kind: 'opex',
      fields: [
        { id: uid('fld'), label: 'Rent, Utilities & Software', value: isService ? 48000 : 0, unit: 'currency', frequency: 'monthly', bucket: 'opex', metadata: { description: 'Monthly space and software overheads.', categoryTag: 'Facilities', keyword: 'OpEx', isCore: true } },
      ],
    },
    {
      id: uid('sec'),
      title: '6. Depreciation, Taxes & Capital Efficiency (ROAM)',
      subtitle: 'Asset depreciation life and corporate tax rate.',
      kind: 'tax_efficiency',
      fields: [
        { id: uid('fld'), label: 'Setup / Equipment Useful Life (Years)', value: 5, unit: 'years', frequency: 'one_time', bucket: 'depreciation_life_years', metadata: { description: 'Useful life for D&A calculation.', categoryTag: 'Depreciation', keyword: 'EBIT', isCore: true } },
        { id: uid('fld'), label: 'Effective Tax Rate (%)', value: 25, unit: 'percent', frequency: 'rate', bucket: 'tax_rate', metadata: { description: 'Corporate tax rate applied on EBT.', categoryTag: 'Tax', keyword: 'Net Profit', isCore: true } },
      ],
    },
  ];
}

function buildPresetEmployees(preset: BusinessPreset): EmployeeRole[] {
  if (preset === 'airbnb_host') {
    return [
      {
        id: uid('emp'),
        title: 'Property Caretaker & Housekeeping Runner',
        count: 1,
        monthlySalaryPerEmployee: 18000,
        benefitsAndTaxPct: 8,
        department: 'cogs',
        notes: 'Unit inspections, supply restocking, and guest check-in help.',
      },
      {
        id: uid('emp'),
        title: 'Airbnb Co-Host & Guest Relations Lead',
        count: 1,
        monthlySalaryPerEmployee: 24000,
        benefitsAndTaxPct: 8,
        department: 'opex',
        notes: 'Guest messaging, dynamic pricing, and cleaner coordination.',
      },
    ];
  }
  if (preset === 'software_agency') {
    return [
      {
        id: uid('emp'),
        title: 'Full-Stack Software Engineers',
        count: 3,
        monthlySalaryPerEmployee: 75000,
        benefitsAndTaxPct: 10,
        department: 'cogs',
        notes: 'Billable client delivery engineers (classified under COGS).',
      },
      {
        id: uid('emp'),
        title: 'Senior UI/UX Product Designer',
        count: 1,
        monthlySalaryPerEmployee: 65000,
        benefitsAndTaxPct: 10,
        department: 'cogs',
        notes: 'Client product design & design systems.',
      },
      {
        id: uid('emp'),
        title: 'Tech Lead / Delivery Manager',
        count: 1,
        monthlySalaryPerEmployee: 110000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Architecture reviews, client scoping, and sprint oversight.',
      },
    ];
  }
  if (preset === 'music_studio') {
    return [
      {
        id: uid('emp'),
        title: 'Lead Mixing & Mastering Engineer',
        count: 1,
        monthlySalaryPerEmployee: 42000,
        benefitsAndTaxPct: 8,
        department: 'cogs',
        notes: 'Final mix/master delivery for tracks and commercial projects.',
      },
      {
        id: uid('emp'),
        title: 'Assistant Recording & Tracking Engineer',
        count: 1,
        monthlySalaryPerEmployee: 24000,
        benefitsAndTaxPct: 8,
        department: 'cogs',
        notes: 'Mic setup, vocal booth sessions, and stem bounce.',
      },
      {
        id: uid('emp'),
        title: 'Studio Coordinator & Bookings Lead',
        count: 1,
        monthlySalaryPerEmployee: 22000,
        benefitsAndTaxPct: 8,
        department: 'opex',
        notes: 'Calendar scheduling, client hospitality, and invoicing.',
      },
    ];
  }
  if (preset === 'wellness_studio') {
    return [
      {
        id: uid('emp'),
        title: 'Certified Pilates Instructors',
        count: 3,
        monthlySalaryPerEmployee: 48000,
        benefitsAndTaxPct: 10,
        department: 'cogs',
        notes: 'Lead daily group Reformer and private 1:1 classes.',
      },
      {
        id: uid('emp'),
        title: 'Studio Manager & Front Desk',
        count: 1,
        monthlySalaryPerEmployee: 32000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Member check-ins, retail sales, and retention outreach.',
      },
    ];
  }
  if (preset === 'cloud_kitchen_india') {
    return [
      {
        id: uid('emp'),
        title: 'Head Chef (Tandoor & Curry)',
        count: 1,
        monthlySalaryPerEmployee: 28000,
        benefitsAndTaxPct: 8,
        department: 'cogs',
        notes: 'Recipe standardization, prep oversight, and peak-hour cooking.',
      },
      {
        id: uid('emp'),
        title: 'Line Cooks & Kitchen Helpers',
        count: 2,
        monthlySalaryPerEmployee: 16000,
        benefitsAndTaxPct: 8,
        department: 'cogs',
        notes: 'Prep, assembly, packing, and dishwashing across two shifts.',
      },
      {
        id: uid('emp'),
        title: 'Kitchen Manager / Order Dispatcher',
        count: 1,
        monthlySalaryPerEmployee: 22000,
        benefitsAndTaxPct: 8,
        department: 'opex',
        notes: 'POS tablet management, rider handoff, inventory & vendor ordering.',
      },
    ];
  }
  if (preset === 'sample_d2c') {
    return [
      {
        id: uid('emp'),
        title: 'Founder / Operations Lead',
        count: 1,
        monthlySalaryPerEmployee: 50000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Estate sourcing, Shiprocket ops, and financial oversight.',
      },
      {
        id: uid('emp'),
        title: 'Customer Support & Retention Executive',
        count: 1,
        monthlySalaryPerEmployee: 24000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'WhatsApp reorders, NDR/RTO verification, and order support.',
      },
      {
        id: uid('emp'),
        title: 'Roastery & Packaging Technician',
        count: 1,
        monthlySalaryPerEmployee: 22000,
        benefitsAndTaxPct: 10,
        department: 'cogs',
        notes: 'Roast batching, grinding, and order dispatch (classified under COGS).',
      },
    ];
  }
  if (preset === 'pg_house_rental') {
    return [
      {
        id: uid('emp'),
        title: 'Resident Caretaker & Cook',
        count: 1,
        monthlySalaryPerEmployee: 16500,
        benefitsAndTaxPct: 5,
        department: 'cogs',
        notes: 'Handles daily cleaning, morning tiffin, and tenant check-ins.',
      },
    ];
  }
  if (preset === 'ai_saas') {
    return [
      {
        id: uid('emp'),
        title: 'AI / ML Backend & Inference Engineer',
        count: 1,
        monthlySalaryPerEmployee: 95000,
        benefitsAndTaxPct: 10,
        department: 'cogs',
        notes: 'LLM prompt orchestration, RAG pipelines & model SLA maintenance (COGS).',
      },
      {
        id: uid('emp'),
        title: 'Founding Full-Stack Product Engineer',
        count: 1,
        monthlySalaryPerEmployee: 110000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Core workspace UI, billing integrations & workspace features (R&D OpEx).',
      },
      {
        id: uid('emp'),
        title: 'Growth, Content & DevRel Lead',
        count: 1,
        monthlySalaryPerEmployee: 65000,
        benefitsAndTaxPct: 10,
        department: 'marketing',
        notes: 'YouTube tutorials, AI templates & self-serve PLG funnel.',
      },
      {
        id: uid('emp'),
        title: 'Customer Onboarding & Prompt Ops Specialist',
        count: 1,
        monthlySalaryPerEmployee: 45000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Pro/Enterprise workflow migration & churn prevention.',
      },
    ];
  }
  if (preset === 'saas') {
    return [
      {
        id: uid('emp'),
        title: 'Full-Stack Engineer',
        count: 2,
        monthlySalaryPerEmployee: 85000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Core product engineering.',
      },
      {
        id: uid('emp'),
        title: 'Customer Success & Onboarding',
        count: 1,
        monthlySalaryPerEmployee: 35000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Account onboarding and churn prevention.',
      },
    ];
  }
  if (preset === 'full_showcase') {
    return [
      {
        id: uid('emp'),
        title: 'Executive Chef, Baristas & Cottage Stewards',
        count: 6,
        monthlySalaryPerEmployee: 24000,
        benefitsAndTaxPct: 12,
        department: 'cogs',
        notes: 'Direct kitchen, coffee bar & cottage housekeeping team.',
      },
      {
        id: uid('emp'),
        title: 'Growth Marketer & Corporate Retreats Lead',
        count: 1,
        monthlySalaryPerEmployee: 38000,
        benefitsAndTaxPct: 12,
        department: 'marketing',
        notes: 'Runs meta campaigns, creator stays & corporate offsite sales.',
      },
      {
        id: uid('emp'),
        title: 'Resort General Manager & Front Desk Reception',
        count: 2,
        monthlySalaryPerEmployee: 42000,
        benefitsAndTaxPct: 12,
        department: 'opex',
        notes: 'Day-to-day property management, guest check-in & vendor ops.',
      },
    ];
  }
  if (preset === 'service') {
    return [
      {
        id: uid('emp'),
        title: 'Service Specialist / Technician',
        count: 2,
        monthlySalaryPerEmployee: 28000,
        benefitsAndTaxPct: 10,
        department: 'opex',
        notes: 'Core delivery staff.',
      },
    ];
  }
  return [];
}

function buildPresetRevenueLines(preset: BusinessPreset): RevenueLineItem[] {
  if (preset === 'full_showcase') {
    return [
      {
        id: uid('sku'),
        name: 'Stargazing Glamping Dome Nights',
        unitPrice: 5500,
        monthlyUnits: 120,
        directCogsPerUnit: 1100,
      },
      {
        id: uid('sku'),
        name: 'Craft Cafe & Woodfired Dining Combos',
        unitPrice: 650,
        monthlyUnits: 900,
        directCogsPerUnit: 220,
      },
    ];
  }
  if (preset === 'housing_rental') {
    return [
      {
        id: uid('sku'),
        name: '3BHK Terrace Duplex Apartment (Family Lease)',
        unitPrice: 48000,
        monthlyUnits: 1,
        directCogsPerUnit: 2200,
      },
      {
        id: uid('sku'),
        name: 'Covered EV Parking & Storage Bays',
        unitPrice: 2500,
        monthlyUnits: 3,
        directCogsPerUnit: 150,
      },
    ];
  }
  if (preset === 'ai_saas') {
    return [
      {
        id: uid('sku'),
        name: 'Pro Team AI Plan (5 Seats + RAG Sync)',
        unitPrice: 4999,
        monthlyUnits: 85,
        directCogsPerUnit: 780,
      },
      {
        id: uid('sku'),
        name: 'Enterprise Custom Fine-Tune Plan',
        unitPrice: 24999,
        monthlyUnits: 10,
        directCogsPerUnit: 3400,
      },
    ];
  }
  if (preset === 'pg_house_rental') {
    return [
      {
        id: uid('sku'),
        name: 'Single-Occupancy AC Studio PG Rooms',
        unitPrice: 15500,
        monthlyUnits: 3,
        directCogsPerUnit: 1850,
      },
    ];
  }
  if (preset === 'commercial_shop_rental') {
    return [
      {
        id: uid('sku'),
        name: 'First-Floor Clinic / Office Suites',
        unitPrice: 21500,
        monthlyUnits: 2,
        directCogsPerUnit: 1200,
      },
    ];
  }
  if (preset === 'farmland_lease') {
    return [
      {
        id: uid('sku'),
        name: 'Orchard & Greenhouse Contract Lease (per Acre)',
        unitPrice: 5400,
        monthlyUnits: 4,
        directCogsPerUnit: 250,
      },
    ];
  }
  if (preset === 'airbnb_host') {
    return [
      {
        id: uid('sku'),
        name: '2BHK Terrace Penthouse Suite (Nightly ADR)',
        unitPrice: 6500,
        monthlyUnits: 20,
        directCogsPerUnit: 850,
      },
    ];
  }
  if (preset === 'software_agency') {
    return [
      {
        id: uid('sku'),
        name: 'Dedicated AI & Cloud Modernization Pod',
        unitPrice: 245000,
        monthlyUnits: 2,
        directCogsPerUnit: 11000,
      },
    ];
  }
  if (preset === 'music_studio') {
    return [
      {
        id: uid('sku'),
        name: 'Stereo / Dolby Atmos Mix & Master Only',
        unitPrice: 8500,
        monthlyUnits: 6,
        directCogsPerUnit: 750,
      },
      {
        id: uid('sku'),
        name: 'Podcast & Voiceover Session Bundles',
        unitPrice: 4200,
        monthlyUnits: 12,
        directCogsPerUnit: 400,
      },
    ];
  }
  if (preset === 'wellness_studio') {
    return [
      {
        id: uid('sku'),
        name: 'Off-Peak Mat & Recovery Pass',
        unitPrice: 3800,
        monthlyUnits: 28,
        directCogsPerUnit: 150,
      },
      {
        id: uid('sku'),
        name: 'Private 1:1 Rehab & Pre-Natal Pack',
        unitPrice: 14000,
        monthlyUnits: 9,
        directCogsPerUnit: 450,
      },
    ];
  }
  if (preset === 'cloud_kitchen_india') {
    return [
      {
        id: uid('sku'),
        name: 'Executive Direct Office Bowls (ONDC / WhatsApp)',
        unitPrice: 240,
        monthlyUnits: 380,
        directCogsPerUnit: 84,
      },
      {
        id: uid('sku'),
        name: 'Weekend Family & Party Combos',
        unitPrice: 780,
        monthlyUnits: 160,
        directCogsPerUnit: 265,
      },
    ];
  }
  if (preset === 'sample_d2c') {
    return [
      {
        id: uid('sku'),
        name: 'Cold Brew & Pour-Over Starter Kit',
        unitPrice: 840,
        monthlyUnits: 270,
        directCogsPerUnit: 310,
      },
      {
        id: uid('sku'),
        name: 'Assorted Tasting Flight Pack',
        unitPrice: 440,
        monthlyUnits: 120,
        directCogsPerUnit: 185,
      },
    ];
  }
  return [];
}

function buildPresetLoanTranches(preset: BusinessPreset): LoanTranche[] {
  if (preset === 'full_showcase') {
    return [
      {
        id: uid('tr'),
        name: 'Solar Microgrid & EV Charger Top-Up Loan',
        principal: 1000000,
        annualInterestRatePct: 10.5,
        tenureMonths: 48,
      },
    ];
  }
  if (preset === 'housing_rental') {
    return [
      {
        id: uid('tr'),
        name: 'Modular Woodwork & Split-AC Top-Up Loan',
        principal: 500000,
        annualInterestRatePct: 9.75,
        tenureMonths: 60,
      },
    ];
  }
  return [];
}

function buildPresetScheduledEvents(preset: BusinessPreset): ScheduledExpansionEvent[] {
  if (preset === 'full_showcase') {
    return [
      {
        id: uid('evt'),
        month: 6,
        title: 'Add 4 Stargazing Domes & Acoustic Firepit Deck',
        oneTimeCapex: 950000,
        monthlyRevenueBoost: 320000,
        monthlyDirectCostDelta: 75000,
        monthlyOpexDelta: 35000,
      },
      {
        id: uid('evt'),
        month: 15,
        title: 'Corporate Wellness & Team Retreat Pavilion',
        oneTimeCapex: 1100000,
        monthlyRevenueBoost: 410000,
        monthlyDirectCostDelta: 105000,
        monthlyOpexDelta: 48000,
      },
    ];
  }
  if (preset === 'ai_saas') {
    return [
      {
        id: uid('evt'),
        month: 7,
        title: 'Hire Enterprise AI Architect & Dedicated GPU Cluster',
        oneTimeCapex: 180000,
        monthlyRevenueBoost: 185000,
        monthlyDirectCostDelta: 42000,
        monthlyOpexDelta: 125000,
      },
      {
        id: uid('evt'),
        month: 15,
        title: 'SOC2 Type II Certification & Global Outbound Push',
        oneTimeCapex: 240000,
        monthlyRevenueBoost: 295000,
        monthlyDirectCostDelta: 65000,
        monthlyOpexDelta: 95000,
      },
    ];
  }
  if (preset === 'cloud_kitchen_india') {
    return [
      {
        id: uid('evt'),
        month: 9,
        title: 'Second Virtual Brand Launch (Late-Night Kathi Rolls)',
        oneTimeCapex: 120000,
        monthlyRevenueBoost: 120000,
        monthlyDirectCostDelta: 58000,
        monthlyOpexDelta: 18000,
      },
    ];
  }
  if (preset === 'software_agency') {
    return [
      {
        id: uid('evt'),
        month: 6,
        title: 'Add 2 Senior Engineers & QA Pod for New Retainers',
        oneTimeCapex: 160000,
        monthlyRevenueBoost: 260000,
        monthlyDirectCostDelta: 155000,
        monthlyOpexDelta: 15000,
      },
    ];
  }
  if (preset === 'sample_d2c') {
    return [
      {
        id: uid('evt'),
        month: 10,
        title: 'Quick-Commerce Channel Expansion (Blinkit / Zepto)',
        oneTimeCapex: 160000,
        monthlyRevenueBoost: 180000,
        monthlyDirectCostDelta: 88000,
        monthlyOpexDelta: 24000,
      },
    ];
  }
  return [];
}

export function createResidentialHousingRentalBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_housing_rental',
    name: 'Skyline Apartments — 3 Residential Flats Rental (Sample)',
    industry: 'Residential Housing & Flat Rental (India)',
    description:
      'Long-term residential apartment rental portfolio (INR ₹) covering two 2BHK flats + one 3BHK duplex, 15Y Home Loan + Interior Top-Up Tranche, Undivided Land Share separation, GST-exempt u/n 12/2017 & 10-year escalation.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: [],
    revenueLines: buildPresetRevenueLines('housing_rental'),
    loanTranches: buildPresetLoanTranches('housing_rental'),
    scheduledEvents: [],
    sections: buildStandardSections('housing_rental'),
    diligence: defaultDiligenceForPreset('housing_rental'),
    taxConfig: defaultTaxConfigForPreset('housing_rental'),
    assetGrowth: defaultAssetGrowthForPreset('housing_rental'),
    scaleConfig: {
      minCashReserveMonths: 3,
      reinvestPercentOfSurplus: 30,
      allocationGrowthAdsPct: 10,
      allocationProductOpsPct: 25,
      allocationDebtPrepayPct: 65,
      cacInflationPct: 8,
      economiesOfScalePct: 1,
      projectionMonths: 24,
    },
  };
}

export function createAiSaasBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_ai_saas',
    name: 'CopilotDesk AI — Vertical B2B AI SaaS (Sample)',
    industry: 'AI-Native SaaS Product (India / Global)',
    description:
      'AI-generated & AI-powered B2B SaaS startup (INR ₹) covering Starter, Pro Team & Enterprise tiers, LLM token + vector DB inference COGS, 4-person lean AI team, scheduled H100/SOC2 expansion tranches & 18% GST + 80% ITC.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('ai_saas'),
    revenueLines: buildPresetRevenueLines('ai_saas'),
    loanTranches: [],
    scheduledEvents: buildPresetScheduledEvents('ai_saas'),
    sections: buildStandardSections('ai_saas'),
    diligence: defaultDiligenceForPreset('ai_saas'),
    taxConfig: defaultTaxConfigForPreset('ai_saas'),
    assetGrowth: defaultAssetGrowthForPreset('ai_saas'),
    scaleConfig: {
      minCashReserveMonths: 3,
      reinvestPercentOfSurplus: 55,
      allocationGrowthAdsPct: 65,
      allocationProductOpsPct: 35,
      allocationDebtPrepayPct: 0,
      cacInflationPct: 18,
      economiesOfScalePct: 3,
      projectionMonths: 24,
    },
  };
}

export function createPgHouseRentalBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_pg_house_rental',
    name: 'UrbanNest PG & House Rooms — 12 Beds (Sample)',
    industry: 'Residential PG & Room Rental (India)',
    description:
      'Indian residential house/PG rental model (INR ₹) covering 8 twin-sharing beds + 3 single studio rooms, caretaker/cook payroll, master house lease, GST-exempt residential math & 10-year rent growth.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('pg_house_rental'),
    revenueLines: buildPresetRevenueLines('pg_house_rental'),
    loanTranches: [],
    scheduledEvents: [],
    sections: buildStandardSections('pg_house_rental'),
    diligence: defaultDiligenceForPreset('pg_house_rental'),
    taxConfig: defaultTaxConfigForPreset('pg_house_rental'),
    assetGrowth: defaultAssetGrowthForPreset('pg_house_rental'),
    scaleConfig: {
      minCashReserveMonths: 2,
      reinvestPercentOfSurplus: 40,
      allocationGrowthAdsPct: 35,
      allocationProductOpsPct: 40,
      allocationDebtPrepayPct: 25,
      cacInflationPct: 10,
      economiesOfScalePct: 2,
      projectionMonths: 24,
    },
  };
}

export function createCommercialShopRentalBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_commercial_shop_rental',
    name: 'MetroPlaza Commercial Shops — Land + Build (Sample)',
    industry: 'Commercial Real Estate & Shop Rental (India)',
    description:
      'Commercial retail shop development (INR ₹) separating ₹45L non-depreciating Land Cost + ₹32L Construction CapEx, 10-year bank loan, 2 ground shops + 2 first-floor suites, 18% GST + ITC, rental yield & 10-year appreciation.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: [],
    revenueLines: buildPresetRevenueLines('commercial_shop_rental'),
    loanTranches: [],
    scheduledEvents: [],
    sections: buildStandardSections('commercial_shop_rental'),
    diligence: defaultDiligenceForPreset('commercial_shop_rental'),
    taxConfig: defaultTaxConfigForPreset('commercial_shop_rental'),
    assetGrowth: defaultAssetGrowthForPreset('commercial_shop_rental'),
    scaleConfig: {
      minCashReserveMonths: 3,
      reinvestPercentOfSurplus: 30,
      allocationGrowthAdsPct: 20,
      allocationProductOpsPct: 30,
      allocationDebtPrepayPct: 50,
      cacInflationPct: 10,
      economiesOfScalePct: 1,
      projectionMonths: 24,
    },
  };
}

export function createInheritedFarmlandLeaseBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_farmland_lease',
    name: 'GreenAcres Inherited Farmland Lease — 10 Acres (Sample)',
    industry: 'Inherited Agricultural Land Leasing (India)',
    description:
      'Inherited 10-acre Indian farmland (6 irrigated + 4 orchard/greenhouse acres) showing ₹1.5 Cr land asset balanced in Equity, ₹0 income tax u/s 10(1), harvest seasonality & 10-year land appreciation.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: [],
    revenueLines: buildPresetRevenueLines('farmland_lease'),
    loanTranches: [],
    scheduledEvents: [],
    sections: buildStandardSections('farmland_lease'),
    diligence: defaultDiligenceForPreset('farmland_lease'),
    taxConfig: defaultTaxConfigForPreset('farmland_lease'),
    assetGrowth: defaultAssetGrowthForPreset('farmland_lease'),
    scaleConfig: {
      minCashReserveMonths: 3,
      reinvestPercentOfSurplus: 30,
      allocationGrowthAdsPct: 10,
      allocationProductOpsPct: 90,
      allocationDebtPrepayPct: 0,
      cacInflationPct: 5,
      economiesOfScalePct: 1,
      projectionMonths: 24,
    },
  };
}

export function createSampleBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_pulseroast_d2c',
    name: 'PulseRoast Coffee Co. — India D2C (Sample)',
    industry: 'D2C Specialty Coffee Subscription (India)',
    description:
      'Indian D2C specialty coffee brand (INR ₹) covering ₹15L launch capital, 3 coffee SKUs, Shiprocket courier, festive seasonality, quick-commerce launch, roastery payroll, EBITDA & ROAM.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('sample_d2c'),
    revenueLines: buildPresetRevenueLines('sample_d2c'),
    loanTranches: [],
    scheduledEvents: buildPresetScheduledEvents('sample_d2c'),
    sections: buildStandardSections('sample_d2c'),
    diligence: defaultDiligenceForPreset('sample_d2c'),
    taxConfig: defaultTaxConfigForPreset('sample_d2c'),
    assetGrowth: defaultAssetGrowthForPreset('sample_d2c'),
    scaleConfig: {
      minCashReserveMonths: 2,
      reinvestPercentOfSurplus: 50,
      allocationGrowthAdsPct: 65,
      allocationProductOpsPct: 20,
      allocationDebtPrepayPct: 15,
      cacInflationPct: 25,
      economiesOfScalePct: 3,
      projectionMonths: 24,
    },
  };
}

export function createAirbnbHostBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_airbnb_host',
    name: 'HavenStay Airbnb Hosting — 3 Units (Sample)',
    industry: 'Short-Term Rental / Airbnb Hospitality (India)',
    description:
      '3-unit Indian Airbnb hosting portfolio (INR ₹) covering two 1BHK lofts + 2BHK terrace penthouse, peak winter seasonality, setup loan, turnover cleaning, co-host payroll, & 10-year escalation.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('airbnb_host'),
    revenueLines: buildPresetRevenueLines('airbnb_host'),
    loanTranches: [],
    scheduledEvents: [],
    sections: buildStandardSections('airbnb_host'),
    diligence: defaultDiligenceForPreset('airbnb_host'),
    taxConfig: defaultTaxConfigForPreset('airbnb_host'),
    assetGrowth: defaultAssetGrowthForPreset('airbnb_host'),
    scaleConfig: {
      minCashReserveMonths: 2,
      reinvestPercentOfSurplus: 45,
      allocationGrowthAdsPct: 50,
      allocationProductOpsPct: 35,
      allocationDebtPrepayPct: 15,
      cacInflationPct: 15,
      economiesOfScalePct: 2,
      projectionMonths: 24,
    },
  };
}

export function createSoftwareAgencyBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_software_agency',
    name: 'PixelForge Software Agency (Sample)',
    industry: 'B2B Software & Product Studio (India)',
    description:
      'Indian B2B software agency model (INR ₹) covering sprint retainers + AI/Cloud pods, Net-35 receivable runway funding, Month-6 pod expansion, developer COGS payroll, and agency OpEx.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('software_agency'),
    revenueLines: buildPresetRevenueLines('software_agency'),
    loanTranches: [],
    scheduledEvents: buildPresetScheduledEvents('software_agency'),
    sections: buildStandardSections('software_agency'),
    diligence: defaultDiligenceForPreset('software_agency'),
    taxConfig: defaultTaxConfigForPreset('software_agency'),
    assetGrowth: defaultAssetGrowthForPreset('software_agency'),
    scaleConfig: {
      minCashReserveMonths: 2,
      reinvestPercentOfSurplus: 45,
      allocationGrowthAdsPct: 55,
      allocationProductOpsPct: 30,
      allocationDebtPrepayPct: 15,
      cacInflationPct: 15,
      economiesOfScalePct: 2,
      projectionMonths: 24,
    },
  };
}

export function createMusicStudioBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_music_studio',
    name: 'SonicVault Music Production Studio (Sample)',
    industry: 'Music Production & Recording Studio (India)',
    description:
      'Recording, mixing & mastering studio (INR ₹) covering full track production, Atmos mix/master, podcast bundles, festive ad-jingle seasonality, acoustic CapEx, and audio engineer payroll.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('music_studio'),
    revenueLines: buildPresetRevenueLines('music_studio'),
    loanTranches: [],
    scheduledEvents: [],
    sections: buildStandardSections('music_studio'),
    diligence: defaultDiligenceForPreset('music_studio'),
    taxConfig: defaultTaxConfigForPreset('music_studio'),
    assetGrowth: defaultAssetGrowthForPreset('music_studio'),
    scaleConfig: {
      minCashReserveMonths: 2,
      reinvestPercentOfSurplus: 45,
      allocationGrowthAdsPct: 55,
      allocationProductOpsPct: 25,
      allocationDebtPrepayPct: 20,
      cacInflationPct: 18,
      economiesOfScalePct: 2,
      projectionMonths: 24,
    },
  };
}

export function createWellnessStudioBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_wellness_studio',
    name: 'AuraGlow Pilates & Wellness Studio (Sample)',
    industry: 'Boutique Fitness & Pilates Studio (India)',
    description:
      'Indian boutique Reformer Pilates studio (INR ₹) covering ₹18L equipment/buildout CapEx, Unlimited Reformer, Off-Peak & 1:1 Rehab packs, peak fitness seasonality & instructor payroll.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('wellness_studio'),
    revenueLines: buildPresetRevenueLines('wellness_studio'),
    loanTranches: [],
    scheduledEvents: [],
    sections: buildStandardSections('wellness_studio'),
    diligence: defaultDiligenceForPreset('wellness_studio'),
    taxConfig: defaultTaxConfigForPreset('wellness_studio'),
    assetGrowth: defaultAssetGrowthForPreset('wellness_studio'),
    scaleConfig: {
      minCashReserveMonths: 2,
      reinvestPercentOfSurplus: 45,
      allocationGrowthAdsPct: 60,
      allocationProductOpsPct: 25,
      allocationDebtPrepayPct: 15,
      cacInflationPct: 20,
      economiesOfScalePct: 2,
      projectionMonths: 24,
    },
  };
}

export function createFullShowcaseBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_full_showcase',
    name: 'Sahyadri EcoResort, Glamping & Craft Cafe — Full Reference (Sample)',
    industry: 'Eco-Resort, Glamping & Specialty Cafe (India)',
    description:
      'Complete end-to-end showcase model using every single variable & feature together: equity, primary loan + solar top-up tranche, construction CapEx, freehold land, 3 revenue tiers + B2B retainers, OTA discounts, all 3 employee departments, ads + direct CAC + commissions, 0%-GST property tax, auto D&A + manual amortization, Custom Section #7, hospitality seasonality, Month 6 & 15 expansions, and 10Y property appreciation.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('full_showcase'),
    revenueLines: buildPresetRevenueLines('full_showcase'),
    loanTranches: buildPresetLoanTranches('full_showcase'),
    scheduledEvents: buildPresetScheduledEvents('full_showcase'),
    sections: buildStandardSections('full_showcase'),
    diligence: defaultDiligenceForPreset('full_showcase'),
    taxConfig: defaultTaxConfigForPreset('full_showcase'),
    assetGrowth: defaultAssetGrowthForPreset('full_showcase'),
    scaleConfig: {
      minCashReserveMonths: 3,
      reinvestPercentOfSurplus: 45,
      allocationGrowthAdsPct: 50,
      allocationProductOpsPct: 30,
      allocationDebtPrepayPct: 20,
      cacInflationPct: 14,
      economiesOfScalePct: 3,
      projectionMonths: 24,
    },
  };
}

export function createCloudKitchenIndiaBusiness(): BusinessModel {
  const now = new Date().toISOString();
  return {
    schemaVersion: '1.0.0',
    id: 'sample_cloud_kitchen_india',
    name: 'SpiceCraft Cloud Kitchen — India (Sample)',
    industry: 'Cloud Kitchen / Food Delivery (India)',
    description:
      'Prefilled Indian cloud kitchen model (INR ₹) covering ₹10L startup capital, Signature Combos + Direct ONDC Bowls + Party Packs, 5% restaurant GST, festive curve & Month-9 second brand launch.',
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: true,
    employees: buildPresetEmployees('cloud_kitchen_india'),
    revenueLines: buildPresetRevenueLines('cloud_kitchen_india'),
    loanTranches: [],
    scheduledEvents: buildPresetScheduledEvents('cloud_kitchen_india'),
    sections: buildStandardSections('cloud_kitchen_india'),
    diligence: defaultDiligenceForPreset('cloud_kitchen_india'),
    taxConfig: defaultTaxConfigForPreset('cloud_kitchen_india'),
    assetGrowth: defaultAssetGrowthForPreset('cloud_kitchen_india'),
    scaleConfig: {
      minCashReserveMonths: 2,
      reinvestPercentOfSurplus: 50,
      allocationGrowthAdsPct: 60,
      allocationProductOpsPct: 25,
      allocationDebtPrepayPct: 15,
      cacInflationPct: 20,
      economiesOfScalePct: 3,
      projectionMonths: 24,
    },
  };
}

export function defaultDiligenceForPreset(preset: BusinessPreset): DiligenceAssumptions {
  const map: Record<BusinessPreset, DiligenceAssumptions> = {
    saas: {
      archetype: 'saas',
      seasonalityProfile: 'flat',
      rampUpMonths: 5,
      startingVolumePct: 35,
      arDays: 7,
      inventoryDays: 0,
      apDays: 15,
      maxMonthlyCapacityUnits: 0,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 15,
    },
    ai_saas: {
      archetype: 'saas',
      seasonalityProfile: 'flat',
      rampUpMonths: 5,
      startingVolumePct: 45,
      arDays: 5,
      inventoryDays: 0,
      apDays: 15,
      maxMonthlyCapacityUnits: 0,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 16,
    },
    service: {
      archetype: 'services',
      seasonalityProfile: 'flat',
      rampUpMonths: 3,
      startingVolumePct: 50,
      arDays: 25,
      inventoryDays: 0,
      apDays: 10,
      maxMonthlyCapacityUnits: 0,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 14,
    },
    sample_d2c: {
      archetype: 'retail_fb',
      seasonalityProfile: 'retail_festive',
      rampUpMonths: 4,
      startingVolumePct: 45,
      arDays: 7,
      inventoryDays: 25,
      apDays: 15,
      maxMonthlyCapacityUnits: 2500,
      ordersPerCustomerPerMonth: 1.3,
      discountRateAnnualPct: 14,
    },
    cloud_kitchen_india: {
      archetype: 'retail_fb',
      seasonalityProfile: 'retail_festive',
      rampUpMonths: 3,
      startingVolumePct: 55,
      arDays: 7,
      inventoryDays: 6,
      apDays: 10,
      maxMonthlyCapacityUnits: 2400,
      ordersPerCustomerPerMonth: 2.2,
      discountRateAnnualPct: 14,
    },
    airbnb_host: {
      archetype: 'hospitality',
      seasonalityProfile: 'hospitality_peak',
      rampUpMonths: 3,
      startingVolumePct: 55,
      arDays: 5,
      inventoryDays: 3,
      apDays: 10,
      maxMonthlyCapacityUnits: 90,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 14,
    },
    software_agency: {
      archetype: 'services',
      seasonalityProfile: 'flat',
      rampUpMonths: 4,
      startingVolumePct: 50,
      arDays: 35,
      inventoryDays: 0,
      apDays: 10,
      maxMonthlyCapacityUnits: 12,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 15,
    },
    music_studio: {
      archetype: 'services',
      seasonalityProfile: 'retail_festive',
      rampUpMonths: 4,
      startingVolumePct: 45,
      arDays: 10,
      inventoryDays: 0,
      apDays: 7,
      maxMonthlyCapacityUnits: 45,
      ordersPerCustomerPerMonth: 1.2,
      discountRateAnnualPct: 14,
    },
    wellness_studio: {
      archetype: 'hospitality',
      seasonalityProfile: 'hospitality_peak',
      rampUpMonths: 5,
      startingVolumePct: 45,
      arDays: 2,
      inventoryDays: 5,
      apDays: 10,
      maxMonthlyCapacityUnits: 140,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 14,
    },
    pg_house_rental: {
      archetype: 'hospitality',
      seasonalityProfile: 'flat',
      rampUpMonths: 3,
      startingVolumePct: 50,
      arDays: 3,
      inventoryDays: 2,
      apDays: 10,
      maxMonthlyCapacityUnits: 12,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 14,
    },
    housing_rental: {
      archetype: 'hospitality',
      seasonalityProfile: 'flat',
      rampUpMonths: 2,
      startingVolumePct: 67,
      arDays: 5,
      inventoryDays: 0,
      apDays: 10,
      maxMonthlyCapacityUnits: 6,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 11,
    },
    commercial_shop_rental: {
      archetype: 'hospitality',
      seasonalityProfile: 'flat',
      rampUpMonths: 4,
      startingVolumePct: 50,
      arDays: 7,
      inventoryDays: 0,
      apDays: 10,
      maxMonthlyCapacityUnits: 4,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 12,
    },
    farmland_lease: {
      archetype: 'general',
      seasonalityProfile: 'agri_harvest',
      rampUpMonths: 0,
      startingVolumePct: 100,
      arDays: 15,
      inventoryDays: 0,
      apDays: 0,
      maxMonthlyCapacityUnits: 10,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 11,
    },
    full_showcase: {
      archetype: 'hospitality',
      seasonalityProfile: 'hospitality_peak',
      rampUpMonths: 4,
      startingVolumePct: 55,
      arDays: 4,
      inventoryDays: 6,
      apDays: 12,
      maxMonthlyCapacityUnits: 1450,
      ordersPerCustomerPerMonth: 1.5,
      discountRateAnnualPct: 12,
    },
    blank: {
      archetype: 'general',
      seasonalityProfile: 'flat',
      rampUpMonths: 3,
      startingVolumePct: 50,
      arDays: 10,
      inventoryDays: 5,
      apDays: 10,
      maxMonthlyCapacityUnits: 0,
      ordersPerCustomerPerMonth: 1.0,
      discountRateAnnualPct: 14,
    },
  };
  return map[preset] ?? map.blank;
}

export function inferArchetypeFromIndustry(industry: string): BusinessArchetype {
  const s = (industry || '').toLowerCase();
  if (/saas|software\s*product|subscription|app|ai/.test(s)) return 'saas';
  if (/agency|studio|consult|legal|design|service/.test(s)) return 'services';
  if (/airbnb|rental|housing|apartment|flat|hotel|pilates|gym|salon|clinic|hospitality|wellness|resort|glamping/.test(s)) return 'hospitality';
  if (/marketplace|platform|aggregator/.test(s)) return 'marketplace';
  if (/kitchen|food|coffee|d2c|retail|ecommerce|e-commerce|bakery|store/.test(s)) return 'retail_fb';
  return 'general';
}

export function defaultTaxConfigForPreset(preset: BusinessPreset): BusinessTaxConfig {
  if (preset === 'cloud_kitchen_india') {
    return { gstEnabled: true, gstRatePct: 5, gstInputCreditPct: 0, incomeTaxEnabled: true };
  }
  if (preset === 'pg_house_rental' || preset === 'housing_rental') {
    return { gstEnabled: false, gstRatePct: 0, gstInputCreditPct: 0, incomeTaxEnabled: true };
  }
  if (preset === 'farmland_lease') {
    return { gstEnabled: false, gstRatePct: 0, gstInputCreditPct: 0, incomeTaxEnabled: false };
  }
  if (preset === 'airbnb_host' || preset === 'sample_d2c' || preset === 'full_showcase') {
    return {
      gstEnabled: true,
      gstRatePct: 12,
      gstInputCreditPct: preset === 'full_showcase' ? 75 : 70,
      incomeTaxEnabled: true,
    };
  }
  if (preset === 'ai_saas') {
    return { gstEnabled: true, gstRatePct: 18, gstInputCreditPct: 80, incomeTaxEnabled: true };
  }
  return { gstEnabled: true, gstRatePct: 18, gstInputCreditPct: 75, incomeTaxEnabled: true };
}

export function defaultAssetGrowthForPreset(preset: BusinessPreset): AssetGrowthConfig {
  if (preset === 'full_showcase') {
    return {
      enabled: true,
      annualRentEscalationPct: 7,
      annualPropertyAppreciationPct: 7,
      annualOpexInflationPct: 4.5,
      horizonYears: 10,
    };
  }
  if (preset === 'commercial_shop_rental') {
    return {
      enabled: true,
      annualRentEscalationPct: 6,
      annualPropertyAppreciationPct: 8,
      annualOpexInflationPct: 4,
      horizonYears: 10,
    };
  }
  if (preset === 'housing_rental') {
    return {
      enabled: true,
      annualRentEscalationPct: 7,
      annualPropertyAppreciationPct: 6.5,
      annualOpexInflationPct: 4,
      horizonYears: 10,
    };
  }
  if (preset === 'farmland_lease') {
    return {
      enabled: true,
      annualRentEscalationPct: 5,
      annualPropertyAppreciationPct: 7.5,
      annualOpexInflationPct: 4,
      horizonYears: 10,
    };
  }
  if (preset === 'pg_house_rental' || preset === 'airbnb_host') {
    return {
      enabled: true,
      annualRentEscalationPct: 7,
      annualPropertyAppreciationPct: preset === 'pg_house_rental' ? 5 : 4,
      annualOpexInflationPct: 5,
      horizonYears: 10,
    };
  }
  return {
    enabled: false,
    annualRentEscalationPct: 5,
    annualPropertyAppreciationPct: 0,
    annualOpexInflationPct: 4,
    horizonYears: 10,
  };
}

export function createBusinessFromTemplate(params: {
  name: string;
  industry: string;
  description: string;
  currency?: CurrencyConfig;
  taxConfig?: Partial<BusinessTaxConfig>;
  preset: BusinessPreset;
}): BusinessModel {
  const now = new Date().toISOString();
  const baseTax = defaultTaxConfigForPreset(params.preset);
  return {
    schemaVersion: '1.0.0',
    id: uid('biz'),
    name: params.name.trim() || 'Untitled Business',
    industry: params.industry.trim() || 'General',
    description: params.description.trim(),
    currency: { code: 'INR', symbol: '₹' },
    createdAt: now,
    updatedAt: now,
    isSample: false,
    employees: buildPresetEmployees(params.preset),
    revenueLines: buildPresetRevenueLines(params.preset),
    loanTranches: buildPresetLoanTranches(params.preset),
    scheduledEvents: buildPresetScheduledEvents(params.preset),
    sections: buildStandardSections(params.preset),
    diligence: defaultDiligenceForPreset(params.preset),
    taxConfig: { ...baseTax, ...(params.taxConfig ?? {}) },
    assetGrowth: defaultAssetGrowthForPreset(params.preset),
    scaleConfig: {
      minCashReserveMonths: 3,
      reinvestPercentOfSurplus: 45,
      allocationGrowthAdsPct: 60,
      allocationProductOpsPct: 25,
      allocationDebtPrepayPct: 15,
      cacInflationPct: 10,
      economiesOfScalePct: 2,
      projectionMonths: 24,
    },
  };
}
