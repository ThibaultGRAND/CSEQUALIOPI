import type { APIRoute } from 'astro';
import { aujourdhui, dateFr } from '../../gestion/_gestion';
import { criteresQualiopi } from '../../gestion/_qualiopi';
import { ROUGE, VERT, creerPdf, reponsePdf } from './_pdf';

// Export PDF du dossier d'audit : les preuves par critère, avec leurs dates.
export const GET: APIRoute = async ({ locals }) => {
  if (locals.user?.role !== 'formateur') return new Response('Réservé au formateur', { status: 403 });

  const criteres = criteresQualiopi();
  const couverts = criteres.filter((c) => c.preuves.length > 0).length;

  const pdf = await creerPdf("Dossier d'audit Qualiopi");
  pdf.titre("Dossier d'audit Qualiopi");
  pdf.note(`Édité le ${dateFr(aujourdhui())} · preuves collectées automatiquement par la plateforme`);
  pdf.espace(6);
  pdf.texte(`${couverts} critères sur ${criteres.length} disposent d'au moins une preuve.`, { gras: true });

  for (const c of criteres) {
    pdf.espace(6);
    pdf.sousTitre(`Critère ${c.numero} · ${c.titre}`);
    pdf.texte(c.preuves.length > 0 ? `Preuve présente (${c.preuves.length})` : 'Manquante', {
      gras: true, couleur: c.preuves.length > 0 ? VERT : ROUGE,
    });
    pdf.note(`Source : ${c.source}`);
    if (c.preuves.length === 0 && c.absence) pdf.texte(c.absence, { retrait: 12 });
    for (const p of c.preuves) {
      pdf.texte(`• ${p.libelle}${p.date ? ` · ${dateFr(p.date)}` : ''}`, { taille: 10, retrait: 12 });
    }
  }

  return reponsePdf(await pdf.octets(), `dossier-audit-qualiopi-${aujourdhui()}.pdf`);
};
