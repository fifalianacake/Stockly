import { deleteField, doc, limit, setDoc, updateDoc, where } from 'firebase/firestore';

import { col, createRepo } from './baseRepo';

import type { Inventaire, StockLigne } from '@/models/types';

const base = createRepo<Inventaire>('inventaires');

export const stockLigneRepo = createRepo<StockLigne>('stocks');

export const inventaireRepo = {
  ...base,

  /** N'attend pas le serveur : la création fonctionne hors ligne. */
  async creerBrouillon(onError: (e: Error) => void = () => undefined): Promise<string> {
    const [existant] = await base.list(where('statut', '==', 'brouillon'), limit(1));
    if (existant) return existant.id;
    const ref = doc(col('inventaires'));
    setDoc(ref, { date: new Date(), statut: 'brouillon', lignes: {} }).catch(onError);
    return ref.id;
  },

  saisirComptage(idInventaire: string, idProd: string, qte: number | null): Promise<void> {
    return updateDoc(doc(col('inventaires'), idInventaire), {
      [`lignes.${idProd}`]: qte === null ? deleteField() : qte,
    });
  },
};
