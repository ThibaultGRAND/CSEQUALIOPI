import type { APIRoute } from 'astro';
import { read } from '../../../../../lib/db';
import type { Session } from '../../../../gestion/_gestion';

// Liste des présents d'une demi-journée, relue toutes les 3 secondes par l'écran du formateur.
export const GET: APIRoute = ({ params, locals }) => {
  if (locals.user?.role !== 'formateur') return new Response('Réservé au formateur', { status: 403 });

  const session = read<Session[]>('sessions').find((s) => s.id === params.sessionId);
  if (!session) return new Response('Session introuvable', { status: 404 });

  const presents = session.emargements
    .filter((e) => e.demiJournee === params.demiJournee)
    .map((e) => ({
      nom: session.stagiaires.find((st) => st.id === e.stagiaireId)?.nom ?? e.stagiaireId,
      heure: e.horodatage.slice(11, 16),
    }));

  return Response.json({ presents, total: session.stagiaires.length });
};
