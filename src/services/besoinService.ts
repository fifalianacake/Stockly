import type { BesoinLigne, Categorie, Id, Mouvement, Produit } from '@/models/types';
import { addWeeks, weekKey, weekStart } from '@/utils/dates';

type MvtConso = Pick<Mouvement, 'idProd' | 'date' | 'sortie'>;

const arrondi3 = (n: number): number => Math.round(n * 1000) / 1000;


export function consoMoyenne(mouvements: MvtConso[], idProd: Id, semaine: string, nbSemaines = 4): number {
  const fin = weekStart(semaine); // exclue
  const debut = addWeeks(fin, -nbSemaines);

  let premier: Date | null = null;
  let total = 0;
  for (const m of mouvements) {
    if (m.idProd !== idProd) continue;
    if (!premier || m.date < premier) premier = m.date;
    if (m.date >= debut && m.date < fin) total += m.sortie || 0;
  }
  if (!premier || premier >= fin) return 0;

  let semaines = nbSemaines;
  if (premier > debut) {
    semaines = Math.round((fin.getTime() - weekStart(weekKey(premier)).getTime()) / (7 * 24 * 3600 * 1000));
  }
  return semaines > 0 ? arrondi3(total / semaines) : 0;
}

export function arrondirBesoin(qte: number, unite: Produit['unite']): number {
  if (qte <= 0) return 0;
  if (unite === 'kg' || unite === 'L') return Math.ceil(arrondi3(qte * 100)) / 100;
  return Math.ceil(arrondi3(qte)); // pièce, paquet, g
}

export const idBesoin = (semaine: string, idProd: Id): string => `${semaine}_${idProd}`;

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });


export function genererBesoins(
  produits: Produit[],
  stocks: Map<Id, number>,
  mouvements: MvtConso[],
  semaine: string,
  categories: Pick<Categorie, 'id' | 'nom'>[] = [],
): BesoinLigne[] {
  const semaineEnCours = weekKey(addWeeks(weekStart(semaine), -1));
  const nomCat = new Map(categories.map((c) => [c.id, c.nom]));

  const lignes: BesoinLigne[] = [];
  for (const p of produits) {
    if (!p.actif) continue;
    const stockActuel = stocks.get(p.id) ?? 0;
    const consoPrevue = p.consoHebdo ?? consoMoyenne(mouvements, p.id, semaineEnCours);
    const qteBesoin = arrondirBesoin(consoPrevue + (p.seuilMin || 0) - stockActuel, p.unite);
    if (qteBesoin <= 0) continue;
    lignes.push({
      id: idBesoin(semaine, p.id),
      semaine,
      idProd: p.id,
      stockActuel,
      consoPrevue,
      qteBesoin,
      pu: p.pu,
      montant: Math.round(qteBesoin * p.pu),
      achete: false,
    });
  }

  const cle = (l: BesoinLigne) => {
    const p = produits.find((x) => x.id === l.idProd)!;
    return { cat: nomCat.get(p.idCat) ?? '￿', nom: p.nom };
  };
  return lignes
    .map((l) => ({ l, k: cle(l) }))
    .sort((a, b) => collator.compare(a.k.cat, b.k.cat) || collator.compare(a.k.nom, b.k.nom))
    .map(({ l }) => l);
}
