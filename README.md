# Grimoire

Application Android de gestion de fiches de personnages pour jeux de rôle (règles inspirées de D&D 5e), réalisée dans le cadre du cours 420-512-MV – Développement d'applications mobiles, Cégep Marie-Victorin, automne 2026.

L'application fonctionne **hors ligne d'abord** : tout est enregistré sur le téléphone (SQLite, données sensibles chiffrées en AES-GCM), puis synchronisé avec le serveur dès que le réseau est disponible.

## Équipe

| Membre | Responsabilité principale |
| --- | --- |
| Adam Roy | Navigation, écrans, composants, thèmes, branchement des écrans, inscription, gestion des PV |
| Sarragossa Kaiss | Authentification, middleware de contrôle d'accès, campagnes et préférences côté serveur |
| Jayden Saint-Cyr | Base de données serveur, personnages, journal, résumé, route de synchronisation |
| Kevin Emmanuel Jean | SQLite mobile, chiffrement, file de synchronisation, animations |

## Fonctionnalités

- **Compte** : inscription, connexion, session conservée de façon sécurisée (SecureStore), déconnexion qui efface les données locales.
- **Campagnes** : liste, création, choix de la campagne active.
- **Personnages** :
  - création avec choix de la race et de la classe ;
  - génération des caractéristiques (tableau standard, 4d6, achat de points) ;
  - calcul automatique des PV max ;
  - fiche détaillée : modificateurs, CA de base, initiative, bonus de maîtrise, lanceur de dé ;
  - dégâts, soins et montée de niveau ;
  - suppression avec confirmation ;
  - recherche et filtre par classe.
- **Journal de session** : entrées datées par personnage, dernière entrée affichée dans le résumé.
- **Résumé de campagne** : nombre de personnages, niveau moyen, personnages à 0 PV, répartition des classes.
- **Hors ligne** :
  - bannière quand le réseau est absent ;
  - modifications en attente affichées dans Paramètres ;
  - synchronisation automatique au retour du réseau, ou manuelle avec un bouton.
- **Thèmes** : parchemin, donjon, arcane.

## Technologies

- Mobile : React Native + Expo SDK 58 (JavaScript) dans Expo Go, expo-router, axios, expo-sqlite, expo-secure-store, expo-crypto (AES-GCM), NetInfo, Reanimated
- Serveur : Node.js + Express 5 (JavaScript, modules ES), MySQL avec mysql2, bcryptjs, dotenv, nodemon
- Tests : Jest, Supertest, jest-expo

## Structure du dépôt

```
grimoire/
├── mobile/
│   ├── app/                     Routes expo-router
│   │   ├── _layout.jsx          Fournisseurs de contexte + Stack
│   │   ├── index.jsx            Redirection de départ (session ou connexion)
│   │   ├── connexion.jsx, inscription.jsx
│   │   ├── campagnes.jsx        Choix de la campagne
│   │   ├── campagne/            nouvelle.jsx
│   │   ├── (onglets)/           Résumé, personnages, paramètres
│   │   └── personnage/          [id].jsx (fiche), ajout.jsx, journal/[id].jsx
│   ├── animations/              Dé, barre de PV, transition de campagne, cascade
│   ├── assets/colorsPalette.js  Trois thèmes
│   ├── components/              Composants réutilisables (GestionPV, LanceurDe, SelecteurOptions…)
│   ├── constants/               URL de l'API, statuts, caractéristiques, classes, races
│   ├── contexts/                authContext, campagneContext, themeContext
│   ├── database/                SQLite locale : migrations, campagnes, personnages, journal, préférences
│   ├── hooks/                   useCampagnes, usePersonnages, useJournal, useReseau, useSynchronisation
│   ├── securite/                Clé AES, chiffrement, session sécurisée
│   ├── services/                Instance axios et appels REST
│   ├── sync/                    File d'opérations, écritures locales, synchronisation, politique de conflit
│   ├── utils/                   Fonctions pures testées
│   └── __tests__/
├── serveur/
│   ├── app.js                   Configuration Express et routes
│   ├── server.js                Démarrage du serveur
│   ├── database.js              Pool de connexions MySQL (mysql2)
│   ├── bd/schema.sql            Création de la base et des tables
│   ├── controleurs/, routes/, services/, validateurs/, middleware/
│   ├── scripts/                 creerBase.js (création et mise à jour de la base), initialiser.js (données de démonstration)
│   └── tests/
├── docs/                        Planification, modèle de données, déploiement
└── .github/                     Modèles d'issue et de pull request
```

## Démarrage du serveur

1. Installer et démarrer MySQL 8.
   - Windows : service `MySQL80`.
   - Linux (conteneur du cours) :
     ```bash
     apt update && apt install -y mysql-server
     service mysql start
     ```
     Donnez ensuite un mot de passe à `root` (`mysql`, puis `ALTER USER 'root'@'localhost' IDENTIFIED WITH caching_sha2_password BY 'votre_mot_de_passe';`).
2. Installer, créer la base et lancer le serveur :

```bash
cd serveur
npm install
cp .env.example .env       # puis renseigner MYSQL_PASSWORD
npm run bd:creer           # crée la base et ses tables, ou ajoute les colonnes manquantes
npm run donnees-demo       # comptes, campagnes, personnages et journal de démonstration
npm run dev                # lance les tests, puis le serveur
```

Dans `.env`, renseignez `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD` et `MYSQL_DATABASE`.

| Commande | Effet |
| --- | --- |
| `npm run bd:creer` | Crée la base et les tables si elles n'existent pas, et ajoute les colonnes manquantes d'une base plus ancienne (sans rien effacer). |
| `npm run bd:reinitialiser` | **Supprime** la base de développement puis la recrée. |
| `npm run donnees-demo` | Remet les comptes de démonstration à neuf. Rejouable, ne touche pas aux autres comptes. |
| `npm run dev` / `npm start` | Lancent d'abord les tests : **le serveur ne démarre pas si un test échoue**. |

Vérification : `http://localhost:3000/sante`.

Le modèle de données est décrit dans [docs/modele-donnees.md](docs/modele-donnees.md). La colonne `force` est un mot réservé de MySQL : écrivez-la entre accents graves (`` `force` ``).

### Routes de l'API

Toutes les routes sauf `/sante`, `/apk`, `/auth/inscription` et `/auth/connexion` exigent l'en-tête `Authorization: Bearer <jeton>`. Un compte ne voit jamais les données d'un autre compte (réponse 404).

| Route | Rôle |
| --- | --- |
| `POST /auth/inscription`, `POST /auth/connexion`, `GET /auth/session`, `POST /auth/deconnexion` | Compte et session |
| `GET /campagnes`, `POST /campagnes`, `PATCH /campagnes/:id`, `DELETE /campagnes/:id` | Campagnes |
| `GET /campagnes/:id/personnages`, `GET /campagnes/:id/resume` | Personnages et résumé d'une campagne |
| `GET /personnages/:id`, `POST /personnages`, `PATCH /personnages/:id`, `DELETE /personnages/:id` | Personnages |
| `GET /personnages/:id/journal`, `POST /personnages/:id/journal` | Journal de session |
| `GET /preferences`, `PUT /preferences` | Thème du compte |
| `GET /sync?depuis=<date>` | Changements reçus par le serveur depuis la dernière synchronisation |
| `GET /apk` | Téléchargement de l'APK (sans authentification) |

Les créations sont **idempotentes** : l'identifiant (UUID) est généré par le téléphone, et une requête rejouée ne crée pas de doublon. Les suppressions sont **douces** (`supprime = TRUE`) pour que la synchronisation puisse les transmettre aux autres appareils.

## Démarrage de l'application mobile

```bash
cd mobile
npm install
cp .env.example .env
npm start                  # lance les tests, puis Expo
```

Scannez le code QR avec Expo Go. Dans `.env`, `EXPO_PUBLIC_BACKEND_IP` doit contenir l'adresse IP de l'ordinateur (ou du conteneur) qui exécute le serveur, joignable depuis le téléphone.

Utilisez `npm start` et non `npx expo start` : `npm start` exécute d'abord les tests, et **l'application ne démarre pas si un test échoue**.

Pour ajouter une dépendance mobile, utilisez `npx expo install <paquet>`.

## Fonctionnement hors ligne et synchronisation

1. **Écriture locale** : chaque création ou modification (campagne, personnage, entrée de journal) est d'abord enregistrée dans SQLite. Les fiches de personnages et le contenu du journal sont chiffrés en AES-GCM ; la clé est conservée dans SecureStore.
2. **File d'opérations** : l'action est ajoutée à la table `OperationSync` (créer, modifier ou supprimer).
3. **Envoi** : à la synchronisation, chaque opération est envoyée au serveur dans l'ordre, avec les routes REST habituelles.
4. **Réception** : `GET /sync` renvoie ce que le serveur a reçu depuis la dernière synchronisation. L'application met sa copie locale à jour, sauf pour les éléments qui ont encore des modifications en attente.

**Politique de conflit** (`mobile/sync/politiqueConflit.js`) :

| Réponse du serveur | Action |
| --- | --- |
| 200 / 201 / 204 | L'opération est retirée de la file, l'élément est marqué « synchronisé ». |
| 409 sur une modification | La dernière écriture gagne : la version plus récente du serveur remplace la copie locale. |
| 404 / 410 | L'élément a été supprimé sur le serveur : la copie locale est retirée. |
| 400 | Donnée refusée : l'élément est marqué « erreur ». |
| Réseau absent, 401, 5xx | L'opération reste dans la file pour la prochaine synchronisation. |

## Identifiants de démonstration

Créés par `npm run donnees-demo` (dans `serveur/`). Mot de passe commun : `Grimoire123!`

| Courriel | Contenu |
| --- | --- |
| `joueur@grimoire.test` | 2 campagnes : « Les Terres du Nord » (Aldric, Lyra, Borin à 0 PV) et « La Cité Engloutie » (Maelis, Tobias), avec des entrées de journal. |
| `rival@grimoire.test` | 1 campagne. Sert à vérifier qu'un compte ne voit jamais les données d'un autre. |

Vous pouvez aussi créer votre propre compte avec le bouton « Créer un compte ».

## Tests

```bash
cd serveur
npm test

cd ../mobile
npm test
```

- **Serveur** : authentification, campagnes, préférences, personnages (dont les conflits 409 et la suppression), journal, résumé et synchronisation. Les tests utilisent une base séparée, `grimoire_test`, créée automatiquement : MySQL doit être démarré avec les identifiants du `.env`. La base de développement n'est jamais modifiée.
- **Mobile** : validation des formulaires, calculs de caractéristiques et de PV, dégâts, soins et montée de niveau, filtres, résumé, et règles de synchronisation (requête envoyée pour chaque opération, interprétation des réponses du serveur).

## Génération de l'APK

L'APK est généré avec EAS Build (serveurs d'Expo), avec le profil `apk` de `mobile/eas.json`.

```bash
cd mobile
npm install -g eas-cli
eas login                                  # compte Expo gratuit
eas build -p android --profile apk
```

À la fin du build, EAS affiche un lien pour télécharger le fichier `.apk`.

Deux réglages sont nécessaires pour que l'APK joigne le serveur :

- **Adresse du serveur** : le fichier `.env` n'est pas envoyé au build (il est ignoré par Git). L'adresse est donc fixée dans `eas.json`, section `env` du profil `apk` (`10.10.1.119`, le conteneur du cours). Modifiez `EXPO_PUBLIC_BACKEND_IP` avant de générer un nouvel APK.
- **HTTP** : Android bloque les connexions `http://` non chiffrées dans les applications installées. Le plugin `expo-build-properties` (`usesCleartextTraffic: true` dans `app.json`) les autorise, puisque le serveur n'utilise pas HTTPS.

Le fichier `.apk` n'est pas versionné (voir `.gitignore`).

### Téléchargement et installation

Pour la remise, l'APK est déposée sur le serveur sous `serveur/public/grimoire.apk` et se télécharge sur `http://10.10.1.119:3000/apk` (route `GET /apk`, sans authentification).

Sur un téléphone Android, ouvrez cette adresse, téléchargez l'APK, autorisez l'installation d'applications de sources inconnues, puis connectez-vous avec `joueur@grimoire.test` / `Grimoire123!`.

Le déploiement complet (backend en conteneur Docker, dépôt de l'APK) est décrit dans [docs/deploiement.md](docs/deploiement.md).

## Limites connues

- L'image de bannière d'un personnage est conservée seulement sur l'appareil qui l'a choisie : seul son chemin local est envoyé au serveur.
- Le thème choisi est gardé seulement pendant l'utilisation de l'application : il n'utilise pas encore la route `/preferences`.
- Les entrées de journal ne peuvent pas être modifiées ni supprimées après leur création.
- Les campagnes ne peuvent pas encore être modifiées ni supprimées depuis l'application (les routes existent côté serveur).
- Au cégep, Expo Go ne peut joindre l'ordinateur que depuis le conteneur du cours (`ssh`) : lancer le serveur et `npm start` dans le conteneur.
- Les tests du serveur exigent un serveur MySQL démarré.

## Ressources externes

| Ressource | Utilisation | Licence |
| --- | --- | --- |
| Expo, expo-router, expo-sqlite, expo-secure-store, expo-crypto, expo-image-picker | Application mobile, navigation, stockage local, chiffrement, choix d'image | MIT |
| React Native, React Native Reanimated, NetInfo | Interface, animations, état du réseau | MIT |
| axios | Appels à l'API REST | MIT |
| Express, cors, dotenv, mysql2, bcryptjs, nodemon | Serveur, base de données, hachage des mots de passe | MIT |
| Jest, jest-expo, Supertest | Tests automatisés | MIT |
| Émojis des avatars et des onglets | Icônes affichées par le système du téléphone | — |

Les notes de cours 420-512 (https://cegepmv.github.io/420512/) ont servi de référence pour la structure du projet (expo-router, contextes, Reanimated, Express et mysql2) et pour l'installation de MySQL.

## Utilisation de l'intelligence artificielle

L'équipe a utilisé Claude (Anthropic) comme outil d'apprentissage et de soutien :

- **Génération initiale** : structure du dépôt, squelette des écrans et des composants (fonctions vides), schéma de la base de données.
- **Explications** : fonctionnement d'expo-router, des contextes, de Reanimated, de mysql2, du contrôle d'accès et de la synchronisation hors ligne.
- **Code** :
  - middleware d'authentification et campagnes côté serveur ;
  - branchement des écrans à l'API puis à la base locale ;
  - réécriture de la base locale et de la file de synchronisation ;
  - dégâts et soins, montée de niveau, journal hors ligne, inscription.
- **Débogage et revue** : relecture des pull requests et résolution des conflits de fusion, installation et configuration de MySQL dans le conteneur, correction d'erreurs (import en double, calcul des modificateurs, fichiers supprimés ou renommés par erreur).
- **Tests** : aide à la rédaction des tests de validation, de calcul et de synchronisation.
- **Documentation** : document de planification du livrable 1 et sections de ce README.

Chaque membre a relu, testé et adapté le code produit avec cet outil, et doit pouvoir l'expliquer et le modifier.
