<template>
  <ion-page>
    <app-header titre="Produit" retour="/tabs/produits" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <empty-state :icon="pricetagsOutline" texte="La fiche produit arrive bientôt." />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { pricetagsOutline } from 'ionicons/icons';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
</script>
