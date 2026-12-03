import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { onSnapshot, Timestamp, type Unsubscribe } from 'firebase/firestore';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef, watch } from 'vue';

import { startSync, stopSync } from './sync';

import { auth } from '@/firebase';
import type { Foyer, UserDoc } from '@/models/types';
import { creerFoyer, FoyerError, foyerRef, rejoindreFoyer, userRef } from '@/services/foyerService';

/** À l'inscription : soit on crée un foyer (nomFoyer), soit on en rejoint un (code). */
export type OptionsInscription = { nomFoyer: string } | { code: string };

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Cette adresse e-mail est déjà utilisée.',
  'auth/invalid-email': 'Adresse e-mail invalide.',
  'auth/weak-password': 'Mot de passe trop faible (6 caractères minimum).',
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
  'auth/user-not-found': 'E-mail ou mot de passe incorrect.',
  'auth/wrong-password': 'E-mail ou mot de passe incorrect.',
  'auth/missing-password': 'Saisissez votre mot de passe.',
  'auth/user-disabled': 'Ce compte a été désactivé.',
  'auth/operation-not-allowed': 'La connexion par e-mail n’est pas activée.',
  'auth/too-many-requests': 'Trop de tentatives, réessayez dans quelques minutes.',
  'auth/network-request-failed': 'Pas de connexion internet.',
  'permission-denied': 'Accès refusé.',
  unavailable: 'Pas de connexion internet.',
};

function messageErreur(e: unknown): string {
  if (e instanceof FoyerError) return e.message;
  if (e instanceof FirebaseError) return MESSAGES[e.code] ?? `Erreur (${e.code})`;
  return 'Une erreur inattendue est survenue.';
}

export const useAuthStore = defineStore('auth', () => {
  const currentUser = shallowRef<User | null>(null);
  const foyerId = ref<string | null>(null);
  const foyer = ref<Foyer | null>(null);
  /** false tant que la session et le foyer de l'utilisateur ne sont pas connus (pour la garde du routeur). */
  const ready = ref(false);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const isLoggedIn = computed(() => currentUser.value !== null);

  let unsubUser: Unsubscribe | null = null;
  let unsubFoyer: Unsubscribe | null = null;
  let unsubAuth: Unsubscribe | null = null;

  /** Bascule la synchro des données quand le foyer de l'utilisateur change. */
  function appliquerFoyer(id: string | null) {
    if (id === foyerId.value) return;
    unsubFoyer?.();
    unsubFoyer = null;
    stopSync();
    foyer.value = null;
    foyerId.value = id;
    if (!id) return;

    startSync(id);
    unsubFoyer = onSnapshot(foyerRef(id), (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      foyer.value = {
        id: snap.id,
        nom: d.nom,
        code: d.code,
        membres: d.membres ?? [],
        createdAt: d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date(),
      };
    });
  }

  function arreterEcoutes() {
    unsubUser?.();
    unsubUser = null;
    appliquerFoyer(null);
  }

  /** À appeler une seule fois au démarrage de l'app. */
  function init() {
    if (unsubAuth) return;
    unsubAuth = onAuthStateChanged(auth, (user) => {
      arreterEcoutes();
      currentUser.value = user;
      if (!user) {
        ready.value = true;
        return;
      }
      ready.value = false; // foyer pas encore connu
      // users/{uid} en direct : la synchro démarre dès que le document est écrit
      // (inscription) et redémarre si l'utilisateur rejoint un autre foyer.
      unsubUser = onSnapshot(
        userRef(user.uid),
        (snap) => {
          appliquerFoyer(snap.exists() ? (snap.data() as UserDoc).foyerId : null);
          ready.value = true;
        },
        (e) => {
          error.value = messageErreur(e);
          ready.value = true;
        },
      );
    });
  }

  /** Attend que la session et le foyer soient connus. */
  function waitReady(): Promise<void> {
    if (ready.value) return Promise.resolve();
    return new Promise((resolve) => {
      const stop = watch(ready, (ok) => {
        if (!ok) return;
        stop();
        resolve();
      });
    });
  }

  /** Après une création / adhésion : n'attend pas l'instantané de users/{uid} pour connaître le foyer. */
  function foyerChoisi(id: string): string {
    appliquerFoyer(id);
    ready.value = true;
    return id;
  }

  async function run<T>(fn: () => Promise<T>): Promise<T> {
    loading.value = true;
    error.value = null;
    try {
      return await fn();
    } catch (e) {
      error.value = messageErreur(e);
      throw e;
    } finally {
      loading.value = false;
    }
  }

  function register(email: string, password: string, options: OptionsInscription) {
    return run(async () => {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      try {
        foyerChoisi(
          'code' in options
            ? await rejoindreFoyer(user.uid, options.code)
            : await creerFoyer(user.uid, options.nomFoyer),
        );
      } catch (e) {
        // Compte créé mais sans foyer : on le supprime pour pouvoir réessayer avec le même e-mail.
        await user.delete().catch(() => undefined);
        throw e;
      }
    });
  }

  function login(email: string, password: string) {
    return run(async () => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    });
  }

  function logout() {
    return run(async () => {
      arreterEcoutes();
      await signOut(auth);
    });
  }

  /** Rejoint un foyer avec son code d'invitation (quitte le foyer actuel). */
  function joinFoyer(code: string) {
    return run(async () => {
      if (!currentUser.value) throw new FoyerError('Connectez-vous d’abord.');
      return foyerChoisi(await rejoindreFoyer(currentUser.value.uid, code));
    });
  }

  /** Pour un utilisateur connecté sans foyer (cas rare : document users supprimé). */
  function createFoyer(nom: string) {
    return run(async () => {
      if (!currentUser.value) throw new FoyerError('Connectez-vous d’abord.');
      return foyerChoisi(await creerFoyer(currentUser.value.uid, nom));
    });
  }

  return {
    currentUser,
    foyerId,
    foyer,
    ready,
    loading,
    error,
    isLoggedIn,
    init,
    waitReady,
    register,
    login,
    logout,
    joinFoyer,
    createFoyer,
  };
});
