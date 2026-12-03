import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { Categorie } from '@/models/types';

const exists = vi.fn();
const add = vi.fn();
const update = vi.fn();
const remove = vi.fn();
vi.mock('@/repositories/produitRepo', () => ({ produitRepo: { exists } }));
vi.mock('@/repositories/categorieRepo', () => ({ categorieRepo: { add, update, remove } }));

const { ajouterCategorie, renommerCategorie, supprimerCategorie, CategorieError } =
  await import('@/services/categorieService');

const cat = (id: string, nom: string): Categorie => ({ id, nom, createdAt: new Date() });
const existantes = [cat('1', 'Épicerie'), cat('2', 'Légumes')];

beforeEach(() => vi.clearAllMocks());

describe('nom unique', () => {
  test('refuse un doublon (casse et espaces ignorés)', async () => {
    await expect(ajouterCategorie('  légumes ', existantes)).rejects.toThrow('« Légumes » existe déjà');
    expect(add).not.toHaveBeenCalled();
  });
  test('refuse un nom vide', async () => {
    await expect(ajouterCategorie('   ', existantes)).rejects.toBeInstanceOf(CategorieError);
  });
  test('accepte et nettoie un nouveau nom', async () => {
    await ajouterCategorie('  Produits   laitiers ', existantes);
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ nom: 'Produits laitiers' }));
  });
  test('renommer : changer la casse de son propre nom est permis', async () => {
    await renommerCategorie('2', 'LÉGUMES', existantes);
    expect(update).toHaveBeenCalledWith('2', { nom: 'LÉGUMES' });
  });
  test("renommer : prendre le nom d'une autre est refusé", async () => {
    await expect(renommerCategorie('2', 'épicerie', existantes)).rejects.toThrow('existe déjà');
  });
});

describe('suppression', () => {
  test('bloquée si des produits sont rattachés', async () => {
    exists.mockResolvedValue(true);
    await expect(supprimerCategorie(existantes[1])).rejects.toThrow('des produits y sont encore rattachés');
    expect(remove).not.toHaveBeenCalled();
  });
  test('autorisée sinon', async () => {
    exists.mockResolvedValue(false);
    await supprimerCategorie(existantes[1]);
    expect(remove).toHaveBeenCalledWith('2');
  });
});
