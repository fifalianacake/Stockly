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
        <div class="app-photo">
          <img v-if="apercu" :src="apercu" alt="Image du produit" class="app-photo__apercu" />
          <ion-button fill="clear" :disabled="conversion" @click="champFichier?.click()">
            <ion-spinner v-if="conversion" name="crescent" aria-label="Chargement" />
            <span v-else>{{ apercu ? 'Changer l’image' : 'Ajouter une image' }}</span>
          </ion-button>
          <ion-button v-if="apercu && !conversion" fill="clear" @click="image = null">Retirer</ion-button>
          <input ref="champFichier" type="file" accept="image/*" hidden @change="choisirImage" />
        </div>
        <p v-if="erreurImage" class="app-field-error" role="alert">{{ erreurImage }}</p>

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

      <ion-button type="submit" expand="block" :disabled="conversion">Enregistrer</ion-button>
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
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { computed, ref, watch } from 'vue';

import QtyInput from '@/components/QtyInput.vue';
import { useSaisieCategorie } from '@/composables/useSaisieCategorie';
import { useToast } from '@/composables/useToast';
import type { Produit } from '@/models/types';
import { cleNom } from '@/services/categorieService';
import {
  enregistrerProduit,
  UNITES,
  validerProduit,
  type ChampsProduit,
  type ErreursProduit,
} from '@/services/produitService';
import { useCategoriesStore } from '@/stores/categories';
import { useImagesStore } from '@/stores/images';
import { useProduitsStore } from '@/stores/produits';
import { imageEnBase64, ImageError } from '@/utils/image';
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

const images = useImagesStore();
/** undefined = inchangée, null = retirée, texte = nouvelle image. */
const image = ref<string | null | undefined>(undefined);
const apercu = computed(() => (image.value === undefined ? images.byId[props.produit?.id ?? '']?.data : image.value));
const champFichier = ref<HTMLInputElement>();
const conversion = ref(false);
const erreurImage = ref('');

async function choisirImage(e: Event) {
  const champ = e.target as HTMLInputElement;
  const fichier = champ.files?.[0];
  champ.value = ''; // permet de rechoisir le même fichier
  if (!fichier) return;
  erreurImage.value = '';
  conversion.value = true;
  try {
    image.value = await imageEnBase64(fichier);
  } catch (err) {
    erreurImage.value = err instanceof ImageError ? err.message : 'Impossible de traiter l’image.';
  } finally {
    conversion.value = false;
  }
}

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
  if (conversion.value) return;
  erreurs.value = validate();
  if (!estValide(erreurs.value)) return;

  // Pas d'await : hors ligne, l'écriture n'est confirmée qu'au retour du réseau.
  enregistrerProduit(saisie() as ChampsProduit, image.value, props.produit?.id).catch(() =>
    toast.erreur('Le produit n’a pas pu être enregistré.'),
  );
  emit('fermer');
}
</script>
