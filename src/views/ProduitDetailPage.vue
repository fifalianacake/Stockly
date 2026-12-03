<template>
  <ion-page>
    <app-header titre="Produit" retour="/tabs/produits" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="produits.error" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger le produit.</span>
        </p>
        <ion-spinner v-else-if="!produits.loaded" name="crescent" aria-label="Chargement" />
        <empty-state v-else-if="!produit" :icon="pricetagsOutline" texte="Produit introuvable." />
        <template v-else>
          <h1 class="app-heading">{{ produit.nom }}</h1>
          <ion-list class="app-list">
            <ion-item v-for="ligne in lignes" :key="ligne.libelle">
              <ion-label>{{ ligne.libelle }}</ion-label>
              <ion-note slot="end">{{ ligne.valeur }}</ion-note>
            </ion-item>
          </ion-list>
          <ion-button expand="block" @click="formOuvert = true">Modifier</ion-button>
        </template>
      </main>

      <ion-modal :is-open="formOuvert" @did-dismiss="formOuvert = false">
        <produit-form :produit="produit" @fermer="formOuvert = false" />
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonPage,
  IonSpinner,
} from '@ionic/vue';
import { alertCircleOutline, pricetagsOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ProduitForm from '@/components/ProduitForm.vue';
import { useCategoriesStore } from '@/stores/categories';
import { useProduitsStore } from '@/stores/produits';
import { formatAr, formatQte } from '@/utils/format';

const produits = useProduitsStore();
const categories = useCategoriesStore();
// Lu une seule fois : Ionic garde la page en cache quand on navigue ailleurs.
const id = String(useRoute().params.id);

const formOuvert = ref(false);
const produit = computed(() => produits.byId[id]);

const lignes = computed(() => {
  const p = produit.value;
  if (!p) return [];
  return [
    { libelle: 'Catégorie', valeur: categories.byId[p.idCat]?.nom ?? 'Sans catégorie' },
    { libelle: 'Prix unitaire', valeur: `${formatAr(p.pu)} / ${p.unite}` },
    { libelle: 'Seuil minimum', valeur: formatQte(p.seuilMin, p.unite) },
  ];
});
</script>
