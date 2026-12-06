import { CurrencyConfig, FieldUnit } from '../types/model';

export const CURRENCY_OPTIONS: CurrencyConfig[] = [
  { code: 'INR', symbol: '₹' },
  { code: 'USD', symbol: '$' },
  { code: 'EUR', symbol: '€' },
  { code: 'GBP', symbol: '£' },
  { code: 'AED', symbol: 'AED ' },
  { code: 'SGD', symbol: 'S$' },
  { code: 'CAD', symbol: 'C$' },
  { code: 'AUD', symbol: 'A$' },
];

export function formatCurrency(
  value: number,
  currency: CurrencyConfig,
  compact = false
): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (compact) {
    if (currency.code === 'INR') {
      if (abs >= 10_000_000) {
        return `${sign}${currency.symbol}${(abs / 10_000_000).toFixed(2)}Cr`;
      }
      if (abs >= 100_000) {
        return `${sign}${currency.symbol}${(abs / 100_000).toFixed(2)}L`;
      }
      if (abs >= 10_000) {
        return `${sign}${currency.symbol}${(abs / 1_000).toFixed(1)}K`;
      }
    } else {
      if (abs >= 1_000_000_000) {
        return `${sign}${currency.symbol}${(abs / 1_000_000_000).toFixed(2)}B`;
      }
      if (abs >= 1_000_000) {
        return `${sign}${currency.symbol}${(abs / 1_000_000).toFixed(2)}M`;
      }
      if (abs >= 10_000) {
        return `${sign}${currency.symbol}${(abs / 1_000).toFixed(1)}K`;
      }
    }
  }

  const locale = currency.code === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: abs > 0 && abs < 100 ? 2 : 0,
    maximumFractionDigits: abs > 0 && abs < 100 ? 2 : 0,
  }).format(abs);

  return `${sign}${currency.symbol}${formatted}`;
}

export function formatMetric(
  value: number | null,
  unit: FieldUnit | 'currency' | 'percent' | 'count' | 'months' | 'ratio',
  currency: CurrencyConfig,
  compact = false
): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';

  switch (unit) {
    case 'currency':
      return formatCurrency(value, currency, compact);
    case 'percent':
      return `${value.toFixed(1)}%`;
    case 'months':
      return `${value.toFixed(1)} mo`;
    case 'years':
      return `${value.toFixed(1)} yr`;
    case 'ratio':
      return `${value.toFixed(2)}x`;
    case 'count':
    default:
      return new Intl.NumberFormat(currency.code === 'INR' ? 'en-IN' : 'en-US', {
        maximumFractionDigits: value < 10 ? 1 : 0,
      }).format(value);
  }
}

export function safeDiv(numerator: number, denominator: number, fallback = 0): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return fallback;
  }
  return numerator / denominator;
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}
