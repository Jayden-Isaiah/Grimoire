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
    DATETIME recuLe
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
    BOOLEAN supprime
    DATETIME modifieLe
    DATETIME recuLe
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
- **Suppression logique (douce) des campagnes et des personnages** (`supprime = TRUE`). La ligne reste en base. Les lectures normales filtrent `supprime = FALSE`, et seul `GET /sync` renvoie les lignes supprimées, pour que les autres téléphones retirent leur copie. Un vrai `DELETE` effacerait la ligne : le serveur ne pourrait plus la signaler.
- **Deux dates par ligne modifiable** :

  | Colonne | Qui la fixe | Sert à |
  | --- | --- | --- |
  | `modifieLe` | Le **téléphone** (moment de la modification, même hors ligne) | Politique de conflit : la dernière écriture gagne |
  | `recuLe` | **MySQL**, à chaque `UPDATE` (`ON UPDATE CURRENT_TIMESTAMP(3)`) | `GET /sync?depuis=` |

  Pourquoi pas une seule ? Un téléphone hors ligne modifie Borin à 9 h et se synchronise à 11 h : `modifieLe` vaut 9 h. Un 2e téléphone synchronisé à 10 h demanderait « depuis 10 h » et **raterait** cette modification si on filtrait sur `modifieLe`. `recuLe` vaut 11 h : elle est bien tirée.
- **Suppression d'un compte = suppression de tout son contenu** (`ON DELETE CASCADE` sur toute la chaîne). Le script de démonstration s'en sert pour se remettre à zéro.
- **Dates en UTC, avec millisecondes** (`DATETIME(3)`). `database.js` force le fuseau `+00:00` et renvoie les dates en texte (`dateStrings`), pour que `GET /sync?depuis=` compare exactement les valeurs stockées.
- **Index** sur `(utilisateurId, recuLe)` et `(campagneId, recuLe)` pour `GET /sync` (« ce que le serveur a reçu depuis… »), et sur `(…, modifieLe)` pour les listes.
- **Migrations sans perte** : `npm run bd:creer` ajoute aux bases existantes les colonnes et index apparus après leur création (`image`, `supprime`, `recuLe`), en vérifiant d'abord dans `information_schema`.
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
| `POST /personnages` | 201 + personnage ; **200 si déjà reçu** (même `id`, aucun doublon) ; 400 + `details` ; 404 ; 409 si l'`id` est déjà pris dans une autre campagne ; **410** si le personnage a été reçu puis supprimé |
| `PATCH /personnages/:id` | 200 + personnage ; 400 + `details` ; 404 (aussi s'il est supprimé) ; **409 + `versionServeur`** si le serveur a une version plus récente |
| `DELETE /personnages/:id` | **204**, aussi s'il était déjà supprimé (idempotent) ; 404 |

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
3. Le serveur est plus récent, même d'une milliseconde → **409**. Rien n'est modifié, et la réponse contient `versionServeur` (la fiche **complète**). Le mobile remplace alors sa copie locale par cette version (`sync/politiqueConflit.js`, `choisirVersion`), puis retire l'opération de la file.

Exemple de réponse 409 :

```json
{
  "erreur": "Le personnage a été modifié plus récemment sur un autre appareil",
  "versionServeur": { "id": "…", "nom": "Maelis", "niveau": 4, "pvActuels": 21, "modifieLe": "2026-12-09 10:00:00.000", "…": "…" }
}
```

| Situation | Résultat |
| --- | --- |
| Date du téléphone **plus récente** | 200, la modification remplace la version du serveur |
| **Même** date (la file renvoie la même opération) | 200, sans effet de bord |
| Date du téléphone **plus ancienne** | 409 + `versionServeur`, rien ne change |
| Sans `modifieLe` (ex. Thunder Client) | 200, datée de maintenant |
| Fiche invalide après fusion (ex. PV max < PV actuels) | 400, rien ne change |
| Personnage **supprimé** entre-temps | 404 : la suppression gagne |

Deux `PATCH` simultanés sur le même personnage sont traités l'un après l'autre (transaction + `SELECT … FOR UPDATE`).

### Suppression : `DELETE /personnages/:id`

- **Douce** : `supprime = TRUE`, la ligne reste (voir « Choix importants »).
- **La suppression gagne toujours** : un `PATCH` reçu ensuite répond 404, même avec une date plus récente. On ne ressuscite pas un personnage.
- **Idempotente** : supprimer deux fois répond 204 les deux fois, et un `POST` rejoué après la suppression répond 410 sans recréer le personnage.
- Le personnage disparaît de `GET /personnages/:id`, de la liste, du **résumé** et du **journal**. Ses entrées de journal restent en base.

## API de synchronisation : `GET /sync?depuis=`

Utilisée par `tirerChangements` (`mobile/sync/serviceSync.js`) pour récupérer ce qui a changé sur le serveur. Jeton obligatoire. Seulement les données du compte connecté.

**Paramètre `depuis`** (deux formats acceptés) :

| Valeur | Signification |
| --- | --- |
| absent, vide ou `0` | Première synchro : **tout** ce qui existe (sans les supprimés) |
| `1796797859103` | Millisecondes : le `serveurTimestamp` de la synchro précédente |
| `2026-12-09T06:00:00.000Z` | Date ISO : le `serveurLe` de la synchro précédente |
| autre chose | 400 + `details.depuis` |

**Réponse 200** :

```json
{
  "serveurTimestamp": 1796797859103,
  "serveurLe": "2026-12-09T06:30:59.103Z",
  "campagnes":      [{ "id": "…", "nom": "…", "avatar": "dragon", "supprime": false, "…": "…" }],
  "personnages":    [{ "id": "…", "campagneId": "…", "nom": "Borin", "supprime": true, "…": "…" }],
  "entreesJournal": [{ "id": "…", "personnageId": "…", "titre": "…", "dateSession": "2026-11-15", "…": "…" }]
}
```

**Côté mobile** :
1. Garder `serveurTimestamp` et le renvoyer dans `?depuis=` la prochaine fois. C'est l'heure **du serveur** : l'horloge du téléphone n'intervient pas.
2. Pour chaque élément : **insérer ou remplacer** par `id` (upsert). Si `supprime` vaut `true`, **retirer** la copie locale. Pour une campagne supprimée, retirer aussi ses personnages.
3. Recevoir deux fois le même élément est normal et sans danger : `serveurTimestamp` est reculé d'une seconde, pour ne jamais rater une écriture enregistrée pendant la synchro.

**Ce qui est renvoyé avec `depuis`** : les campagnes et les personnages dont `recuLe ≥ depuis` (créés, modifiés **ou supprimés**), et les entrées de journal dont `creeLe ≥ depuis`.
