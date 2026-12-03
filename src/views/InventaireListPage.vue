<template>
  <ion-page>
    <app-header titre="Inventaire" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="inventaires.error" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger les inventaires.</span>
        </p>
        <liste-squelette v-else-if="!inventaires.loaded || !produits.loaded" />
        <template v-else>
          <ion-button expand="block" :disabled="loading" @click="ouvrirBrouillon">
            {{ brouillon ? 'Reprendre le brouillon' : 'Nouvel inventaire' }}
          </ion-button>

          <empty-state v-if="!historique.length" :icon="clipboardOutline" texte="Aucun inventaire pour le moment." />
          <ion-list v-else class="app-list">
            <ion-item v-for="i in historique" :key="i.id" :router-link="i.lien" :detail="false">
              <ion-label>
                <h2>{{ i.date }}</h2>
                <p>{{ i.statut }} · {{ i.comptes }} {{ i.comptes > 1 ? 'produits comptés' : 'produit compté' }}</p>
              </ion-label>
              <ion-note slot="end" :class="classeEcart(i.ecart)">{{ ecartAr(i.ecart) }}</ion-note>
            </ion-item>
          </ion-list>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonItem, IonLabel, IonList, IonNote, IonPage, useIonRouter } from '@ionic/vue';
import { alertCircleOutline, clipboardOutline } from 'ionicons/icons';
import { computed } from 'vue';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import { useInventaireBrouillon } from '@/composables/useInventaireBrouillon';
import { useLoading } from '@/composables/useLoading';
import { useToast } from '@/composables/useToast';
import { recapValide } from '@/services/inventaireService';
import { useInventairesStore } from '@/stores/inventaires';
import { useProduitsStore } from '@/stores/produits';
import { dateCourte } from '@/utils/dates';
import { classeEcart, ecartAr } from '@/utils/ecart';

const router = useIonRouter();
const inventaires = useInventairesStore();
const produits = useProduitsStore();
const toast = useToast();
const { loading, run } = useLoading();
const { brouillon, commencer } = useInventaireBrouillon();

const historique = computed(() =>
  [...inventaires.items]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .map((i) => {
      const valide = i.statut === 'valide';
      return {
        id: i.id,
        date: dateCourte(i.date),
        statut: valide ? 'Validé' : 'Brouillon',
        comptes: Object.keys(i.lignes ?? {}).length,
        ecart: valide ? recapValide(i, produits.byId).valeurEcartTotale : null,
        lien: valide ? `/inventaire/${i.id}/detail` : `/inventaire/${i.id}`,
      };
    }),
);

async function ouvrirBrouillon() {
  try {
    router.push(`/inventaire/${await run(commencer)}`);
  } catch {
    toast.erreur('L’inventaire n’a pas pu être ouvert.');
  }
}
</script>
