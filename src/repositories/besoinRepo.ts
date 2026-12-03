import { doc, where, writeBatch } from 'firebase/firestore';

import { col, createRepo } from './baseRepo';
import { budgetRef } from './budgetRepo';

import { db } from '@/firebase';
import type { BesoinLigne, Mouvement } from '@/models/types';
import { prevu as calculerPrevu } from '@/services/budgetService';

const base = createRepo<BesoinLigne>('besoins');

export class ListeExistanteError extends Error {
  constructor(
    public readonly semaine: string,
    public readonly nbLignes: number,
    public readonly nbAchetees: number,
  ) {
    super(
      `Une liste existe déjà pour ${semaine} (${nbLignes} ligne(s)` +
        (nbAchetees ? `, dont ${nbAchetees} déjà achetée(s)` : '') +
        '). La remplacer ?',
    );
  }
}

const MAX_ECRITURES = 500;

export const besoinRepo = {
  ...base,

  listSemaine(semaine: string): Promise<BesoinLigne[]> {
    return base.list(where('semaine', '==', semaine));
  },

 
  async enregistrer(
    semaine: string,
    lignes: BesoinLigne[],
    { ecraser = false, plafondRepris }: { ecraser?: boolean; plafondRepris?: number } = {},
  ): Promise<void> {
    const existantes = await besoinRepo.listSemaine(semaine);
    if (existantes.length && !ecraser) {
      throw new ListeExistanteError(semaine, existantes.length, existantes.filter((l) => l.achete).length);
    }
    const nouveaux = new Set(lignes.map((l) => l.id));
    const aSupprimer = existantes.filter((l) => !nouveaux.has(l.id));
    if (aSupprimer.length + lignes.length + 1 > MAX_ECRITURES) throw new Error('Liste trop longue pour un seul batch.');

    const batch = writeBatch(db);
    for (const l of aSupprimer) batch.delete(doc(col('besoins'), l.id));
    for (const { id, ...data } of lignes) batch.set(doc(col('besoins'), id), { ...data, semaine });
    // Photo du prévu dans budgets/{semaine} ; le plafond repris est figé s'il n'y en avait pas.
    const prevu = calculerPrevu(lignes);
    batch.set(
      budgetRef(semaine),
      plafondRepris === undefined ? { semaine, prevu } : { semaine, prevu, plafond: plafondRepris },
      { merge: true },
    );
    await batch.commit();
  },


  async marquerAchete(ligne: BesoinLigne, qteReelle: number, prixReel: number, date = new Date()): Promise<string> {
    const mvtRef = doc(col('mouvements'));
    const mvt: Omit<Mouvement, 'id'> = { date, idProd: ligne.idProd, entree: qteReelle, sortie: 0, prix: prixReel };
    const batch = writeBatch(db);
    batch.set(mvtRef, mvt);
    batch.update(doc(col('besoins'), ligne.id), {
      achete: true,
      qteAchetee: qteReelle,
      prixReel,
      idMouvement: mvtRef.id,
    });
    await batch.commit();
    return mvtRef.id;
  },
};
