import { describe, expect, test } from 'vitest';

import { CODE_ALPHABET, codeValide, genererCode, normaliserCode } from '@/utils/code';

describe("code d'invitation", () => {
  test('6 caractères, alphabet sans ambiguïtés', () => {
    for (let i = 0; i < 500; i++) {
      const c = genererCode();
      expect(c).toHaveLength(6);
      expect(codeValide(c)).toBe(true);
    }
    expect(CODE_ALPHABET).not.toMatch(/[01OIL]/);
  });
  test('normalise la saisie', () => {
    expect(normaliserCode(' ab-c d23 ')).toBe('ABCD23');
  });
  test('rejette les codes invalides', () => {
    expect(codeValide('ABC')).toBe(false);
    expect(codeValide('ABCD0O')).toBe(false);
  });
});
