# Modèle de données — serveur MySQL

Responsable : Jayden. Source de vérité : [`serveur/bd/schema.sql`](../serveur/bd/schema.sql).
Ce document résume le schéma ; en cas de différence, c'est `schema.sql` qui fait foi.

## Diagramme

```mermaid
erDiagram
  Utilisateur ||--o{ Session : "ouvre"
  Utilisateur ||--|| PreferenceUtilisateur : "choisit"
  Utilisateur ||--o{ Campagne : "possède"
  Campagne ||--o{ Personnage : "contient"
  Personnage ||--o{ EntreeJournal : "accumule"

  Utilisateur {
    CHAR36 id PK
    VARCHAR courriel UK
    VARCHAR motDePasseHash
    VARCHAR nomAffiche
    DATETIME creeLe
  }
  Session {
    CHAR36 id PK
    CHAR36 utilisateurId FK
    CHAR64 jetonHash UK
    DATETIME expireLe
  }
  PreferenceUtilisateur {
    CHAR36 id PK
    CHAR36 utilisateurId FK
    ENUM theme
  }
  Campagne {
    CHAR36 id PK
    CHAR36 utilisateurId FK
    VARCHAR nom
    VARCHAR avatar
    BOOLEAN supprime
    DATETIME modifieLe
  }
  Personnage {
    CHAR36 id PK
    CHAR36 campagneId FK
    VARCHAR nom
    VARCHAR classe
    TINYINT niveau
    SMALLINT pvMax
    SMALLINT pvActuels
    VARCHAR image
    DATETIME modifieLe
  }
  EntreeJournal {
    CHAR36 id PK
    CHAR36 personnageId FK
    VARCHAR titre
    TEXT contenu
    DATE dateSession
  }
```

GitHub affiche ce diagramme directement. Dans VS Code : extension « Markdown Preview Mermaid Support ».

## Règles imposées par la base

MySQL 8 refuse lui-même une donnée invalide (contraintes `CHECK`), même si un validateur l'a laissée passer.

| Table | Règle | Contrainte |
| --- | --- | --- |
| Utilisateur | Courriel unique | `UNIQUE (courriel)` |
| Campagne | Nom de 2 à 60 caractères | `chkCampagneNom` |
| Personnage | Nom de 2 à 40 caractères | `chkPersonnageNom` |
| Personnage | Niveau de 1 à 20 | `chkPersonnageNiveau` |
| Personnage | `pvMax ≥ 1` et `0 ≤ pvActuels ≤ pvMax` | `chkPersonnagePv` |
| Personnage | Six caractéristiques de 1 à 20 | `chkPersonnageCaracteristiques` |
| EntreeJournal | Titre et contenu non vides | `chkJournalTitre`, `chkJournalContenu` |
| PreferenceUtilisateur | Un seul réglage par compte | `UNIQUE (utilisateurId)` |
| PreferenceUtilisateur | Thème permis | `ENUM ('PARCHEMIN', 'DONJON', 'ARCANE')` |

## Choix importants

- **Identifiants UUID générés sur le téléphone.** Une entité a le même `id` sur le mobile et sur le serveur. Un `POST` rejoué après une coupure réseau trouve l'id existant : le serveur renvoie l'enregistrement déjà reçu (200) au lieu d'en créer un deuxième.
- **Suppression logique des campagnes** (`supprime = TRUE`). Les requêtes de lecture filtrent `supprime = FALSE`.
- **Suppression d'un compte = suppression de tout son contenu** (`ON DELETE CASCADE` sur toute la chaîne). Le script de démonstration s'en sert pour se remettre à zéro.
- **Dates en UTC, avec millisecondes** (`DATETIME(3)`). `database.js` force le fuseau `+00:00` et renvoie les dates en texte (`dateStrings`), pour que `GET /sync?depuis=` compare exactement les valeurs stockées.
- **Index** sur `(utilisateurId, modifieLe)` et `(campagneId, modifieLe)` : ils servent à la fois aux listes et à la synchronisation (« ce qui a changé depuis… »).
- **`force` est un mot réservé de MySQL** : toujours l'écrire `` `force` `` dans les requêtes.
- **Colonne `image` (Livrable 3)** : URI de la bannière choisie avec `SelecteurImage` (`file://…`), facultative. On stocke le chemin, jamais l'image. Limite connue : une URI `file://` n'est lisible que sur le téléphone qui a choisi la photo. Pour une base existante, `npm run bd:creer` ajoute la colonne sans effacer les données.

## Résumé de campagne

Calculé côté serveur par `serveur/services/resumeService.js` (en SQL : `COUNT`, `AVG`, `GROUP BY`) et côté mobile, hors ligne, par `mobile/utils/resume.js`. Les deux renvoient le même format :

```json
{
  "nombrePersonnages": 3,
  "niveauMoyen": 2.7,
  "personnagesKo": 1,
  "repartitionClasses": [{ "classe": "Clerc", "nombre": 1 }],
  "derniereEntreeJournal": { "id": "…", "titre": "…", "dateSession": "2026-11-15", "personnageNom": "Borin" }
}
```

## API du journal

| Méthode et route | Réponses |
| --- | --- |
| `GET /personnages/:id/journal` | 200 + tableau (session la plus récente d'abord) ; 404 |
| `POST /personnages/:id/journal` | 201 + entrée ; 200 si déjà reçue ; 400 + `details` par champ ; 404 ; 409 si l'id appartient à une autre entrée |

Corps attendu par le `POST` : `{ "id": "<uuid>", "titre": "…", "contenu": "…", "dateSession": "AAAA-MM-JJ" }`.

## API des personnages (Livrable 3)

Toutes ces routes exigent un jeton (`Authorization: Bearer <jeton>`). Un personnage ou une campagne d'un autre compte répond 404.

| Méthode et route | Réponses |
| --- | --- |
| `GET /campagnes/:id/personnages` | 200 + tableau (ordre alphabétique) ; 404 |
| `GET /personnages/:id` | 200 + personnage ; 404 |
| `POST /personnages` | 201 + personnage ; **200 si déjà reçu** (même `id`, aucun doublon) ; 400 + `details` ; 404 ; 409 si l'`id` est déjà pris dans une autre campagne |
| `PATCH /personnages/:id` | 200 + personnage ; 400 + `details` ; 404 ; **409 + `versionServeur`** si le serveur a une version plus récente |

**Corps du `POST`** : la sortie de `convertirFormulaire` (mobile) + `id` (UUID généré sur le téléphone) + `campagneId`.

```json
{
  "id": "<uuid>", "campagneId": "<uuid>",
  "nom": "Lyra", "race": "Elfe", "classe": "Magicien", "niveau": 3, "pvMax": 17, "pvActuels": 9,
  "force": 8, "dexterite": 14, "constitution": 12, "intelligence": 17, "sagesse": 13, "charisme": 11,
  "biographie": null, "image": "file:///…/banniere.jpg"
}
```

**Corps du `PATCH`** : seulement les champs modifiés, plus `modifieLe`, le moment de la modification sur le téléphone (`new Date().toISOString()`).

```json
{ "pvActuels": 5, "modifieLe": "2026-11-30T14:05:00.000Z" }
```

**Validation** (`serveur/validateurs/personnageValidateur.js`) : mêmes règles et mêmes messages que `mobile/utils/validation.js`. Après un `PATCH`, la fiche **complète** est revalidée : par exemple, `pvActuels: 30` est refusé si les PV max enregistrés valent 28. `id`, `campagneId` et `creeLe` ne sont pas modifiables.

### Politique de conflit : la dernière écriture gagne

1. Le serveur compare le `modifieLe` envoyé avec celui qu'il a enregistré.
2. Le téléphone est plus récent ou égal → la modification est appliquée, et `modifieLe` prend la date du téléphone.
3. Le serveur est plus récent → **409**. Rien n'est modifié, et la réponse contient `versionServeur`. Le mobile remplace alors sa copie locale par cette version (`sync/politiqueConflit.js`, `choisirVersion`), puis retire l'opération de la file.

Deux `PATCH` simultanés sur le même personnage sont traités l'un après l'autre (transaction + `SELECT … FOR UPDATE`).
