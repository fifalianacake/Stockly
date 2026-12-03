import { where } from 'firebase/firestore';

import { stockLigneRepo } from '@/repositories/inventaireRepo';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import { produitRepo } from '@/repositories/produitRepo';

export type ResultatSuppression = 'archive' | 'supprime';

/** Le produit apparaît-il dans l'historique (mouvements ou lignes d'inventaire) ? */
export async function aDeLHistorique(idProd: string): Promise<boolean> {
  const [mouvements, inventaires] = await Promise.all([
    mouvementRepo.exists(where('idProd', '==', idProd)),
    stockLigneRepo.exists(where('idProd', '==', idProd)),
  ]);
  return mouvements || inventaires;
}

/**
 * Avec historique → archivé (actif = false) pour garder les mouvements lisibles ;
 * sans historique → supprimé pour de bon.
 */
export async function supprimerProduit(idProd: string): Promise<ResultatSuppression> {
  if (await aDeLHistorique(idProd)) {
    await produitRepo.update(idProd, { actif: false });
    return 'archive';
  }
  await produitRepo.remove(idProd);
  return 'supprime';
}

export async function restaurerProduit(idProd: string): Promise<void> {
  await produitRepo.update(idProd, { actif: true });
}

/** Réponse « oui » à « mettre à jour le PU ? » après une entrée à un autre prix. */
export async function mettreAJourPu(idProd: string, pu: number): Promise<void> {
  await produitRepo.update(idProd, { pu });
}
