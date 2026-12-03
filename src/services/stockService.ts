import type { Id, Inventaire, Mouvement, Produit, StockLigne } from '@/models/types';
import { formatQte } from '@/utils/format';

export interface DernierInventaire {
  date: Date;
  qte: number;
}

const arrondi = (n: number): number => Math.round(n * 1000) / 1000;

export function computeDerniersInventaires(
  lignes: StockLigne[],
  inventaires: Pick<Inventaire, 'id' | 'statut'>[],
): Map<Id, DernierInventaire> {
  const valides = new Set(inventaires.filter((i) => i.statut === 'valide').map((i) => i.id));
  const res = new Map<Id, DernierInventaire>();
  for (const l of lignes) {
    if (!valides.has(l.idInventaire)) continue;
    const actuel = res.get(l.idProd);
    if (!actuel || l.date.getTime() > actuel.date.getTime()) res.set(l.idProd, { date: l.date, qte: l.qte });
  }
  return res;
}

export function computeStock(
  produits: Pick<Produit, 'id'>[],
  derniersInventaires: Map<Id, DernierInventaire>,
  mouvements: Pick<Mouvement, 'idProd' | 'date' | 'entree' | 'sortie'>[],
): Map<Id, number> {
  const stock = new Map<Id, number>();
  for (const p of produits) stock.set(p.id, derniersInventaires.get(p.id)?.qte ?? 0);

  for (const m of mouvements) {
    const courant = stock.get(m.idProd);
    if (courant === undefined) continue; // produit hors liste
    const inv = derniersInventaires.get(m.idProd);
    if (inv && m.date.getTime() <= inv.date.getTime()) continue; // déjà compté dans l'inventaire
    stock.set(m.idProd, courant + (m.entree || 0) - (m.sortie || 0));
  }

  for (const [id, q] of stock) stock.set(id, arrondi(q));
  return stock;
}

export function computeAlertes(produits: Produit[], stock: Map<Id, number>): Produit[] {
  return produits.filter((p) => p.actif && p.seuilMin > 0 && (stock.get(p.id) ?? 0) < p.seuilMin);
}

export function dateDebutChargement(
  produits: Pick<Produit, 'id'>[],
  derniersInventaires: Map<Id, DernierInventaire>,
): Date | null {
  let min: Date | null = null;
  for (const p of produits) {
    const inv = derniersInventaires.get(p.id);
    if (!inv) return null;
    if (!min || inv.date < min) min = inv.date;
  }
  return min;
}

/** `historique` du plus récent au plus ancien ; null si aucun achat avec un prix. */
export function dernierPrixAchat(historique: Pick<Mouvement, 'entree' | 'prix'>[]): number | null {
  return historique.find((m) => m.entree > 0 && m.prix > 0)?.prix ?? null;
}

export class MouvementError extends Error {}

export type NouveauMouvement = Omit<Mouvement, 'id'>;

export interface ContexteMouvement {
  produit: Produit | undefined;
  stockActuel: number;
  dernierInventaire: DernierInventaire | undefined;
}

export interface ResultatValidation {
  proposerMajPu: boolean;
}

export function validerMouvement(m: NouveauMouvement, ctx: ContexteMouvement): ResultatValidation {
  const { produit, stockActuel, dernierInventaire } = ctx;
  if (!produit) throw new MouvementError('Produit introuvable.');
  if (!produit.actif) throw new MouvementError(`« ${produit.nom} » est archivé.`);

  const entree = m.entree || 0;
  const sortie = m.sortie || 0;
  if (entree < 0 || sortie < 0 || (m.prix ?? 0) < 0)
    throw new MouvementError('Les quantités et le prix doivent être positifs.');
  if (entree === 0 && sortie === 0) throw new MouvementError('Saisissez une entrée ou une sortie.');
  if (!(m.date instanceof Date) || Number.isNaN(m.date.getTime())) throw new MouvementError('Date invalide.');

  if (dernierInventaire && m.date.getTime() <= dernierInventaire.date.getTime()) {
    const d = dernierInventaire.date.toLocaleDateString('fr-FR');
    throw new MouvementError(
      `Date antérieure au dernier inventaire validé (${d}) : ce mouvement ne serait pas pris en compte.`,
    );
  }

  const apres = arrondi(stockActuel + entree - sortie);
  if (apres < 0) {
    throw new MouvementError(`Stock insuffisant (reste ${formatQte(Math.max(stockActuel, 0), produit.unite)}).`);
  }

  return { proposerMajPu: entree > 0 && m.prix > 0 && Math.abs(m.prix - produit.pu) > 1e-9 };
}
