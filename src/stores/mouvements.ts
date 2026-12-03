import type { Unsubscribe } from 'firebase/firestore';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef, watch } from 'vue';

import { useInventairesStore } from './inventaires';
import { useProduitsStore } from './produits';
import { useStockLignesStore } from './stockLignes';

import type { Id, Mouvement, Produit } from '@/models/types';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import {
  computeAlertes,
  computeDerniersInventaires,
  computeStock,
  dateDebutChargement,
  validerMouvement,
  type NouveauMouvement,
} from '@/services/stockService';

export const useMouvementsStore = defineStore('mouvements', () => {
  const produits = useProduitsStore();
  const lignes = useStockLignesStore();
  const inventaires = useInventairesStore();

  /** Mouvements chargés : seulement ceux postérieurs au plus ancien « dernier inventaire ». */
  const items = shallowRef<Mouvement[]>([]);
  const loading = ref(false);
  const loaded = ref(false);
  const error = ref<Error | null>(null);
  const actif = ref(false);
  let unsub: Unsubscribe | null = null;

  const derniersInventaires = computed(() => computeDerniersInventaires(lignes.items, inventaires.items));

  /** Les mouvements à charger dépendent des inventaires : on attend que ceux-ci soient arrivés. */
  const dependancesPretes = computed(() => produits.loaded && lignes.loaded && inventaires.loaded);
  const depuis = computed(() => dateDebutChargement(produits.actifs, derniersInventaires.value));

  function abonner(since: Date | null) {
    unsub?.();
    loading.value = true;
    error.value = null;
    unsub = mouvementRepo.watchSince(
      since,
      (list) => {
        items.value = list;
        loading.value = false;
        loaded.value = true;
      },
      (e) => {
        error.value = e;
        loading.value = false;
      },
    );
  }

  // Se réabonne quand la fenêtre change (ex. : inventaire validé → on charge moins).
  watch(
    () => (actif.value && dependancesPretes.value ? (depuis.value?.getTime() ?? 'tout') : null),
    (cle) => {
      if (cle === null) return;
      abonner(cle === 'tout' ? null : new Date(cle));
    },
  );

  function start() {
    if (actif.value) return;
    actif.value = true;
    loading.value = true;
    if (dependancesPretes.value) abonner(depuis.value);
  }

  function stop() {
    actif.value = false;
    unsub?.();
    unsub = null;
    items.value = [];
    loading.value = false;
    loaded.value = false;
    error.value = null;
  }

  /** Stock calculé de chaque produit actif. */
  const stockParProduit = computed(() => computeStock(produits.actifs, derniersInventaires.value, items.value));
  /** false tant que produits, inventaires et mouvements ne sont pas tous chargés. */
  const stockPret = computed(() => dependancesPretes.value && loaded.value);

  function stockActuel(idProd: Id): number {
    return stockParProduit.value.get(idProd) ?? 0;
  }

  /** Produits actifs dont le stock est sous le seuil minimum. */
  const alertes = computed<Produit[]>(() => computeAlertes(produits.actifs, stockParProduit.value));

  /**
   * Valide puis enregistre un mouvement. Lève MouvementError (message affichable) si refusé.
   * proposerMajPu = true → l'interface demande « mettre à jour le PU ? » (voir mettreAJourPu).
   */
  async function ajouter(m: NouveauMouvement): Promise<{ id: Id; proposerMajPu: boolean }> {
    const { proposerMajPu } = validerMouvement(m, {
      produit: produits.byId[m.idProd],
      stockActuel: stockActuel(m.idProd),
      dernierInventaire: derniersInventaires.value.get(m.idProd),
    });
    const id = await mouvementRepo.add(m);
    return { id, proposerMajPu };
  }

  return {
    items,
    loading,
    loaded,
    error,
    start,
    stop,
    derniersInventaires,
    stockParProduit,
    stockPret,
    stockActuel,
    alertes,
    ajouter,
  };
});
