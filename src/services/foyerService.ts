import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  runTransaction,
  serverTimestamp,
  type DocumentReference,
} from 'firebase/firestore';

import { db } from '@/firebase';
import type { UserDoc } from '@/models/types';
import { codeValide, genererCode, normaliserCode } from '@/utils/code';

/*
 * Modèle :
 *   foyers/{foyerId}  { nom, code, membres: [uid], createdAt }
 *   codes/{code}      { foyerId }   ← index pour retrouver un foyer par son code
 *                                     sans donner aux non-membres le droit de lire /foyers
 *   users/{uid}       { foyerId, codeUtilise? }
 */

export const userRef = (uid: string): DocumentReference => doc(db, 'users', uid);
export const foyerRef = (foyerId: string): DocumentReference => doc(db, 'foyers', foyerId);
const codeRef = (code: string) => doc(db, 'codes', code);

export class FoyerError extends Error {}

/** Crée un foyer dont uid est l'unique membre, et y rattache l'utilisateur. Retourne le foyerId. */
export async function creerFoyer(uid: string, nom: string): Promise<string> {
  const foyerId = doc(collection(db, 'foyers')).id;

  for (let essai = 0; essai < 5; essai++) {
    const code = genererCode();
    const ok = await runTransaction(db, async (tx) => {
      if ((await tx.get(codeRef(code))).exists()) return false; // collision : on retente
      tx.set(foyerRef(foyerId), {
        nom: nom.trim() || 'Mon foyer',
        code,
        membres: [uid],
        createdAt: serverTimestamp(),
      });
      tx.set(codeRef(code), { foyerId });
      tx.set(userRef(uid), { foyerId } satisfies UserDoc);
      return true;
    });
    if (ok) return foyerId;
  }
  throw new FoyerError("Impossible de générer un code d'invitation, réessayez.");
}

/**
 * Rejoint le foyer correspondant au code. Si l'utilisateur était déjà dans un autre foyer,
 * il en est retiré. Retourne le foyerId rejoint.
 */
export async function rejoindreFoyer(uid: string, saisie: string): Promise<string> {
  const code = normaliserCode(saisie);
  if (!codeValide(code)) throw new FoyerError("Code d'invitation invalide (6 caractères).");

  return runTransaction(db, async (tx) => {
    const codeSnap = await tx.get(codeRef(code));
    if (!codeSnap.exists()) throw new FoyerError('Aucun foyer ne correspond à ce code.');
    const foyerId = codeSnap.data().foyerId as string;

    const userSnap = await tx.get(userRef(uid));
    const ancien = userSnap.exists() ? (userSnap.data() as UserDoc).foyerId : null;
    if (ancien === foyerId) return foyerId; // déjà membre

    if (ancien) tx.update(foyerRef(ancien), { membres: arrayRemove(uid) });
    tx.update(foyerRef(foyerId), { membres: arrayUnion(uid) });
    // codeUtilise permet aux règles de vérifier que l'utilisateur connaît bien le code.
    tx.set(userRef(uid), { foyerId, codeUtilise: code } satisfies UserDoc);
    return foyerId;
  });
}
