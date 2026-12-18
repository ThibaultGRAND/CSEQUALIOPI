import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import { nouvelId } from '../../communaute/_utils';

const TYPES = ['orientations_strategiques', 'situation_economique', 'politique_sociale', 'ponctuelle'];

// Ajoute une consultation suivie par l'utilisateur connecté
export const POST: APIRoute = async ({ request, locals, redirect }) => {
  const f = await request.formData();
  const type = String(f.get('type') ?? '');
  const date = String(f.get('dateMiseADisposition') ?? '');
  if (TYPES.includes(type) && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const consultations = read<any[]>('consultations');
    consultations.push({
      id: nouvelId('c'),
      userId: locals.user!.id,
      type,
      dateMiseADisposition: date,
      expertise: f.get('expertise') === '1',
    });
    write('consultations', consultations);
  }
  return redirect('/chrono', 303);
};
