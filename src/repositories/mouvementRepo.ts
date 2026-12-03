import { orderBy, where, type Unsubscribe } from 'firebase/firestore';

import { createRepo } from './baseRepo';

import type { Mouvement } from '@/models/types';

const base = createRepo<Mouvement>('mouvements');

export const mouvementRepo = {
  ...base,

  /** Historique d'un produit, du plus récent au plus ancien (index composite idProd ASC, date DESC). */
  listByProduit(idProd: string): Promise<Mouvement[]> {
    return base.list(where('idProd', '==', idProd), orderBy('date', 'desc'));
  },

  /** Mouvements entre deux dates incluses, triés par date. */
  listBetween(from: Date, to: Date): Promise<Mouvement[]> {
    return base.list(where('date', '>=', from), where('date', '<=', to), orderBy('date'));
  },

  /** Écoute en direct les mouvements depuis `since` (inclus) ; null = tout l'historique. */
  watchSince(since: Date | null, cb: (items: Mouvement[]) => void, onError?: (e: Error) => void): Unsubscribe {
    return since
      ? base.watch(cb, onError, where('date', '>=', since), orderBy('date'))
      : base.watch(cb, onError, orderBy('date'));
  },
};
