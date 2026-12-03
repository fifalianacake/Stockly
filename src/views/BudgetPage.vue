<template>
  <ion-page>
    <app-header titre="Budget" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <empty-state :icon="walletOutline" texte="Le suivi du budget arrive bientôt." />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { walletOutline } from 'ionicons/icons';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
</script>
