/** '2,5' → 2.5 ; null si vide, négatif ou illisible. */
export function lireNombre(saisie: string): number | null {
  const s = saisie.trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}

/** 2.5 → '2,5' ; null → ''. */
export const ecrireNombre = (n: number | null): string => (n === null ? '' : String(n).replace('.', ','));
