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

export const GET: APIRoute = ({ params }) => {
  const m = read<any[]>('modeles').find((x) => x.id === params.id);
  if (!m) return new Response('Modèle introuvable', { status: 404 });
  const texte = CONTENUS[m.id] ?? `${m.titre}\n\n${m.resume}\n`;
  const nom = m.titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  return new Response('\uFEFF' + texte, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nom}.txt"`,
    },
  });
};
