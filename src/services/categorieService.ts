import { where } from 'firebase/firestore';

import type { Categorie } from '@/models/types';
import { categorieRepo } from '@/repositories/categorieRepo';
import { produitRepo } from '@/repositories/produitRepo';

export class CategorieError extends Error {}

/** Clé de comparaison pour l'unicité : nom.trim().toLowerCase(). */
export const cleNom = (nom: string): string => nom.trim().toLowerCase();

export function validerNom(nom: string, existantes: Categorie[], idIgnore?: string): string {
  const propre = nom.trim().replace(/\s+/g, ' ');
  if (!propre) throw new CategorieError('Le nom de la catégorie est obligatoire.');
  const cle = cleNom(propre);
  const doublon = existantes.find((c) => c.id !== idIgnore && cleNom(c.nom) === cle);
  if (doublon) throw new CategorieError(`La catégorie « ${doublon.nom} » existe déjà.`);
  return propre;
}

export async function ajouterCategorie(nom: string, existantes: Categorie[]): Promise<string> {
  const propre = validerNom(nom, existantes);
  return categorieRepo.add({ nom: propre, createdAt: new Date() });
}

export async function renommerCategorie(id: string, nom: string, existantes: Categorie[]): Promise<void> {
  const propre = validerNom(nom, existantes, id);
  await categorieRepo.update(id, { nom: propre });
}

/** Refuse la suppression si au moins un produit est encore rattaché à la catégorie. */
export async function supprimerCategorie(cat: Pick<Categorie, 'id' | 'nom'>): Promise<void> {
  if (await produitRepo.exists(where('idCat', '==', cat.id))) {
    throw new CategorieError(
      `Impossible de supprimer « ${cat.nom} » : des produits y sont encore rattachés (y compris archivés). ` +
        "Déplacez-les vers une autre catégorie ou supprimez-les d'abord.",
    );
  }
  await categorieRepo.remove(cat.id);
}
