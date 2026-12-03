import type { Produit } from '@/models/types';

const arFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const qteFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });

/** 12500 → '12 500 Ar' (séparateur de milliers : espace insécable fine). */
export function formatAr(n: number): string {
  return `${arFmt.format(n)} Ar`;
}

const PLURIELS: Partial<Record<Produit['unite'], string>> = {
  pièce: 'pièces',
  paquet: 'paquets',
};

/** formatQte(2.5, 'kg') → '2,5 kg' ; formatQte(3, 'pièce') → '3 pièces'. */
export function formatQte(n: number, unite: Produit['unite']): string {
  const u = Math.abs(n) >= 2 ? (PLURIELS[unite] ?? unite) : unite;
  return `${qteFmt.format(n)} ${u}`;
}
