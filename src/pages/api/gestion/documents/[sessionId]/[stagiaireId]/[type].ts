import type { APIRoute } from 'astro';
import { read } from '../../../../../../lib/db';
import type { User } from '../../../../../../lib/session';
import { aujourdhui, dateFr, periodeFr, type Programme, type Session } from '../../../../../gestion/_gestion';
import { ORGANISME, creerPdf, reponsePdf, slug } from '../../../_pdf';

// PDF d'une convocation ou d'une attestation de fin de formation, pour un stagiaire.
export const GET: APIRoute = async ({ params, locals }) => {
  if (locals.user?.role !== 'formateur') return new Response('Réservé au formateur', { status: 403 });

  const { sessionId, stagiaireId, type } = params;
  if (type !== 'convocation' && type !== 'attestation') return new Response('Type de document inconnu', { status: 404 });

  const session = read<Session[]>('sessions').find((s) => s.id === sessionId);
  const stagiaire = session?.stagiaires.find((st) => st.id === stagiaireId);
  if (!session || !stagiaire) return new Response('Session ou stagiaire introuvable', { status: 404 });
  const programme = read<Programme[]>('programmes').find((p) => p.id === session.programmeId);
  if (!programme) return new Response('Programme introuvable', { status: 404 });
  const formateur = read<User[]>('users').find((u) => u.id === session.formateurId);

  // Date du document : sa dernière génération enregistrée, sinon aujourd'hui
  const generes = session.documents.filter((d) => d.type === type && d.stagiaireId === stagiaire.id);
  const dateDocument = generes.at(-1)?.date ?? aujourdhui();
  const duree = `${programme.heures} heures (${programme.jours} jour${programme.jours > 1 ? 's' : ''})`;

  const pdf = await creerPdf(type === 'convocation' ? 'Convocation' : 'Attestation de fin de formation');

  if (type === 'convocation') {
    pdf.titre('Convocation à la formation');
    pdf.note(`Émise le ${dateFr(dateDocument)}`);
    pdf.espace();
    pdf.texte(stagiaire.nom, { gras: true });
    pdf.texte(stagiaire.entreprise);
    pdf.espace(16);
    pdf.texte(`Madame, Monsieur,`);
    pdf.espace(6);
    pdf.texte(`Nous avons le plaisir de vous convoquer à la formation suivante, organisée par ${ORGANISME} :`);
    pdf.sousTitre(programme.titre);
    pdf.champ('Durée', duree);
    pdf.champ('Dates', periodeFr(session.dates));
    pdf.champ('Lieu', session.lieu);
    if (formateur) pdf.champ('Formateur', formateur.nom);
    if (programme.objectif) {
      pdf.espace(6);
      pdf.champ('Objectif', programme.objectif);
    }
    pdf.espace(16);
    pdf.texte('Merci de vous munir de cette convocation. Votre présence sera enregistrée à chaque demi-journée par émargement.');
    pdf.espace(16);
    pdf.texte(`L'équipe ${ORGANISME}`);
  } else {
    const demiJournees = session.dates.length * 2;
    const presences = new Set(
      session.emargements.filter((e) => e.stagiaireId === stagiaire.id).map((e) => e.demiJournee),
    ).size;

    pdf.titre('Attestation de fin de formation');
    pdf.espace();
    pdf.texte(`${ORGANISME}, organisme de formation, atteste que :`);
    pdf.espace(6);
    pdf.texte(stagiaire.nom, { taille: 14, gras: true });
    pdf.texte(stagiaire.entreprise);
    pdf.espace(6);
    pdf.texte('a suivi la formation :');
    pdf.sousTitre(programme.titre);
    pdf.champ('Durée', duree);
    pdf.champ('Dates', periodeFr(session.dates));
    pdf.champ('Lieu', session.lieu);
    if (formateur) pdf.champ('Formateur', formateur.nom);
    if (programme.objectif) pdf.champ('Objectif', programme.objectif);
    pdf.champ('Assiduité', `${presences} demi-journée${presences > 1 ? 's' : ''} émargée${presences > 1 ? 's' : ''} sur ${demiJournees}`);
    pdf.espace(24);
    pdf.texte(`Fait à ${session.lieu}, le ${dateFr(dateDocument)}.`);
    pdf.espace(8);
    pdf.texte(`Pour ${ORGANISME}${formateur ? `, ${formateur.nom}` : ''}`);
  }

  return reponsePdf(await pdf.octets(), `${type}-${slug(stagiaire.nom)}.pdf`);
};
