<template>
  <ion-radio-group v-model="mode" class="app-stack">
    <ion-radio class="app-choice" value="creer" justify="space-between">Créer un foyer</ion-radio>
    <ion-radio class="app-choice" value="rejoindre" justify="space-between">Rejoindre avec un code</ion-radio>
  </ion-radio-group>

  <ion-input
    v-if="mode === 'creer'"
    v-model="nom"
    class="app-field"
    label="Nom du foyer"
    label-placement="stacked"
    placeholder="Mon foyer"
  />
  <ion-input
    v-else
    v-model="code"
    class="app-field"
    label="Code d’invitation"
    label-placement="stacked"
    placeholder="6 caractères"
    autocapitalize="characters"
    autocomplete="off"
  />
</template>

<script setup lang="ts">
import { IonInput, IonRadio, IonRadioGroup } from '@ionic/vue';

const mode = defineModel<'creer' | 'rejoindre'>('mode', { required: true });
const nom = defineModel<string>('nom', { required: true });
const code = defineModel<string>('code', { required: true });
</script>
