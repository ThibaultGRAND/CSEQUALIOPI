// Types et petites fonctions partagées par le lot Gestion.
// Le préfixe « _ » exclut ce fichier du routage d'Astro.

export interface Programme {
  id: string;
  titre: string;
  jours: number;
  heures: number;
  public?: string;
  objectif?: string;
}
export interface Stagiaire {
  id: string;
  nom: string;
  email: string;
  entreprise: string;
}
export interface Document {
  type: 'convocation' | 'attestation';
  stagiaireId: string;
  date: string;
}
export interface Emargement {
  stagiaireId: string;
  demiJournee: string;
  horodatage: string;
}
export interface Session {
  id: string;
  programmeId: string;
  dates: string[];
  lieu: string;
  formateurId: string;
  stagiaires: Stagiaire[];
  documents: Document[];
  emargements: Emargement[];
}

const deux = (n: number) => String(n).padStart(2, '0');

/** Date du jour au format AAAA-MM-JJ, en heure locale du serveur */
export function aujourdhui(d = new Date()): string {
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
}

/** Horodatage local AAAA-MM-JJTHH:MM:SS (même forme que les données de démo) */
export function horodatage(d = new Date()): string {
  return `${aujourdhui(d)}T${deux(d.getHours())}:${deux(d.getMinutes())}:${deux(d.getSeconds())}`;
}

/** « 2026-12-17 » → « 17 décembre 2026 » */
export function dateFr(iso: string): string {
  const [a, m, j] = iso.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Dates d'une session en clair : « 17 et 18 décembre 2026 » ou « du 11 au 15 janvier 2027 » */
export function periodeFr(dates: string[]): string {
  if (dates.length === 1) return `le ${dateFr(dates[0])}`;
  return `du ${dateFr(dates[0])} au ${dateFr(dates[dates.length - 1])}`;
}

/** Demi-journée en cours (« 2026-12-17-matin » ou « 2026-12-17-apres-midi ») si la session a lieu aujourd'hui */
export function demiJourneeEnCours(session: Session, d = new Date()): string | null {
  const jour = aujourdhui(d);
  if (!session.dates.includes(jour)) return null;
  return `${jour}-${d.getHours() < 13 ? 'matin' : 'apres-midi'}`;
}

/** « 2026-12-17-apres-midi » → « 17 décembre 2026, après-midi » */
export function libelleDemiJournee(demiJournee: string): string {
  const jour = demiJournee.slice(0, 10);
  const moment = demiJournee.slice(11) === 'matin' ? 'matin' : 'après-midi';
  return `${dateFr(jour)}, ${moment}`;
}

/** Vérifie qu'une demi-journée appartient bien à la session */
export function demiJourneeValide(session: Session, demiJournee: string): boolean {
  const jour = demiJournee.slice(0, 10);
  const moment = demiJournee.slice(11);
  return session.dates.includes(jour) && (moment === 'matin' || moment === 'apres-midi');
}
