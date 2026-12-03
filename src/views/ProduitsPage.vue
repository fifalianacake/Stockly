<template>
  <ion-page>
    <app-header titre="Produits">
      <ion-button router-link="/categories">Catégories</ion-button>
    </app-header>
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <empty-state :icon="pricetagsOutline" texte="La liste des produits arrive bientôt." />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage } from '@ionic/vue';
import { pricetagsOutline } from 'ionicons/icons';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
</script>
