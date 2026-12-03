import { describe, expect, test } from 'vitest';

import type { Inventaire, Mouvement, Produit, StockLigne } from '@/models/types';
import {
  computeAlertes,
  computeDerniersInventaires,
  computeStock,
  dateDebutChargement,
  MouvementError,
  validerMouvement,
  type DernierInventaire,
  type NouveauMouvement,
} from '@/services/stockService';

const D = (j: number, h = 12, mi = 0) => new Date(2026, 11, j, h, mi); // décembre 2026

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
let n = 0;
const mvt = (idProd: string, date: Date, entree = 0, sortie = 0): Mouvement => ({
  id: `m${++n}`,
  idProd,
  date,
  entree,
  sortie,
  prix: 0,
});
const inv = (entries: [string, Date, number][]) =>
  new Map<string, DernierInventaire>(entries.map(([id, date, qte]) => [id, { date, qte }]));

describe('computeStock', () => {
  test('aucun inventaire : 0 + tous les mouvements', () => {
    const s = computeStock([prod('riz')], new Map(), [
      mvt('riz', D(1), 5),
      mvt('riz', D(2), 0, 2),
      mvt('riz', D(3), 1),
    ]);
    expect(s.get('riz')).toBe(4);
  });

  test('produit sans mouvement ni inventaire → 0', () => {
    expect(computeStock([prod('sel')], new Map(), []).get('sel')).toBe(0);
  });

  test('inventaire puis entrées/sorties : seuls les mouvements postérieurs comptent', () => {
    const s = computeStock([prod('riz')], inv([['riz', D(5), 10]]), [
      mvt('riz', D(1), 100), // avant : ignoré
      mvt('riz', D(6), 3),
      mvt('riz', D(7), 0, 4),
    ]);
    expect(s.get('riz')).toBe(9);
  });

  test("mouvement le même jour que l'inventaire : compte seulement s'il est postérieur à l'heure de l'inventaire", () => {
    const s = computeStock([prod('riz')], inv([['riz', D(5, 18), 10]]), [
      mvt('riz', D(5, 9), 50), // le matin, avant le comptage du soir : déjà dans les 10
      mvt('riz', D(5, 18), 50), // même horodatage exact : considéré comme compté
      mvt('riz', D(5, 20), 2), // le soir après le comptage : compte
    ]);
    expect(s.get('riz')).toBe(12);
  });

  test('produit archivé : le stock reste calculable, mais pas d’alerte', () => {
    const archive = prod('huile', { actif: false, seuilMin: 5 });
    const s = computeStock([archive], new Map(), [mvt('huile', D(1), 1)]);
    expect(s.get('huile')).toBe(1);
    expect(computeAlertes([archive], s)).toEqual([]);
  });

  test('quantités décimales (kg) sans erreur d’arrondi', () => {
    const s = computeStock([prod('farine', { unite: 'kg' })], inv([['farine', D(1), 0.1]]), [
      mvt('farine', D(2), 0.2),
      mvt('farine', D(3), 0, 0.15),
      mvt('farine', D(4), 1.25),
    ]);
    expect(s.get('farine')).toBe(1.4);
  });

  test('mouvements de produits absents de la liste ignorés ; produits indépendants', () => {
    const s = computeStock([prod('a'), prod('b')], inv([['b', D(2), 3]]), [
      mvt('a', D(1), 2),
      mvt('b', D(1), 100),
      mvt('zz', D(1), 7),
    ]);
    expect([...s.entries()]).toEqual([
      ['a', 2],
      ['b', 3],
    ]);
  });
});

describe('computeDerniersInventaires', () => {
  const ligne = (idProd: string, idInventaire: string, date: Date, qte: number): StockLigne => ({
    id: `${idProd}-${idInventaire}`,
    idProd,
    idInventaire,
    date,
    qte,
  });
  const invs: Pick<Inventaire, 'id' | 'statut'>[] = [
    { id: 'i1', statut: 'valide' },
    { id: 'i2', statut: 'valide' },
    { id: 'i3', statut: 'brouillon' },
  ];

  test('garde le plus récent validé, ignore les brouillons', () => {
    const r = computeDerniersInventaires(
      [ligne('riz', 'i1', D(1), 5), ligne('riz', 'i2', D(8), 7), ligne('riz', 'i3', D(10), 99)],
      invs,
    );
    expect(r.get('riz')).toEqual({ date: D(8), qte: 7 });
  });
});

describe('computeAlertes', () => {
  test('stock < seuilMin (strict), seuil 0 = pas d’alerte', () => {
    const ps = [prod('a', { seuilMin: 2 }), prod('b', { seuilMin: 2 }), prod('c', { seuilMin: 0 })];
    const s = new Map([
      ['a', 1],
      ['b', 2],
      ['c', -1],
    ]);
    expect(computeAlertes(ps, s).map((p) => p.id)).toEqual(['a']);
  });
});

describe('dateDebutChargement', () => {
  test('plus ancien dernier inventaire', () => {
    expect(
      dateDebutChargement(
        [prod('a'), prod('b')],
        inv([
          ['a', D(5), 1],
          ['b', D(3), 1],
        ]),
      ),
    ).toEqual(D(3));
  });
  test('un produit jamais compté → tout l’historique (null)', () => {
    expect(dateDebutChargement([prod('a'), prod('b')], inv([['a', D(5), 1]]))).toBeNull();
  });
});

describe('validerMouvement', () => {
  const farine = prod('farine', { unite: 'kg', pu: 3000 });
  const base: NouveauMouvement = { idProd: 'farine', date: D(10), entree: 0, sortie: 0, prix: 0 };
  const ctx = { produit: farine, stockActuel: 2, dernierInventaire: { date: D(5), qte: 4 } };

  test('sortie > stock → « Stock insuffisant (reste 2 kg) »', () => {
    expect(() => validerMouvement({ ...base, sortie: 2.5 }, ctx)).toThrow('Stock insuffisant (reste 2 kg).');
  });
  test('sortie = stock → accepté', () => {
    expect(validerMouvement({ ...base, sortie: 2 }, ctx)).toEqual({ proposerMajPu: false });
  });
  test('décimales : 0,3 − 0,1 − 0,2 ne déclenche pas de faux refus', () => {
    expect(() => validerMouvement({ ...base, sortie: 0.2 }, { ...ctx, stockActuel: 0.3 - 0.1 })).not.toThrow();
  });
  test("daté avant (ou à l'instant exact du) dernier inventaire → refusé", () => {
    expect(() => validerMouvement({ ...base, entree: 1, date: D(4) }, ctx)).toThrow(/dernier inventaire/);
    expect(() => validerMouvement({ ...base, entree: 1, date: D(5) }, ctx)).toThrow(MouvementError);
  });
  test('entrée à un prix différent du PU → proposerMajPu', () => {
    expect(validerMouvement({ ...base, entree: 1, prix: 3500 }, ctx).proposerMajPu).toBe(true);
    expect(validerMouvement({ ...base, entree: 1, prix: 3000 }, ctx).proposerMajPu).toBe(false);
    expect(validerMouvement({ ...base, entree: 1, prix: 0 }, ctx).proposerMajPu).toBe(false);
  });
  test('refus : rien saisi, négatif, produit archivé ou inconnu', () => {
    expect(() => validerMouvement(base, ctx)).toThrow('entrée ou une sortie');
    expect(() => validerMouvement({ ...base, entree: -1 }, ctx)).toThrow('positifs');
    expect(() => validerMouvement({ ...base, entree: 1 }, { ...ctx, produit: { ...farine, actif: false } })).toThrow(
      'archivé',
    );
    expect(() => validerMouvement({ ...base, entree: 1 }, { ...ctx, produit: undefined })).toThrow('introuvable');
  });
});
