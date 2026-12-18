import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import { aujourdhui, nouvelId, type Question } from '../../communaute/_utils';

// Nouvelle question posée par un élu (ou le formateur)
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const f = await request.formData();
  const titre = String(f.get('titre') ?? '').trim();
  const texte = String(f.get('texte') ?? '').trim();
  const theme = String(f.get('theme') ?? '').trim() || 'Autre';
  if (!titre || !texte) return redirect('/communaute/nouvelle', 303);

  const questions = read<Question[]>('questions');
  const q: Question = { id: nouvelId('q'), theme, titre, texte, auteurId: locals.user!.id, date: aujourdhui(), reponses: [] };
  questions.push(q);
  write('questions', questions);
  return redirect(`/communaute/question/${q.id}`, 303);
};
