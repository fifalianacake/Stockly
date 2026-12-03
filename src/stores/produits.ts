import { defineCollectionStore } from './collectionStore';

import { produitRepo } from '@/repositories/produitRepo';

export const useProduitsStore = defineCollectionStore('produits', produitRepo);
