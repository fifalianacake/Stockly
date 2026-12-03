import { doc, writeBatch } from 'firebase/firestore';

import { db } from '@/firebase';
import type { Id, Inventaire, Produit, StockLigne } from '@/models/types';
import { col } from '@/repositories/baseRepo';
import { inventaireRepo } from '@/repositories/inventaireRepo';

export class InventaireError extends Error {}

const arrondi = (n: number): number => Math.round(n * 1000) / 1000;

export interface LigneRecap {
  produit: Produit;
  stockTheorique: number;
  /** null = produit sauté : il garde son stock précédent. */
  qteComptee: number | null;
  /** qteComptee − stockTheorique (null si sauté). */
  ecart: number | null;
  /** ecart × pu, en Ariary (null si sauté). */
  valeurEcart: number | null;
}

export interface RecapInventaire {
  lignes: LigneRecap[];
  nbComptes: number;
  nbSautes: number;
  /** Somme des valeurs d'écart (négatif = perte). */
  valeurEcartTotale: number;
}

/** Récapitulatif avant validation : un écart par produit actif. */
export function computeRecap(
  produits: Produit[],
  comptages: Record<Id, number>,
  stockTheorique: (idProd: Id) => number,
): RecapInventaire {
  let nbComptes = 0;
  let valeurEcartTotale = 0;
  const lignes = produits.map((produit): LigneRecap => {
    const theorique = stockTheorique(produit.id);
    const qteComptee = comptages[produit.id] ?? null;
    if (qteComptee === null) {
      return { produit, stockTheorique: theorique, qteComptee, ecart: null, valeurEcart: null };
    }
    nbComptes++;
    const ecart = arrondi(qteComptee - theorique);
    const valeurEcart = Math.round(ecart * produit.pu);
    valeurEcartTotale += valeurEcart;
    return { produit, stockTheorique: theorique, qteComptee, ecart, valeurEcart };
  });
  return { lignes, nbComptes, nbSautes: lignes.length - nbComptes, valeurEcartTotale };
}

/** Lignes « stocks » à écrire à la validation : uniquement les produits comptés. */
export function lignesAEcrire(inv: Pick<Inventaire, 'id' | 'lignes'>, date: Date): Omit<StockLigne, 'id'>[] {
  return Object.entries(inv.lignes ?? {})
    .filter(([, qte]) => typeof qte === 'number' && Number.isFinite(qte) && qte >= 0)
    .map(([idProd, qte]) => ({ date, idProd, qte, idInventaire: inv.id }));
}

/** Limite Firestore : 500 écritures par batch (1 pour l'inventaire + les lignes). */
const MAX_LIGNES = 499;

/**
 * Valide le brouillon en un seul writeBatch : statut='valide', date=now,
 * et une ligne « stocks » par produit compté. Les produits sautés n'ont pas de ligne
 * et gardent donc leur stock calculé précédent.
 */
export async function validerInventaire(idInventaire: Id, now = new Date()): Promise<number> {
  const inv = await inventaireRepo.get(idInventaire);
  if (!inv) throw new InventaireError('Inventaire introuvable.');
  if (inv.statut !== 'brouillon') throw new InventaireError('Cet inventaire est déjà validé.');

  const lignes = lignesAEcrire(inv, now);
  if (lignes.length === 0) throw new InventaireError('Aucun produit compté : rien à valider.');
  if (lignes.length > MAX_LIGNES) throw new InventaireError(`Trop de lignes (${lignes.length} > ${MAX_LIGNES}).`);

  const batch = writeBatch(db);
  batch.update(doc(col('inventaires'), idInventaire), { statut: 'valide', date: now });
  for (const l of lignes) batch.set(doc(col('stocks')), l);
  await batch.commit();
  return lignes.length;
}
