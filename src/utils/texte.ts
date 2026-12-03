/** Pour chercher sans tenir compte de la casse ni des accents : « epi » trouve « Épices ». */
export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
