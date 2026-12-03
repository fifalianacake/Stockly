import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { Categorie, Produit } from '@/models/types';

vi.mock('@/firebase', () => ({ db: {} }));

const { useCategoriesStore } = await import('@/stores/categories');
const { useProduitsStore } = await import('@/stores/produits');

const cat = (id: string, nom: string): Categorie => ({ id, nom, createdAt: new Date() });
const prod = (id: string, nom: string, idCat: string, actif = true): Produit => ({
  id,
  nom,
  idCat,
  actif,
  pu: 0,
  unite: 'pièce',
  seuilMin: 0,
  consoHebdo: null,
});

beforeEach(() => setActivePinia(createPinia()));

describe('useProduitsStore', () => {
  test('actifs, byId et byCategorie', () => {
    const cats = useCategoriesStore();
    cats.items = [cat('c1', 'Légumes'), cat('c2', 'Épicerie')];
    const store = useProduitsStore();
    store.items = [
      prod('1', 'Riz', 'c2'),
      prod('2', 'Carotte', 'c1'),
      prod('3', 'Huile', 'c2', false),
      prod('4', 'Sel', 'c-supprimee'),
    ];

    expect(store.actifs.map((p) => p.id)).toEqual(['1', '2', '4']);
    expect(store.archives.map((p) => p.id)).toEqual(['3']);
    expect(store.byId['3'].nom).toBe('Huile');
    expect(store.byCategorie.map((g) => [g.nom, g.produits.map((p) => p.nom)])).toEqual([
      ['Épicerie', ['Riz']],
      ['Légumes', ['Carotte']],
      ['Sans catégorie', ['Sel']],
    ]);
  });
});
