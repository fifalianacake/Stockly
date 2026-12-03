import { alertController } from '@ionic/vue';

import { useToast } from './useToast';

import type { Categorie } from '@/models/types';
import { ajouterCategorie, CategorieError, renommerCategorie, validerNom } from '@/services/categorieService';
import { useCategoriesStore } from '@/stores/categories';

export const messageCategorie = (e: unknown): string =>
  e instanceof CategorieError ? e.message : 'L’opération a échoué.';

/**
 * Alerte à un champ : sans catégorie, ajout ; avec, renommage.
 * `onValide` reçoit le nom retenu, avant la confirmation du serveur.
 */
export function useSaisieCategorie(): {
  saisirNom: (categorie?: Categorie, onValide?: (nom: string) => void) => Promise<void>;
} {
  const categories = useCategoriesStore();
  const toast = useToast();

  async function saisirNom(categorie?: Categorie, onValide?: (nom: string) => void) {
    const alerte = await alertController.create({
      header: categorie ? 'Renommer la catégorie' : 'Nouvelle catégorie',
      inputs: [{ name: 'nom', type: 'text', value: categorie?.nom ?? '', placeholder: 'Nom' }],
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        {
          text: 'Enregistrer',
          // false = l'alerte reste ouverte avec le message d'erreur.
          handler: ({ nom }: { nom: string }) => {
            let propre: string;
            try {
              propre = validerNom(nom, categories.items, categorie?.id);
            } catch (e) {
              alerte.message = messageCategorie(e);
              return false;
            }
            // Pas d'await : hors ligne, l'écriture n'est confirmée qu'au retour du réseau.
            const ecriture = categorie
              ? renommerCategorie(categorie.id, nom, categories.items)
              : ajouterCategorie(nom, categories.items);
            ecriture.catch((e) => toast.erreur(messageCategorie(e)));
            onValide?.(propre);
            return true;
          },
        },
      ],
    });
    await alerte.present();
    alerte.querySelector('input')?.focus();
  }

  return { saisirNom };
}
