import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  Timestamp,
  updateDoc,
  type CollectionReference,
  type DocumentData,
  type DocumentSnapshot,
  type QueryConstraint,
  type Unsubscribe,
} from 'firebase/firestore';

import { db } from '@/firebase';

let currentFoyerId: string | null = null;

/** À appeler après la connexion (et avec null à la déconnexion). */
export function setFoyerId(id: string | null): void {
  currentFoyerId = id;
}

export function getFoyerId(): string {
  if (!currentFoyerId) throw new Error('Aucun foyer sélectionné : utilisateur non connecté ?');
  return currentFoyerId;
}

/** foyers/{foyerId}/{name} */
export function col(name: string): CollectionReference<DocumentData> {
  return collection(db, 'foyers', getFoyerId(), name);
}

/** Convertit les Timestamp Firestore (1er niveau) en Date JS. */
function fromFirestore<T>(snap: DocumentSnapshot<DocumentData>): T & { id: string } {
  const data = snap.data() ?? {};
  const out: Record<string, unknown> = { id: snap.id };
  for (const [k, v] of Object.entries(data)) {
    out[k] = v instanceof Timestamp ? v.toDate() : v;
  }
  return out as T & { id: string };
}

/** Retire l'id et les undefined (refusés par Firestore). */
function toFirestore(data: object): DocumentData {
  const out: DocumentData = {};
  for (const [k, v] of Object.entries(data)) {
    if (k !== 'id' && v !== undefined) out[k] = v;
  }
  return out;
}

export interface Repo<T extends { id: string }> {
  list(...constraints: QueryConstraint[]): Promise<T[]>;
  /** true si au moins un document correspond (requête limit 1). */
  exists(...constraints: QueryConstraint[]): Promise<boolean>;
  get(id: string): Promise<T | null>;
  add(data: Omit<T, 'id'>): Promise<string>;
  set(id: string, data: Omit<T, 'id'>): Promise<void>;
  update(id: string, data: Partial<Omit<T, 'id'>>): Promise<void>;
  remove(id: string): Promise<void>;
  watch(cb: (items: T[]) => void, onError?: (e: Error) => void, ...constraints: QueryConstraint[]): Unsubscribe;
}

export function createRepo<T extends { id: string }>(name: string): Repo<T> {
  return {
    async list(...constraints) {
      const snap = await getDocs(query(col(name), ...constraints));
      return snap.docs.map((d) => fromFirestore<T>(d));
    },

    async exists(...constraints) {
      const snap = await getDocs(query(col(name), ...constraints, limit(1)));
      return !snap.empty;
    },

    async get(id) {
      const snap = await getDoc(doc(col(name), id));
      return snap.exists() ? fromFirestore<T>(snap) : null;
    },

    async add(data) {
      const ref = await addDoc(col(name), toFirestore(data));
      return ref.id;
    },

    async set(id, data) {
      await setDoc(doc(col(name), id), toFirestore(data));
    },

    async update(id, data) {
      await updateDoc(doc(col(name), id), toFirestore(data));
    },

    async remove(id) {
      await deleteDoc(doc(col(name), id));
    },

    /** Écoute en direct (sync entre les téléphones du foyer). Retourne la fonction de désabonnement. */
    watch(cb, onError, ...constraints) {
      return onSnapshot(
        query(col(name), ...constraints),
        (snap) => cb(snap.docs.map((d) => fromFirestore<T>(d))),
        (err) => onError?.(err),
      );
    },
  };
}
