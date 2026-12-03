import { beforeEach, describe, expect, test, vi } from 'vitest';

const mvtExists = vi.fn();
const ligneExists = vi.fn();
const update = vi.fn();
const remove = vi.fn();
vi.mock('@/repositories/mouvementRepo', () => ({ mouvementRepo: { exists: mvtExists } }));
vi.mock('@/repositories/inventaireRepo', () => ({ stockLigneRepo: { exists: ligneExists } }));
vi.mock('@/repositories/produitRepo', () => ({ produitRepo: { update, remove } }));

vi.mock('@/repositories/categorieRepo', () => ({ categorieRepo: {} }));

const { supprimerProduit, validerProduit } = await import('@/services/produitService');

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

describe('validerProduit', () => {
  const existants = [
    { id: '1', nom: 'Riz blanc', actif: true },
    { id: '2', nom: 'Huile', actif: false },
  ];
  const categories = [{ id: 'c' }];
  const ok = { nom: 'Sucre', idCat: 'c', pu: 3000, unite: 'kg' as const, seuilMin: 0 };
  const valider = (modif: object, idIgnore?: string) =>
    validerProduit({ ...ok, ...modif }, existants, categories, idIgnore);

  test('saisie correcte', () => {
    expect(valider({})).toEqual({});
  });
  test('nom obligatoire et unique, archivés compris', () => {
    expect(valider({ nom: '  ' }).nom).toBe('Le nom est obligatoire.');
    expect(valider({ nom: ' riz   BLANC ' }).nom).toContain('existe déjà.');
    expect(valider({ nom: 'huile' }).nom).toContain('(archivé)');
  });
  test('garder son propre nom en modification est permis', () => {
    expect(valider({ nom: 'Riz blanc' }, '1')).toEqual({});
  });
  test('catégorie, prix, unité et seuil', () => {
    expect(Object.keys(valider({ idCat: 'x', pu: 0, unite: 'm', seuilMin: -1 }))).toEqual([
      'idCat',
      'pu',
      'unite',
      'seuilMin',
    ]);
    expect(Object.keys(valider({ pu: null, seuilMin: null }))).toEqual(['pu', 'seuilMin']);
  });
});
