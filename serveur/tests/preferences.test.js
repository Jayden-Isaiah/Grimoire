// Tests de GET et PUT /preferences (thème). Responsable : Sarragossa.
// Nécessite MySQL démarré (base grimoire_test, créée automatiquement).
import request from 'supertest';
import app from '../app.js';
import { normaliserTheme, validerPreferences } from '../validateurs/preferenceValidateur.js';
import { avecJeton, creerCompteConnecte } from './outils/comptesTest.js';
import { pool, preparerBaseTest, supprimerComptes } from './outils/donneesTest.js';

describe('validerPreferences', () => {
  it.each(['PARCHEMIN', 'DONJON', 'ARCANE', 'donjon', ' arcane '])('accepte le thème %s', (theme) => {
    expect(validerPreferences({ theme }).valide).toBe(true);
  });

  it.each(['NEON', '', null, undefined, 42])('refuse le thème %s', (theme) => {
    expect(validerPreferences({ theme }).erreurs).toHaveProperty('theme');
  });

  it('refuse un corps absent', () => {
    expect(validerPreferences(undefined).valide).toBe(false);
  });

  it('normalise le thème en majuscules', () => {
    expect(normaliserTheme(' donjon ')).toBe('DONJON');
  });
});

describe('/preferences', () => {
  let joueur;
  let rival;

  beforeAll(async () => {
    await preparerBaseTest();
    joueur = await creerCompteConnecte();
    rival = await creerCompteConnecte();
  });

  afterAll(async () => {
    await supprimerComptes([joueur.id, rival.id]);
    await pool.end();
  });

  it.each(['get', 'put'])('%s répond 401 sans jeton', async (methode) => {
    expect((await request(app)[methode]('/preferences').send({ theme: 'DONJON' })).status).toBe(401);
  });

  it('GET retourne le thème par défaut (PARCHEMIN) pour un nouveau compte', async () => {
    const reponse = await request(app).get('/preferences').set(avecJeton(joueur));

    expect(reponse.status).toBe(200);
    expect(reponse.body).toEqual({ theme: 'PARCHEMIN' });
  });

  it('PUT enregistre le thème et GET le relit', async () => {
    const mise = await request(app).put('/preferences').set(avecJeton(joueur)).send({ theme: 'donjon' });
    expect(mise.status).toBe(200);
    expect(mise.body).toEqual({ theme: 'DONJON' });

    const lecture = await request(app).get('/preferences').set(avecJeton(joueur));
    expect(lecture.body).toEqual({ theme: 'DONJON' });
  });

  it('PUT remplace le thème sans créer de deuxième ligne', async () => {
    await request(app).put('/preferences').set(avecJeton(joueur)).send({ theme: 'ARCANE' });
    await request(app).put('/preferences').set(avecJeton(joueur)).send({ theme: 'PARCHEMIN' });

    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM PreferenceUtilisateur WHERE utilisateurId = ?', [joueur.id]);
    expect(total).toBe(1);
  });

  it('PUT refuse un thème inconnu (400)', async () => {
    const reponse = await request(app).put('/preferences').set(avecJeton(joueur)).send({ theme: 'NEON' });

    expect(reponse.status).toBe(400);
    expect(reponse.body.details).toHaveProperty('theme');
  });

  it("le thème d'un compte n'affecte pas celui d'un autre", async () => {
    await request(app).put('/preferences').set(avecJeton(joueur)).send({ theme: 'ARCANE' });

    const reponse = await request(app).get('/preferences').set(avecJeton(rival));
    expect(reponse.body).toEqual({ theme: 'PARCHEMIN' });
  });
});
