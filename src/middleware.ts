import { defineMiddleware } from 'astro:middleware';
import { getUser } from './lib/session';

// Pages accessibles sans être connecté (l'émargement se fait depuis le téléphone du stagiaire)
const PUBLIC = ['/connexion', '/api/connexion', '/emargement', '/api/gestion/emargement'];

export const onRequest = defineMiddleware((context, next) => {
  const path = context.url.pathname;
  if (PUBLIC.some((p) => path.startsWith(p))) return next();
  context.locals.user = getUser(context.cookies);
  if (!context.locals.user) return context.redirect('/connexion');
  return next();
});
