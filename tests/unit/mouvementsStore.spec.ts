import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { nextTick } from 'vue';

import type { Produit } from '@/models/types';

vi.mock('@/firebase', () => ({ db: {} }));
const watchSince = vi.fn(() => () => undefined);
const add = vi.fn(async () => 'new-id');
vi.mock('@/repositories/mouvementRepo', () => ({ mouvementRepo: { watchSince, add } }));

const { useProduitsStore } = await import('@/stores/produits');
const { useStockLignesStore } = await import('@/stores/stockLignes');
const { useInventairesStore } = await import('@/stores/inventaires');
const { useMouvementsStore } = await import('@/stores/mouvements');

const D = (j: number) => new Date(2026, 11, j, 12);
const prod = (id: string, over: Partial<Produit> = {}): Produit => ({
  id,
  nom: id,
  pu: 1000,
  idCat: 'c',
  unite: 'kg',
  seuilMin: 3,
  consoHebdo: null,
  actif: true,
  ...over,
});

function preparer(avecInventaireB: boolean) {
  const produits = useProduitsStore();
  const lignes = useStockLignesStore();
  const inventaires = useInventairesStore();
  produits.items = [prod('a'), prod('b')];
  inventaires.items = [{ id: 'i1', date: D(5), statut: 'valide' }];
  lignes.items = [
    { id: 'l1', idProd: 'a', idInventaire: 'i1', date: D(5), qte: 4 },
    ...(avecInventaireB ? [{ id: 'l2', idProd: 'b', idInventaire: 'i1', date: D(2), qte: 1 }] : []),
  ];
  produits.loaded = lignes.loaded = inventaires.loaded = true;
  return useMouvementsStore();
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

describe('useMouvementsStore', () => {
  test('ne charge que depuis le plus ancien dernier inventaire', () => {
    preparer(true).start();
    expect(watchSince).toHaveBeenCalledWith(D(2), expect.any(Function), expect.any(Function));
  });

  test('un produit jamais compté → tout l’historique', () => {
    preparer(false).start();
    expect(watchSince).toHaveBeenCalledWith(null, expect.any(Function), expect.any(Function));
  });

  test('attend que les inventaires soient chargés avant de s’abonner', async () => {
    const store = preparer(true);
    useStockLignesStore().loaded = false;
    store.start();
    expect(watchSince).not.toHaveBeenCalled();
    useStockLignesStore().loaded = true;
    await nextTick();
    expect(watchSince).toHaveBeenCalledTimes(1);
  });

  test('stockActuel, alertes et validation à l’ajout', async () => {
    const store = preparer(true);
    store.start();
    store.items = [
      { id: 'm1', idProd: 'a', date: D(6), entree: 0, sortie: 2, prix: 0 },
      { id: 'm2', idProd: 'b', date: D(3), entree: 5, sortie: 0, prix: 0 },
    ];
    expect(store.stockActuel('a')).toBe(2);
    expect(store.stockActuel('b')).toBe(6);
    expect(store.alertes.map((p) => p.id)).toEqual(['a']);

    await expect(store.ajouter({ idProd: 'a', date: D(7), entree: 0, sortie: 3, prix: 0 })).rejects.toThrow(
      'Stock insuffisant (reste 2 kg).',
    );
    await expect(store.ajouter({ idProd: 'a', date: D(4), entree: 1, sortie: 0, prix: 1000 })).rejects.toThrow(
      'dernier inventaire',
    );
    await expect(store.ajouter({ idProd: 'a', date: D(7), entree: 1, sortie: 0, prix: 1200 })).resolves.toEqual({
      id: 'new-id',
      proposerMajPu: true,
    });
    expect(add).toHaveBeenCalledTimes(1);
  });
});
