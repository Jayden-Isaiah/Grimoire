# Déploiement : backend en conteneur et APK

Exigences de remise : le backend tourne dans un conteneur sur les serveurs de
l'école, et l'APK est téléchargeable depuis ce conteneur.

## 1. Compiler l'APK (le plus long : à lancer en premier)

1. Remplacer `ADRESSE_DU_SERVEUR_ECOLE` dans `mobile/eas.json` par l'adresse du
   serveur de l'école (IP ou nom), et le port si ce n'est pas 3000.
   L'adresse est **figée dans l'APK** : si elle change, il faut recompiler.
2. Compiler :

   ```bash
   cd mobile
   npm install
   npm install -g eas-cli
   eas login
   eas build -p android --profile apk
   ```

   La première fois, `eas` propose de créer le projet Expo : répondre oui.
   À la fin, EAS donne un lien pour télécharger le fichier `.apk`.

`app.json` active `usesCleartextTraffic` (plugin `expo-build-properties`) : sans
cela, une APK compilée refuse les requêtes `http://` et affiche « Serveur injoignable ».

## 2. Démarrer le backend sur le serveur de l'école

Depuis la racine du dépôt, sur le serveur :

```bash
docker compose up -d --build
docker compose exec api node scripts/initialiser.js   # comptes de démonstration
curl http://localhost:3000/sante                       # → {"statut":"ok"}
```

- `docker-compose.yml` démarre MySQL 8.4 et l'API. L'API attend que MySQL
  réponde, crée les tables si besoin (`scripts/creerBase.js`), puis démarre.
- Port différent de 3000 : `PORT_API=8080 docker compose up -d --build`.
- Mot de passe MySQL : `MYSQL_PASSWORD=… docker compose up -d --build`
  (sinon `grimoire`). Les données restent dans le volume `donnees-mysql`.

## 3. Déposer l'APK sur le conteneur

Copier l'APK sous le nom exact `serveur/public/grimoire.apk`. Ce dossier est
monté dans le conteneur : pas besoin de reconstruire l'image.

Elle est alors téléchargeable sur `http://<serveur>:<port>/apk`
(404 tant qu'elle n'est pas déposée).

## 4. Vérifier comme le prof

Sur un téléphone Android : ouvrir `http://<serveur>:<port>/apk`, installer
l'APK (autoriser les sources inconnues), puis se connecter avec
`joueur@grimoire.test` / `Grimoire123!`.
