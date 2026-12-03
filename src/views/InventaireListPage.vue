<template>
  <ion-page>
    <app-header titre="Inventaire" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <empty-state :icon="clipboardOutline" texte="La liste des inventaires arrive bientôt." />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { clipboardOutline } from 'ionicons/icons';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
</script>
