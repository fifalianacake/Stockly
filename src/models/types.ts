export type Id = string;
export interface Categorie {
  id: Id;
  nom: string;
  createdAt: Date;
}
export interface Produit {
  id: Id;
  nom: string;
  pu: number;
  idCat: Id;
  unite: 'pièce' | 'kg' | 'g' | 'L' | 'paquet';
  seuilMin: number;
  actif: boolean;
}
/** Photo d'un produit, à part pour ne pas alourdir sa fiche. */
export interface ImageProduit {
  /** Identifiant du produit. */
  id: Id;
  /** 'data:image/jpeg;base64,…' */
  data: string;
}
export interface Mouvement {
  id: Id;
  date: Date;
  idProd: Id;
  entree: number;
  sortie: number;
  prix: number;
}
export interface Inventaire {
  id: Id;
  date: Date;
  statut: 'brouillon' | 'valide';
  note?: string;
  /** Comptages en cours (brouillon) puis figés à la validation : { [idProd]: qte }. */
  lignes?: Record<Id, number>;
  /** Figés à la validation, pour recalculer les écarts plus tard. */
  figes?: Record<Id, ValeursFigees>;
}
export interface ValeursFigees {
  theorique: number;
  pu: number;
}
export interface StockLigne {
  id: Id;
  date: Date;
  idProd: Id;
  qte: number;
  idInventaire: Id;
}
export interface Budget {
  semaine: string;
  /** Absent tant que l'utilisateur n'a rien fixé (et qu'aucun plafond n'a été repris). */
  plafond?: number;
  note?: string;
}
export interface Foyer {
  id: Id;
  nom: string;
  code: string;
  membres: Id[];
  createdAt: Date;
}
export interface UserDoc {
  foyerId: Id;
  codeUtilise?: string;
}
