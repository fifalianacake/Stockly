import { defineStore } from 'pinia';
import { computed } from 'vue';

import { useCategoriesStore } from './categories';
import { useCollection } from './collectionStore';

import type { Categorie, Produit } from '@/models/types';
import { produitRepo } from '@/repositories/produitRepo';

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

export interface GroupeCategorie {
  /** null = catégorie supprimée ou introuvable. */
  categorie: Categorie | null;
  nom: string;
  produits: Produit[];
}

export const useProduitsStore = defineStore('produits', () => {
  const base = useCollection(produitRepo, { sort: (a, b) => collator.compare(a.nom, b.nom) });
  const categories = useCategoriesStore();

  /** Produits non archivés, triés par nom. */
  const actifs = computed(() => base.items.value.filter((p) => p.actif));
  const archives = computed(() => base.items.value.filter((p) => !p.actif));

  /** Produits actifs regroupés par catégorie, groupes triés par nom de catégorie (« Sans catégorie » en dernier). */
  const byCategorie = computed<GroupeCategorie[]>(() => {
    const groupes = new Map<string, Produit[]>();
    for (const p of actifs.value) {
      const liste = groupes.get(p.idCat);
      if (liste) liste.push(p);
      else groupes.set(p.idCat, [p]);
    }
    const connus: GroupeCategorie[] = [];
    const orphelins: Produit[] = [];
    for (const [idCat, produits] of groupes) {
      const categorie = categories.byId[idCat];
      if (categorie) connus.push({ categorie, nom: categorie.nom, produits });
      else orphelins.push(...produits);
    }
    connus.sort((a, b) => collator.compare(a.nom, b.nom));
    if (orphelins.length) connus.push({ categorie: null, nom: 'Sans catégorie', produits: orphelins });
    return connus;
  });

  return { ...base, actifs, archives, byCategorie };
});
