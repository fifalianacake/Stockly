import { beforeEach, describe, expect, test, vi } from 'vitest';

const mvtExists = vi.fn();
const ligneExists = vi.fn();
const update = vi.fn();
const remove = vi.fn();
vi.mock('@/repositories/mouvementRepo', () => ({ mouvementRepo: { exists: mvtExists } }));
vi.mock('@/repositories/inventaireRepo', () => ({ stockLigneRepo: { exists: ligneExists } }));
vi.mock('@/repositories/produitRepo', () => ({ produitRepo: { update, remove } }));

const { supprimerProduit } = await import('@/services/produitService');

beforeEach(() => {
  vi.clearAllMocks();
  mvtExists.mockResolvedValue(false);
  ligneExists.mockResolvedValue(false);
});

describe('supprimerProduit', () => {
  test('avec mouvements → archivé', async () => {
    mvtExists.mockResolvedValue(true);
    await expect(supprimerProduit('p1')).resolves.toBe('archive');
    expect(update).toHaveBeenCalledWith('p1', { actif: false });
    expect(remove).not.toHaveBeenCalled();
  });
  test('présent dans un inventaire → archivé', async () => {
    ligneExists.mockResolvedValue(true);
    await expect(supprimerProduit('p1')).resolves.toBe('archive');
    expect(remove).not.toHaveBeenCalled();
  });
  test('sans historique → vraie suppression', async () => {
    await expect(supprimerProduit('p1')).resolves.toBe('supprime');
    expect(remove).toHaveBeenCalledWith('p1');
    expect(update).not.toHaveBeenCalled();
  });
});
