import type { Budget, Categorie, Id, Mouvement, Produit } from '@/models/types';
import { addWeeks, weekKey, weekStart } from '@/utils/dates';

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

export interface LigneCategorie {
  idCat: Id | null;
  nom: string;
  reel: number;
}

export function parCategorie(
  mouvements: MvtDepense[],
  semaine: string,
  produits: Pick<Produit, 'id' | 'idCat'>[],
  categories: Pick<Categorie, 'id' | 'nom'>[],
): LigneCategorie[] {
  const catDe = new Map(produits.map((p) => [p.id, p.idCat]));
  const nomCat = new Map(categories.map((c) => [c.id, c.nom]));
  const acc = new Map<Id | null, number>();
  const cle = (idProd: Id): Id | null => {
    const idCat = catDe.get(idProd);
    return idCat && nomCat.has(idCat) ? idCat : null;
  };

  const b = bornesSemaine(semaine);
  for (const m of mouvements) {
    if (!dansSemaine(m.date, b) || depense(m) <= 0) continue;
    const k = cle(m.idProd);
    acc.set(k, (acc.get(k) ?? 0) + depense(m));
  }

  const collator = new Intl.Collator('fr', { sensitivity: 'base' });
  return [...acc.entries()]
    .map(([idCat, total]) => ({
      idCat,
      nom: idCat ? nomCat.get(idCat)! : 'Sans catégorie',
      reel: Math.round(total),
    }))
    .sort((a, b) => (a.idCat === null ? 1 : b.idCat === null ? -1 : collator.compare(a.nom, b.nom)));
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

export function historique(
  budgets: Pick<Budget, 'semaine' | 'plafond'>[],
  mouvements: MvtDepense[],
  semaineCourante: string,
  n = 8,
): ResumeSemaine[] {
  const debut = weekStart(semaineCourante);
  return Array.from({ length: n }, (_, i) => weekKey(addWeeks(debut, i - n + 1))).map((s) =>
    resume(s, budgets, mouvements),
  );
}
