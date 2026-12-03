import { defineCollectionStore } from './collectionStore';

import { categorieRepo } from '@/repositories/categorieRepo';

/** Tri alphabétique français, insensible à la casse et aux accents (« épices » à côté de « Epices »). */
const parNom = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

export const useCategoriesStore = defineCollectionStore('categories', categorieRepo, {
  sort: (a, b) => parNom.compare(a.nom, b.nom),
});
