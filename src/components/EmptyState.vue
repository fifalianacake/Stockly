<template>
  <div class="app-empty">
    <span class="app-mark" aria-hidden="true">
      <ion-icon :icon="icon" />
    </span>
    <p>{{ texte }}</p>
    <ion-button v-if="action" @click="emit('action')">{{ action }}</ion-button>
  </div>
</template>

<script setup lang="ts">
import { IonButton, IonIcon } from '@ionic/vue';

defineProps<{ icon: string; texte: string; action?: string }>();
const emit = defineEmits<{ action: [] }>();
</script>
