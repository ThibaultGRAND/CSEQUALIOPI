// Avancement d'une session de formation, entièrement calculé à partir des données
// existantes (sessions.json, programmes.json, users.json) : rien n'est stocké.
import { read } from './db';
import type { User } from './session';
import type { Programme, Session } from '../pages/gestion/_gestion';

export type StatutSession = 'à venir' | 'en cours' | 'terminée';
export type EtatEtape = 'faite' | 'en cours' | 'à faire';
export type CleEtape = 'preparation' | 'convocations' | 'emargement' | 'attestations' | 'acces';

export interface EtapeAvancement {
  cle: CleEtape;
  libelle: string;
  etat: EtatEtape;
  fait: number;
  total: number;
}

export interface ProchaineAction {
  etape: CleEtape | null; // null : session complète
  libelle: string;        // ex. « 2 attestations à générer »
}

export interface Avancement {
  statut: StatutSession;
  etapes: EtapeAvancement[];
  pourcentage: number; // 0 à 100
  prochaineAction: ProchaineAction;
  demiJourneesCommencees: string[]; // `${date}-matin` / `${date}-apres-midi`, dans l'ordre
}

interface Contexte {
  users?: User[];
  programmes?: Programme[];
  maintenant?: Date;
}

const deux = (n: number) => String(n).padStart(2, '0');
const jourIso = (d: Date) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/** Une demi-journée est commencée le jour même dès le matin ; l'après-midi commence à 13 h. */
export function demiJourneesCommencees(session: Session, maintenant = new Date()): string[] {
  const jour = jourIso(maintenant);
  return [...session.dates].sort().flatMap((date) => {
    if (date < jour) return [`${date}-matin`, `${date}-apres-midi`];
    if (date === jour) return maintenant.getHours() >= 13 ? [`${date}-matin`, `${date}-apres-midi`] : [`${date}-matin`];
    return [];
  });
}

export function statutSession(session: Session, maintenant = new Date()): StatutSession {
  const jour = jourIso(maintenant);
  const dates = [...session.dates].sort();
  if (jour < dates[0]) return 'à venir';
  if (jour > dates[dates.length - 1]) return 'terminée';
  return 'en cours';
}

/** État d'une étape d'après son compteur : faite si tout est fait, en cours si une partie l'est. */
function etat(fait: number, total: number): EtatEtape {
  if (total > 0 && fait >= total) return 'faite';
  return fait > 0 ? 'en cours' : 'à faire';
}

export function avancement(session: Session, contexte: Contexte = {}): Avancement {
  const maintenant = contexte.maintenant ?? new Date();
  const users = contexte.users ?? read<User[]>('users');
  const programmes = contexte.programmes ?? read<Programme[]>('programmes');
  const statut = statutSession(session, maintenant);
  const stagiaires = session.stagiaires;
  const nb = stagiaires.length;

  const aDocument = (type: 'convocation' | 'attestation', id: string) =>
    session.documents.some((d) => d.type === type && d.stagiaireId === id);
  const aCompte = (nom: string) => users.some((u) => u.role === 'elu' && u.nom === nom);

  // Préparation : programme connu, au moins une date, au moins un stagiaire
  const preparation = [programmes.some((p) => p.id === session.programmeId), session.dates.length > 0, nb > 0].filter(Boolean).length;

  // Émargement : signatures sur les demi-journées déjà commencées
  const commencees = demiJourneesCommencees(session, maintenant);
  const signees = session.emargements.filter(
    (e) => commencees.includes(e.demiJournee) && stagiaires.some((st) => st.id === e.stagiaireId),
  );
  const signatures = new Set(signees.map((e) => `${e.stagiaireId}|${e.demiJournee}`)).size;
  const attendues = commencees.length * nb;
  // Tant que la session n'est pas terminée, d'autres demi-journées restent à signer
  const etatEmargement: EtatEtape =
    statut === 'terminée' && signatures >= attendues && attendues > 0 ? 'faite' : signatures > 0 || statut === 'en cours' ? 'en cours' : 'à faire';

  const etapes: EtapeAvancement[] = [
    { cle: 'preparation', libelle: 'Préparation', fait: preparation, total: 3, etat: etat(preparation, 3) },
    { cle: 'convocations', libelle: 'Convocations', fait: stagiaires.filter((st) => aDocument('convocation', st.id)).length, total: nb, etat: 'à faire' },
    { cle: 'emargement', libelle: 'Émargement', fait: signatures, total: attendues, etat: etatEmargement },
    { cle: 'attestations', libelle: 'Attestations', fait: stagiaires.filter((st) => aDocument('attestation', st.id)).length, total: nb, etat: 'à faire' },
    { cle: 'acces', libelle: 'Accès communauté', fait: stagiaires.filter((st) => aCompte(st.nom)).length, total: nb, etat: 'à faire' },
  ];
  for (const e of etapes) if (e.cle !== 'preparation' && e.cle !== 'emargement') e.etat = etat(e.fait, e.total);

  // Pourcentage global : moyenne des étapes ; l'émargement compte sur toutes les demi-journées prévues
  const ratio = (e: EtapeAvancement) =>
    e.cle === 'emargement' ? (nb && session.dates.length ? signatures / (session.dates.length * 2 * nb) : 0) : e.total ? e.fait / e.total : 0;
  const pourcentage = Math.round((etapes.reduce((s, e) => s + Math.min(1, ratio(e)), 0) / etapes.length) * 100);

  return { statut, etapes, pourcentage, prochaineAction: prochaineAction(etapes, statut, nb), demiJourneesCommencees: commencees };
}

function prochaineAction(etapes: EtapeAvancement[], statut: StatutSession, nb: number): ProchaineAction {
  const etape = etapes.find((e) => e.etat !== 'faite');
  if (!etape) return { etape: null, libelle: 'Session complète : tous les documents et accès sont prêts' };
  const reste = etape.total - etape.fait;
  switch (etape.cle) {
    case 'preparation':
      return { etape: etape.cle, libelle: nb === 0 ? 'Ajouter au moins un stagiaire' : 'Compléter le programme et les dates' };
    case 'convocations':
      return { etape: etape.cle, libelle: `${pluriel(reste, 'convocation')} à générer` };
    case 'emargement':
      if (statut === 'à venir') return { etape: etape.cle, libelle: 'Émargement à ouvrir le premier jour de la session' };
      if (statut === 'en cours') return { etape: etape.cle, libelle: `Émargement en cours : ${etape.fait} / ${etape.total} signatures` };
      return { etape: etape.cle, libelle: `${pluriel(reste, 'signature')} manquante${reste > 1 ? 's' : ''} sur la feuille d'émargement` };
    case 'attestations':
      return { etape: etape.cle, libelle: `${pluriel(reste, 'attestation')} à générer` };
    case 'acces':
      return { etape: etape.cle, libelle: `${reste} accès communauté à créer` };
  }
}
