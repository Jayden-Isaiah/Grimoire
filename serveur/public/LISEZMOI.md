# Dossier de l'APK

Déposer ici l'APK compilée par EAS, sous le nom exact `grimoire.apk`.
Elle est alors téléchargeable sur `http://<serveur>:<port>/apk`.

Le fichier n'est pas commité (`*.apk` est dans le .gitignore) : sur le serveur
de l'école, ce dossier est monté dans le conteneur (voir docker-compose.yml),
il suffit donc d'y copier le fichier, sans reconstruire l'image.
