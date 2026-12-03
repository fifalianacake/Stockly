import { orderBy, where, type Unsubscribe } from 'firebase/firestore';

import { createRepo } from './baseRepo';

import type { Mouvement } from '@/models/types';

const base = createRepo<Mouvement>('mouvements');

export const mouvementRepo = {
  ...base,

  listByProduit(idProd: string): Promise<Mouvement[]> {
    return base.list(where('idProd', '==', idProd), orderBy('date', 'desc'));
  },

  /** Historique complet d'un produit, en direct (index idProd ASC, date DESC). */
  watchByProduit(idProd: string, cb: (items: Mouvement[]) => void, onError?: (e: Error) => void): Unsubscribe {
    return base.watch(cb, onError, where('idProd', '==', idProd), orderBy('date', 'desc'));
  },

  listBetween(from: Date, to: Date): Promise<Mouvement[]> {
    return base.list(where('date', '>=', from), where('date', '<=', to), orderBy('date'));
  },

  watchSince(since: Date | null, cb: (items: Mouvement[]) => void, onError?: (e: Error) => void): Unsubscribe {
    return since
      ? base.watch(cb, onError, where('date', '>=', since), orderBy('date'))
      : base.watch(cb, onError, orderBy('date'));
  },
};
