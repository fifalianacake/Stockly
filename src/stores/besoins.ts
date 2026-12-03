import { defineCollectionStore } from './collectionStore';

import { besoinRepo } from '@/repositories/besoinRepo';

export const useBesoinsStore = defineCollectionStore('besoins', besoinRepo);
