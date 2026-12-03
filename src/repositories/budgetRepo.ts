import { createRepo } from './baseRepo';

import type { Budget } from '@/models/types';


/** Un document par semaine : l'id du document est la clé de semaine ('2026-W49'). */
export type BudgetDoc = Budget & { id: string };

export const budgetRepo = createRepo<BudgetDoc>('budgets');
