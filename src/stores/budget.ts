import { defineCollectionStore } from './collectionStore';

import { budgetRepo } from '@/repositories/budgetRepo';

export const useBudgetStore = defineCollectionStore('budget', budgetRepo);
