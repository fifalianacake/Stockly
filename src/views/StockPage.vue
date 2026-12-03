<template>
  <ion-page>
    <app-header titre="Stock" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <empty-state
          :icon="cubeOutline"
          texte="L’état du stock arrive bientôt."
          action="Voir les produits"
          @action="router.push('/tabs/produits')"
        />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage, useIonRouter } from '@ionic/vue';
import { cubeOutline } from 'ionicons/icons';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';

const router = useIonRouter();
</script>
