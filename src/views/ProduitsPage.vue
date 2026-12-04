<template>
  <ion-page>
    <app-header titre="Produits">
      <ion-button router-link="/categories">Catégories</ion-button>
    </app-header>
    <ion-content>
      <main class="app-page app-page--sous-entete app-page--fab">
        <p v-if="produits.error || categories.error" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger les produits.</span>
        </p>
        <liste-squelette v-else-if="!produits.loaded || !categories.loaded" />
        <empty-state
          v-else-if="!produits.actifs.length"
          :icon="pricetagsOutline"
          texte="Aucun produit pour le moment."
          action="Ajouter un produit"
          @action="formOuvert = true"
        />
        <template v-else>
          <ion-searchbar v-model="recherche" class="app-search" placeholder="Rechercher un produit" />

          <ion-segment v-model="filtre" class="app-segment" scrollable>
            <ion-segment-button value="">
              <ion-label>Toutes</ion-label>
            </ion-segment-button>
            <ion-segment-button v-for="c in categories.items" :key="c.id" :value="c.id">
              <ion-label>{{ c.nom }}</ion-label>
            </ion-segment-button>
          </ion-segment>

          <empty-state v-if="!visibles.length" :icon="searchOutline" texte="Aucun produit ne correspond." />
          <ion-list v-else class="app-list">
            <ion-item v-for="p in visibles" :key="p.id" :router-link="`/produits/${p.id}`" :detail="false">
              <ion-thumbnail slot="start" class="app-vignette" aria-hidden="true">
                <img v-if="images.byId[p.id]" :src="images.byId[p.id].data" alt="" />
                <ion-icon v-else :icon="imageOutline" />
              </ion-thumbnail>
              <ion-label>
                <h2>{{ p.nom }}</h2>
                <p>{{ categories.byId[p.idCat]?.nom ?? 'Sans catégorie' }}</p>
              </ion-label>
              <ion-note slot="end">{{ formatAr(p.pu) }} / {{ p.unite }}</ion-note>
            </ion-item>
          </ion-list>
        </template>
      </main>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button aria-label="Ajouter un produit" @click="formOuvert = true">
          <ion-icon :icon="addOutline" aria-hidden="true" />
        </ion-fab-button>
      </ion-fab>

      <ion-modal :is-open="formOuvert" @did-dismiss="formOuvert = false">
        <produit-form @fermer="formOuvert = false" />
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonPage,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonThumbnail,
} from '@ionic/vue';
import { addOutline, alertCircleOutline, imageOutline, pricetagsOutline, searchOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import ProduitForm from '@/components/ProduitForm.vue';
import { useCategoriesStore } from '@/stores/categories';
import { useImagesStore } from '@/stores/images';
import { useProduitsStore } from '@/stores/produits';
import { formatAr } from '@/utils/format';
import { normaliser } from '@/utils/texte';

const produits = useProduitsStore();
const images = useImagesStore();
const categories = useCategoriesStore();

const recherche = ref('');
/** Identifiant de catégorie ; '' = toutes. */
const filtre = ref('');
const formOuvert = ref(false);

const visibles = computed(() => {
  const texte = normaliser(recherche.value ?? '');
  // Une catégorie supprimée entre-temps ne filtre plus.
  const idCat = categories.byId[filtre.value] ? filtre.value : '';
  return produits.actifs.filter((p) => (!idCat || p.idCat === idCat) && normaliser(p.nom).includes(texte));
});
</script>
