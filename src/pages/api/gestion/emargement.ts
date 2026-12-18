import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import { demiJourneeValide, horodatage, type Session } from '../../gestion/_gestion';

// Émargement depuis le téléphone du stagiaire (route publique, voir src/middleware.ts).
export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();
  const sessionId = String(form.get('sessionId'));
  const demiJournee = String(form.get('demiJournee'));
  const stagiaireId = String(form.get('stagiaireId'));

  const sessions = read<Session[]>('sessions');
  const session = sessions.find((s) => s.id === sessionId);
  if (!session || !demiJourneeValide(session, demiJournee)) return new Response('Émargement introuvable', { status: 404 });
  const page = `/emargement/${sessionId}/${demiJournee}`;
  if (!session.stagiaires.some((st) => st.id === stagiaireId)) return redirect(page);

  // Un seul émargement par stagiaire et par demi-journée
  const dejaPresent = session.emargements.some((e) => e.stagiaireId === stagiaireId && e.demiJournee === demiJournee);
  if (!dejaPresent) {
    session.emargements.push({ stagiaireId, demiJournee, horodatage: horodatage() });
    write('sessions', sessions);
  }

  return redirect(`${page}?present=${stagiaireId}`);
};
