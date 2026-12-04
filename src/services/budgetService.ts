import type { Budget, Mouvement } from '@/models/types';
import { addWeeks, weekStart } from '@/utils/dates';

type MvtDepense = Pick<Mouvement, 'idProd' | 'date' | 'entree' | 'prix'>;

export function bornesSemaine(semaine: string): { debut: Date; fin: Date } {
  const debut = weekStart(semaine);
  return { debut, fin: addWeeks(debut, 1) };
}

const dansSemaine = (d: Date, { debut, fin }: { debut: Date; fin: Date }) => d >= debut && d < fin;
const depense = (m: MvtDepense) => (m.entree || 0) * (m.prix || 0);

export function reel(mouvements: MvtDepense[], semaine: string): number {
  const b = bornesSemaine(semaine);
  return Math.round(mouvements.reduce((s, m) => (dansSemaine(m.date, b) ? s + depense(m) : s), 0));
}

export function plafondEffectif(
  budgets: Pick<Budget, 'semaine' | 'plafond'>[],
  semaine: string,
): { plafond: number | null; reprisDe: string | null } {
  let meilleur: Pick<Budget, 'semaine' | 'plafond'> | null = null;
  for (const b of budgets) {
    if (b.plafond === undefined || b.plafond === null || b.semaine > semaine) continue;
    if (!meilleur || b.semaine > meilleur.semaine) meilleur = b;
  }
  if (!meilleur) return { plafond: null, reprisDe: null };
  return { plafond: meilleur.plafond!, reprisDe: meilleur.semaine === semaine ? null : meilleur.semaine };
}

export interface ResumeSemaine {
  semaine: string;
  plafond: number | null;
  reprisDe: string | null;
  reel: number;
  /** plafond − dépensé ; null sans plafond. */
  reste: number | null;
}

export function resume(
  semaine: string,
  budgets: Pick<Budget, 'semaine' | 'plafond'>[],
  mouvements: MvtDepense[],
): ResumeSemaine {
  const { plafond, reprisDe } = plafondEffectif(budgets, semaine);
  const r = reel(mouvements, semaine);
  return { semaine, plafond, reprisDe, reel: r, reste: plafond === null ? null : plafond - r };
}
