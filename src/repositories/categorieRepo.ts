import { createRepo } from './baseRepo';

import type { Categorie } from '@/models/types';


export const categorieRepo = createRepo<Categorie>('categories');
