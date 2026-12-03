import { defineStore } from 'pinia';
import { computed } from 'vue';

import { useBesoinsStore } from './besoins';
import { useCategoriesStore } from './categories';
import { useCollection } from './collectionStore';
import { useProduitsStore } from './produits';

import type { Mouvement } from '@/models/types';
import { budgetRepo } from '@/repositories/budgetRepo';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import {
  bornesSemaine,
  historique,
  parCategorie,
  plafondEffectif,
  resume,
  type LigneCategorie,
  type ResumeSemaine,
} from '@/services/budgetService';
import { addWeeks, weekStart } from '@/utils/dates';

export const useBudgetStore = defineStore('budget', () => {
  const base = useCollection(budgetRepo);
  const besoins = useBesoinsStore();
  const produits = useProduitsStore();
  const categories = useCategoriesStore();

  const budgets = computed(() => base.items.value.map((b) => ({ ...b, semaine: b.semaine ?? b.id })));

  function plafond(semaine: string) {
    return plafondEffectif(budgets.value, semaine);
  }

  function definirPlafond(semaine: string, montant: number): Promise<void> {
    if (!Number.isFinite(montant) || montant < 0) throw new Error('Le plafond doit être un montant positif.');
    return budgetRepo.definirPlafond(semaine, Math.round(montant));
  }

  /** Les mouvements d'une période ne sont pas forcément dans le store (fenêtre d'inventaire) : on les lit. */
  function mouvementsEntre(debut: Date, fin: Date): Promise<Mouvement[]> {
    return mouvementRepo.listBetween(debut, new Date(fin.getTime() - 1));
  }

  async function chargerSemaine(semaine: string): Promise<ResumeSemaine & { parCategorie: LigneCategorie[] }> {
    const { debut, fin } = bornesSemaine(semaine);
    const mvts = await mouvementsEntre(debut, fin);
    const lignes = besoins.lignesDe(semaine);
    return {
      ...resume(semaine, budgets.value, besoins.items, mvts),
      parCategorie: parCategorie(lignes, mvts, semaine, produits.items, categories.items),
    };
  }

  async function chargerHistorique(semaineCourante: string, n = 8): Promise<ResumeSemaine[]> {
    const debut = addWeeks(weekStart(semaineCourante), -(n - 1));
    const mvts = await mouvementsEntre(debut, bornesSemaine(semaineCourante).fin);
    return historique(budgets.value, besoins.items, mvts, semaineCourante, n);
  }

  return { ...base, budgets, plafond, definirPlafond, chargerSemaine, chargerHistorique };
});
