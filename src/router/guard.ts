export interface EtatSession {
  isLoggedIn: boolean;
  foyerId: string | null;
}

/** Où renvoyer l'utilisateur qui demande `path` ; null s'il a le droit d'y être. */
export function redirection(path: string, { isLoggedIn, foyerId }: EtatSession): string | null {
  if (!isLoggedIn) return path === '/login' ? null : '/login';
  if (!foyerId) return path === '/foyer' ? null : '/foyer';
  return path === '/login' || path === '/foyer' ? '/tabs/stock' : null;
}
