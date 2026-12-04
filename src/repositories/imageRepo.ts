import { createRepo } from './baseRepo';

import type { ImageProduit } from '@/models/types';

/** Un document par produit : id = id du produit. */
export const imageRepo = createRepo<ImageProduit>('images');
