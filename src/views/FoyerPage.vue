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
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p>Votre compte n’est rattaché à aucun foyer.</p>

        <form class="app-stack" novalidate @submit.prevent="envoyer">
          <foyer-choix v-model:mode="mode" v-model:nom="nom" v-model:code="code" />
          <p v-if="erreurs.code" class="app-field-error" role="alert">{{ erreurs.code }}</p>

          <p v-if="auth.error" class="app-alert" role="alert">
            <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
            <span>{{ auth.error }}</span>
          </p>

          <ion-button type="submit" expand="block" :disabled="auth.loading">
            <ion-spinner v-if="auth.loading" name="crescent" aria-label="Chargement" />
            <span v-else>Valider</span>
          </ion-button>
        </form>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { alertCircleOutline } from 'ionicons/icons';
import { ref } from 'vue';

import FoyerChoix from '@/components/FoyerChoix.vue';
import { useAuthStore } from '@/stores/auth';
import { codeValide, normaliserCode } from '@/utils/code';
import { estValide, type Erreurs } from '@/utils/validation';

const auth = useAuthStore();

const mode = ref<'creer' | 'rejoindre'>('creer');
const nom = ref('');
const code = ref('');
const erreurs = ref<Erreurs<'code'>>({});

function validate() {
  const e: typeof erreurs.value = {};
  if (mode.value === 'rejoindre' && !codeValide(normaliserCode(code.value))) {
    e.code = "Code d'invitation invalide (6 caractères).";
  }
  return e;
}

// La redirection après succès est faite dans main.ts ; les erreurs sont dans auth.error.
async function envoyer() {
  if (auth.loading) return;
  auth.error = null;
  erreurs.value = validate();
  if (!estValide(erreurs.value)) return;
  const action = mode.value === 'creer' ? auth.createFoyer(nom.value) : auth.joinFoyer(code.value);
  await action.catch(() => undefined);
}

async function deconnecter() {
  await auth.logout().catch(() => undefined);
}
</script>
