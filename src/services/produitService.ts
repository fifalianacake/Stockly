import { doc, where, writeBatch } from 'firebase/firestore';

import { cleNom } from './categorieService';

import { db } from '@/firebase';
import type { Categorie, Produit } from '@/models/types';
import { col } from '@/repositories/baseRepo';
import { imageRepo } from '@/repositories/imageRepo';
import { stockLigneRepo } from '@/repositories/inventaireRepo';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import { produitRepo } from '@/repositories/produitRepo';
import type { Erreurs } from '@/utils/validation';

export type ResultatSuppression = 'archive' | 'supprime';

export const UNITES: Produit['unite'][] = ['pièce', 'kg', 'g', 'L', 'paquet'];

/** Contenu du formulaire ; null = nombre absent ou illisible. */
export interface SaisieProduit {
  nom: string;
  idCat: string;
  pu: number | null;
  unite: Produit['unite'];
  seuilMin: number | null;
}

export type ErreursProduit = Erreurs<keyof SaisieProduit>;

const cleProduit = (nom: string) => cleNom(nom.replace(/\s+/g, ' '));

/** `existants` inclut les produits archivés : leur nom reste réservé. */
export function validerProduit(
  saisie: SaisieProduit,
  existants: Pick<Produit, 'id' | 'nom' | 'actif'>[],
  categories: Pick<Categorie, 'id'>[],
  idIgnore?: string,
): ErreursProduit {
  const erreurs: ErreursProduit = {};
  const cle = cleProduit(saisie.nom);
  const doublon = existants.find((p) => p.id !== idIgnore && cleProduit(p.nom) === cle);

  if (!cle) erreurs.nom = 'Le nom est obligatoire.';
  else if (doublon) {
    erreurs.nom = `Le produit « ${doublon.nom} » existe déjà${doublon.actif ? '' : ' (archivé)'}.`;
  }
  if (!categories.some((c) => c.id === saisie.idCat)) erreurs.idCat = 'Choisissez une catégorie.';
  if (saisie.pu === null || !(saisie.pu > 0)) erreurs.pu = 'Saisissez un prix supérieur à 0.';
  if (!UNITES.includes(saisie.unite)) erreurs.unite = 'Choisissez une unité.';
  if (saisie.seuilMin === null || !(saisie.seuilMin >= 0)) erreurs.seuilMin = 'Saisissez un nombre positif ou nul.';
  return erreurs;
}

export type ChampsProduit = Pick<Produit, 'nom' | 'idCat' | 'pu' | 'unite' | 'seuilMin'>;

/**
 * Écrit le produit et son image en un seul lot. Sans `id` : création.
 * `image` : texte = remplacer, null = supprimer, undefined = ne pas toucher.
 */
export function enregistrerProduit(
  champs: ChampsProduit,
  image: string | null | undefined,
  id?: string,
): Promise<void> {
  const batch = writeBatch(db);
  // Identifiant généré sur l'appareil : la création fonctionne hors ligne.
  const produit = id ? doc(col('produits'), id) : doc(col('produits'));
  if (id) batch.update(produit, { ...champs });
  else batch.set(produit, { ...champs, actif: true });

  if (image) batch.set(doc(col('images'), produit.id), { data: image });
  else if (image === null) batch.delete(doc(col('images'), produit.id));
  return batch.commit();
}

export async function aDeLHistorique(idProd: string): Promise<boolean> {
  const [mouvements, inventaires] = await Promise.all([
    mouvementRepo.exists(where('idProd', '==', idProd)),
    stockLigneRepo.exists(where('idProd', '==', idProd)),
  ]);
  return mouvements || inventaires;
}

export async function supprimerProduit(idProd: string): Promise<ResultatSuppression> {
  if (await aDeLHistorique(idProd)) {
    await produitRepo.update(idProd, { actif: false });
    return 'archive';
  }
  await produitRepo.remove(idProd);
  await imageRepo.remove(idProd);
  return 'supprime';
}

export async function archiverProduit(idProd: string): Promise<void> {
  await produitRepo.update(idProd, { actif: false });
}

export async function restaurerProduit(idProd: string): Promise<void> {
  await produitRepo.update(idProd, { actif: true });
}

/** Réponse « oui » à « mettre à jour le PU ? » après une entrée à un autre prix. */
export async function mettreAJourPu(idProd: string, pu: number): Promise<void> {
  await produitRepo.update(idProd, { pu });
}
