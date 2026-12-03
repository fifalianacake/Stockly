import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { Inventaire, Produit, StockLigne } from '@/models/types';

const batchUpdate = vi.fn();
const batchSet = vi.fn();
const commit = vi.fn(async () => undefined);
vi.mock('@/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  doc: (_c: unknown, id?: string) => ({ id: id ?? 'auto' }),
  writeBatch: () => ({ update: batchUpdate, set: batchSet, commit }),
}));
vi.mock('@/repositories/baseRepo', () => ({ col: (name: string) => name }));
const get = vi.fn();
vi.mock('@/repositories/inventaireRepo', () => ({ inventaireRepo: { get } }));

const { computeRecap, lignesAEcrire, validerInventaire } = await import('@/services/inventaireService');
const { computeDerniersInventaires, computeStock } = await import('@/services/stockService');

const D = (j: number, h = 12) => new Date(2026, 11, j, h);
const prod = (id: string, pu: number, unite: Produit['unite'] = 'kg'): Produit => ({
  id,
  nom: id,
  pu,
  idCat: 'c',
  unite,
  seuilMin: 0,
  consoHebdo: null,
  actif: true,
});
const riz = prod('riz', 3000);
const huile = prod('huile', 8000, 'L');
const sel = prod('sel', 500, 'paquet');
const theorique: Record<string, number> = { riz: 5, huile: 1.5, sel: 3 };

beforeEach(() => vi.clearAllMocks());

describe('computeRecap (avant validation)', () => {
  const recap = computeRecap([riz, huile, sel], { riz: 4.2, huile: 2 }, (id) => theorique[id]);

  test('comptage inférieur au théorique → écart et valeur négatifs', () => {
    expect(recap.lignes[0]).toMatchObject({ qteComptee: 4.2, stockTheorique: 5, ecart: -0.8, valeurEcart: -2400 });
  });
  test('comptage supérieur → écart positif', () => {
    expect(recap.lignes[1]).toMatchObject({ qteComptee: 2, ecart: 0.5, valeurEcart: 4000 });
  });
  test('produit sauté → pas d’écart', () => {
    expect(recap.lignes[2]).toMatchObject({ qteComptee: null, ecart: null, valeurEcart: null });
  });
  test('totaux', () => {
    expect(recap).toMatchObject({ nbComptes: 2, nbSautes: 1, valeurEcartTotale: 1600 });
  });
  test('comptage à 0 = compté (pas sauté)', () => {
    expect(computeRecap([riz], { riz: 0 }, () => 5).lignes[0]).toMatchObject({ ecart: -5, valeurEcart: -15000 });
  });
});

describe('validation', () => {
  const brouillon: Inventaire = {
    id: 'inv1',
    date: D(1),
    statut: 'brouillon',
    lignes: { riz: 4.2, huile: 2, sel: 0 },
  };

  test('lignesAEcrire : une ligne par produit compté, aucune pour les sautés', () => {
    const l = lignesAEcrire({ id: 'inv1', lignes: { riz: 4.2 } }, D(10));
    expect(l).toEqual([{ date: D(10), idProd: 'riz', qte: 4.2, idInventaire: 'inv1' }]);
  });

  test('un seul batch : statut valide + date now + lignes stocks', async () => {
    get.mockResolvedValue(brouillon);
    await expect(validerInventaire('inv1', D(10))).resolves.toBe(3);
    expect(batchUpdate).toHaveBeenCalledWith({ id: 'inv1' }, { statut: 'valide', date: D(10) });
    expect(batchSet).toHaveBeenCalledTimes(3);
    expect(batchSet).toHaveBeenCalledWith({ id: 'auto' }, { date: D(10), idProd: 'sel', qte: 0, idInventaire: 'inv1' });
    expect(commit).toHaveBeenCalledTimes(1);
  });

  test('refuse un inventaire déjà validé ou vide', async () => {
    get.mockResolvedValue({ ...brouillon, statut: 'valide' });
    await expect(validerInventaire('inv1')).rejects.toThrow('déjà validé');
    get.mockResolvedValue({ ...brouillon, lignes: {} });
    await expect(validerInventaire('inv1')).rejects.toThrow('Aucun produit compté');
    expect(commit).not.toHaveBeenCalled();
  });
});

describe('après validation (enchaînement avec computeStock)', () => {
  const avant: StockLigne[] = [{ id: 'old', idProd: 'sel', idInventaire: 'inv0', date: D(1), qte: 3 }];
  const valide = D(10, 18);
  const nouvelles: StockLigne[] = lignesAEcrire({ id: 'inv1', lignes: { riz: 4.2, huile: 2 } }, valide).map((l, i) => ({
    ...l,
    id: `n${i}`,
  }));
  const invs = [
    { id: 'inv0', statut: 'valide' as const },
    { id: 'inv1', statut: 'valide' as const },
  ];
  const derniers = computeDerniersInventaires([...avant, ...nouvelles], invs);

  test('le stock repart de la valeur comptée ; produit sauté garde son stock précédent', () => {
    const mvts = [
      { idProd: 'riz', date: D(9), entree: 10, sortie: 0 }, // avant validation : déjà dans le comptage
      { idProd: 'sel', date: D(5), entree: 0, sortie: 1 }, // sauté : continue sur l'ancien inventaire
    ];
    const s = computeStock([riz, huile, sel], derniers, mvts);
    expect(Object.fromEntries(s)).toEqual({ riz: 4.2, huile: 2, sel: 2 });
  });

  test('mouvement juste après la validation → pris en compte', () => {
    const juste = new Date(valide.getTime() + 1000);
    const s = computeStock([riz], derniers, [{ idProd: 'riz', date: juste, entree: 0, sortie: 1.2 }]);
    expect(s.get('riz')).toBe(3);
  });
});
