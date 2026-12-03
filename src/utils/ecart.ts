import type { Produit } from '@/models/types';
import { formatAr, formatQte } from '@/utils/format';

const signe = (n: number) => (n > 0 ? '+' : '');

/** '+2 kg', '-1 kg', '0 kg' ; '—' si inconnu. */
export const ecartQte = (n: number | null, unite: Produit['unite']): string =>
  n === null ? '—' : `${signe(n)}${formatQte(n, unite)}`;

export const ecartAr = (n: number | null): string => (n === null ? '—' : `${signe(n)}${formatAr(n)}`);

/** Vert si nul, rouge si négatif, bleu si positif. */
export function classeEcart(n: number | null): string {
  if (n === null) return '';
  if (n === 0) return 'app-ecart--nul';
  return n < 0 ? 'app-ecart--negatif' : 'app-ecart--positif';
}
