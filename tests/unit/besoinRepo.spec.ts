import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { BesoinLigne } from '@/models/types';

const ops: [string, string, unknown?][] = [];
const commit = vi.fn(async () => undefined);
let auto = 0;
vi.mock('@/firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  doc: (c: string, id?: string) => ({ path: `${c}/${id ?? `auto${++auto}`}`, id: id ?? `auto${auto}` }),
  where: () => null,
  writeBatch: () => ({
    set: (r: { path: string }, d: unknown) => ops.push(['set', r.path, d]),
    update: (r: { path: string }, d: unknown) => ops.push(['update', r.path, d]),
    delete: (r: { path: string }) => ops.push(['delete', r.path]),
    commit,
  }),
}));
const list = vi.fn();
vi.mock('@/repositories/baseRepo', () => ({ col: (n: string) => n, createRepo: () => ({ list }) }));

const { besoinRepo, ListeExistanteError } = await import('@/repositories/besoinRepo');

const ligne = (idProd: string, over: Partial<BesoinLigne> = {}): BesoinLigne => ({
  id: `2026-W50_${idProd}`,
  semaine: '2026-W50',
  idProd,
  stockActuel: 0,
  consoPrevue: 1,
  qteBesoin: 2,
  pu: 1000,
  montant: 2000,
  achete: false,
  ...over,
});

beforeEach(() => {
  ops.length = 0;
  auto = 0;
  vi.clearAllMocks();
});

describe('enregistrer', () => {
  test('liste existante sans ecraser → ListeExistanteError, rien écrit', async () => {
    list.mockResolvedValue([ligne('riz', { achete: true }), ligne('sel')]);
    const p = besoinRepo.enregistrer('2026-W50', [ligne('riz')]);
    await expect(p).rejects.toBeInstanceOf(ListeExistanteError);
    await expect(p).rejects.toThrow('2 ligne(s), dont 1 déjà achetée(s)');
    expect(commit).not.toHaveBeenCalled();
  });

  test('ecraser : un seul batch, supprime les lignes disparues, réécrit les autres', async () => {
    list.mockResolvedValue([ligne('riz'), ligne('sel')]);
    await besoinRepo.enregistrer('2026-W50', [ligne('riz'), ligne('huile')], { ecraser: true });
    expect(commit).toHaveBeenCalledTimes(1);
    expect(ops.map(([op, path]) => `${op} ${path}`)).toEqual([
      'delete besoins/2026-W50_sel',
      'set besoins/2026-W50_riz',
      'set besoins/2026-W50_huile',
      'set budgets/2026-W50',
    ]);
    expect(ops[3][2]).toEqual({ semaine: '2026-W50', prevu: 4000 });
  });

  test('photo du prévu + plafond repris figé dans budgets/{semaine}', async () => {
    list.mockResolvedValue([]);
    await besoinRepo.enregistrer('2026-W50', [ligne('riz', { montant: 2500 })], { plafondRepris: 80000 });
    expect(ops.at(-1)).toEqual(['set', 'budgets/2026-W50', { semaine: '2026-W50', prevu: 2500, plafond: 80000 }]);
  });

  test('aucune liste existante : pas de confirmation', async () => {
    list.mockResolvedValue([]);
    await besoinRepo.enregistrer('2026-W50', [ligne('riz')]);
    expect(commit).toHaveBeenCalledTimes(1);
  });
});

describe('marquerAchete', () => {
  test('un seul batch : mouvement d’entrée + ligne achetée liée au mouvement', async () => {
    const date = new Date(2026, 11, 8);
    const id = await besoinRepo.marquerAchete(ligne('riz'), 2.5, 3200, date);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(ops).toEqual([
      ['set', `mouvements/${id}`, { date, idProd: 'riz', entree: 2.5, sortie: 0, prix: 3200 }],
      ['update', 'besoins/2026-W50_riz', { achete: true, qteAchetee: 2.5, prixReel: 3200, idMouvement: id }],
    ]);
  });
});
