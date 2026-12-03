import { createRepo } from './baseRepo';

import type { BesoinLigne } from '@/models/types';


export const besoinRepo = createRepo<BesoinLigne>('besoins');
