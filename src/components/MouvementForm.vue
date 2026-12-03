<template>
  <ion-header>
    <ion-toolbar>
      <ion-title>Nouveau mouvement</ion-title>
      <ion-buttons slot="end">
        <ion-button @click="emit('fermer')">Annuler</ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
  <ion-content>
    <form class="app-page app-page--sous-entete" novalidate @submit.prevent="enregistrer">
      <ion-segment v-model="sens" class="app-segment">
        <ion-segment-button value="entree">
          <ion-label>Entrée</ion-label>
        </ion-segment-button>
        <ion-segment-button value="sortie">
          <ion-label>Sortie</ion-label>
        </ion-segment-button>
      </ion-segment>

      <div class="app-stack">
        <ion-list v-if="produit" class="app-list">
          <ion-item>
            <ion-label>
              <h2>{{ produit.nom }}</h2>
              <p v-if="mouvements.stockPret">
                En stock : {{ formatQte(mouvements.stockActuel(produit.id), produit.unite) }}
              </p>
            </ion-label>
            <ion-button slot="end" fill="clear" @click="choisi = ''">Changer</ion-button>
          </ion-item>
        </ion-list>
        <template v-else>
          <ion-searchbar v-model="recherche" class="app-search" placeholder="Choisir un produit" />
          <p v-if="!trouves.length" class="app-help">Aucun produit ne correspond.</p>
          <ion-list v-else class="app-list app-list--choix">
            <ion-item v-for="p in trouves" :key="p.id" button :detail="false" @click="choisi = p.id">
              <ion-label>{{ p.nom }}</ion-label>
            </ion-item>
          </ion-list>
        </template>
        <p v-if="erreurs.idProd" class="app-field-error" role="alert">{{ erreurs.idProd }}</p>

        <p class="app-label" aria-hidden="true">Quantité{{ produit ? ` (${produit.unite})` : '' }}</p>
        <qty-input v-model="quantite" />
        <p v-if="erreurs.qte" class="app-field-error" role="alert">{{ erreurs.qte }}</p>

        <template v-if="sens === 'entree'">
          <ion-input
            v-model="prix"
            class="app-field"
            :label="`Prix unitaire (Ar${produit ? ` / ${produit.unite}` : ''})`"
            label-placement="stacked"
            inputmode="decimal"
          />
          <p v-if="erreurs.prix" class="app-field-error" role="alert">{{ erreurs.prix }}</p>
        </template>

        <div class="app-date">
          <span>Date</span>
          <ion-datetime-button :datetime="idDate" />
        </div>
        <!-- Sans boutons : la date choisie s'applique aussitôt, on ferme en touchant à côté. -->
        <ion-modal :keep-contents-mounted="true">
          <ion-datetime
            :id="idDate"
            presentation="date-time"
            locale="fr-FR"
            :first-day-of-week="1"
            :value="date ?? ouverture"
            :max="ouverture"
            @ion-change="date = String($event.detail.value)"
          />
        </ion-modal>

        <p v-if="erreurs.general" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>{{ erreurs.general }}</span>
        </p>
      </div>

      <ion-button type="submit" expand="block" :disabled="!mouvements.stockPret">Enregistrer</ion-button>
    </form>
  </ion-content>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonDatetimeButton,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { alertCircleOutline } from 'ionicons/icons';
import { computed, ref, useId, watch } from 'vue';

import QtyInput from '@/components/QtyInput.vue';
import { useConfirm } from '@/composables/useConfirm';
import { useToast } from '@/composables/useToast';
import { mettreAJourPu } from '@/services/produitService';
import { MouvementError, validerMouvement, type NouveauMouvement } from '@/services/stockService';
import { useMouvementsStore } from '@/stores/mouvements';
import { useProduitsStore } from '@/stores/produits';
import { isoLocal } from '@/utils/dates';
import { formatAr, formatQte } from '@/utils/format';
import { ecrireNombre, lireNombre } from '@/utils/nombre';
import { normaliser } from '@/utils/texte';
import { estValide, type Erreurs } from '@/utils/validation';

export type TypeMouvement = 'entree' | 'sortie';

/** Préremplissage, lu à l'ouverture de la modal. */
const props = defineProps<{ type?: TypeMouvement; idProd?: string; qte?: number }>();
const emit = defineEmits<{ fermer: [] }>();

const produits = useProduitsStore();
const mouvements = useMouvementsStore();
const toast = useToast();
const { confirmer } = useConfirm();

const sens = ref<TypeMouvement>(props.type ?? 'entree');
const choisi = ref(props.idProd ?? '');
const quantite = ref<number | null>(props.qte ?? null);
const prix = ref('');
const recherche = ref('');
/** null = « maintenant », évalué à l'enregistrement. */
const date = ref<string | null>(null);
const ouverture = isoLocal(new Date());
const idDate = `date-${useId()}`;
const erreurs = ref<Erreurs<'idProd' | 'qte' | 'prix' | 'general'>>({});

const produit = computed(() => produits.byId[choisi.value]);
const trouves = computed(() => {
  const texte = normaliser(recherche.value ?? '');
  return produits.actifs.filter((p) => normaliser(p.nom).includes(texte));
});

// Prix prérempli avec le PU du produit choisi.
watch(choisi, () => (prix.value = ecrireNombre(produit.value?.pu ?? null)), { immediate: true });
watch([sens, choisi, quantite, prix, date], () => (erreurs.value = {}));

const mouvement = (): NouveauMouvement => ({
  date: date.value ? new Date(date.value) : new Date(),
  idProd: choisi.value,
  entree: sens.value === 'entree' ? (quantite.value ?? 0) : 0,
  sortie: sens.value === 'sortie' ? (quantite.value ?? 0) : 0,
  prix: sens.value === 'entree' ? (lireNombre(String(prix.value)) ?? 0) : 0,
});

/** Règles du stock (quantité disponible, date par rapport à l'inventaire…). */
const verifierStock = (m: NouveauMouvement) =>
  validerMouvement(m, {
    produit: produit.value,
    stockActuel: mouvements.stockActuel(m.idProd),
    dernierInventaire: mouvements.derniersInventaires.get(m.idProd),
  });

function validate() {
  const e: typeof erreurs.value = {};
  const m = mouvement();
  if (!produit.value) e.idProd = 'Choisissez un produit.';
  if (!quantite.value) e.qte = 'Saisissez une quantité supérieure à 0.';
  if (sens.value === 'entree' && !(m.prix > 0)) e.prix = 'Saisissez un prix supérieur à 0.';
  if (!estValide(e)) return e;
  try {
    verifierStock(m);
  } catch (err) {
    if (!(err instanceof MouvementError)) throw err;
    e.general = err.message;
  }
  return e;
}

async function enregistrer() {
  if (!mouvements.stockPret) return;
  erreurs.value = validate();
  if (!estValide(erreurs.value)) return;

  const m = mouvement();
  const { nom, unite } = produit.value;
  const { proposerMajPu } = verifierStock(m);
  // Pas d'await : hors ligne, l'écriture n'est confirmée qu'au retour du réseau.
  mouvements.ajouter(m).catch(() => toast.erreur('Le mouvement n’a pas pu être enregistré.'));
  emit('fermer');

  if (proposerMajPu && (await confirmer(`Mettre le prix de « ${nom} » à ${formatAr(m.prix)} / ${unite} ?`))) {
    mettreAJourPu(m.idProd, m.prix).catch(() => toast.erreur('Le prix n’a pas pu être mis à jour.'));
  }
}
</script>
