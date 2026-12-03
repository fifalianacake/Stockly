<template>
  <ion-page>
    <app-header titre="Inventaire" retour="/tabs/inventaire" />
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="inventaires.error || produits.error" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger l’inventaire.</span>
        </p>
        <liste-squelette v-else-if="!inventaires.loaded || !produits.loaded || !categories.loaded" />
        <empty-state v-else-if="!inventaire" :icon="clipboardOutline" texte="Inventaire introuvable." />
        <empty-state
          v-else-if="inventaire.statut === 'brouillon'"
          :icon="clipboardOutline"
          texte="Cet inventaire est en cours."
          action="Reprendre la saisie"
          @action="router.replace(`/inventaire/${id}`)"
        />
        <template v-else>
          <h1 class="app-heading">{{ dateCourte(inventaire.date) }}</h1>
          <div class="app-total">
            <span>Écart total</span>
            <strong :class="classeEcart(recap.valeurEcartTotale)">{{ ecartAr(recap.valeurEcartTotale) }}</strong>
          </div>

          <section v-for="g in groupes" :key="g.nom" class="app-stack">
            <h2 class="app-section-title">{{ g.nom }}</h2>
            <ion-list class="app-list">
              <ion-item v-for="l in g.lignes" :key="l.idProd">
                <ion-label>
                  <h2>{{ l.produit?.nom ?? 'Produit supprimé' }}</h2>
                  <p>Compté : {{ qte(l.qteComptee, l) }} · Théorique : {{ qte(l.stockTheorique, l) }}</p>
                </ion-label>
                <ion-note slot="end" class="app-ecart" :class="classeEcart(l.ecart)">
                  <span>{{ l.produit ? ecartQte(l.ecart, l.produit.unite) : '—' }}</span>
                  <span>{{ ecartAr(l.valeurEcart) }}</span>
                </ion-note>
              </ion-item>
            </ion-list>
          </section>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonItem, IonLabel, IonList, IonNote, IonPage } from '@ionic/vue';
import { alertCircleOutline, clipboardOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import { recapValide, type LigneValidee } from '@/services/inventaireService';
import { useCategoriesStore } from '@/stores/categories';
import { useInventairesStore } from '@/stores/inventaires';
import { useProduitsStore } from '@/stores/produits';
import { dateCourte } from '@/utils/dates';
import { classeEcart, ecartAr, ecartQte } from '@/utils/ecart';
import { formatQte } from '@/utils/format';

const router = useRouter();
const inventaires = useInventairesStore();
const produits = useProduitsStore();
const categories = useCategoriesStore();
const id = String(useRoute().params.id);

const inventaire = computed(() => inventaires.byId[id]);
const recap = computed(() => recapValide(inventaire.value ?? {}, produits.byId));

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

const groupes = computed(() => {
  const res = new Map<string, LigneValidee[]>();
  for (const l of recap.value.lignes) {
    const nom = (l.produit && categories.byId[l.produit.idCat]?.nom) || 'Sans catégorie';
    res.set(nom, [...(res.get(nom) ?? []), l]);
  }
  return [...res]
    .map(([nom, lignes]) => ({
      nom,
      lignes: lignes.sort((a, b) => collator.compare(a.produit?.nom ?? '', b.produit?.nom ?? '')),
    }))
    .sort((a, b) => collator.compare(a.nom, b.nom));
});

/** Sans unité connue (produit supprimé), le nombre seul. */
function qte(n: number | null, l: LigneValidee): string {
  if (n === null) return '—';
  return l.produit ? formatQte(n, l.produit.unite) : String(n);
}
</script>
