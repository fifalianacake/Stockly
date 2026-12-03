<template>
  <ion-page>
    <ion-content>
      <main class="app-page">
        <header class="app-hero">
          <span class="app-mark" aria-hidden="true">
            <ion-icon :icon="basketOutline" />
          </span>
          <h1>Stockly</h1>
        </header>

        <ion-segment v-model="onglet" class="app-segment" :disabled="auth.loading" @ion-change="effacerErreurs">
          <ion-segment-button value="connexion">
            <ion-label>Connexion</ion-label>
          </ion-segment-button>
          <ion-segment-button value="inscription">
            <ion-label>Inscription</ion-label>
          </ion-segment-button>
        </ion-segment>

        <form class="app-stack" novalidate @submit.prevent="envoyer">
          <ion-input
            v-model="email"
            class="app-field"
            type="email"
            label="E-mail"
            label-placement="stacked"
            autocomplete="email"
            inputmode="email"
          />
          <p v-if="erreurs.email" class="app-field-error" role="alert">{{ erreurs.email }}</p>
          <ion-input
            v-model="motDePasse"
            class="app-field"
            :type="motDePasseVisible ? 'text' : 'password'"
            label="Mot de passe"
            label-placement="stacked"
            :autocomplete="onglet === 'connexion' ? 'current-password' : 'new-password'"
          >
            <ion-button
              slot="end"
              class="app-icon-button"
              fill="clear"
              :aria-label="motDePasseVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
              :aria-pressed="motDePasseVisible"
              @click="motDePasseVisible = !motDePasseVisible"
            >
              <ion-icon slot="icon-only" :icon="motDePasseVisible ? eyeOffOutline : eyeOutline" aria-hidden="true" />
            </ion-button>
          </ion-input>
          <p v-if="erreurs.motDePasse" class="app-field-error" role="alert">{{ erreurs.motDePasse }}</p>

          <foyer-choix v-if="onglet === 'inscription'" v-model:mode="mode" v-model:nom="nom" v-model:code="code" />
          <p v-if="erreurs.code" class="app-field-error" role="alert">{{ erreurs.code }}</p>

          <p v-if="auth.error" class="app-alert" role="alert">
            <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
            <span>{{ auth.error }}</span>
          </p>

          <ion-button type="submit" expand="block" :disabled="auth.loading">
            <ion-spinner v-if="auth.loading" name="crescent" aria-label="Chargement" />
            <span v-else>{{ onglet === 'connexion' ? 'Se connecter' : 'Créer mon compte' }}</span>
          </ion-button>
        </form>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonLabel,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  onIonViewDidLeave,
} from '@ionic/vue';
import { alertCircleOutline, basketOutline, eyeOffOutline, eyeOutline } from 'ionicons/icons';
import { ref } from 'vue';

import FoyerChoix from '@/components/FoyerChoix.vue';
import { useAuthStore } from '@/stores/auth';
import { codeValide, normaliserCode } from '@/utils/code';
import { estValide, type Erreurs } from '@/utils/validation';

const auth = useAuthStore();

const onglet = ref<'connexion' | 'inscription'>('connexion');
const email = ref('');
const motDePasse = ref('');
const motDePasseVisible = ref(false);
const mode = ref<'creer' | 'rejoindre'>('creer');
const nom = ref('');
const code = ref('');
const erreurs = ref<Erreurs<'email' | 'motDePasse' | 'code'>>({});

function effacerErreurs() {
  erreurs.value = {};
  auth.error = null;
}

/** Vérifications faites avant d'appeler Firebase (évite de créer un compte pour rien). */
function validate() {
  const e: typeof erreurs.value = {};
  if (!email.value.trim()) e.email = 'Saisissez votre adresse e-mail.';
  if (!motDePasse.value) e.motDePasse = 'Saisissez votre mot de passe.';
  if (onglet.value === 'inscription' && mode.value === 'rejoindre' && !codeValide(normaliserCode(code.value))) {
    e.code = "Code d'invitation invalide (6 caractères).";
  }
  return e;
}

async function envoyer() {
  if (auth.loading) return;
  effacerErreurs();
  erreurs.value = validate();
  if (!estValide(erreurs.value)) return;

  try {
    if (onglet.value === 'connexion') await auth.login(email.value, motDePasse.value);
    else {
      const options = mode.value === 'creer' ? { nomFoyer: nom.value } : { code: code.value };
      await auth.register(email.value, motDePasse.value, options);
    }
    // La redirection est faite dans main.ts.
  } catch {
    // Message déjà dans auth.error.
  }
}

onIonViewDidLeave(() => {
  motDePasse.value = '';
  motDePasseVisible.value = false;
  effacerErreurs();
});
</script>
