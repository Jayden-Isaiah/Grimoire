// Tests des routes /campagnes (authentification, création, idempotence, propriétaire,
// modification, suppression douce). Responsable : Sarragossa.
// Nécessite MySQL démarré (base grimoire_test, créée automatiquement).
import request from 'supertest';
import app from '../app.js';
import { avecJeton, creerCompteConnecte } from './outils/comptesTest.js';
import { nouvelId, pool, preparerBaseTest, supprimerComptes } from './outils/donneesTest.js';

const campagneValide = (champs = {}) => ({ id: nouvelId(), nom: 'Les mines de Phandelver', avatar: 'dragon', ...champs });

describe('/campagnes', () => {
  let joueur;
  let rival;

  const creerCampagne = (compte, champs) => request(app).post('/campagnes').set(avecJeton(compte)).send(campagneValide(champs));

  beforeAll(async () => {
    await preparerBaseTest();
    joueur = await creerCompteConnecte();
    rival = await creerCompteConnecte();
  });

  afterAll(async () => {
    await supprimerComptes([joueur.id, rival.id]);
    await pool.end();
  });

  // -------------------------------------------------------------------------
  describe('authentification', () => {
    it.each([
      ['GET', '/campagnes'],
      ['POST', '/campagnes'],
      ['PATCH', `/campagnes/${nouvelId()}`],
      ['DELETE', `/campagnes/${nouvelId()}`],
    ])('%s %s répond 401 sans jeton', async (methode, url) => {
      const reponse = await request(app)[methode.toLowerCase()](url).send({});
      expect(reponse.status).toBe(401);
    });

    it('répond 401 avec un jeton invalide', async () => {
      const reponse = await request(app).get('/campagnes').set('Authorization', 'Bearer jeton-bidon');
      expect(reponse.status).toBe(401);
    });
  });

  // -------------------------------------------------------------------------
  describe('POST /campagnes', () => {
    it('crée une campagne valide (201) et retire les espaces du nom', async () => {
      const campagne = campagneValide({ nom: '  Curse of Strahd  ' });
      const reponse = await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      expect(reponse.status).toBe(201);
      expect(reponse.body).toMatchObject({ id: campagne.id, nom: 'Curse of Strahd', avatar: 'dragon' });
    });

    it('est idempotent : un POST rejoué renvoie 200 sans créer de doublon', async () => {
      const campagne = campagneValide();
      const premier = await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);
      const rejeu = await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      expect(premier.status).toBe(201);
      expect(rejeu.status).toBe(200);
      expect(rejeu.body.id).toBe(campagne.id);

      const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM Campagne WHERE id = ?', [campagne.id]);
      expect(total).toBe(1);
    });

    it('refuse des données invalides (400) avec le détail par champ', async () => {
      const reponse = await creerCampagne(joueur, { nom: 'A', avatar: 'licorne' });

      expect(reponse.status).toBe(400);
      expect(reponse.body.details).toHaveProperty('nom');
      expect(reponse.body.details).toHaveProperty('avatar');
    });

    it("répond 409 si l'id est déjà utilisé par la campagne d'un autre compte", async () => {
      const campagne = campagneValide();
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      const reponse = await request(app).post('/campagnes').set(avecJeton(rival)).send(campagne);
      expect(reponse.status).toBe(409);
    });
  });

  // -------------------------------------------------------------------------
  describe('GET /campagnes (contrôle du propriétaire)', () => {
    it("ne liste que les campagnes du compte connecté", async () => {
      const campagne = campagneValide({ nom: 'Campagne secrète' });
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      const chezJoueur = await request(app).get('/campagnes').set(avecJeton(joueur));
      const chezRival = await request(app).get('/campagnes').set(avecJeton(rival));

      expect(chezJoueur.status).toBe(200);
      expect(chezJoueur.body.map((c) => c.id)).toContain(campagne.id);
      expect(chezRival.body.map((c) => c.id)).not.toContain(campagne.id);
    });
  });

  // -------------------------------------------------------------------------
  describe('PATCH /campagnes/:id', () => {
    it('modifie seulement les champs envoyés (200)', async () => {
      const campagne = campagneValide({ description: 'Ancienne description' });
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      const reponse = await request(app)
        .patch(`/campagnes/${campagne.id}`)
        .set(avecJeton(joueur))
        .send({ nom: '  Nouveau nom  ' });

      expect(reponse.status).toBe(200);
      expect(reponse.body).toMatchObject({ nom: 'Nouveau nom', description: 'Ancienne description', avatar: 'dragon' });
    });

    it('refuse un corps vide ou invalide (400)', async () => {
      const campagne = campagneValide();
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);
      const url = `/campagnes/${campagne.id}`;

      const vide = await request(app).patch(url).set(avecJeton(joueur)).send({});
      const invalide = await request(app).patch(url).set(avecJeton(joueur)).send({ nom: 'x', avatar: 'licorne' });

      expect(vide.status).toBe(400);
      expect(invalide.status).toBe(400);
      expect(invalide.body.details).toHaveProperty('nom');
      expect(invalide.body.details).toHaveProperty('avatar');
    });

    it("répond 404 pour la campagne d'un autre compte, sans la modifier", async () => {
      const campagne = campagneValide({ nom: 'Nom original' });
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      const reponse = await request(app)
        .patch(`/campagnes/${campagne.id}`)
        .set(avecJeton(rival))
        .send({ nom: 'Nom volé' });

      expect(reponse.status).toBe(404);
      const [[{ nom }]] = await pool.query('SELECT nom FROM Campagne WHERE id = ?', [campagne.id]);
      expect(nom).toBe('Nom original');
    });

    it('répond 404 pour une campagne inexistante', async () => {
      const reponse = await request(app).patch(`/campagnes/${nouvelId()}`).set(avecJeton(joueur)).send({ nom: 'Quelque chose' });
      expect(reponse.status).toBe(404);
    });
  });

  // -------------------------------------------------------------------------
  describe('DELETE /campagnes/:id (suppression douce)', () => {
    it('masque la campagne des listes mais garde la ligne en base (204)', async () => {
      const campagne = campagneValide();
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      const reponse = await request(app).delete(`/campagnes/${campagne.id}`).set(avecJeton(joueur));
      expect(reponse.status).toBe(204);

      const liste = await request(app).get('/campagnes').set(avecJeton(joueur));
      expect(liste.body.map((c) => c.id)).not.toContain(campagne.id);

      const [[ligne]] = await pool.query('SELECT supprime FROM Campagne WHERE id = ?', [campagne.id]);
      expect(ligne.supprime).toBe(1); // la ligne existe encore : suppression logique
    });

    it('est idempotent : supprimer deux fois répond 204 les deux fois', async () => {
      const campagne = campagneValide();
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      const premiere = await request(app).delete(`/campagnes/${campagne.id}`).set(avecJeton(joueur));
      const deuxieme = await request(app).delete(`/campagnes/${campagne.id}`).set(avecJeton(joueur));

      expect(premiere.status).toBe(204);
      expect(deuxieme.status).toBe(204);
    });

    it("répond 404 pour la campagne d'un autre compte, sans la supprimer", async () => {
      const campagne = campagneValide();
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);

      const reponse = await request(app).delete(`/campagnes/${campagne.id}`).set(avecJeton(rival));
      expect(reponse.status).toBe(404);

      const [[ligne]] = await pool.query('SELECT supprime FROM Campagne WHERE id = ?', [campagne.id]);
      expect(ligne.supprime).toBe(0);
    });

    it("ne permet plus de modifier une campagne supprimée (404)", async () => {
      const campagne = campagneValide();
      await request(app).post('/campagnes').set(avecJeton(joueur)).send(campagne);
      await request(app).delete(`/campagnes/${campagne.id}`).set(avecJeton(joueur));

      const reponse = await request(app).patch(`/campagnes/${campagne.id}`).set(avecJeton(joueur)).send({ nom: 'Zombie' });
      expect(reponse.status).toBe(404);
    });
  });
});
