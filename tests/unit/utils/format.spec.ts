import { describe, expect, test } from 'vitest';

import { formatAr, formatQte } from '@/utils/format';

// Intl fr-FR utilise des espaces insécables (U+202F / U+00A0) : on les normalise.
const norm = (s: string) => s.replace(/\s/g, ' ');

describe('formatAr', () => {
  test.each([
    [0, '0 Ar'],
    [500, '500 Ar'],
    [12500, '12 500 Ar'],
    [1250000, '1 250 000 Ar'],
    [1999.6, '2 000 Ar'],
    [-3000, '-3 000 Ar'],
  ])('%d → %s', (n, s) => {
    expect(norm(formatAr(n))).toBe(s);
  });
});

describe('formatQte', () => {
  test('décimales à la française', () => {
    expect(norm(formatQte(2.5, 'kg'))).toBe('2,5 kg');
    expect(norm(formatQte(0.25, 'L'))).toBe('0,25 L');
    expect(norm(formatQte(1500, 'g'))).toBe('1 500 g');
    expect(norm(formatQte(1 / 3, 'kg'))).toBe('0,333 kg');
  });
  test('pluriel des unités comptables', () => {
    expect(formatQte(1, 'pièce')).toBe('1 pièce');
    expect(formatQte(1.5, 'pièce')).toBe('1,5 pièce');
    expect(formatQte(3, 'pièce')).toBe('3 pièces');
    expect(formatQte(2, 'paquet')).toBe('2 paquets');
    expect(formatQte(0, 'paquet')).toBe('0 paquet');
  });
});
