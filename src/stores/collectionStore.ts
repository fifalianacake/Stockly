import type { Unsubscribe } from 'firebase/firestore';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';

import type { Repo } from '@/repositories/baseRepo';


export function defineCollectionStore<T extends { id: string }>(
  storeId: string,
  repo: Repo<T>,
  options: { sort?: (a: T, b: T) => number } = {},
) {
  return defineStore(storeId, () => {
    const items = shallowRef<T[]>([]);
    const loading = ref(false);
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
      error.value = null;
    }

    return { items, byId, loading, error, start, stop, repo };
  });
}
