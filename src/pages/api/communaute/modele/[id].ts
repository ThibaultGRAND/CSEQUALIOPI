import type { APIRoute } from 'astro';
import { read } from '../../../../lib/db';

// Texte des modèles (démo). Rangé ici pour ne pas changer la forme de data/modeles.json.
const CONTENUS: Record<string, string> = {
  m1: `ORDRE DU JOUR — RÉUNION DU CSE

Entreprise : ....................
Date : ..../..../........   Heure : ........   Lieu : ....................

Ordre du jour arrêté conjointement par le président et le secrétaire du CSE,
communiqué aux membres au moins 3 jours avant la réunion.

1. Approbation du procès-verbal de la réunion précédente
2. Information : ....................
3. Consultation : .................... (avis du CSE)
4. Questions des élus : ....................
5. Points divers

Signature du président :            Signature du secrétaire :
`,
  m2: `PROCÈS-VERBAL DE RÉUNION DU CSE

Date de la réunion : ..../..../........
Présents (titulaires, suppléants, président, invités) : ....................
Absents excusés : ....................

1. Approbation du PV précédent
   Vote : pour ..... / contre ..... / abstention .....

2. Point : ....................
   Informations données par la direction : ....................
   Questions et observations des élus : ....................
   Avis ou vote du CSE : ....................

3. Déclarations des élus à annexer : ....................

Rappel : ne citez aucun nom de salarié dans le PV.

PV établi par le secrétaire le ..../..../........   Signature :
`,
  m3: `[Nom du CSE]                                  [Ville], le ..../..../........
                                              À l'attention de [Direction]

Objet : Demande d'explications — droit d'alerte économique (art. L2312-63 du Code du travail)

Madame, Monsieur,

Lors de sa réunion du ..../..../........, le CSE a pris connaissance des faits suivants :
....................

Ces faits sont de nature à affecter de manière préoccupante la situation économique
de l'entreprise. En application de l'article L2312-63 du Code du travail, le CSE vous
demande de lui fournir des explications. Nous demandons que ce point soit inscrit à
l'ordre du jour de la prochaine réunion du comité.

Rappel : le droit d'alerte ne suspend aucune décision de l'employeur.

Veuillez agréer, Madame, Monsieur, nos salutations distinguées.

Le secrétaire du CSE, pour le comité
`,
  m4: `CHECK-LIST D'INSPECTION SSCT

Date : ..../..../........   Service / atelier visité : ....................
Membres présents : ....................

[ ] Document unique d'évaluation des risques à jour et consultable
[ ] Issues de secours dégagées et signalées
[ ] Extincteurs accessibles et vérifiés
[ ] Équipements de protection individuelle fournis et portés
[ ] Machines : protections en place, arrêts d'urgence accessibles
[ ] Produits dangereux étiquetés, fiches de sécurité disponibles
[ ] Éclairage, bruit, température acceptables
[ ] Postes de travail : ergonomie, port de charges
[ ] Locaux sociaux (vestiaires, sanitaires, réfectoire) propres
[ ] Échanges avec les salariés : difficultés signalées (sans nom)

Observations : ....................
Suites à donner et délai : ....................
`,
};

// Modèles du parcours « Droit d'alerte » (A5), hors de la liste data/modeles.json
const MODELES_ALERTE = [
  { id: 'alerte-rapport', titre: "Trame de rapport du CSE (droit d'alerte)" },
  { id: 'alerte-transmission', titre: 'Courrier de transmission du rapport' },
];
const CONTENUS_ALERTE: Record<string, string> = {
  'alerte-rapport': `RAPPORT DU CSE — DROIT D'ALERTE ÉCONOMIQUE (art. L2312-64 du Code du travail)

Entreprise : ....................   Date : ..../..../........

1. Les faits préoccupants constatés
   ....................

2. Les explications demandées à l'employeur (date de la demande : ..../..../........)
   ....................

3. Les réponses obtenues et pourquoi elles sont insuffisantes
   ....................

4. Analyse (avec l'aide de l'expert-comptable, si le CSE en a désigné un)
   ....................

5. Avis du CSE et suites demandées
   ....................

Adopté en réunion du CSE le ..../..../........
`,
  'alerte-transmission': `[Nom du CSE]                                  [Ville], le ..../..../........
                                              À l'attention de [Direction]
                                              Copie : commissaire aux comptes

Objet : Transmission du rapport du CSE — droit d'alerte économique

Madame, Monsieur,

Les explications fournies ne nous ayant pas permis d'obtenir des réponses suffisantes,
le CSE a établi le rapport ci-joint, adopté lors de sa réunion du ..../..../........

Conformément au Code du travail, ce rapport est transmis à l'employeur et au
commissaire aux comptes. Le CSE se réserve la possibilité de saisir le conseil
d'administration ou de surveillance.

Veuillez agréer, Madame, Monsieur, nos salutations distinguées.

Le secrétaire du CSE, pour le comité
`,
};

export const GET: APIRoute = ({ params }) => {
  const alerte = MODELES_ALERTE.find((x) => x.id === params.id);
  if (alerte) return fichier(alerte.titre, CONTENUS_ALERTE[alerte.id]);
  const m = read<any[]>('modeles').find((x) => x.id === params.id);
  if (!m) return new Response('Modèle introuvable', { status: 404 });
  return fichier(m.titre, CONTENUS[m.id] ?? `${m.titre}\n\n${m.resume}\n`);
};

/** Réponse .txt téléchargeable, nommée d'après le titre */
function fichier(titre: string, texte: string): Response {
  const nom = titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  return new Response('\uFEFF' + texte, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nom}.txt"`,
    },
  });
};
