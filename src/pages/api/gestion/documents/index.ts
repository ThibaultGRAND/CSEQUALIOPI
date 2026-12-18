import type { APIRoute } from 'astro';
import { read, write } from '../../../../lib/db';
import { aujourdhui, type Session } from '../../../gestion/_gestion';

// Enregistre la génération d'une convocation ou d'une attestation (preuve Qualiopi),
// puis renvoie sur la fiche session qui propose d'ouvrir le PDF.
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (locals.user?.role !== 'formateur') return new Response('Réservé au formateur', { status: 403 });

  const form = await request.formData();
  const sessionId = String(form.get('sessionId'));
  const stagiaireId = String(form.get('stagiaireId'));
  const type = String(form.get('type'));
  if (type !== 'convocation' && type !== 'attestation') return new Response('Type de document inconnu', { status: 400 });

  const sessions = read<Session[]>('sessions');
  const session = sessions.find((s) => s.id === sessionId);
  const stagiaire = session?.stagiaires.find((st) => st.id === stagiaireId);
  if (!session || !stagiaire) return new Response('Session ou stagiaire introuvable', { status: 404 });

  session.documents.push({ type, stagiaireId, date: aujourdhui() });
  write('sessions', sessions);

  return redirect(`/gestion/sessions/${sessionId}?genere=${type}&stagiaire=${stagiaireId}`);
};
