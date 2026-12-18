import type { APIRoute } from 'astro';
import { read, write } from '../../../lib/db';
import type { User } from '../../../lib/session';

// L'élu accepte la charte : charteAcceptee passe à true
export const POST: APIRoute = ({ locals, redirect }) => {
  const users = read<User[]>('users');
  const u = users.find((x) => x.id === locals.user?.id);
  if (u) {
    u.charteAcceptee = true;
    write('users', users);
  }
  return redirect('/communaute', 303);
};
