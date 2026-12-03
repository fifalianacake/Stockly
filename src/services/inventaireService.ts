import { doc, writeBatch } from 'firebase/firestore';

import { db } from '@/firebase';
import type { Id, Inventaire, Produit, StockLigne, ValeursFigees } from '@/models/types';
import { col } from '@/repositories/baseRepo';
import { inventaireRepo } from '@/repositories/inventaireRepo';

export class InventaireError extends Error {}

const arrondi = (n: number): number => Math.round(n * 1000) / 1000;

export interface LigneRecap {
  produit: Produit;
  stockTheorique: number;
  qteComptee: number | null;
  ecart: number | null;
  valeurEcart: number | null;
}

export interface RecapInventaire {
  lignes: LigneRecap[];
  nbComptes: number;
  nbSautes: number;
  valeurEcartTotale: number;
}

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

export interface LigneValidee {
  idProd: Id;
  /** undefined si le produit a été supprimé depuis. */
  produit: Produit | undefined;
  qteComptee: number;
  stockTheorique: number | null;
  ecart: number | null;
  valeurEcart: number | null;
}

/** Écarts d'un inventaire validé, à partir des valeurs figées (null quand elles manquent). */
export function recapValide(
  inv: Pick<Inventaire, 'lignes' | 'figes'>,
  produits: Record<Id, Produit>,
): { lignes: LigneValidee[]; valeurEcartTotale: number | null } {
  let total: number | null = null;
  const lignes = Object.entries(inv.lignes ?? {}).map(([idProd, qteComptee]): LigneValidee => {
    const fige = inv.figes?.[idProd];
    const ecart = fige ? arrondi(qteComptee - fige.theorique) : null;
    const valeurEcart = fige ? Math.round(ecart! * fige.pu) : null;
    if (valeurEcart !== null) total = (total ?? 0) + valeurEcart;
    return {
      idProd,
      produit: produits[idProd],
      qteComptee,
      stockTheorique: fige?.theorique ?? null,
      ecart,
      valeurEcart,
    };
  });
  return { lignes, valeurEcartTotale: total };
}

export function lignesAEcrire(inv: Pick<Inventaire, 'id' | 'lignes'>, date: Date): Omit<StockLigne, 'id'>[] {
  return Object.entries(inv.lignes ?? {})
    .filter(([, qte]) => typeof qte === 'number' && Number.isFinite(qte) && qte >= 0)
    .map(([idProd, qte]) => ({ date, idProd, qte, idInventaire: inv.id }));
}

const MAX_LIGNES = 499;

/** `figer` : valeurs à conserver pour un produit (undefined = rien à conserver). */
export async function validerInventaire(
  idInventaire: Id,
  now = new Date(),
  figer?: (idProd: Id) => ValeursFigees | undefined,
): Promise<number> {
  const inv = await inventaireRepo.get(idInventaire);
  if (!inv) throw new InventaireError('Inventaire introuvable.');
  if (inv.statut !== 'brouillon') throw new InventaireError('Cet inventaire est déjà validé.');

  const lignes = lignesAEcrire(inv, now);
  if (lignes.length === 0) throw new InventaireError('Aucun produit compté : rien à valider.');
  if (lignes.length > MAX_LIGNES) throw new InventaireError(`Trop de lignes (${lignes.length} > ${MAX_LIGNES}).`);

  const batch = writeBatch(db);
  const figes: Record<Id, ValeursFigees> = {};
  for (const { idProd } of lignes) {
    const valeurs = figer?.(idProd);
    if (valeurs) figes[idProd] = valeurs;
  }
  batch.update(doc(col('inventaires'), idInventaire), { statut: 'valide', date: now, ...(figer && { figes }) });
  for (const l of lignes) batch.set(doc(col('stocks')), l);
  await batch.commit();
  return lignes.length;
}
