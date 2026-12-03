import { computed, ref, type ComputedRef } from 'vue';

import { useToast } from './useToast';

import type { Id, Inventaire } from '@/models/types';
import { inventaireRepo } from '@/repositories/inventaireRepo';
import { computeRecap, InventaireError, validerInventaire, type RecapInventaire } from '@/services/inventaireService';
import { useInventairesStore } from '@/stores/inventaires';
import { useMouvementsStore } from '@/stores/mouvements';
import { useProduitsStore } from '@/stores/produits';

/** Délai après la dernière saisie avant d'écrire le brouillon. */
const DELAI_SAUVEGARDE = 1000;

export interface Brouillon {
  brouillon: ComputedRef<Inventaire | null>;
  /** Comptages enregistrés, complétés par la saisie pas encore écrite. */
  comptages: ComputedRef<Record<Id, number>>;
  recap: ComputedRef<RecapInventaire>;
  commencer: () => Promise<Id>;
  /** null = effacer le comptage. Écrit 1 s après la dernière saisie. */
  noter: (idProd: Id, qte: number | null) => void;
  /** Écrit tout de suite ce qui attend. */
  enregistrerMaintenant: () => void;
  valider: () => Promise<number>;
}

/** Sans `id` : le brouillon en cours, quel qu'il soit. */
export function useInventaireBrouillon(id?: Id): Brouillon {
  const inventaires = useInventairesStore();
  const produits = useProduitsStore();
  const mouvements = useMouvementsStore();
  const toast = useToast();

  const brouillon = computed(
    () => inventaires.items.find((i) => i.statut === 'brouillon' && (!id || i.id === id)) ?? null,
  );

  // La saisie locale fait foi tant que la page est ouverte : pas de champ qui « revient en arrière ».
  const saisies = ref<Record<Id, number | null>>({});
  const comptages = computed(() => {
    const res: Record<Id, number> = { ...brouillon.value?.lignes };
    for (const [idProd, qte] of Object.entries(saisies.value)) {
      if (qte === null) delete res[idProd];
      else res[idProd] = qte;
    }
    return res;
  });

  const recap = computed(() => computeRecap(produits.actifs, comptages.value, mouvements.stockActuel));

  async function commencer(): Promise<Id> {
    return (
      brouillon.value?.id ?? inventaireRepo.creerBrouillon(() => toast.erreur('L’inventaire n’a pas pu être créé.'))
    );
  }

  const enAttente = new Set<Id>();
  let minuterie: ReturnType<typeof setTimeout> | undefined;

  function enregistrerMaintenant() {
    clearTimeout(minuterie);
    const cible = brouillon.value?.id;
    if (cible) {
      for (const idProd of enAttente) {
        // Pas d'await : hors ligne, l'écriture n'est confirmée qu'au retour du réseau.
        inventaireRepo
          .saisirComptage(cible, idProd, saisies.value[idProd])
          .catch(() => toast.erreur('Un comptage n’a pas pu être enregistré.'));
      }
    }
    enAttente.clear();
  }

  function noter(idProd: Id, qte: number | null) {
    if (qte !== null && (!Number.isFinite(qte) || qte < 0)) {
      throw new InventaireError('La quantité comptée doit être un nombre positif.');
    }
    saisies.value[idProd] = qte;
    enAttente.add(idProd);
    clearTimeout(minuterie);
    minuterie = setTimeout(enregistrerMaintenant, DELAI_SAUVEGARDE);
  }

  async function valider(): Promise<number> {
    if (!brouillon.value) throw new InventaireError('Aucun inventaire en cours.');
    const cible = brouillon.value.id;
    enregistrerMaintenant();
    return validerInventaire(cible, new Date(), (idProd) => {
      const p = produits.byId[idProd];
      return p?.actif ? { theorique: mouvements.stockActuel(idProd), pu: p.pu } : undefined;
    });
  }

  return { brouillon, comptages, recap, commencer, noter, enregistrerMaintenant, valider };
}
