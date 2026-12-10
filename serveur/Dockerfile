# Image du serveur Grimoire (API Express). Responsable : Jayden.
FROM node:22-alpine

WORKDIR /app

# Dépendances d'abord : cette couche reste en cache tant que package*.json ne change pas
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
EXPOSE 3000

# Crée la base et les tables si elles manquent (sans effacer les données), puis démarre.
# Pas « npm start » : son prestart lance les tests, qui ont besoin de Jest et d'une base de test.
CMD ["sh", "-c", "node scripts/creerBase.js && node server.js"]
