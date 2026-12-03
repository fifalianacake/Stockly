<template>
  <div class="app-qty">
    <ion-button class="app-icon-button" fill="clear" aria-label="Diminuer" @click="ajuster(-pas)">
      <ion-icon slot="icon-only" :icon="removeOutline" aria-hidden="true" />
    </ion-button>
    <ion-input
      class="app-field"
      type="text"
      inputmode="decimal"
      :aria-label="label"
      :value="texte"
      @ion-input="saisir"
    />
    <ion-button class="app-icon-button" fill="clear" aria-label="Augmenter" @click="ajuster(pas)">
      <ion-icon slot="icon-only" :icon="addOutline" aria-hidden="true" />
    </ion-button>
  </div>
</template>

<script setup lang="ts">
import { IonButton, IonIcon, IonInput } from '@ionic/vue';
import { addOutline, removeOutline } from 'ionicons/icons';
import { ref, watch } from 'vue';

/** null = champ vide ou saisie illisible. */
const qte = defineModel<number | null>({ required: true });
const { pas = 1, label = 'Quantité' } = defineProps<{ pas?: number; label?: string }>();

/** '2,5' → 2.5 ; les nombres négatifs et le texte sont refusés. */
function lire(saisie: string): number | null {
  const s = saisie.trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}

const ecrire = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));

const texte = ref(ecrire(qte.value));

// Ne réécrit pas la saisie en cours (ex. « 2, ») quand elle vaut déjà la valeur.
watch(qte, (n) => {
  if (n !== lire(texte.value)) texte.value = ecrire(n);
});

function saisir(e: CustomEvent) {
  texte.value = String(e.detail.value ?? '');
  qte.value = lire(texte.value);
}

function ajuster(delta: number) {
  qte.value = Math.max(0, Math.round(((qte.value ?? 0) + delta) * 1000) / 1000);
}
</script>
