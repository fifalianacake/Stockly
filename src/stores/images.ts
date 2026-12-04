import { defineCollectionStore } from './collectionStore';

import { imageRepo } from '@/repositories/imageRepo';

export const useImagesStore = defineCollectionStore('images', imageRepo);
