import { readonly, ref, type Ref } from 'vue';

/** `await run(() => …)` : `loading` vaut true pendant l'action, même si elle échoue. */
export function useLoading(): { loading: Readonly<Ref<boolean>>; run: <T>(action: () => Promise<T>) => Promise<T> } {
  const loading = ref(false);

  async function run<T>(action: () => Promise<T>): Promise<T> {
    loading.value = true;
    try {
      return await action();
    } finally {
      loading.value = false;
    }
  }

  return { loading: readonly(loading), run };
}
