// Tests du téléchargement de l'APK (GET /apk). Responsable : Jayden.
import fs from 'node:fs';
import request from 'supertest';
import app, { CHEMIN_APK } from '../app.js';

// Si une vraie APK est déjà déposée, on la met de côté le temps des tests
const SAUVEGARDE = `${CHEMIN_APK}.sauvegarde-test`;

beforeAll(() => {
  if (fs.existsSync(CHEMIN_APK)) fs.renameSync(CHEMIN_APK, SAUVEGARDE);
});

afterAll(() => {
  if (fs.existsSync(CHEMIN_APK)) fs.rmSync(CHEMIN_APK);
  if (fs.existsSync(SAUVEGARDE)) fs.renameSync(SAUVEGARDE, CHEMIN_APK);
});

describe('GET /apk', () => {
  it('répond 404 tant que l’APK n’est pas déposée', async () => {
    const reponse = await request(app).get('/apk');
    expect(reponse.status).toBe(404);
  });

  it('envoie l’APK en téléchargement, sans authentification', async () => {
    fs.writeFileSync(CHEMIN_APK, 'contenu factice');
    const reponse = await request(app).get('/apk');
    expect(reponse.status).toBe(200);
    expect(reponse.headers['content-type']).toBe('application/vnd.android.package-archive');
    expect(reponse.headers['content-disposition']).toContain('grimoire.apk');
  });
});
