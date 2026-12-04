<template>
  <ion-page>
    <app-header titre="Budget" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="budgets.error || erreurAchats" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger le budget.</span>
        </p>
        <liste-squelette v-else-if="!budgets.loaded || !produits.loaded || achats === null" />
        <template v-else>
          <h1 class="app-heading">{{ periode }}</h1>

          <form class="app-stack" novalidate @submit.prevent="enregistrer">
            <ion-input
              v-model="saisie"
              class="app-field"
              label="Budget de la semaine (Ar)"
              label-placement="stacked"
              inputmode="decimal"
            />
            <p v-if="erreurs.montant" class="app-field-error" role="alert">{{ erreurs.montant }}</p>
            <p v-if="bilan.reprisDe" class="app-help">Repris d’une semaine précédente.</p>
            <ion-button type="submit" expand="block">Enregistrer</ion-button>
          </form>

          <div class="app-total" :class="{ 'app-total--depasse': depasse }">
            <span>{{ bilan.plafond === null ? 'Dépensé' : 'Dépensé / Budget' }}</span>
            <strong>
              {{ formatAr(bilan.reel)
              }}<template v-if="bilan.plafond !== null"> / {{ formatAr(bilan.plafond) }}</template>
            </strong>
            <span v-if="bilan.reste === null">Saisissez un budget pour suivre cette semaine.</span>
            <span v-else-if="depasse" role="alert">Budget dépassé de {{ formatAr(-bilan.reste) }}</span>
            <span v-else>Reste {{ formatAr(bilan.reste) }}</span>
          </div>

          <section class="app-stack">
            <h2 class="app-section-title">Achats de la semaine</h2>
            <empty-state v-if="!achats.length" :icon="walletOutline" texte="Aucun achat cette semaine." />
            <ion-list v-else class="app-list">
              <ion-item v-for="m in achats" :key="m.id">
                <ion-label>
                  <h2>{{ produits.byId[m.idProd]?.nom ?? 'Produit supprimé' }}</h2>
                  <p>{{ dateCourte(m.date) }}{{ quantite(m) }}</p>
                </ion-label>
                <ion-note slot="end">{{ formatAr(m.entree * m.prix) }}</ion-note>
              </ion-item>
            </ion-list>
          </section>
        </template>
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
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  onIonViewWillEnter,
} from '@ionic/vue';
import { alertCircleOutline, walletOutline } from 'ionicons/icons';
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import { useToast } from '@/composables/useToast';
import type { Mouvement } from '@/models/types';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import { bornesSemaine, resume } from '@/services/budgetService';
import { useAuthStore } from '@/stores/auth';
import { useBudgetStore } from '@/stores/budget';
import { useProduitsStore } from '@/stores/produits';
import { dateCourte, endOfWeek, weekKey } from '@/utils/dates';
import { formatAr, formatQte } from '@/utils/format';
import { ecrireNombre, lireNombre } from '@/utils/nombre';
import { estValide, type Erreurs } from '@/utils/validation';

const auth = useAuthStore();
const budgets = useBudgetStore();
const produits = useProduitsStore();
const toast = useToast();

const semaine = ref(weekKey(new Date()));
// La page reste en cache : on change de semaine au retour dessus après un lundi.
onIonViewWillEnter(() => (semaine.value = weekKey(new Date())));

const periode = computed(() => {
  const { debut } = bornesSemaine(semaine.value);
  const jourMois = debut.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return `Du ${jourMois} au ${dateCourte(endOfWeek(debut))}`;
});

/** Mouvements depuis lundi, en direct (le store des mouvements oublie ceux d'avant un inventaire). */
const mouvements = shallowRef<Mouvement[] | null>(null);
const erreurAchats = ref(false);
let desabonner: (() => void) | undefined;

watch(
  [() => auth.foyerId, semaine],
  ([foyerId]) => {
    desabonner?.();
    desabonner = undefined;
    mouvements.value = null;
    erreurAchats.value = false;
    if (!foyerId) return;
    try {
      desabonner = mouvementRepo.watchSince(
        bornesSemaine(semaine.value).debut,
        (liste) => (mouvements.value = liste),
        () => (erreurAchats.value = true),
      );
    } catch {
      erreurAchats.value = true;
    }
  },
  { immediate: true },
);
onUnmounted(() => desabonner?.());

/** Entrées de stock de la semaine, de la plus récente à la plus ancienne. */
const achats = computed(() => {
  if (mouvements.value === null) return null;
  const { fin } = bornesSemaine(semaine.value);
  return mouvements.value
    .filter((m) => m.entree > 0 && m.date < fin)
    .sort((a, b) => b.date.getTime() - a.date.getTime());
});

const bilan = computed(() => resume(semaine.value, budgets.budgets, achats.value ?? []));
const depasse = computed(() => bilan.value.reste !== null && bilan.value.reste < 0);

function quantite(m: Mouvement): string {
  const unite = produits.byId[m.idProd]?.unite;
  return unite ? ` · ${formatQte(m.entree, unite)}` : '';
}

const saisie = ref('');
const erreurs = ref<Erreurs<'montant'>>({});
watch(
  () => bilan.value.plafond,
  (plafond) => (saisie.value = ecrireNombre(plafond)),
  { immediate: true },
);
watch(saisie, () => (erreurs.value = {}));

function validate() {
  const e: typeof erreurs.value = {};
  if (lireNombre(String(saisie.value)) === null) e.montant = 'Saisissez un montant positif ou nul.';
  return e;
}

function enregistrer() {
  erreurs.value = validate();
  if (!estValide(erreurs.value)) return;
  // Pas d'await : hors ligne, l'écriture n'est confirmée qu'au retour du réseau.
  budgets
    .definirPlafond(semaine.value, lireNombre(String(saisie.value))!)
    .catch(() => toast.erreur('Le budget n’a pas pu être enregistré.'));
  toast.succes('Budget enregistré.');
}
</script>
