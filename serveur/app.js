import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import gestionErreurs from './middleware/gestionErreurs.js';
import authRoutes from './routes/authRoutes.js';
import campagnesRoutes from './routes/campagnesRoutes.js';
import journalRoutes from './routes/journalRoutes.js';
import personnagesRoutes from './routes/personnagesRoutes.js';
import preferencesRoutes from './routes/preferencesRoutes.js';
import syncRoutes from './routes/syncRoutes.js';


const app = express();

app.use(cors());
app.use(express.json());
app.use('/auth', authRoutes);

app.get('/sante', (req, res) => {
  res.status(200).json({ statut: 'ok' });
});

// Téléchargement de l'APK (exigence de remise : APK accessible sur le conteneur).
// Le fichier est déposé dans serveur/public/grimoire.apk (monté par docker-compose.yml).
export const CHEMIN_APK = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public', 'grimoire.apk');

app.get('/apk', (req, res) => {
  if (!fs.existsSync(CHEMIN_APK)) {
    return res.status(404).json({ erreur: 'APK pas encore déposée sur le serveur' });
  }
  // Content-Type propre aux APK : Android propose alors de l'installer
  res.type('application/vnd.android.package-archive');
  res.download(CHEMIN_APK, 'grimoire.apk');
});

app.use('/campagnes', campagnesRoutes);
app.use('/preferences', preferencesRoutes);
// Journal AVANT /personnages : sinon personnagesRoutes intercepte /personnages/:id/journal
app.use('/personnages/:id/journal', journalRoutes);
app.use('/personnages', personnagesRoutes);
app.use('/sync', syncRoutes);

app.use(gestionErreurs);


export default app;
