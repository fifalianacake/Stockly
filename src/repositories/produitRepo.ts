import { createRepo } from './baseRepo';

import type { Produit } from '@/models/types';


export const produitRepo = createRepo<Produit>('produits');
