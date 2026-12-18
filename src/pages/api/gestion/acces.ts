import type { APIRoute } from 'astro';
import { read } from '../../../lib/db';
import type { Session } from '../../gestion/_gestion';
import { creerComptes } from './_comptes';

// Crée les accès communauté manquants des stagiaires qui ont reçu leur attestation.
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (locals.user?.role !== 'formateur') return new Response('Réservé au formateur', { status: 403 });

  const sessionId = String((await request.formData()).get('sessionId'));
  const session = read<Session[]>('sessions').find((s) => s.id === sessionId);
  if (!session) return new Response('Session introuvable', { status: 404 });

  const attestes = session.stagiaires.filter((st) =>
    session.documents.some((d) => d.type === 'attestation' && d.stagiaireId === st.id),
  );
  const crees = creerComptes(attestes);
  return redirect(`/gestion/sessions/${sessionId}?${new URLSearchParams({ comptes: crees.join(',') })}`);
};
