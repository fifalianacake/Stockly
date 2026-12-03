<template>
  <ion-page>
    <app-header titre="Besoins" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <empty-state :icon="cartOutline" texte="La liste des besoins arrive bientôt." />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { cartOutline } from 'ionicons/icons';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
</script>
