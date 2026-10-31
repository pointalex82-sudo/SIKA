import { Currency } from '../types';

export const CURRENCY_RATES: Record<Currency, { rate: number; symbol: string; label: string; flag: string }> = {
  EUR: {
    rate: 1.0,
    symbol: '€',
    label: 'Global (EUR €)',
    flag: '🌍',
  },
  XOF: {
    rate: 655.957,
    symbol: 'FCFA',
    label: 'Afrique de l\'Ouest (FCFA)',
    flag: '🌍',
  },
  USD: {
    rate: 1.08,
    symbol: '$',
    label: 'Amérique (USD $)',
    flag: '🌍',
  },
};

export function convertPrice(amountInEUR: number, targetCurrency: Currency): number {
  const rate = CURRENCY_RATES[targetCurrency].rate;
  if (targetCurrency === 'XOF') {
    const raw = amountInEUR * rate;
    if (raw >= 10000) {
      return Math.round(raw / 1000) * 1000;
    }
    return Math.round(raw / 500) * 500;
  }
  if (targetCurrency === 'USD') {
    return Math.round(amountInEUR * rate);
  }
  return Math.round(amountInEUR);
}

export function formatPrice(amountInEUR: number, targetCurrency: Currency): string {
  const converted = convertPrice(amountInEUR, targetCurrency);
  
  if (targetCurrency === 'XOF') {
    return `${new Intl.NumberFormat('fr-FR').format(converted)} FCFA`;
  }
  if (targetCurrency === 'USD') {
    return `$${new Intl.NumberFormat('en-US').format(converted)}`;
  }
  return `${new Intl.NumberFormat('fr-FR').format(converted)} €`;
}
