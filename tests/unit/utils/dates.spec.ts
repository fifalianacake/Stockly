import { describe, expect, test } from 'vitest';

import { addWeeks, endOfWeek, startOfWeek, weekKey, weekStart } from '@/utils/dates';

// Mois 0-indexés : new Date(2026, 11, 3) = 3 décembre 2026 (jeudi).
const D = (y: number, m: number, d: number, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi);

describe('startOfWeek', () => {
  test('milieu de semaine → lundi 00:00', () => {
    expect(startOfWeek(D(2026, 12, 3, 15, 30))).toEqual(D(2026, 11, 30));
  });
  test('lundi 00:00 reste lundi 00:00', () => {
    expect(startOfWeek(D(2026, 11, 30))).toEqual(D(2026, 11, 30));
  });
  test('dimanche soir → lundi précédent (pas le lendemain)', () => {
    expect(startOfWeek(D(2026, 12, 6, 23, 59))).toEqual(D(2026, 11, 30));
  });
  test('à cheval sur deux mois et deux années', () => {
    expect(startOfWeek(D(2027, 1, 1))).toEqual(D(2026, 12, 28));
  });
  test("ne modifie pas la date d'entrée", () => {
    const d = D(2026, 12, 3, 10);
    startOfWeek(d);
    expect(d).toEqual(D(2026, 12, 3, 10));
  });
});

describe('endOfWeek', () => {
  test('dimanche 23:59:59.999', () => {
    const e = endOfWeek(D(2026, 12, 3));
    expect(e).toEqual(new Date(2026, 11, 6, 23, 59, 59, 999));
  });
  test('depuis un lundi 00:00', () => {
    expect(endOfWeek(D(2026, 11, 30))).toEqual(new Date(2026, 11, 6, 23, 59, 59, 999));
  });
  test('passage d’année', () => {
    expect(endOfWeek(D(2026, 12, 29))).toEqual(new Date(2027, 0, 3, 23, 59, 59, 999));
  });
});

describe('weekKey', () => {
  test.each([
    [D(2026, 12, 3), '2026-W49'],
    [D(2026, 11, 30), '2026-W49'], // lundi
    [D(2026, 12, 6, 23, 59), '2026-W49'], // dimanche soir
    [D(2026, 12, 7), '2026-W50'],
    [D(2026, 1, 1), '2026-W01'], // jeudi 1er janvier
    [D(2025, 12, 29), '2026-W01'], // lundi de 2025 en semaine 1 de 2026
    [D(2027, 1, 1), '2026-W53'], // 2026 a 53 semaines
    [D(2027, 1, 3), '2026-W53'],
    [D(2027, 1, 4), '2027-W01'],
    [D(2021, 1, 3), '2020-W53'],
    [D(2024, 12, 30), '2025-W01'],
    [D(2023, 1, 1), '2022-W52'],
  ])('%s → %s', (d, key) => {
    expect(weekKey(d)).toBe(key);
  });
  test('cohérent pour tous les jours d’une même semaine', () => {
    const lundi = D(2026, 3, 23);
    for (let i = 0; i < 7; i++) {
      const d = new Date(lundi);
      d.setDate(d.getDate() + i);
      expect(weekKey(d)).toBe(weekKey(lundi));
    }
  });
});

describe('addWeeks', () => {
  test('ajoute et retire des semaines', () => {
    expect(addWeeks(D(2026, 12, 3), 1)).toEqual(D(2026, 12, 10));
    expect(addWeeks(D(2026, 12, 3), -2)).toEqual(D(2026, 11, 19));
    expect(addWeeks(D(2026, 12, 3), 0)).toEqual(D(2026, 12, 3));
  });
  test('passage d’année', () => {
    expect(weekKey(addWeeks(D(2026, 12, 28), 1))).toBe('2027-W01');
  });
  test("conserve l'heure locale", () => {
    expect(addWeeks(D(2026, 3, 25, 8, 0), 1)).toEqual(D(2026, 4, 1, 8, 0));
  });
  test("ne modifie pas la date d'entrée", () => {
    const d = D(2026, 12, 3);
    addWeeks(d, 3);
    expect(d).toEqual(D(2026, 12, 3));
  });
});

describe('fuseau avec heure d’été (Europe/Paris)', () => {
  // Les tests sont aussi lancés avec TZ=Europe/Paris via le script test:unit:tz.
  test('semaine du passage à l’heure d’été', () => {
    expect(startOfWeek(D(2026, 3, 29, 12))).toEqual(D(2026, 3, 23));
    expect(endOfWeek(D(2026, 3, 23))).toEqual(new Date(2026, 2, 29, 23, 59, 59, 999));
    expect(addWeeks(D(2026, 3, 23), 1)).toEqual(D(2026, 3, 30));
  });
});

describe('weekStart', () => {
  test.each([
    ['2026-W49', D(2026, 11, 30)],
    ['2026-W01', D(2025, 12, 29)],
    ['2026-W53', D(2026, 12, 28)],
    ['2027-W01', D(2027, 1, 4)],
    ['2020-W53', D(2020, 12, 28)],
  ])('%s → lundi', (key, lundi) => {
    expect(weekStart(key)).toEqual(lundi);
  });
  test('aller-retour avec weekKey sur deux ans', () => {
    for (let d = D(2026, 1, 1); d < D(2028, 1, 1); d = addWeeks(d, 1)) {
      expect(weekStart(weekKey(d))).toEqual(startOfWeek(d));
    }
  });
  test('clé invalide', () => {
    expect(() => weekStart('2026-49')).toThrow();
  });
});
