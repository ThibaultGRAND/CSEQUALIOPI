import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import { aujourdhui, nouvelId } from '../../communaute/_utils';

// Formateur : publier un article de veille (preuve Qualiopi, critère 6)
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  if (locals.user!.role !== 'formateur') return redirect('/veille', 303);
  const f = await request.formData();
  const titre = String(f.get('titre') ?? '').trim();
  const resume = String(f.get('resume') ?? '').trim();
  const source = String(f.get('source') ?? '').trim() || 'CSE Compétences';
  if (titre && resume) {
    const veille = read<any[]>('veille');
    veille.push({ id: nouvelId('v'), titre, date: aujourdhui(), resume, source });
    write('veille', veille);
  }
  return redirect('/veille', 303);
};
