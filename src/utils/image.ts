const COTE_MAX = 320;
/** Longueur maximale du texte base64 (~100 Ko). */
const TAILLE_MAX = 100_000;

export class ImageError extends Error {}

/** Garde les proportions et n'agrandit jamais. */
export function dimensionsReduites(
  largeur: number,
  hauteur: number,
  max: number,
): { largeur: number; hauteur: number } {
  const echelle = Math.min(1, max / Math.max(largeur, hauteur));
  return {
    largeur: Math.max(1, Math.round(largeur * echelle)),
    hauteur: Math.max(1, Math.round(hauteur * echelle)),
  };
}

/** Réduit une image et la convertit en 'data:image/jpeg;base64,…'. L'original n'est pas conservé. */
export async function imageEnBase64(fichier: File): Promise<string> {
  if (!fichier.type.startsWith('image/')) throw new ImageError('Ce fichier n’est pas une image.');

  const source = await createImageBitmap(fichier).catch(() => {
    throw new ImageError('Image illisible.');
  });
  const { largeur, hauteur } = dimensionsReduites(source.width, source.height, COTE_MAX);
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageError('Impossible de traiter l’image.');
  ctx.fillStyle = 'white'; // le JPEG n'a pas de transparence
  ctx.fillRect(0, 0, largeur, hauteur);
  ctx.drawImage(source, 0, 0, largeur, hauteur);
  source.close();

  let qualite = 0.8;
  let data = canvas.toDataURL('image/jpeg', qualite);
  while (data.length > TAILLE_MAX && qualite > 0.3) {
    qualite -= 0.1;
    data = canvas.toDataURL('image/jpeg', qualite);
  }
  return data;
}
