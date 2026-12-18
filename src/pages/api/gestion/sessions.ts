import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import type { Programme, Session } from '../../gestion/_gestion';

// Création d'une session depuis le formulaire « Nouvelle session ».
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (locals.user?.role !== 'formateur') return new Response('Réservé au formateur', { status: 403 });

  const form = await request.formData();
  const programmeId = String(form.get('programmeId') ?? '');
  const lieu = String(form.get('lieu') ?? '').trim();
  const dates = [...new Set(form.getAll('dates').map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  const noms = form.getAll('nom').map((v) => String(v).trim());
  const emails = form.getAll('email').map((v) => String(v).trim());
  const entreprises = form.getAll('entreprise').map((v) => String(v).trim());

  const erreur = (message: string) => redirect(`/gestion/sessions/nouvelle?${new URLSearchParams({ erreur: message })}`);
  if (!read<Programme[]>('programmes').some((p) => p.id === programmeId)) return erreur('Choisissez une formation.');
  if (dates.length === 0) return erreur('Indiquez au moins une date.');
  if (!lieu) return erreur('Indiquez le lieu.');

  const sessions = read<Session[]>('sessions');
  // Identifiants uniques sur l'ensemble des sessions
  const maxi = (valeurs: string[], prefixe: string) =>
    Math.max(0, ...valeurs.map((v) => Number(v.slice(prefixe.length)) || 0));
  let numeroStagiaire = maxi(sessions.flatMap((s) => s.stagiaires.map((st) => st.id)), 'st');
  const stagiaires = noms
    .map((nom, i) => ({ nom, email: emails[i] ?? '', entreprise: entreprises[i] ?? '' }))
    .filter((st) => st.nom)
    .map((st) => ({ id: `st${++numeroStagiaire}`, ...st }));
  if (stagiaires.length === 0) return erreur('Ajoutez au moins un stagiaire.');

  const session: Session = {
    id: `s${maxi(sessions.map((s) => s.id), 's') + 1}`,
    programmeId,
    dates,
    lieu,
    formateurId: locals.user.id,
    stagiaires,
    documents: [],
    emargements: [],
  };
  sessions.push(session);
  write('sessions', sessions);
  return redirect(`/gestion/sessions/${session.id}?creee=1`);
};
