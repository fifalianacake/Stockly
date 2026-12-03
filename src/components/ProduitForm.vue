<template>
  <ion-header>
    <ion-toolbar>
      <ion-title>{{ produit ? 'Modifier le produit' : 'Nouveau produit' }}</ion-title>
      <ion-buttons slot="end">
        <ion-button @click="emit('fermer')">Annuler</ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
  <ion-content>
    <form class="app-page app-page--sous-entete" novalidate @submit.prevent="enregistrer">
      <div class="app-stack">
        <ion-input v-model="nom" class="app-field" label="Nom" label-placement="stacked" />
        <p v-if="erreurs.nom" class="app-field-error" role="alert">{{ erreurs.nom }}</p>

        <ion-select
          v-model="idCat"
          class="app-field"
          label="Catégorie"
          label-placement="stacked"
          placeholder="Choisir"
          interface="popover"
        >
          <ion-select-option v-for="c in categories.items" :key="c.id" :value="c.id">{{ c.nom }}</ion-select-option>
        </ion-select>
        <p v-if="erreurs.idCat" class="app-field-error" role="alert">{{ erreurs.idCat }}</p>
        <ion-button fill="clear" @click="nouvelleCategorie">+ Nouvelle catégorie</ion-button>

        <ion-input
          v-model="pu"
          class="app-field"
          label="Prix unitaire (Ar)"
          label-placement="stacked"
          inputmode="decimal"
        />
        <p v-if="erreurs.pu" class="app-field-error" role="alert">{{ erreurs.pu }}</p>

        <ion-select v-model="unite" class="app-field" label="Unité" label-placement="stacked" interface="popover">
          <ion-select-option v-for="u in UNITES" :key="u" :value="u">{{ u }}</ion-select-option>
        </ion-select>
        <p v-if="erreurs.unite" class="app-field-error" role="alert">{{ erreurs.unite }}</p>

        <p class="app-label" aria-hidden="true">Seuil minimum</p>
        <qty-input v-model="seuilMin" label="Seuil minimum" />
        <p v-if="erreurs.seuilMin" class="app-field-error" role="alert">{{ erreurs.seuilMin }}</p>
        <p class="app-help">Quantité minimale à toujours garder.</p>
      </div>

      <ion-button type="submit" expand="block">Enregistrer</ion-button>
    </form>
  </ion-content>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { ref, watch } from 'vue';

import QtyInput from '@/components/QtyInput.vue';
import { useSaisieCategorie } from '@/composables/useSaisieCategorie';
import { useToast } from '@/composables/useToast';
import type { Produit } from '@/models/types';
import { produitRepo } from '@/repositories/produitRepo';
import { cleNom } from '@/services/categorieService';
import { UNITES, validerProduit, type ErreursProduit } from '@/services/produitService';
import { useCategoriesStore } from '@/stores/categories';
import { useProduitsStore } from '@/stores/produits';
import { ecrireNombre, lireNombre } from '@/utils/nombre';
import { estValide } from '@/utils/validation';

/** Absent = création. Les champs sont lus à l'ouverture de la modal. */
const props = defineProps<{ produit?: Produit }>();
const emit = defineEmits<{ fermer: [] }>();

const categories = useCategoriesStore();
const produits = useProduitsStore();
const toast = useToast();
const { saisirNom } = useSaisieCategorie();

const nom = ref(props.produit?.nom ?? '');
const idCat = ref(props.produit?.idCat ?? '');
const pu = ref(ecrireNombre(props.produit?.pu ?? null));
const unite = ref<Produit['unite']>(props.produit?.unite ?? 'pièce');
const seuilMin = ref<number | null>(props.produit?.seuilMin ?? 0);
const erreurs = ref<ErreursProduit>({});

// L'erreur de catégorie disparaît dès qu'on en choisit une (aussi via « + Nouvelle catégorie »).
watch(idCat, () => delete erreurs.value.idCat);

const saisie = () => ({
  nom: nom.value.trim().replace(/\s+/g, ' '),
  idCat: idCat.value,
  pu: lireNombre(String(pu.value)),
  unite: unite.value,
  seuilMin: seuilMin.value,
});

function validate() {
  return validerProduit(saisie(), produits.items, categories.items, props.produit?.id);
}

// La catégorie créée depuis ce formulaire est sélectionnée dès qu'elle arrive dans le store.
const categorieAttendue = ref<string | null>(null);

function nouvelleCategorie() {
  saisirNom(undefined, (n) => (categorieAttendue.value = n));
}

watch([categorieAttendue, () => categories.items], ([attendue, liste]) => {
  if (!attendue) return;
  const trouvee = liste.find((c) => cleNom(c.nom) === cleNom(attendue));
  if (!trouvee) return;
  idCat.value = trouvee.id;
  categorieAttendue.value = null;
});

function enregistrer() {
  erreurs.value = validate();
  if (!estValide(erreurs.value)) return;

  const champs = saisie() as Pick<Produit, 'nom' | 'idCat' | 'pu' | 'unite' | 'seuilMin'>;
  // Pas d'await : hors ligne, l'écriture n'est confirmée qu'au retour du réseau.
  const ecriture = props.produit
    ? produitRepo.update(props.produit.id, champs)
    : produitRepo.add({ ...champs, consoHebdo: null, actif: true });
  ecriture.catch(() => toast.erreur('Le produit n’a pas pu être enregistré.'));
  emit('fermer');
}
</script>
