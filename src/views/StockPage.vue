<template>
  <ion-page>
    <app-header titre="Stock" />
    <ion-content>
      <main class="app-page app-page--sous-entete app-page--fab">
        <p v-if="erreur" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger le stock.</span>
        </p>
        <liste-squelette v-else-if="!pret" />
        <empty-state
          v-else-if="!produits.actifs.length"
          :icon="cubeOutline"
          texte="Aucun produit à suivre pour le moment."
          action="Voir les produits"
          @action="router.push('/tabs/produits')"
        />
        <template v-else>
          <p v-if="mouvements.alertes.length" class="app-resume">
            <ion-icon :icon="warningOutline" aria-hidden="true" />
            <span>
              {{ mouvements.alertes.length }}
              {{ mouvements.alertes.length > 1 ? 'produits' : 'produit' }} sous le seuil
            </span>
          </p>

          <section v-for="g in produits.byCategorie" :key="g.categorie?.id ?? ''" class="app-stack">
            <h2 class="app-section-title">{{ g.nom }}</h2>
            <ion-list class="app-list">
              <ion-item-sliding v-for="p in g.produits" :key="p.id">
                <ion-item :router-link="`/produits/${p.id}`" :detail="false">
                  <ion-label>
                    <h2>{{ p.nom }}</h2>
                    <p v-if="sousSeuil.has(p.id)" class="app-texte-danger">Sous le seuil</p>
                  </ion-label>
                  <ion-badge v-if="sousSeuil.has(p.id)" slot="end" color="danger">{{ quantite(p) }}</ion-badge>
                  <ion-note v-else slot="end">{{ quantite(p) }}</ion-note>
                </ion-item>
                <ion-item-options side="end">
                  <ion-item-option color="medium" @click="glisser($event, { type: 'sortie', idProd: p.id, qte: 1 })">
                    −1 consommé
                  </ion-item-option>
                  <ion-item-option color="primary" @click="glisser($event, { type: 'entree', idProd: p.id })">
                    + Achat
                  </ion-item-option>
                </ion-item-options>
              </ion-item-sliding>
            </ion-list>
          </section>
        </template>
      </main>

      <ion-fab v-if="produits.actifs.length" slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button aria-label="Nouveau mouvement" @click="saisie = {}">
          <ion-icon :icon="addOutline" aria-hidden="true" />
        </ion-fab-button>
      </ion-fab>

      <ion-modal :is-open="!!saisie" @did-dismiss="saisie = null">
        <mouvement-form v-bind="saisie" @fermer="saisie = null" />
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBadge,
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonPage,
  useIonRouter,
} from '@ionic/vue';
import { addOutline, alertCircleOutline, cubeOutline, warningOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import MouvementForm, { type TypeMouvement } from '@/components/MouvementForm.vue';
import type { Produit } from '@/models/types';
import { useCategoriesStore } from '@/stores/categories';
import { useInventairesStore } from '@/stores/inventaires';
import { useMouvementsStore } from '@/stores/mouvements';
import { useProduitsStore } from '@/stores/produits';
import { useStockLignesStore } from '@/stores/stockLignes';
import { formatQte } from '@/utils/format';

const router = useIonRouter();
const produits = useProduitsStore();
const categories = useCategoriesStore();
const mouvements = useMouvementsStore();
const inventaires = useInventairesStore();
const lignes = useStockLignesStore();

const erreur = computed(
  () => produits.error || categories.error || mouvements.error || inventaires.error || lignes.error,
);
const pret = computed(() => mouvements.stockPret && categories.loaded);
const sousSeuil = computed(() => new Set(mouvements.alertes.map((p) => p.id)));
const quantite = (p: Produit) => formatQte(mouvements.stockActuel(p.id), p.unite);

type Saisie = { type?: TypeMouvement; idProd?: string; qte?: number };
/** Préremplissage du formulaire ; null = modal fermée. */
const saisie = ref<Saisie | null>(null);

async function glisser(e: Event, valeurs: Saisie) {
  await (e.target as HTMLElement).closest('ion-item-sliding')?.close();
  saisie.value = valeurs;
}
</script>
