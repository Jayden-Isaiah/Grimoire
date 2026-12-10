// Création d'un vrai compte (inscription + connexion) pour tester les routes protégées
// de bout en bout, avec le vrai middleware authentifier. Responsable : Sarragossa.
import request from 'supertest';
import app from '../../app.js';
import { nouvelId } from './donneesTest.js';

export const MOT_DE_PASSE_TEST = 'MotDePasse123!';

/** Inscrit puis connecte un compte neuf. Retourne { id, courriel, jeton }. */
export const creerCompteConnecte = async () => {
  const courriel = `${nouvelId()}@test.local`;

  const inscription = await request(app)
    .post('/auth/inscription')
    .send({ courriel, motDePasse: MOT_DE_PASSE_TEST, nomAffiche: 'Testeur' });
  const connexion = await request(app).post('/auth/connexion').send({ courriel, motDePasse: MOT_DE_PASSE_TEST });

  return { id: inscription.body.id, courriel, jeton: connexion.body.jeton };
};

/** En-tête d'authentification d'un compte retourné par creerCompteConnecte. */
export const avecJeton = (compte) => ({ Authorization: `Bearer ${compte.jeton}` });
