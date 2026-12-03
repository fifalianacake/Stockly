import { createRepo } from './baseRepo';

import type { Inventaire, StockLigne } from '@/models/types';


export const inventaireRepo = createRepo<Inventaire>('inventaires');
export const stockLigneRepo = createRepo<StockLigne>('stockLignes');
