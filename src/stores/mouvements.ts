import { defineCollectionStore } from './collectionStore';

import { mouvementRepo } from '@/repositories/mouvementRepo';

export const useMouvementsStore = defineCollectionStore('mouvements', mouvementRepo);
