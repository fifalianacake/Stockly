import type { Unsubscribe } from 'firebase/firestore';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import type { Repo } from '@/repositories/baseRepo';

export interface CollectionOptions<T> {
  sort?: (a: T, b: T) => number;
}

/** État en direct d'une collection, utilisable dans n'importe quel setup store. */
// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types -- type inféré
export function useCollection<T extends { id: string }>(repo: Repo<T>, options: CollectionOptions<T> = {}) {
  const items = shallowRef<T[]>([]);
  const loading = ref(false);
  /** true dès le premier instantané reçu (même vide). */
  const loaded = ref(false);
  const error = ref<Error | null>(null);
  let unsub: Unsubscribe | null = null;

  const byId = computed(() => {
    const map: Record<string, T> = {};
    for (const it of items.value) map[it.id] = it;
    return map;
  });

  function start() {
    if (unsub) return; // déjà abonné
    loading.value = true;
    error.value = null;
    unsub = repo.watch(
      (list) => {
        items.value = options.sort ? [...list].sort(options.sort) : list;
        loading.value = false;
        loaded.value = true;
      },
      (e) => {
        error.value = e;
        loading.value = false;
      },
    );
  }

  function stop() {
    unsub?.();
    unsub = null;
    items.value = [];
    loading.value = false;
    loaded.value = false;
    error.value = null;
  }

  return { items, byId, loading, loaded, error, start, stop, repo };
}

// eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types -- type Pinia inféré
export function defineCollectionStore<T extends { id: string }>(
  storeId: string,
  repo: Repo<T>,
  options: CollectionOptions<T> = {},
) {
  return defineStore(storeId, () => useCollection(repo, options));
}
