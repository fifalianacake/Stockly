<template>
  <ion-header>
    <ion-toolbar>
      <ion-buttons v-if="retour" slot="start">
        <ion-back-button :default-href="retour" text="" aria-label="Retour" />
      </ion-buttons>
      <ion-title>{{ titre }}</ion-title>
      <ion-buttons slot="end">
        <slot />
        <ion-button class="app-icon-button" aria-label="Menu" @click="ouvrir">
          <ion-icon slot="icon-only" :icon="ellipsisVertical" aria-hidden="true" />
        </ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>

  <ion-popover :is-open="!!evenement" :event="evenement" @did-dismiss="evenement = undefined">
    <ion-list>
      <ion-item v-if="auth.foyer">
        <ion-label>
          <h2>{{ auth.foyer.nom }}</h2>
          <p>Code d’invitation : {{ auth.foyer.code }}</p>
        </ion-label>
      </ion-item>
      <ion-item button :detail="false" lines="none" @click="deconnecter">
        <ion-icon slot="start" :icon="logOutOutline" aria-hidden="true" />
        <ion-label>Se déconnecter</ion-label>
      </ion-item>
    </ion-list>
  </ion-popover>
</template>

<script setup lang="ts">
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPopover,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { ellipsisVertical, logOutOutline } from 'ionicons/icons';
import { ref } from 'vue';

import { useConfirm } from '@/composables/useConfirm';
import { useToast } from '@/composables/useToast';
import { useAuthStore } from '@/stores/auth';

/** `retour` : page de repli du bouton retour (absent sur les onglets). */
defineProps<{ titre: string; retour?: string }>();

const auth = useAuthStore();
const { confirmer } = useConfirm();
const toast = useToast();

const evenement = ref<Event>();

function ouvrir(e: Event) {
  evenement.value = e;
}

async function deconnecter() {
  evenement.value = undefined;
  if (!(await confirmer('Voulez-vous vous déconnecter ?'))) return;
  // La redirection vers /login est faite dans main.ts.
  await auth.logout().catch(() => toast.erreur(auth.error ?? 'Déconnexion impossible.'));
}
</script>
