const DAY_MS = 24 * 60 * 60 * 1000;

/** Lundi 00:00:00.000 (heure locale) de la semaine de d. */
export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const offset = (r.getDay() + 6) % 7; // lundi = 0 … dimanche = 6
  r.setDate(r.getDate() - offset);
  return r;
}

/** Dimanche 23:59:59.999 (heure locale) de la semaine de d. */
export function endOfWeek(d: Date): Date {
  const r = startOfWeek(d);
  r.setDate(r.getDate() + 6);
  r.setHours(23, 59, 59, 999);
  return r;
}

/** Ajoute n semaines (n peut être négatif), en conservant l'heure locale. */
export function addWeeks(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n * 7);
  return r;
}

/** Clé de semaine ISO : '2026-W49'. L'année est celle du jeudi de la semaine. */
export function weekKey(d: Date): string {
  // Travail en UTC sur la date calendaire locale : pas d'effet heure d'été.
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (t.getUTCDay() + 6) % 7; // lundi = 0
  t.setUTCDate(t.getUTCDate() - dayNum + 3); // jeudi de la semaine
  const isoYear = t.getUTCFullYear();
  const firstThursday = new Date(Date.UTC(isoYear, 0, 4)); // le 4 janvier est toujours en semaine 1
  firstThursday.setUTCDate(firstThursday.getUTCDate() - ((firstThursday.getUTCDay() + 6) % 7) + 3);
  const week = 1 + Math.round((t.getTime() - firstThursday.getTime()) / (7 * DAY_MS));
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

/** Inverse de weekKey : '2026-W49' → lundi 30/11/2026 00:00 (heure locale). */
export function weekStart(key: string): Date {
  const m = /^(\d{4})-W(\d{2})$/.exec(key);
  if (!m) throw new Error(`Clé de semaine invalide : ${key}`);
  const annee = Number(m[1]);
  const semaine = Number(m[2]);
  const lundiS1 = startOfWeek(new Date(annee, 0, 4)); // le 4 janvier est toujours en semaine 1
  return addWeeks(lundiS1, semaine - 1);
}

/** Heure locale sans fuseau, format attendu par ion-datetime : '2026-12-03T14:05:00'. */
export function isoLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** '3 déc. 2026' */
export const dateCourte = (d: Date): string =>
  d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
