import { doc, setDoc, type DocumentReference } from 'firebase/firestore';

import { col, createRepo } from './baseRepo';

import type { Budget } from '@/models/types';

/** Un document par semaine : id = weekKey ('2026-W49'), écrit en merge → idempotent. */
export type BudgetDoc = Budget & { id: string };

const base = createRepo<BudgetDoc>('budgets');

export const budgetRef = (semaine: string): DocumentReference => doc(col('budgets'), semaine);

export const budgetRepo = {
  ...base,

  definirPlafond(semaine: string, plafond: number): Promise<void> {
    return setDoc(budgetRef(semaine), { semaine, plafond }, { merge: true });
  },
};
