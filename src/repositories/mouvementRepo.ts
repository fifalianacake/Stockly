import { createRepo } from './baseRepo';

import type { Mouvement } from '@/models/types';


export const mouvementRepo = createRepo<Mouvement>('mouvements');
