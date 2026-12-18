import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import { nouvelId, type Question } from '../../communaute/_utils';

// Réponse à une question : "pair" pour un élu, "validee" pour le formateur
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const f = await request.formData();
  const questionId = String(f.get('questionId') ?? '');
  const texte = String(f.get('texte') ?? '').trim();
  const formateur = locals.user!.role === 'formateur';
  const article = formateur ? String(f.get('article') ?? '').trim().replace(/^art\.?\s*/i, '') : '';

  const questions = read<Question[]>('questions');
  const q = questions.find((x) => x.id === questionId);
  if (!q) return redirect('/communaute', 303);
  if (texte) {
    q.reponses.push({
      id: nouvelId('r'),
      auteurId: locals.user!.id,
      texte,
      statut: formateur ? 'validee' : 'pair',
      article: article || null,
    });
    write('questions', questions);
  }
  return redirect(`/communaute/question/${q.id}`, 303);
};
