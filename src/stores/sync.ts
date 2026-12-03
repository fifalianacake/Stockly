import { useBesoinsStore } from './besoins';
import { useBudgetStore } from './budget';
import { useCategoriesStore } from './categories';
import { useInventairesStore } from './inventaires';
import { useMouvementsStore } from './mouvements';
import { useProduitsStore } from './produits';
import { useStockLignesStore } from './stockLignes';

import { setFoyerId } from '@/repositories/baseRepo';

const allStores = () => [
  useCategoriesStore(),
  useProduitsStore(),
  useMouvementsStore(),
  useInventairesStore(),
  useStockLignesStore(),
  useBesoinsStore(),
  useBudgetStore(),
];

/** À appeler une fois après la connexion, quand le foyer de l'utilisateur est connu. */
export function startSync(foyerId: string): void {
  setFoyerId(foyerId);
  allStores().forEach((s) => s.start());
}

/** À appeler à la déconnexion : se désabonne de tout et vide les stores. */
export function stopSync(): void {
  allStores().forEach((s) => s.stop());
  setFoyerId(null);
}
