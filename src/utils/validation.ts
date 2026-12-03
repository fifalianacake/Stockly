/**
 * Convention de validation : chaque formulaire a une fonction `validate()`
 * qui renvoie les erreurs par champ ; un objet vide signifie que tout est bon.
 */
export type Erreurs<Champ extends string> = Partial<Record<Champ, string>>;

export const estValide = (erreurs: object): boolean => Object.keys(erreurs).length === 0;
