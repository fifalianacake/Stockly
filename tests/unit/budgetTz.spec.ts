// Fuseau de Madagascar (UTC+3, sans heure d'été). Node relit TZ à chaque calcul de date.
import { describe, expect, test } from 'vitest';

import { bornesSemaine, reel } from '@/services/budgetService';
import { weekKey } from '@/utils/dates';

process.env.TZ = 'Indian/Antananarivo';

const achat = (iso: string, prix: number) => ({ idProd: 'a', date: new Date(iso), entree: 1, prix });

describe('limites de semaine en heure de Madagascar', () => {
  test('le fuseau est bien actif', () => {
    expect(new Date(2026, 11, 7, 0, 0).toISOString()).toBe('2026-12-06T21:00:00.000Z');
  });

  test('bornes de 2026-W49 : lundi 00:00 EAT = dimanche 21:00 UTC', () => {
    const { debut, fin } = bornesSemaine('2026-W49');
    expect(debut.toISOString()).toBe('2026-11-29T21:00:00.000Z');
    expect(fin.toISOString()).toBe('2026-12-06T21:00:00.000Z');
  });

  test('dimanche 23:59 local (20:59 UTC) compte dans la semaine ; lundi 00:00 local (21:00 UTC) dans la suivante', () => {
    const m = [achat('2026-12-06T20:59:00.000Z', 1), achat('2026-12-06T21:00:00.000Z', 100)];
    expect(reel(m, '2026-W49')).toBe(1);
    expect(reel(m, '2026-W50')).toBe(100);
    // Un calcul naïf en UTC aurait mis le second achat (dimanche 21:00 UTC) dans W49.
    expect(weekKey(new Date('2026-12-06T21:00:00.000Z'))).toBe('2026-W50');
  });

  test('lundi 00:30 local = dimanche 21:30 UTC : bien dans la nouvelle semaine', () => {
    expect(reel([achat('2026-11-29T21:30:00.000Z', 7)], '2026-W49')).toBe(7);
    expect(reel([achat('2026-11-29T20:30:00.000Z', 7)], '2026-W49')).toBe(0);
  });
});
