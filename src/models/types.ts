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
