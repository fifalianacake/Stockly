<template>
  <ion-list class="app-list app-squelette" aria-busy="true" aria-label="Chargement">
    <ion-item v-for="n in lignes" :key="n">
      <ion-label>
        <h2><ion-skeleton-text animated /></h2>
        <p><ion-skeleton-text animated /></p>
      </ion-label>
    </ion-item>
  </ion-list>
</template>

<script setup lang="ts">
import { IonItem, IonLabel, IonList, IonSkeletonText } from '@ionic/vue';

const { lignes = 4 } = defineProps<{ lignes?: number }>();
</script>
