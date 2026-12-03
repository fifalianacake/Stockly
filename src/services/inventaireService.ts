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

export function lignesAEcrire(inv: Pick<Inventaire, 'id' | 'lignes'>, date: Date): Omit<StockLigne, 'id'>[] {
  return Object.entries(inv.lignes ?? {})
    .filter(([, qte]) => typeof qte === 'number' && Number.isFinite(qte) && qte >= 0)
    .map(([idProd, qte]) => ({ date, idProd, qte, idInventaire: inv.id }));
}

const MAX_LIGNES = 499;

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
