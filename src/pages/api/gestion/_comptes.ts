// Pont entre les deux volets (B4) : un stagiaire qui a son attestation reçoit un compte élu.
// Le préfixe « _ » exclut ce fichier du routage d'Astro.
import { read, write } from '../../../lib/db';
import type { User } from '../../../lib/session';
import type { Stagiaire } from '../../gestion/_gestion';

/** Crée les comptes manquants et renvoie les identifiants des stagiaires dont le compte vient d'être créé. */
export function creerComptes(stagiaires: Stagiaire[]): string[] {
  const users = read<User[]>('users');
  const crees: string[] = [];
  for (const st of stagiaires) {
    if (users.some((u) => u.nom === st.nom)) continue;
    const numero = Math.max(0, ...users.map((u) => Number(u.id.slice(1)) || 0)) + 1;
    users.push({ id: `u${numero}`, nom: st.nom, role: 'elu', entreprise: st.entreprise, charteAcceptee: false });
    crees.push(st.id);
  }
  if (crees.length) write('users', users);
  return crees;
}
