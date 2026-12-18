import type { AstroCookies } from 'astro';
import { read } from './db';

export type Role = 'formateur' | 'elu';
export interface User {
  id: string;
  nom: string;
  role: Role;
  entreprise?: string;
  charteAcceptee: boolean;
}

export const COOKIE = 'userId';

/** Utilisateur connecté (connexion simulée par cookie), ou null */
export function getUser(cookies: AstroCookies): User | null {
  const id = cookies.get(COOKIE)?.value;
  if (!id) return null;
  return read<User[]>('users').find((u) => u.id === id) ?? null;
}
