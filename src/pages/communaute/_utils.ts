// Outils partagés du lot A (le préfixe _ empêche Astro d'en faire une page)
import { read } from '../../lib/db';
import type { User } from '../../lib/session';

export type Statut = 'validee' | 'pair' | 'a_valider';
export interface Reponse { id: string; auteurId: string; texte: string; statut: Statut; article: string | null }
export interface Question { id: string; theme: string; titre: string; texte: string; auteurId: string; date: string; reponses: Reponse[] }

export const THEMES = ['Économique', 'Consultations', 'Budgets', 'SSCT', 'Autre'];

/** URL de redirection si l'élu n'a pas encore accepté la charte, sinon null */
export function charteRequise(user: User | null): string | null {
  return user && user.role === 'elu' && !user.charteAcceptee ? '/communaute/charte' : null;
}

/** id -> nom, pour afficher les auteurs */
export function nomsUtilisateurs(): Record<string, string> {
  return Object.fromEntries(read<User[]>('users').map((u) => [u.id, u.nom]));
}

/** Date du jour au format AAAA-MM-JJ (heure locale du serveur) */
export function aujourdhui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 2026-12-18 -> 18/12/2026 */
export function dateFr(iso: string): string {
  const [a, m, j] = iso.slice(0, 10).split('-');
  return `${j}/${m}/${a}`;
}

/** Identifiant court et unique, ex. q-lx3k9a */
export function nouvelId(prefixe: string): string {
  return `${prefixe}-${Date.now().toString(36)}`;
}
