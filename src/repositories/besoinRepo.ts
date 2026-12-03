import { doc, where, writeBatch } from 'firebase/firestore';

import { col, createRepo } from './baseRepo';

import { db } from '@/firebase';
import type { BesoinLigne, Mouvement } from '@/models/types';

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

/** Limite Firestore : 500 écritures par batch. */
const MAX_ECRITURES = 500;

export const besoinRepo = {
  ...base,

  listSemaine(semaine: string): Promise<BesoinLigne[]> {
    return base.list(where('semaine', '==', semaine));
  },

  /**
   * Remplace toutes les lignes de la semaine en un seul batch.
   * Si une liste existe et que `ecraser` n'est pas true → ListeExistanteError :
   * l'interface demande confirmation puis rappelle avec { ecraser: true }.
   */
  async enregistrer(semaine: string, lignes: BesoinLigne[], { ecraser = false } = {}): Promise<void> {
    const existantes = await besoinRepo.listSemaine(semaine);
    if (existantes.length && !ecraser) {
      throw new ListeExistanteError(semaine, existantes.length, existantes.filter((l) => l.achete).length);
    }
    const nouveaux = new Set(lignes.map((l) => l.id));
    const aSupprimer = existantes.filter((l) => !nouveaux.has(l.id));
    if (aSupprimer.length + lignes.length > MAX_ECRITURES) throw new Error('Liste trop longue pour un seul batch.');

    const batch = writeBatch(db);
    for (const l of aSupprimer) batch.delete(doc(col('besoins'), l.id));
    for (const { id, ...data } of lignes) batch.set(doc(col('besoins'), id), { ...data, semaine });
    await batch.commit();
  },

  /**
   * En un seul batch : la ligne passe à achete=true et le mouvement d'entrée correspondant est créé.
   * Retourne l'id du mouvement.
   */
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
