import { computed } from 'vue';

import type { Id } from '@/models/types';
import { inventaireRepo } from '@/repositories/inventaireRepo';
import { computeRecap, InventaireError, validerInventaire } from '@/services/inventaireService';
import { useInventairesStore } from '@/stores/inventaires';
import { useMouvementsStore } from '@/stores/mouvements';
import { useProduitsStore } from '@/stores/produits';

export function useInventaireBrouillon() {
  const inventaires = useInventairesStore();
  const produits = useProduitsStore();
  const mouvements = useMouvementsStore();

  const brouillon = computed(() => inventaires.items.find((i) => i.statut === 'brouillon') ?? null);
  const comptages = computed(() => brouillon.value?.lignes ?? {});

  const recap = computed(() => computeRecap(produits.actifs, comptages.value, mouvements.stockActuel));

  async function commencer(): Promise<Id> {
    return brouillon.value?.id ?? inventaireRepo.creerBrouillon();
  }

  function saisir(idProd: Id, qte: number | null): Promise<void> {
    if (!brouillon.value) throw new InventaireError('Aucun inventaire en cours.');
    if (qte !== null && (!Number.isFinite(qte) || qte < 0)) {
      throw new InventaireError('La quantité comptée doit être un nombre positif.');
    }
    return inventaireRepo.saisirComptage(brouillon.value.id, idProd, qte);
  }

  async function valider(): Promise<number> {
    if (!brouillon.value) throw new InventaireError('Aucun inventaire en cours.');
    return validerInventaire(brouillon.value.id);
  }

  async function abandonner(): Promise<void> {
    if (brouillon.value) await inventaireRepo.remove(brouillon.value.id);
  }

  return { brouillon, comptages, recap, commencer, saisir, valider, abandonner };
}
