<template>
  <ion-page>
    <app-header titre="Produit" retour="/tabs/produits" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="produits.error" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger le produit.</span>
        </p>
        <liste-squelette v-else-if="!produits.loaded" />
        <empty-state v-else-if="!produit" :icon="pricetagsOutline" texte="Produit introuvable." />
        <template v-else>
          <img v-if="images.byId[id]" :src="images.byId[id].data" :alt="produit.nom" class="app-photo__fiche" />
          <h1 class="app-heading">{{ produit.nom }}</h1>
          <ion-list class="app-list">
            <ion-item v-for="ligne in lignes" :key="ligne.libelle">
              <ion-label>{{ ligne.libelle }}</ion-label>
              <ion-note slot="end">{{ ligne.valeur }}</ion-note>
            </ion-item>
          </ion-list>

          <div class="app-stack">
            <ion-button expand="block" @click="formOuvert = true">Modifier</ion-button>
          </div>
        </template>
      </main>

      <ion-modal :is-open="formOuvert" @did-dismiss="formOuvert = false">
        <produit-form :produit="produit" @fermer="formOuvert = false" />
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonItem, IonLabel, IonList, IonModal, IonNote, IonPage } from '@ionic/vue';
import { alertCircleOutline, pricetagsOutline } from 'ionicons/icons';
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import ProduitForm from '@/components/ProduitForm.vue';
import type { Mouvement } from '@/models/types';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import { dernierPrixAchat } from '@/services/stockService';
import { useAuthStore } from '@/stores/auth';
import { useCategoriesStore } from '@/stores/categories';
import { useImagesStore } from '@/stores/images';
import { useMouvementsStore } from '@/stores/mouvements';
import { useProduitsStore } from '@/stores/produits';
import { formatAr, formatQte } from '@/utils/format';

const auth = useAuthStore();
const produits = useProduitsStore();
const images = useImagesStore();
const categories = useCategoriesStore();
const mouvements = useMouvementsStore();
// Lu une seule fois : Ionic garde la page en cache quand on navigue ailleurs.
const id = String(useRoute().params.id);

const formOuvert = ref(false);
const produit = computed(() => produits.byId[id]);

/** Du plus récent au plus ancien ; le store des mouvements s'arrête au dernier inventaire. */
const historique = shallowRef<Mouvement[]>([]);
let desabonner: (() => void) | undefined;

// Suit le foyer : la page peut rester en cache après une déconnexion.
watch(
  () => auth.foyerId,
  (foyerId) => {
    desabonner?.();
    desabonner = undefined;
    historique.value = [];
    if (foyerId) desabonner = mouvementRepo.watchByProduit(id, (liste) => (historique.value = liste));
  },
  { immediate: true },
);
onUnmounted(() => desabonner?.());

const lignes = computed(() => {
  const p = produit.value;
  if (!p) return [];
  const achat = dernierPrixAchat(historique.value);
  const stock = mouvements.stockPret && p.actif ? formatQte(mouvements.stockActuel(p.id), p.unite) : '—';
  return [
    { libelle: 'Stock actuel', valeur: stock },
    { libelle: 'Seuil minimum', valeur: formatQte(p.seuilMin, p.unite) },
    { libelle: 'Prix unitaire', valeur: `${formatAr(p.pu)} / ${p.unite}` },
    { libelle: 'Dernier prix d’achat', valeur: achat === null ? '—' : `${formatAr(achat)} / ${p.unite}` },
    { libelle: 'Catégorie', valeur: categories.byId[p.idCat]?.nom ?? 'Sans catégorie' },
  ];
});
</script>
