// Tests de l'authentification (inscription, connexion, déconnexion). Responsable : Sarragossa.
// Nécessite MySQL démarré (base grimoire_test, créée automatiquement).
import request from 'supertest';
import app from '../app.js';
import { MOT_DE_PASSE_TEST, creerCompteConnecte } from './outils/comptesTest.js';
import { pool, preparerBaseTest, supprimerComptes } from './outils/donneesTest.js';

describe('POST /auth/connexion', () => {
  let compte;

  beforeAll(async () => {
    await preparerBaseTest();
    compte = await creerCompteConnecte();
  });

  afterAll(async () => {
    await supprimerComptes([compte.id]);
    await pool.end();
  });

  it('retourne un jeton avec des identifiants valides', async () => {
    const reponse = await request(app)
      .post('/auth/connexion')
      .send({ courriel: compte.courriel, motDePasse: MOT_DE_PASSE_TEST });

    expect(reponse.status).toBe(200);
    expect(typeof reponse.body.jeton).toBe('string');
    expect(reponse.body.jeton.length).toBeGreaterThan(0);
    expect(reponse.body.utilisateur).toMatchObject({ id: compte.id, courriel: compte.courriel });
    // Le hachage du mot de passe ne doit jamais sortir du serveur
    expect(JSON.stringify(reponse.body)).not.toMatch(/motDePasse/i);
  });

  it('retourne 401 avec un mauvais mot de passe', async () => {
    const reponse = await request(app)
      .post('/auth/connexion')
      .send({ courriel: compte.courriel, motDePasse: 'mauvais-mot-de-passe' });

    expect(reponse.status).toBe(401);
    expect(reponse.body.jeton).toBeUndefined();
  });

  it('refuse une route protégée après la déconnexion', async () => {
    const { body } = await request(app)
      .post('/auth/connexion')
      .send({ courriel: compte.courriel, motDePasse: MOT_DE_PASSE_TEST });
    const entete = { Authorization: `Bearer ${body.jeton}` };

    // Avant : le jeton ouvre la route protégée
    expect((await request(app).get('/campagnes').set(entete)).status).toBe(200);

    const deconnexion = await request(app).post('/auth/deconnexion').set(entete);
    expect(deconnexion.status).toBe(200);

    // Après : le même jeton est refusé
    expect((await request(app).get('/campagnes').set(entete)).status).toBe(401);
  });
});
