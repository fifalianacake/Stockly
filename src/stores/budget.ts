import { defineStore } from 'pinia';
import { computed } from 'vue';

import { useCollection } from './collectionStore';

import { budgetRepo } from '@/repositories/budgetRepo';

export const useBudgetStore = defineStore('budget', () => {
  const base = useCollection(budgetRepo);

  const budgets = computed(() => base.items.value.map((b) => ({ ...b, semaine: b.semaine ?? b.id })));

  function definirPlafond(semaine: string, montant: number): Promise<void> {
    if (!Number.isFinite(montant) || montant < 0) throw new Error('Le plafond doit être un montant positif.');
    return budgetRepo.definirPlafond(semaine, Math.round(montant));
  }

  return { ...base, budgets, definirPlafond };
});
