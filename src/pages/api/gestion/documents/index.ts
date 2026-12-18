import type { APIRoute } from 'astro';
import { read, write } from '../../../../lib/db';
import { aujourdhui, type Session } from '../../../gestion/_gestion';
import { creerComptes } from '../_comptes';

// Enregistre la génération de convocations ou d'attestations (preuves Qualiopi), pour un
// stagiaire (stagiaireId) ou pour tous ceux qui n'en ont pas encore (stagiaireId = « tous »),
// puis renvoie sur la fiche session qui propose d'ouvrir les PDF.
// Une attestation crée aussi le compte communauté du stagiaire (pont entre les deux volets).
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (locals.user?.role !== 'formateur') return new Response('Réservé au formateur', { status: 403 });

  const form = await request.formData();
  const sessionId = String(form.get('sessionId'));
  const stagiaireId = String(form.get('stagiaireId'));
  const type = String(form.get('type'));
  if (type !== 'convocation' && type !== 'attestation') return new Response('Type de document inconnu', { status: 400 });

  const sessions = read<Session[]>('sessions');
  const session = sessions.find((s) => s.id === sessionId);
  if (!session) return new Response('Session introuvable', { status: 404 });

  const cibles =
    stagiaireId === 'tous'
      ? session.stagiaires.filter((st) => !session.documents.some((d) => d.type === type && d.stagiaireId === st.id))
      : session.stagiaires.filter((st) => st.id === stagiaireId);
  if (cibles.length === 0) return redirect(`/gestion/sessions/${sessionId}`);

  for (const st of cibles) session.documents.push({ type, stagiaireId: st.id, date: aujourdhui() });
  write('sessions', sessions);

  const crees = type === 'attestation' ? creerComptes(cibles) : [];
  const parametres = new URLSearchParams({ genere: type, stagiaires: cibles.map((st) => st.id).join(',') });
  if (type === 'attestation') parametres.set('comptes', crees.join(','));
  return redirect(`/gestion/sessions/${sessionId}?${parametres}`);
};
