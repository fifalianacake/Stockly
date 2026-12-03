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
  consoHebdo: number | null;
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
export interface BesoinLigne {
  id: Id;
  semaine: string;
  idProd: Id;
  stockActuel: number;
  consoPrevue: number;
  qteBesoin: number;
  pu: number;
  montant: number;
  achete: boolean;
  /** Renseignés par marquerAchete. */
  qteAchetee?: number;
  prixReel?: number;
  idMouvement?: Id;
}
export interface Budget {
  semaine: string;
  plafond: number;
  prevu: number;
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
