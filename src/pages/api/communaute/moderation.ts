import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import type { Question } from '../../communaute/_utils';

// Formateur : valider ou masquer une réponse de pair
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (locals.user!.role !== 'formateur') return redirect('/communaute', 303);
  const f = await request.formData();
  const questions = read<Question[]>('questions');
  const r = questions
    .find((q) => q.id === f.get('questionId'))
    ?.reponses.find((x) => x.id === f.get('reponseId'));
  if (r) {
    // "a_valider" = réponse retirée de l'affichage (masquée)
    r.statut = f.get('action') === 'valider' ? 'validee' : 'a_valider';
    write('questions', questions);
  }
  return redirect('/communaute/a-valider', 303);
};
