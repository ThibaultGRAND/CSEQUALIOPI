# Cahier des charges — Plateforme CSE Compétences (V1 de démo)

> À lire en entier avant de coder. Démo au client **aujourd'hui à 16 h**. Tout ce qui n'est pas ici est hors périmètre.

## 1. Contexte

CSE Compétences est un organisme de formation qui forme des élus de CSE. Il veut une plateforme à deux volets :

- **Communauté** : les élus formés posent leurs questions, trouvent des modèles, restent en contact avec le formateur.
- **Gestion** : l'organisme produit et archive ses documents légaux et ses preuves Qualiopi sans dépendre de Digiforma ou Dendreo.

**Concept de la démo : le « copilote de mandat ».** Pas un forum avec un chatbot : un outil qui calcule à partir du droit et suit l'élu pendant son mandat. **Aucune IA dans la V1.**

Utilisateurs : des élus souvent peu à l'aise avec le numérique, qui consultent sur téléphone. L'interface doit être **mobile d'abord**, avec de gros boutons et peu de menus.

## 2. Contraintes techniques

- **Astro**, rendu serveur activé (`output: 'server'` + adaptateur Node), car il faut des routes API (PDF, QR code, écriture des données).
- **Données en JSON** dans `data/`, lues et écrites côté serveur. Pas de base de données, pas d'authentification réelle.
- **Deux rôles** seulement : `formateur` et `elu`. Connexion simulée : une page `/connexion` avec deux boutons « Entrer comme élu » / « Entrer comme formateur », le rôle est stocké dans un cookie.
- PDF générés côté serveur (par exemple `pdf-lib`), QR code généré côté serveur (par exemple `qrcode`). Vérifier l'API de la bibliothèque choisie avant de l'utiliser.
- Démo sur téléphone : lancer le serveur accessible sur le réseau local (`astro dev --host`) pour que le client puisse scanner le QR code.
- Style : CSS simple, aux couleurs du client (bleu nuit, cuivre, crème ; prélever les valeurs exactes sur ses programmes PDF). Pas de framework CSS imposé.
- Aucune abstraction, dépendance ou fonctionnalité non listée ici.

## 3. Organisation du code

Deux lots développés en parallèle. Chacun ne touche qu'à ses dossiers ; les fichiers du socle sont modifiés uniquement par Thibault.

| Zone | Propriétaire | Fichiers |
|---|---|---|
| Socle | Thibault | `astro.config.*`, `src/layouts/`, `src/lib/db.ts`, `src/pages/connexion.astro`, `data/` (schéma) |
| Lot A — Communauté | Emile | `src/pages/communaute/**`, `src/pages/chrono/**`, `src/pages/modeles/**`, `src/pages/veille/**`, `src/pages/urgence/**`, `src/pages/api/communaute/**` |
| Lot B — Gestion | Thibault | `src/pages/gestion/**`, `src/pages/emargement/**`, `src/pages/api/gestion/**` |

## 4. Socle commun (à livrer avant 11 h 30)

- Layout mobile avec barre de navigation en bas. Élu : Communauté, Chrono, Modèles, Veille. Formateur : en plus, « À valider » et « Gestion ».
- `src/lib/db.ts` : `read(nom)` et `write(nom, données)` sur `data/<nom>.json`.
- Fichiers de données et leur forme :

```jsonc
// data/users.json
[{ "id": "u1", "nom": "Claire Formatrice", "role": "formateur", "charteAcceptee": true },
 { "id": "u2", "nom": "Karim Élu", "role": "elu", "entreprise": "Logistique Durand", "charteAcceptee": false }]

// data/questions.json
[{ "id": "q1", "theme": "Économique", "titre": "...", "texte": "...", "auteurId": "u2", "date": "2026-12-10",
   "reponses": [{ "id": "r1", "auteurId": "u1", "texte": "...", "statut": "validee" | "pair" | "a_valider", "article": "L2312-8" }] }]

// data/consultations.json   (Chrono-consultation)
[{ "id": "c1", "userId": "u2", "type": "situation_economique", "dateMiseADisposition": "2026-12-01", "expertise": false }]

// data/programmes.json      (catalogue du client, 8 formations)
[{ "id": "eco", "titre": "Formation économique", "jours": 2, "heures": 14 }]

// data/sessions.json
[{ "id": "s1", "programmeId": "eco", "dates": ["2026-12-15", "2026-12-16"], "lieu": "Lyon", "formateurId": "u1",
   "stagiaires": [{ "id": "st1", "nom": "...", "email": "...", "entreprise": "..." }],
   "documents": [{ "type": "convocation" | "attestation", "stagiaireId": "st1", "date": "..." }],
   "emargements": [{ "stagiaireId": "st1", "demiJournee": "2026-12-15-matin", "horodatage": "..." }] }]

// data/veille.json, data/modeles.json : listes simples { id, titre, date, resume | fichier }
```

- Catalogue à saisir dans `programmes.json` : Formation économique (2 j, 14 h) ; SSCT (5 j, 35 h) ; SSCT renouvellement (3 j, 21 h) ; Référent harcèlement et agissements sexistes (1 j, 7 h) ; Trésorier (1 j, 7 h) ; Secrétaire (1 j, 7 h) ; Prévention des RPS (1 j, 7 h) ; QVCT (1 j, 7 h).
- Données de démo fictives (noms et entreprises inventés) : 1 formateur, 4 élus, 6 questions sur 3 thèmes, 2 sessions dont une en cours aujourd'hui.

## 5. Lot A — Communauté (Emile)

### A1. Charte de confidentialité
- À la première connexion d'un élu (`charteAcceptee: false`), afficher la charte : espace fermé, réservé aux élus formés ; **ne jamais citer de noms de salariés** ; les réponses de pairs ne sont pas des avis juridiques. Bouton « J'accepte ».
- Dans le champ de saisie d'une question ou d'une réponse, un bandeau rappelle : « Ne citez jamais le nom d'un salarié. »

### A2. Questions-réponses avec modération
- Liste des questions par thème, recherche simple par mot-clé dans le titre.
- Un élu pose une question et répond aux autres. Sa réponse est publiée avec l'étiquette **« Réponse d'un pair, non vérifiée »**.
- Le formateur répond avec l'étiquette **« Validée par le formateur »** et peut indiquer l'article de loi (ex. `L2312-8`), affiché comme référence.
- Page formateur **« À valider »** : file des réponses de pairs ; boutons « Valider » (passe en « Validée par le formateur ») et « Masquer ».

### A3. Chrono-consultation
- Formulaire : type de consultation (orientations stratégiques, situation économique et financière, politique sociale, ou ponctuelle), date de mise à disposition des informations dans la BDESE, case « expertise demandée ».
- Calcul, à défaut d'accord d'entreprise : échéance = date + **1 mois**, ou **2 mois** en cas d'expertise (règle fournie par le client, art. R2312-6).
- Affichage : compte à rebours en jours, couleur vert (> 15 j), orange (≤ 15 j), rouge (≤ 7 j).
- Message à l'échéance : « Délai expiré : le CSE est réputé avoir été consulté et avoir rendu un avis négatif. »
- Mention visible : « Délais par défaut. Un accord d'entreprise peut prévoir d'autres délais. »

### A4. Modèles et veille
- **Modèles** : liste téléchargeable (ordre du jour, PV de réunion, courrier de droit d'alerte, check-list d'inspection). Contenu court en Markdown ou texte, suffisant pour la démo.
- **Veille juridique** : 3 à 4 articles courts vulgarisés, publiés par le formateur. Chaque article compte comme preuve du **critère Qualiopi 6** (voir B3).

### A5. Bonus, uniquement si tout le reste fonctionne à 14 h : situation urgente
- Parcours pas à pas « Droit d'alerte économique » (étapes fournies par le client) :
  1. Demander des explications à l'employeur, inscrites à l'ordre du jour de la réunion suivante.
  2. Si les réponses sont insuffisantes, établir un rapport, avec un expert-comptable si besoin.
  3. Transmettre le rapport à l'employeur et au commissaire aux comptes ; possibilité de saisir le conseil d'administration ou de surveillance.
- Chaque étape se coche et propose le modèle de document lié. Rappel : le droit d'alerte ne suspend aucune décision de l'employeur.

## 6. Lot B — Gestion (Thibault)

### B1. Fiche session et documents PDF
- Liste des sessions, puis fiche : programme, dates, lieu, formateur, stagiaires.
- Boutons « Générer la convocation » (par stagiaire) et « Générer l'attestation de fin de formation » (par stagiaire).
- Chaque PDF porte : nom de l'organisme, **[N° de déclaration d'activité]** (emplacement à remplir, ne pas inventer de numéro), intitulé et durée de la formation, dates, nom du stagiaire.
- Chaque génération est enregistrée dans `session.documents` (preuve pour B3).

### B2. Émargement par QR code
- Sur la fiche session, bouton « Ouvrir l'émargement » pour la demi-journée en cours : affiche un grand QR code vers `/emargement/<sessionId>/<demiJournee>`.
- Sur le téléphone, le stagiaire choisit son nom et appuie sur « Je suis présent ». Horodatage enregistré dans `session.emargements`.
- Côté formateur, la liste des présents se met à jour toute seule (rafraîchissement toutes les 3 secondes).

### B3. Dossier d'audit Qualiopi en un clic
- Tableau des **7 critères**, chacun avec ses preuves collectées automatiquement et un statut « Preuve présente » / « Manquante » :
  1. Information du public : catalogue (`programmes.json`).
  2. Objectifs et conception : programmes.
  3. Accueil, suivi, évaluation : convocations, émargements, attestations (`sessions.json`).
  4. Moyens pédagogiques : modèles et supports (`modeles.json`).
  5. Compétences des intervenants : CV du formateur (manquant dans la V1, afficher « Manquante »).
  6. Environnement professionnel : articles de veille (`veille.json`).
  7. Appréciations et réclamations : questionnaires de satisfaction (manquant dans la V1).
- Bouton **« Exporter le dossier d'audit »** : un PDF récapitulatif listant les preuves par critère, avec leurs dates.

### B4. Pont entre les volets
- À la génération d'une attestation, créer automatiquement le compte du stagiaire dans `users.json` (`role: "elu"`, `charteAcceptee: false`) et afficher : « Accès à la communauté créé pour <nom> ».

## 7. Scénario de démo (fil conducteur)

1. Le formateur ouvre la session du jour et affiche le QR code ; **le client scanne et émarge en direct**.
2. Le formateur génère l'attestation : le compte communauté du stagiaire est créé.
3. On se connecte comme élu : charte, question posée, réponse validée par le formateur avec l'article de loi.
4. Chrono-consultation : compte à rebours d'une consultation en cours.
5. Retour côté formateur : le dossier Qualiopi montre l'émargement et la veille comme preuves ; export du PDF.

## 8. Hors périmètre de la V1

Assistant IA, vraie authentification et lien magique, rôles au-delà de formateur et élu, signature électronique, facturation, BPF, évaluations à chaud et à froid, quiz, notifications, espace privé par entreprise, agenda.

## 9. Définition de « fini »

- Chaque fonctionnalité fonctionne sur un téléphone, sans erreur dans la console.
- Le scénario de démo (section 7) se déroule de bout en bout sans intervention dans le code.
- Les données de démo sont réalistes et cohérentes entre les deux volets.
