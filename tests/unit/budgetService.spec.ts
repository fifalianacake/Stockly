import { describe, expect, test } from 'vitest';

import { historique, parCategorie, plafondEffectif, prevu, reel, resume } from '@/services/budgetService';

const D = (m: number, j: number, h = 12, mi = 0, s = 0, ms = 0) => new Date(2026, m - 1, j, h, mi, s, ms);
const achat = (idProd: string, date: Date, entree: number, prix: number) => ({ idProd, date, entree, prix });
const conso = (idProd: string, date: Date) => ({ idProd, date, entree: 0, prix: 5000 });

// 2026-W49 = lundi 30/11 → dimanche 06/12
const S = '2026-W49';

describe('prevu', () => {
  test('Σ montant', () => {
    expect(
      prevu([
        { idProd: 'a', montant: 3000 },
        { idProd: 'b', montant: 1500 },
      ]),
    ).toBe(4500);
  });
  test('liste vide → 0', () => expect(prevu([])).toBe(0));
});

describe('reel', () => {
  test('Σ entree × prix sur la semaine', () => {
    expect(reel([achat('riz', D(12, 2), 2, 3000), achat('huile', D(12, 3), 1.5, 8000)], S)).toBe(18000);
  });
  test('aucun mouvement → 0', () => expect(reel([], S)).toBe(0));
  test('sorties ignorées', () => {
    expect(reel([conso('riz', D(12, 2)), achat('riz', D(12, 2), 1, 1000)], S)).toBe(1000);
  });
  test('limites : lundi 00:00 inclus, dimanche 23:59:59.999 inclus, lundi suivant 00:00 exclu', () => {
    const m = [
      achat('a', D(11, 29, 23, 59, 59, 999), 1, 1), // dimanche précédent : exclu
      achat('a', D(11, 30, 0, 0), 1, 10), // lundi 00:00 : inclus
      achat('a', D(12, 6, 23, 59), 1, 100), // dimanche 23:59 : inclus
      achat('a', D(12, 6, 23, 59, 59, 999), 1, 1000), // dernière milliseconde : incluse
      achat('a', D(12, 7, 0, 0), 1, 10000), // lundi suivant 00:00 : exclu
    ];
    expect(reel(m, S)).toBe(1110);
    expect(reel(m, '2026-W50')).toBe(10000);
  });
});

describe('parCategorie', () => {
  const produits = [
    { id: 'riz', idCat: 'epi' },
    { id: 'huile', idCat: 'epi' },
    { id: 'carotte', idCat: 'leg' },
    { id: 'orphelin', idCat: 'supprimee' },
  ];
  const categories = [
    { id: 'leg', nom: 'Légumes' },
    { id: 'epi', nom: 'Épicerie' },
    { id: 'vide', nom: 'Aucune dépense' },
  ];

  test('prévu et réel par catégorie, triés, sans catégorie en dernier, catégories vides absentes', () => {
    const lignes = [
      { idProd: 'riz', montant: 6000 },
      { idProd: 'carotte', montant: 2000 },
    ];
    const mvts = [
      achat('huile', D(12, 1), 1, 8000),
      achat('riz', D(12, 2), 2, 3500),
      achat('orphelin', D(12, 2), 1, 500),
      conso('carotte', D(12, 3)),
      achat('carotte', D(12, 8), 1, 9999), // semaine suivante
    ];
    expect(parCategorie(lignes, mvts, S, produits, categories)).toEqual([
      { idCat: 'epi', nom: 'Épicerie', prevu: 6000, reel: 15000 },
      { idCat: 'leg', nom: 'Légumes', prevu: 2000, reel: 0 },
      { idCat: null, nom: 'Sans catégorie', prevu: 0, reel: 500 },
    ]);
  });

  test('rien → liste vide', () => {
    expect(parCategorie([], [], S, produits, categories)).toEqual([]);
  });
});

describe('plafondEffectif', () => {
  const budgets = [
    { semaine: '2026-W45', plafond: 100000 },
    { semaine: '2026-W47', plafond: 120000 },
    { semaine: '2026-W48' }, // photo du prévu, pas de plafond
    { semaine: '2026-W51', plafond: 90000 },
  ];
  test('semaine avec plafond', () => {
    expect(plafondEffectif(budgets, '2026-W47')).toEqual({ plafond: 120000, reprisDe: null });
  });
  test('nouvelle semaine sans plafond → repris de la précédente qui en a un', () => {
    expect(plafondEffectif(budgets, '2026-W49')).toEqual({ plafond: 120000, reprisDe: '2026-W47' });
  });
  test('ne reprend jamais une semaine future', () => {
    expect(plafondEffectif(budgets, '2026-W46')).toEqual({ plafond: 100000, reprisDe: '2026-W45' });
  });
  test('jamais fixé → null', () => {
    expect(plafondEffectif(budgets, '2026-W40')).toEqual({ plafond: null, reprisDe: null });
  });
  test('plafond 0 est une valeur', () => {
    expect(plafondEffectif([{ semaine: S, plafond: 0 }], S).plafond).toBe(0);
  });
  test('passage d’année (comparaison des clés)', () => {
    expect(plafondEffectif([{ semaine: '2026-W53', plafond: 5 }], '2027-W01').plafond).toBe(5);
  });
});

describe('resume et historique', () => {
  const budgets = [
    { semaine: '2026-W48', plafond: 50000, prevu: 42000 },
    { semaine: S, prevu: 30000 },
  ];
  const lignes = [{ semaine: S, idProd: 'riz', montant: 35000 }];
  const mvts = [achat('riz', D(12, 2), 2, 10000), achat('riz', D(11, 25), 1, 45000)];

  test('resume : lignes prioritaires sur la photo, plafond repris, reste = plafond − dépensé', () => {
    expect(resume(S, budgets, lignes, mvts)).toEqual({
      semaine: S,
      plafond: 50000,
      reprisDe: '2026-W48',
      prevu: 35000,
      reel: 20000,
      reste: 30000,
    });
  });

  test('resume : sans lignes → photo ; sans plafond → reste null', () => {
    expect(resume('2026-W48', budgets, [], mvts)).toMatchObject({ prevu: 42000, reel: 45000, reste: 5000 });
    expect(resume('2026-W40', budgets, [], [])).toMatchObject({ plafond: null, prevu: 0, reel: 0, reste: null });
  });

  test('historique : n semaines, de la plus ancienne à la courante', () => {
    const h = historique(budgets, lignes, mvts, S);
    expect(h).toHaveLength(8);
    expect(h[0].semaine).toBe('2026-W42');
    expect(h[7]).toMatchObject({ semaine: S, reel: 20000 });
    expect(h[6]).toMatchObject({ semaine: '2026-W48', reel: 45000, reste: 5000 });
    expect(historique([], [], [], '2027-W02', 3).map((r) => r.semaine)).toEqual(['2026-W53', '2027-W01', '2027-W02']);
  });
});
