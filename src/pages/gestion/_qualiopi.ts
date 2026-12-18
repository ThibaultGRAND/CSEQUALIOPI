// Collecte automatique des preuves Qualiopi à partir des données de la plateforme.
// Le préfixe « _ » exclut ce fichier du routage d'Astro.
import { read } from '../../lib/db';
import type { Programme, Session } from './_gestion';

export interface Preuve {
  libelle: string;
  date?: string; // AAAA-MM-JJ
}
export interface Critere {
  numero: number;
  titre: string;
  source: string;
  preuves: Preuve[];
  absence?: string; // explication affichée quand aucune preuve n'existe
}

interface Publication {
  id: string;
  titre: string;
  date: string;
}

export function criteresQualiopi(): Critere[] {
  const programmes = read<Programme[]>('programmes');
  const sessions = read<Session[]>('sessions');
  const modeles = read<Publication[]>('modeles');
  const veille = read<Publication[]>('veille');
  const titre = (id: string) => programmes.find((p) => p.id === id)?.titre ?? id;

  // Critère 3 : convocations, émargements (regroupés par demi-journée) et attestations
  const suivi: Preuve[] = [];
  for (const s of sessions) {
    const nom = (id: string) => s.stagiaires.find((st) => st.id === id)?.nom ?? id;
    for (const d of s.documents) {
      suivi.push({ libelle: `${d.type === 'convocation' ? 'Convocation' : 'Attestation de fin de formation'} · ${nom(d.stagiaireId)} · ${titre(s.programmeId)}`, date: d.date });
    }
    // « 2026-12-17-matin » avant « 2026-12-17-apres-midi »
    const demiJournees = [...new Set(s.emargements.map((e) => e.demiJournee))].sort((a, b) =>
      a.slice(0, 10) === b.slice(0, 10) ? (a.endsWith('matin') ? -1 : 1) : a.localeCompare(b));
    for (const dj of demiJournees) {
      const presents = s.emargements.filter((e) => e.demiJournee === dj).length;
      const moment = dj.endsWith('matin') ? 'matin' : 'après-midi';
      suivi.push({ libelle: `Émargement · ${titre(s.programmeId)} · ${moment} · ${presents} présent${presents > 1 ? 's' : ''} sur ${s.stagiaires.length}`, date: dj.slice(0, 10) });
    }
  }
  suivi.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));

  return [
    {
      numero: 1, titre: 'Information du public', source: 'Catalogue (programmes.json)',
      preuves: programmes.map((p) => ({ libelle: `Catalogue · ${p.titre} (${p.jours} j, ${p.heures} h)` })),
    },
    {
      numero: 2, titre: 'Objectifs et conception', source: 'Programmes (programmes.json)',
      preuves: programmes.filter((p) => p.objectif).map((p) => ({ libelle: `Programme · ${p.titre} (objectif pédagogique rédigé)` })),
    },
    {
      numero: 3, titre: 'Accueil, suivi, évaluation', source: 'Convocations, émargements, attestations (sessions.json)',
      preuves: suivi,
    },
    {
      numero: 4, titre: 'Moyens pédagogiques', source: 'Modèles et supports (modeles.json)',
      preuves: modeles.map((m) => ({ libelle: `Modèle · ${m.titre}`, date: m.date })),
    },
    {
      numero: 5, titre: 'Compétences des intervenants', source: 'CV du formateur',
      preuves: [], absence: 'CV du formateur non disponible dans la V1.',
    },
    {
      numero: 6, titre: 'Environnement professionnel', source: 'Articles de veille (veille.json)',
      preuves: veille.map((v) => ({ libelle: `Veille · ${v.titre}`, date: v.date })),
    },
    {
      numero: 7, titre: 'Appréciations et réclamations', source: 'Questionnaires de satisfaction',
      preuves: [], absence: 'Questionnaires de satisfaction non disponibles dans la V1.',
    },
  ];
}
