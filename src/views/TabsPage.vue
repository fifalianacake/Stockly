<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet></ion-router-outlet>
      <ion-tab-bar slot="bottom">
        <ion-tab-button v-for="o in onglets" :key="o.nom" :tab="o.nom" :href="`/tabs/${o.nom}`">
          <ion-icon aria-hidden="true" :icon="o.icon" />
          <ion-label>{{ o.libelle }}</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import { cartOutline, clipboardOutline, cubeOutline, pricetagsOutline, walletOutline } from 'ionicons/icons';

const onglets = [
  { nom: 'stock', libelle: 'Stock', icon: cubeOutline },
  { nom: 'produits', libelle: 'Produits', icon: pricetagsOutline },
  { nom: 'inventaire', libelle: 'Inventaire', icon: clipboardOutline },
  { nom: 'besoins', libelle: 'Besoins', icon: cartOutline },
  { nom: 'budget', libelle: 'Budget', icon: walletOutline },
];
</script>
