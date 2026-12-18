import type { APIRoute } from 'astro';
import { COOKIE } from '../../lib/session';

// Connexion simulée : /api/connexion?user=u2
export const GET: APIRoute = ({ url, cookies, redirect }) => {
  const id = url.searchParams.get('user');
  if (!id) {
    cookies.delete(COOKIE, { path: '/' });
    return redirect('/connexion');
  }
  cookies.set(COOKIE, id, { path: '/', httpOnly: true, sameSite: 'lax' });
  return redirect('/');
};
