import { describe, expect, test } from 'vitest';

import type { Produit } from '@/models/types';
import { arrondirBesoin, consoMoyenne, genererBesoins } from '@/services/besoinService';
import { addWeeks, weekStart } from '@/utils/dates';

// Semaine en cours : 2026-W49 (lun 30/11). Les 4 semaines complètes : W45…W48 (à partir du lun 02/11).
const S = '2026-W49';
const lundi = (key: string) => weekStart(key);
const jour = (key: string, j = 2) => new Date(lundi(key).getTime() + j * 86400000 + 10 * 3600000);
const sortie = (idProd: string, date: Date, q: number) => ({ idProd, date, sortie: q });
const entree = (idProd: string, date: Date) => ({ idProd, date, sortie: 0 });

const prod = (id: string, over: Partial<Produit> = {}): Produit => ({
  id,
  nom: id,
  pu: 1000,
  idCat: 'c',
  unite: 'pièce',
  seuilMin: 0,
  consoHebdo: null,
  actif: true,
  ...over,
});

describe('consoMoyenne', () => {
  test('4 semaines d’historique : moyenne sur 4, ignore la semaine en cours et les plus anciennes', () => {
    const m = [
      sortie('riz', jour('2026-W44'), 100), // trop ancienne
      sortie('riz', jour('2026-W45'), 2),
      sortie('riz', jour('2026-W46'), 3),
      sortie('riz', jour('2026-W47', 0), 1),
      sortie('riz', jour('2026-W47', 6), 1),
      sortie('riz', jour('2026-W48', 6), 1), // dimanche soir : encore dans W48
      sortie('riz', jour('2026-W49', 0), 50), // semaine en cours, incomplète
    ];
    expect(consoMoyenne(m, 'riz', S)).toBe(2); // (2+3+2+1)/4
  });

  test('une semaine sans sortie compte quand même dans la moyenne', () => {
    const m = [entree('riz', jour('2026-W40')), sortie('riz', jour('2026-W48'), 8)];
    expect(consoMoyenne(m, 'riz', S)).toBe(2);
  });

  test('1 semaine d’historique : divise par 1', () => {
    const m = [entree('lait', jour('2026-W48', 0)), sortie('lait', jour('2026-W48', 3), 3)];
    expect(consoMoyenne(m, 'lait', S)).toBe(3);
  });

  test('2 semaines d’historique : divise par 2', () => {
    const m = [sortie('lait', jour('2026-W47', 4), 3), sortie('lait', jour('2026-W48'), 2)];
    expect(consoMoyenne(m, 'lait', S)).toBe(2.5);
  });

  test('sans historique, ou seulement dans la semaine en cours → 0', () => {
    expect(consoMoyenne([], 'x', S)).toBe(0);
    expect(consoMoyenne([sortie('x', jour(S), 5)], 'x', S)).toBe(0);
  });

  test('nbSemaines paramétrable et passage d’année', () => {
    const m = [entree('a', jour('2026-W40')), sortie('a', jour('2026-W53'), 6)];
    expect(consoMoyenne(m, 'a', '2027-W01', 2)).toBe(3);
  });
});

describe('arrondirBesoin', () => {
  test.each([
    [2.1, 'pièce', 3],
    [2, 'paquet', 2],
    [2.0000000001, 'paquet', 2], // bruit flottant
    [1.231, 'kg', 1.24],
    [1.2, 'L', 1.2],
    [0.1 + 0.2, 'kg', 0.3],
    [-1, 'kg', 0],
  ] as const)('%d %s → %d', (q, u, r) => {
    expect(arrondirBesoin(q, u)).toBe(r);
  });
});

describe('genererBesoins (pour la semaine suivante 2026-W50)', () => {
  const cible = '2026-W50';
  const categories = [
    { id: 'leg', nom: 'Légumes' },
    { id: 'epi', nom: 'Épicerie' },
  ];

  test('consoHebdo rempli : prioritaire sur l’historique', () => {
    const p = prod('oeuf', { consoHebdo: 12, seuilMin: 6, pu: 500 });
    const m = [sortie('oeuf', jour('2026-W48'), 100)];
    const [l] = genererBesoins([p], new Map([['oeuf', 4]]), m, cible);
    expect(l).toMatchObject({
      id: '2026-W50_oeuf',
      semaine: cible,
      consoPrevue: 12,
      stockActuel: 4,
      qteBesoin: 14,
      pu: 500,
      montant: 7000,
      achete: false,
    });
  });

  test('consoHebdo = 0 est une valeur saisie (pas de moyenne)', () => {
    const p = prod('sel', { consoHebdo: 0, seuilMin: 1 });
    const m = [sortie('sel', jour('2026-W48'), 10)];
    expect(genererBesoins([p], new Map(), m, cible)[0].qteBesoin).toBe(1);
  });

  test('sans consoHebdo : moyenne des 4 semaines avant la semaine en cours', () => {
    const p = prod('riz', { unite: 'kg', seuilMin: 1, pu: 3000 });
    const m = [2, 3, 2.5, 2.5].map((q, i) => sortie('riz', jour(`2026-W4${5 + i}`), q));
    const [l] = genererBesoins([p], new Map([['riz', 1.5]]), m, cible);
    expect(l).toMatchObject({ consoPrevue: 2.5, qteBesoin: 2, montant: 6000 });
  });

  test('sans historique ni consoHebdo : seul le seuil compte', () => {
    const p = prod('neuf', { seuilMin: 2 });
    expect(genererBesoins([p], new Map(), [], cible)[0]).toMatchObject({ consoPrevue: 0, qteBesoin: 2 });
  });

  test('stock déjà suffisant → pas de ligne ; produit archivé → pas de ligne', () => {
    const ok = prod('ok', { consoHebdo: 2, seuilMin: 1 });
    const archive = prod('arch', { consoHebdo: 5, actif: false });
    expect(genererBesoins([ok, archive], new Map([['ok', 3]]), [], cible)).toEqual([]);
  });

  test('arrondi selon l’unité', () => {
    const piece = prod('pain', { consoHebdo: 3.2 });
    const kg = prod('farine', { unite: 'kg', consoHebdo: 0.333 });
    const r = genererBesoins([piece, kg], new Map(), [], cible);
    expect(r.map((l) => l.qteBesoin)).toEqual([0.34, 4]);
  });

  test('trié par catégorie puis par nom (sans catégorie à la fin)', () => {
    const ps = [
      prod('tomate', { idCat: 'leg', consoHebdo: 1 }),
      prod('riz', { idCat: 'epi', consoHebdo: 1 }),
      prod('carotte', { idCat: 'leg', consoHebdo: 1 }),
      prod('huile', { idCat: 'epi', consoHebdo: 1 }),
      prod('mystère', { idCat: 'zz', consoHebdo: 1 }),
    ];
    const r = genererBesoins(ps, new Map(), [], cible, categories);
    expect(r.map((l) => l.idProd)).toEqual(['huile', 'riz', 'carotte', 'tomate', 'mystère']);
  });

  test('la moyenne exclut la semaine en cours (W49) même si on prépare W50', () => {
    const p = prod('x', { seuilMin: 0 });
    const m = [entree('x', addWeeks(lundi('2026-W40'), 0)), sortie('x', jour('2026-W49'), 40)];
    expect(genererBesoins([p], new Map(), m, cible)).toEqual([]);
  });
});
