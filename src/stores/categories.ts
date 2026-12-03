import { defineCollectionStore } from './collectionStore';

import { categorieRepo } from '@/repositories/categorieRepo';

export const useCategoriesStore = defineCollectionStore('categories', categorieRepo);
