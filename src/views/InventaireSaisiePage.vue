<template>
  <ion-page>
    <app-header titre="Saisie d’inventaire" retour="/tabs/inventaire" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="erreur" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger l’inventaire.</span>
        </p>
        <liste-squelette v-else-if="!pret" />
        <empty-state v-else-if="!brouillon" :icon="clipboardOutline" texte="Inventaire introuvable." />
        <empty-state v-else-if="!recap.lignes.length" :icon="clipboardOutline" texte="Aucun produit à compter." />
        <template v-else>
          <div class="app-progression">
            <span>{{ recap.nbComptes }} / {{ recap.lignes.length }} comptés</span>
            <ion-progress-bar :value="recap.nbComptes / recap.lignes.length" aria-label="Produits comptés" />
          </div>

          <section v-for="g in produits.byCategorie" :key="g.categorie?.id ?? ''" class="app-stack">
            <h2 class="app-section-title">{{ g.nom }}</h2>
            <template v-for="p in g.produits" :key="p.id">
              <div v-if="parProduit.get(p.id)" class="app-comptage">
                <div class="app-comptage__ligne">
                  <h3>{{ p.nom }}</h3>
                  <span class="app-comptage__theorique">
                    Théorique : {{ formatQte(parProduit.get(p.id)!.stockTheorique, p.unite) }}
                  </span>
                </div>
                <qty-input
                  :model-value="comptages[p.id] ?? null"
                  :label="`Quantité comptée : ${p.nom}`"
                  @update:model-value="noter(p.id, $event)"
                />
                <div class="app-comptage__ligne">
                  <span :class="classeEcart(parProduit.get(p.id)!.ecart)">
                    Écart : {{ ecartQte(parProduit.get(p.id)!.ecart, p.unite) }}
                  </span>
                  <ion-button fill="clear" @click="noter(p.id, Math.max(0, parProduit.get(p.id)!.stockTheorique))">
                    Compté = théorique
                  </ion-button>
                </div>
              </div>
            </template>
          </section>

          <ion-button expand="block" :disabled="!recap.nbComptes" @click="recapOuvert = true">Valider</ion-button>
        </template>
      </main>

      <ion-modal :is-open="recapOuvert" @did-dismiss="apresRecap">
        <recap-inventaire :recap="recap" @fermer="recapOuvert = false" @valider="confirmerValidation" />
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonModal, IonPage, IonProgressBar, onIonViewWillLeave } from '@ionic/vue';
import { alertCircleOutline, clipboardOutline } from 'ionicons/icons';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import QtyInput from '@/components/QtyInput.vue';
import RecapInventaire from '@/components/RecapInventaire.vue';
import { useConfirm } from '@/composables/useConfirm';
import { useInventaireBrouillon } from '@/composables/useInventaireBrouillon';
import { useToast } from '@/composables/useToast';
import { InventaireError } from '@/services/inventaireService';
import { useCategoriesStore } from '@/stores/categories';
import { useInventairesStore } from '@/stores/inventaires';
import { useMouvementsStore } from '@/stores/mouvements';
import { useProduitsStore } from '@/stores/produits';
import { classeEcart, ecartQte } from '@/utils/ecart';
import { formatQte } from '@/utils/format';

const router = useRouter();
const inventaires = useInventairesStore();
const produits = useProduitsStore();
const categories = useCategoriesStore();
const mouvements = useMouvementsStore();
const toast = useToast();
const { confirmer } = useConfirm();
// Lu une seule fois : Ionic garde la page en cache quand on navigue ailleurs.
const id = String(useRoute().params.id);
const detail = `/inventaire/${id}/detail`;

const { brouillon, comptages, recap, noter, enregistrerMaintenant, valider } = useInventaireBrouillon(id);

const erreur = computed(() => inventaires.error || produits.error || mouvements.error);
const pret = computed(() => inventaires.loaded && mouvements.stockPret && categories.loaded);
const parProduit = computed(() => new Map(recap.value.lignes.map((l) => [l.produit.id, l])));

const recapOuvert = ref(false);
let validationDemandee = false;

// Un inventaire déjà validé (ailleurs, ou avant d'arriver ici) se lit dans son détail.
watch(
  () => inventaires.byId[id]?.statut,
  (statut) => {
    if (statut === 'valide' && !validationDemandee) router.replace(detail);
  },
  { immediate: true },
);

async function confirmerValidation() {
  if (!(await confirmer('Valider l’inventaire ? Il ne pourra plus être modifié.'))) return;
  validationDemandee = true;
  // Pas d'await : hors ligne, l'écriture n'est confirmée qu'au retour du réseau.
  valider().catch((e) =>
    toast.erreur(e instanceof InventaireError ? e.message : 'L’inventaire n’a pas pu être validé.'),
  );
  recapOuvert.value = false;
}

function apresRecap() {
  recapOuvert.value = false;
  if (validationDemandee) router.replace(detail);
}

// Rien ne doit se perdre : on écrit en quittant la page ou en passant l'app en arrière-plan.
const surMasquage = () => document.hidden && enregistrerMaintenant();
onMounted(() => document.addEventListener('visibilitychange', surMasquage));
onUnmounted(() => {
  document.removeEventListener('visibilitychange', surMasquage);
  enregistrerMaintenant();
});
onIonViewWillLeave(enregistrerMaintenant);
</script>
