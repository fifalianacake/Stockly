import { defineCollectionStore } from './collectionStore';

import { inventaireRepo } from '@/repositories/inventaireRepo';

export const useInventairesStore = defineCollectionStore('inventaires', inventaireRepo);
