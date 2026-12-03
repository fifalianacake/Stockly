import { deleteField, doc, limit, updateDoc, where } from 'firebase/firestore';

import { col, createRepo } from './baseRepo';

import type { Inventaire, StockLigne } from '@/models/types';

const base = createRepo<Inventaire>('inventaires');

export const stockLigneRepo = createRepo<StockLigne>('stocks');

export const inventaireRepo = {
  ...base,

  async creerBrouillon(): Promise<string> {
    const [existant] = await base.list(where('statut', '==', 'brouillon'), limit(1));
    if (existant) return existant.id;
    return base.add({ date: new Date(), statut: 'brouillon', lignes: {} });
  },

  saisirComptage(idInventaire: string, idProd: string, qte: number | null): Promise<void> {
    return updateDoc(doc(col('inventaires'), idInventaire), {
      [`lignes.${idProd}`]: qte === null ? deleteField() : qte,
    });
  },
};
