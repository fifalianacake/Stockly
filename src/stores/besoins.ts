import { defineStore } from 'pinia';

import { useCategoriesStore } from './categories';
import { useCollection } from './collectionStore';
import { useMouvementsStore } from './mouvements';
import { useProduitsStore } from './produits';

import type { BesoinLigne, Mouvement } from '@/models/types';
import { besoinRepo } from '@/repositories/besoinRepo';
import { mouvementRepo } from '@/repositories/mouvementRepo';
import { genererBesoins } from '@/services/besoinService';
import { MouvementError, validerMouvement } from '@/services/stockService';
import { addWeeks, weekKey, weekStart } from '@/utils/dates';

const NB_SEMAINES = 4;

export const useBesoinsStore = defineStore('besoins', () => {
  const base = useCollection(besoinRepo);
  const produits = useProduitsStore();
  const categories = useCategoriesStore();
  const mouvements = useMouvementsStore();

  function lignesDe(semaine: string): BesoinLigne[] {
    return base.items.value.filter((l) => l.semaine === semaine);
  }

  /**
   * Calcule (sans enregistrer) la liste de courses de `semaine` (par défaut : la semaine prochaine).
   * Charge les sorties des 4 semaines complètes avant la semaine en cours, plus une trace antérieure
   * pour les produits récents dans la fenêtre (pour savoir s'ils ont vraiment moins de 4 semaines).
   */
  async function preparer(semaine = weekKey(addWeeks(new Date(), 1))): Promise<BesoinLigne[]> {
    if (!mouvements.stockPret) throw new MouvementError('Stock en cours de chargement, réessayez dans un instant.');
    const finFenetre = addWeeks(weekStart(semaine), -1); // début de la semaine en cours
    const debutFenetre = addWeeks(finFenetre, -NB_SEMAINES);

    const fenetre: Pick<Mouvement, 'idProd' | 'date' | 'sortie'>[] = await mouvementRepo.listBetween(
      debutFenetre,
      new Date(finFenetre.getTime() - 1),
    );

    // Produits sans consoHebdo dont l'historique semble commencer dans la fenêtre : vérifier s'il y a plus ancien.
    const premier = new Map<string, Date>();
    for (const m of fenetre) {
      const d = premier.get(m.idProd);
      if (!d || m.date < d) premier.set(m.idProd, m.date);
    }
    const aVerifier = produits.actifs.filter(
      (p) => p.consoHebdo === null && (premier.get(p.id) ?? finFenetre) > debutFenetre,
    );
    const traces = await Promise.all(aVerifier.map((p) => mouvementRepo.dernierAvant(p.id, debutFenetre)));

    return genererBesoins(
      produits.actifs,
      mouvements.stockParProduit,
      [...fenetre, ...traces.filter((t) => t !== null)],
      semaine,
      categories.items,
    );
  }

  /** Remplace la liste de la semaine. Lève ListeExistanteError si une liste existe et ecraser ≠ true. */
  function enregistrer(semaine: string, lignes: BesoinLigne[], options: { ecraser?: boolean } = {}) {
    return besoinRepo.enregistrer(semaine, lignes, options);
  }

  /**
   * Coche une ligne comme achetée et crée l'entrée de stock correspondante (un seul batch).
   * Mêmes validations qu'un mouvement saisi à la main. proposerMajPu → « mettre à jour le PU ? ».
   */
  async function marquerAchete(
    ligne: BesoinLigne,
    qteReelle: number,
    prixReel: number,
  ): Promise<{ idMouvement: string; proposerMajPu: boolean }> {
    if (ligne.achete) throw new MouvementError('Cette ligne est déjà marquée comme achetée.');
    const date = new Date();
    const { proposerMajPu } = validerMouvement(
      { date, idProd: ligne.idProd, entree: qteReelle, sortie: 0, prix: prixReel },
      {
        produit: produits.byId[ligne.idProd],
        stockActuel: mouvements.stockActuel(ligne.idProd),
        dernierInventaire: mouvements.derniersInventaires.get(ligne.idProd),
      },
    );
    const idMouvement = await besoinRepo.marquerAchete(ligne, qteReelle, prixReel, date);
    return { idMouvement, proposerMajPu };
  }

  return { ...base, lignesDe, preparer, enregistrer, marquerAchete };
});
