// Mise en page commune des PDF du lot Gestion (pdf-lib, polices standard).
// Le préfixe « _ » exclut ce fichier du routage d'Astro.
import { PDFDocument, PageSizes, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

export const ORGANISME = 'CSE Compétences';
// Ne pas inventer de numéro : emplacement à remplir par l'organisme.
export const NDA = '[N° de déclaration d\'activité]';

// Couleurs du client (voir src/styles/global.css)
const NUIT = rgb(0x28 / 255, 0x2e / 255, 0x38 / 255);
const CUIVRE = rgb(0xc0 / 255, 0x8a / 255, 0x5a / 255);
const GRIS = rgb(0x73 / 255, 0x76 / 255, 0x7d / 255);
export const VERT = rgb(0x2e / 255, 0x7d / 255, 0x4f / 255);
export const ROUGE = rgb(0xb8 / 255, 0x3a / 255, 0x2e / 255);

const MARGE = 56;
const [LARGEUR, HAUTEUR] = PageSizes.A4;

// Les polices standard n'encodent que le jeu WinAnsi : on remplace le reste.
const HORS_LATIN1_ACCEPTES = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
function winAnsi(texte: string): string {
  return texte
    .replace(/[\u202f\u2009]/g, ' ')
    .replace(/ ([:;?!»])/g, '\u00a0$1') // espace insécable : la ponctuation ne part pas seule à la ligne
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .split('')
    .filter((c) => c.charCodeAt(0) <= 0xff || HORS_LATIN1_ACCEPTES.includes(c))
    .join('');
}

interface OptionsTexte {
  taille?: number;
  gras?: boolean;
  couleur?: ReturnType<typeof rgb>;
  retrait?: number;
}

/** Crée un PDF A4 à l'en-tête de l'organisme et renvoie de quoi l'écrire de haut en bas. */
export async function creerPdf(titreDocument: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(winAnsi(`${titreDocument} · ${ORGANISME}`));
  doc.setAuthor(ORGANISME);
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const gras = await doc.embedFont(StandardFonts.HelveticaBold);

  let page: PDFPage;
  let y = 0;

  function nouvellePage() {
    page = doc.addPage(PageSizes.A4);
    // Bandeau bleu nuit
    page.drawRectangle({ x: 0, y: HAUTEUR - 90, width: LARGEUR, height: 90, color: NUIT });
    page.drawText('CSE', { x: MARGE, y: HAUTEUR - 50, size: 20, font: gras, color: rgb(1, 1, 1) });
    page.drawText(winAnsi('Compétences'), {
      x: MARGE + gras.widthOfTextAtSize('CSE ', 20), y: HAUTEUR - 50, size: 20, font: normal, color: CUIVRE,
    });
    page.drawText(winAnsi(`Organisme de formation · N° de déclaration d'activité : ${NDA}`), {
      x: MARGE, y: HAUTEUR - 72, size: 9, font: normal, color: rgb(1, 1, 1),
    });
    // Filet cuivre
    page.drawRectangle({ x: 0, y: HAUTEUR - 94, width: LARGEUR, height: 4, color: CUIVRE });
    y = HAUTEUR - 140;
  }
  nouvellePage();

  /** Découpe un texte en lignes qui tiennent dans la largeur disponible */
  function couper(texte: string, police: PDFFont, taille: number, largeur: number): string[] {
    const lignes: string[] = [];
    for (const paragraphe of texte.split('\n')) {
      let ligne = '';
      for (const mot of paragraphe.split(' ')) {
        const essai = ligne ? `${ligne} ${mot}` : mot;
        if (ligne && police.widthOfTextAtSize(essai, taille) > largeur) {
          lignes.push(ligne);
          ligne = mot;
        } else {
          ligne = essai;
        }
      }
      lignes.push(ligne);
    }
    return lignes;
  }

  function texte(contenu: string, options: OptionsTexte = {}) {
    const { taille = 11, couleur = NUIT, retrait = 0 } = options;
    const police = options.gras ? gras : normal;
    const interligne = taille * 1.45;
    for (const ligne of couper(winAnsi(contenu), police, taille, LARGEUR - 2 * MARGE - retrait)) {
      if (y < MARGE + interligne) nouvellePage();
      page.drawText(ligne, { x: MARGE + retrait, y, size: taille, font: police, color: couleur });
      y -= interligne;
    }
  }

  return {
    titre(contenu: string) {
      texte(contenu, { taille: 22, gras: true });
      y -= 6;
    },
    sousTitre(contenu: string) {
      if (y < MARGE + 60) nouvellePage();
      y -= 8;
      texte(contenu, { taille: 13, gras: true, couleur: CUIVRE });
      y -= 2;
    },
    texte,
    /** Ligne « Libellé : valeur » */
    champ(libelle: string, valeur: string) {
      texte(`${libelle} : ${valeur}`);
    },
    espace(hauteur = 12) {
      y -= hauteur;
    },
    note(contenu: string) {
      texte(contenu, { taille: 9, couleur: GRIS });
    },
    async octets() {
      return doc.save();
    },
  };
}

/** Réponse HTTP qui affiche le PDF dans le navigateur */
export function reponsePdf(octets: Uint8Array, nomFichier: string): Response {
  return new Response(octets, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${nomFichier}"`,
    },
  });
}

/** « Amélie Roche » → « amelie-roche » (nom de fichier sans accents) */
export function slug(texte: string): string {
  return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
