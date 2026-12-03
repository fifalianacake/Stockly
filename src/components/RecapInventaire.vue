<template>
  <ion-header>
    <ion-toolbar>
      <ion-title>Avant de valider</ion-title>
      <ion-buttons slot="end">
        <ion-button @click="emit('fermer')">Retour</ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
  <ion-content>
    <div class="app-page app-page--sous-entete">
      <div class="app-total">
        <span>Écart total</span>
        <strong :class="classeEcart(recap.valeurEcartTotale)">{{ ecartAr(recap.valeurEcartTotale) }}</strong>
      </div>

      <section class="app-stack">
        <h2 class="app-section-title">Plus gros écarts</h2>
        <p v-if="!plusGros.length" class="app-help">Aucun écart.</p>
        <ion-list v-else class="app-list">
          <ion-item v-for="l in plusGros" :key="l.produit.id">
            <ion-label>
              <h2>{{ l.produit.nom }}</h2>
              <p>{{ ecartQte(l.ecart, l.produit.unite) }}</p>
            </ion-label>
            <ion-note slot="end" :class="classeEcart(l.ecart)">{{ ecartAr(l.valeurEcart) }}</ion-note>
          </ion-item>
        </ion-list>
      </section>

      <p v-if="recap.nbSautes" class="app-help">
        {{ recap.nbSautes }}
        {{
          recap.nbSautes > 1
            ? 'produits non comptés : leur stock ne change pas.'
            : 'produit non compté : son stock ne change pas.'
        }}
      </p>

      <ion-button expand="block" @click="emit('valider')">Valider l’inventaire</ion-button>
    </div>
  </ion-content>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { computed } from 'vue';

import type { RecapInventaire } from '@/services/inventaireService';
import { classeEcart, ecartAr, ecartQte } from '@/utils/ecart';

const props = defineProps<{ recap: RecapInventaire }>();
const emit = defineEmits<{ fermer: []; valider: [] }>();

/** Les 5 écarts les plus coûteux. */
const plusGros = computed(() =>
  props.recap.lignes
    .filter((l) => l.ecart)
    .sort((a, b) => Math.abs(b.valeurEcart!) - Math.abs(a.valeurEcart!))
    .slice(0, 5),
);
</script>
