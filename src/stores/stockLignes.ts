import { defineCollectionStore } from './collectionStore';

import { stockLigneRepo } from '@/repositories/inventaireRepo';

export const useStockLignesStore = defineCollectionStore('stockLignes', stockLigneRepo);
