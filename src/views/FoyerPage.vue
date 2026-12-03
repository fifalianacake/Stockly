<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Mon foyer</ion-title>
        <ion-buttons slot="end">
          <ion-button :disabled="auth.loading" @click="deconnecter">Se déconnecter</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <p>Votre compte n’est rattaché à aucun foyer.</p>

      <form novalidate @submit.prevent="envoyer">
        <ion-list>
          <foyer-choix v-model:mode="mode" v-model:nom="nom" v-model:code="code" />
        </ion-list>

        <ion-text v-if="auth.error" color="danger">
          <p role="alert">{{ auth.error }}</p>
        </ion-text>

        <ion-button type="submit" expand="block" :disabled="auth.loading">
          <ion-spinner v-if="auth.loading" name="crescent" />
          <span v-else>Valider</span>
        </ion-button>
      </form>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonList,
  IonPage,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { ref } from 'vue';

import FoyerChoix from '@/components/FoyerChoix.vue';
import { useAuthStore } from '@/stores/auth';

const auth = useAuthStore();

const mode = ref<'creer' | 'rejoindre'>('creer');
const nom = ref('');
const code = ref('');

// La redirection après succès est faite dans main.ts ; les erreurs sont dans auth.error.
async function envoyer() {
  if (auth.loading) return;
  const action = mode.value === 'creer' ? auth.createFoyer(nom.value) : auth.joinFoyer(code.value);
  await action.catch(() => undefined);
}

async function deconnecter() {
  await auth.logout().catch(() => undefined);
}
</script>
