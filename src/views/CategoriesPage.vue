<template>
  <ion-page>
    <app-header titre="Catégories" retour="/tabs/produits">
      <ion-button class="app-icon-button" aria-label="Ajouter une catégorie" @click="saisirNom()">
        <ion-icon slot="icon-only" :icon="addOutline" aria-hidden="true" />
      </ion-button>
    </app-header>
    <ion-content>
      <main class="app-page app-page--sous-entete">
        <p v-if="categories.error" class="app-alert" role="alert">
          <ion-icon :icon="alertCircleOutline" aria-hidden="true" />
          <span>Impossible de charger les catégories.</span>
        </p>
        <liste-squelette v-else-if="!categories.loaded" />
        <empty-state
          v-else-if="!categories.items.length"
          :icon="folderOpenOutline"
          texte="Aucune catégorie pour le moment."
          action="Ajouter une catégorie"
          @action="saisirNom()"
        />
        <ion-list v-else class="app-list">
          <ion-item-sliding v-for="c in categories.items" :key="c.id">
            <ion-item button :detail="false" @click="saisirNom(c)">
              <ion-label>{{ c.nom }}</ion-label>
              <ion-badge slot="end" :aria-label="`${nbProduits[c.id] ?? 0} produit(s)`">
                {{ nbProduits[c.id] ?? 0 }}
              </ion-badge>
            </ion-item>
            <ion-item-options side="end">
              <ion-item-option color="danger" @click="supprimer(c, $event)">Supprimer</ion-item-option>
            </ion-item-options>
          </ion-item-sliding>
        </ion-list>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonBadge,
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
} from '@ionic/vue';
import { addOutline, alertCircleOutline, folderOpenOutline } from 'ionicons/icons';
import { computed } from 'vue';

import AppHeader from '@/components/AppHeader.vue';
import EmptyState from '@/components/EmptyState.vue';
import ListeSquelette from '@/components/ListeSquelette.vue';
import { useConfirm } from '@/composables/useConfirm';
import { messageCategorie, useSaisieCategorie } from '@/composables/useSaisieCategorie';
import { useToast } from '@/composables/useToast';
import type { Categorie, Id } from '@/models/types';
import { supprimerCategorie } from '@/services/categorieService';
import { useCategoriesStore } from '@/stores/categories';
import { useProduitsStore } from '@/stores/produits';

const categories = useCategoriesStore();
const produits = useProduitsStore();
const { confirmer } = useConfirm();
const toast = useToast();
const { saisirNom } = useSaisieCategorie();

/** Nombre de produits actifs par catégorie. */
const nbProduits = computed(() => {
  const n: Record<Id, number> = {};
  for (const p of produits.actifs) n[p.idCat] = (n[p.idCat] ?? 0) + 1;
  return n;
});

async function supprimer(categorie: Categorie, e: Event) {
  await (e.target as HTMLElement).closest('ion-item-sliding')?.close();
  if (!(await confirmer(`Supprimer « ${categorie.nom} » ?`))) return;
  await supprimerCategorie(categorie).catch((err) => toast.erreur(messageCategorie(err)));
}
</script>
