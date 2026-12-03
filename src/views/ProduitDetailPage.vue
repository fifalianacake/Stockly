<template>
  <ion-page>
    <app-header titre="Produit" retour="/tabs/produits" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="produits.error" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger le produit.</span>
        </p>
        <liste-squelette v-else-if="!produits.loaded" />
        <empty-state v-else-if="!produit" :icon="pricetagsOutline" texte="Produit introuvable." />
        <template v-else>
          <h1 class="app-heading">{{ produit.nom }}</h1>
          <p v-if="!produit.actif" class="app-help">Produit archivé.</p>
          <ion-list class="app-list">
            <ion-item v-for="ligne in lignes" :key="ligne.libelle">
              <ion-label>{{ ligne.libelle }}</ion-label>
              <ion-note slot="end">{{ ligne.valeur }}</ion-note>
            </ion-item>
          </ion-list>

          <div class="app-stack">
            <ion-button expand="block" @click="formOuvert = true">Modifier</ion-button>
            <ion-button v-if="produit.actif" expand="block" fill="clear" @click="archiver">Archiver</ion-button>
            <ion-button v-else expand="block" fill="clear" @click="restaurer">Restaurer</ion-button>
          </div>

          <section class="app-stack">
            <h2 class="app-section-title">Historique</h2>
            <p v-if="erreurHistorique" class="app-alert" role="alert">
              <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
              <span>Impossible de charger l’historique.</span>
            </p>
            <liste-squelette v-else-if="historique === null" :lignes="3" />
            <empty-state v-else-if="!historique.length" :icon="timeOutline" texte="Aucun mouvement pour le moment." />
            <ion-list v-else class="app-list">
              <ion-item v-for="m in historique" :key="m.id">
                <ion-label>
                  <h2>{{ dateCourte(m.date) }}</h2>
                  <p v-if="m.entree && m.prix">{{ formatAr(m.prix) }} / {{ produit.unite }}</p>
                </ion-label>
                <ion-note slot="end" :class="{ 'app-texte-success': m.entree }">
                  {{ m.entree ? '+' : '−' }}{{ formatQte(m.entree || m.sortie, produit.unite) }}
                </ion-note>
              </ion-item>
            </ion-list>
          </section>
        </template>
      </main>

      <ion-modal :is-open="formOuvert" @did-dismiss="formOuvert = false">
        <produit-form :produit="produit" @fermer="formOuvert = false" />
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonItem, IonLabel, IonList, IonModal, IonNote, IonPage } from '@ionic/vue';
import { alertCircleOutline, pricetagsOutline, timeOutline } from 'ionicons/icons';
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import ProduitForm from '@/components/ProduitForm.vue';
import { useConfirm } from '@/composables/useConfirm';
import { useToast } from '@/composables/useToast';
import type { Mouvement } from '@/models/types';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import { archiverProduit, restaurerProduit } from '@/services/produitService';
import { dernierPrixAchat } from '@/services/stockService';
import { useAuthStore } from '@/stores/auth';
import { useCategoriesStore } from '@/stores/categories';
import { useMouvementsStore } from '@/stores/mouvements';
import { useProduitsStore } from '@/stores/produits';
import { formatAr, formatQte } from '@/utils/format';

const auth = useAuthStore();
const produits = useProduitsStore();
const categories = useCategoriesStore();
const mouvements = useMouvementsStore();
const toast = useToast();
const { confirmer } = useConfirm();
// Lu une seule fois : Ionic garde la page en cache quand on navigue ailleurs.
const id = String(useRoute().params.id);

const formOuvert = ref(false);
const produit = computed(() => produits.byId[id]);

/** Tout l'historique du produit (le store ne garde que la période depuis le dernier inventaire). */
const historique = shallowRef<Mouvement[] | null>(null);
const erreurHistorique = ref(false);
let desabonner: (() => void) | undefined;

// Suit le foyer : la page peut rester en cache après une déconnexion.
watch(
  () => auth.foyerId,
  (foyerId) => {
    desabonner?.();
    desabonner = undefined;
    historique.value = null;
    erreurHistorique.value = false;
    if (!foyerId) return;
    try {
      desabonner = mouvementRepo.watchByProduit(
        id,
        (liste) => (historique.value = liste),
        () => (erreurHistorique.value = true),
      );
    } catch {
      erreurHistorique.value = true;
    }
  },
  { immediate: true },
);
onUnmounted(() => desabonner?.());

const dateCourte = (d: Date) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

const lignes = computed(() => {
  const p = produit.value;
  if (!p) return [];
  const achat = dernierPrixAchat(historique.value ?? []);
  const stock = mouvements.stockPret && p.actif ? formatQte(mouvements.stockActuel(p.id), p.unite) : '—';
  return [
    { libelle: 'Stock actuel', valeur: stock },
    { libelle: 'Seuil minimum', valeur: formatQte(p.seuilMin, p.unite) },
    { libelle: 'Prix unitaire', valeur: `${formatAr(p.pu)} / ${p.unite}` },
    { libelle: 'Dernier prix d’achat', valeur: achat === null ? '—' : `${formatAr(achat)} / ${p.unite}` },
    { libelle: 'Catégorie', valeur: categories.byId[p.idCat]?.nom ?? 'Sans catégorie' },
  ];
});

// Pas d'await sur les écritures : hors ligne, elles ne sont confirmées qu'au retour du réseau.
async function archiver() {
  if (!(await confirmer(`Archiver « ${produit.value.nom} » ? Il n’apparaîtra plus dans les listes.`))) return;
  archiverProduit(id).catch(() => toast.erreur('Le produit n’a pas pu être archivé.'));
}

function restaurer() {
  restaurerProduit(id).catch(() => toast.erreur('Le produit n’a pas pu être restauré.'));
}
</script>
