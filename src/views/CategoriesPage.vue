<template>
  <ion-page>
    <app-header titre="Catégories" retour="/tabs/produits" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <empty-state :icon="folderOpenOutline" texte="La gestion des catégories arrive bientôt." />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { folderOpenOutline } from 'ionicons/icons';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
</script>
