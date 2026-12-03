// Tests des personnages : validateur, détail, création sans doublon, modification
// et politique de conflit. Responsable : Jayden.
// Nécessite MySQL démarré (base grimoire_test, créée automatiquement).
// Le résumé de campagne est testé dans resume.test.js.
import crypto from 'node:crypto';
import request from 'supertest';
import { creer, detail, listerParCampagne, modifier } from '../controleurs/personnagesControleur.js';
import {
  validerModification, validerNouveauPersonnage, validerPersonnage,
} from '../validateurs/personnageValidateur.js';
import {
  creerAppTest, insererCompteEtCampagne, pool, preparerBaseTest, supprimerComptes,
} from './outils/donneesTest.js';

/** Personnage valide, comme l'envoie le mobile (convertirFormulaire). */
const personnageValide = (champs = {}) => ({
  id: crypto.randomUUID(),
  nom: 'Aldric',
  race: 'Humain',
  classe: 'Guerrier',
  niveau: 3,
  pvMax: 28,
  pvActuels: 28,
  force: 16,
  dexterite: 12,
  constitution: 14,
  intelligence: 10,
  sagesse: 11,
  charisme: 9,
  biographie: null,
  image: null,
  ...champs,
});

// ---------------------------------------------------------------------------
// Validateur : fonctions pures, aucun accès à la base
// ---------------------------------------------------------------------------
describe('validerPersonnage', () => {
  it('accepte un personnage valide', () => {
    expect(validerPersonnage(personnageValide())).toEqual({ valide: true, erreurs: {} });
  });

  it('refuse un nom vide, un niveau hors de 1–20 et des PV actuels supérieurs aux PV max', () => {
    const { valide, erreurs } = validerPersonnage(personnageValide({ nom: ' ', niveau: 21, pvActuels: 29 }));

    expect(valide).toBe(false);
    expect(Object.keys(erreurs).sort()).toEqual(['niveau', 'nom', 'pvActuels']);
  });

  it('refuse une caractéristique hors de 1–20 et un nombre envoyé en texte', () => {
    const { erreurs } = validerPersonnage(personnageValide({ force: 0, sagesse: '12' }));
    expect(erreurs).toHaveProperty('force');
    expect(erreurs).toHaveProperty('sagesse');
  });

  it('accepte une image (URI) et refuse une image vide', () => {
    expect(validerPersonnage(personnageValide({ image: 'file:///photo.jpg' })).valide).toBe(true);
    expect(validerPersonnage(personnageValide({ image: '' })).erreurs).toHaveProperty('image');
  });
});

describe('validerNouveauPersonnage', () => {
  it('exige un id et une campagne au format UUID', () => {
    const { erreurs } = validerNouveauPersonnage(personnageValide({ id: 'p1', campagneId: undefined }));
    expect(erreurs).toHaveProperty('id');
    expect(erreurs).toHaveProperty('campagneId');
  });
});

describe('validerModification', () => {
  it('accepte une modification des PV avec sa date', () => {
    expect(validerModification({ pvActuels: 5, modifieLe: '2026-11-30T14:05:00.000Z' }).valide).toBe(true);
  });

  it('refuse un corps vide, un champ non modifiable et une date mal formée', () => {
    expect(validerModification({}).erreurs).toHaveProperty('corps');
    expect(validerModification({ campagneId: 'x' }).erreurs).toHaveProperty('campagneId');
    expect(validerModification({ nom: 'Bo', modifieLe: 'hier' }).erreurs).toHaveProperty('modifieLe');
  });
});

// ---------------------------------------------------------------------------
// API : contrôleurs + service + MySQL
// ---------------------------------------------------------------------------
describe('API des personnages', () => {
  let joueur;
  let rival;
  let utilisateurConnecte;

  const app = creerAppTest(
    () => utilisateurConnecte,
    (a) => {
      a.get('/campagnes/:id/personnages', listerParCampagne);
      a.get('/personnages/:id', detail);
      a.post('/personnages', creer);
      a.patch('/personnages/:id', modifier);
    },
  );

  /** Crée un personnage dans la campagne du joueur et retourne la réponse. */
  const creerPersonnage = (champs = {}) =>
    request(app).post('/personnages').send(personnageValide({ campagneId: joueur.campagneId, ...champs }));

  beforeAll(async () => {
    await preparerBaseTest();
    joueur = await insererCompteEtCampagne();
    rival = await insererCompteEtCampagne();
  });

  beforeEach(() => {
    utilisateurConnecte = joueur.utilisateurId;
  });

  afterAll(async () => {
    await supprimerComptes([joueur.utilisateurId, rival.utilisateurId]);
    await pool.end();
  });

  describe('POST /personnages', () => {
    it('crée un personnage valide (201), avec son image', async () => {
      const reponse = await creerPersonnage({ nom: '  Lyra  ', image: 'file:///banniere.jpg' });

      expect(reponse.status).toBe(201);
      expect(reponse.body).toMatchObject({
        campagneId: joueur.campagneId,
        nom: 'Lyra', // espaces retirés
        force: 16,
        image: 'file:///banniere.jpg',
      });
    });

    it('refuse des données invalides (400) avec le détail par champ', async () => {
      const reponse = await creerPersonnage({ nom: 'A', pvActuels: 99 });

      expect(reponse.status).toBe(400);
      expect(reponse.body.details).toHaveProperty('nom');
      expect(reponse.body.details).toHaveProperty('pvActuels');
    });

    it('ne duplique pas un personnage envoyé deux fois (200 au 2e envoi)', async () => {
      const personnage = personnageValide({ campagneId: joueur.campagneId });
      await request(app).post('/personnages').send(personnage);
      const deuxieme = await request(app).post('/personnages').send(personnage); // rejeu de la synchro

      expect(deuxieme.status).toBe(200);
      const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM Personnage WHERE id = ?', [
        personnage.id,
      ]);
      expect(total).toBe(1);
    });

    it("retourne 404 pour la campagne d'un autre compte", async () => {
      const reponse = await request(app)
        .post('/personnages')
        .send(personnageValide({ campagneId: rival.campagneId }));

      expect(reponse.status).toBe(404);
    });

    it("retourne 409 si l'id existe déjà dans une autre campagne", async () => {
      const personnage = personnageValide({ campagneId: joueur.campagneId });
      await request(app).post('/personnages').send(personnage);

      utilisateurConnecte = rival.utilisateurId;
      const reponse = await request(app)
        .post('/personnages')
        .send({ ...personnage, campagneId: rival.campagneId });

      expect(reponse.status).toBe(409);
    });
  });

  describe('GET /personnages/:id', () => {
    it('retourne le détail complet du personnage', async () => {
      const { body: cree } = await creerPersonnage({ nom: 'Borin' });
      const reponse = await request(app).get(`/personnages/${cree.id}`);

      expect(reponse.status).toBe(200);
      expect(reponse.body).toMatchObject({ nom: 'Borin', pvMax: 28, charisme: 9, image: null });
    });

    it("retourne 404 pour le personnage d'un autre compte", async () => {
      const { body: cree } = await creerPersonnage();
      utilisateurConnecte = rival.utilisateurId;

      expect((await request(app).get(`/personnages/${cree.id}`)).status).toBe(404);
    });
  });

  describe('PATCH /personnages/:id', () => {
    it('modifie les PV actuels et garde la date du téléphone', async () => {
      const { body: cree } = await creerPersonnage();
      const reponse = await request(app)
        .patch(`/personnages/${cree.id}`)
        .send({ pvActuels: 12, modifieLe: '2099-01-01T10:00:00.000Z' });

      expect(reponse.status).toBe(200);
      expect(reponse.body.pvActuels).toBe(12);
      expect(reponse.body.nom).toBe('Aldric'); // champs non envoyés inchangés
      expect(reponse.body.modifieLe).toBe('2099-01-01 10:00:00.000');
    });

    it('refuse des PV actuels supérieurs aux PV max ENREGISTRÉS (400)', async () => {
      const { body: cree } = await creerPersonnage(); // pvMax = 28
      const reponse = await request(app).patch(`/personnages/${cree.id}`).send({ pvActuels: 30 });

      expect(reponse.status).toBe(400);
      expect(reponse.body.details).toHaveProperty('pvActuels');
    });

    it('refuse de déplacer un personnage dans une autre campagne (400)', async () => {
      const { body: cree } = await creerPersonnage();
      const reponse = await request(app).patch(`/personnages/${cree.id}`).send({ campagneId: rival.campagneId });

      expect(reponse.status).toBe(400);
    });

    it('conflit : une modification plus ANCIENNE que celle du serveur est refusée (409)', async () => {
      const { body: cree } = await creerPersonnage();
      // Appareil A, hors ligne à 10 h, synchronisé en premier
      await request(app)
        .patch(`/personnages/${cree.id}`)
        .send({ pvActuels: 5, modifieLe: '2099-06-01T10:00:00.000Z' });
      // Appareil B : modification faite à 9 h, envoyée ensuite → la dernière écriture (10 h) gagne
      const reponse = await request(app)
        .patch(`/personnages/${cree.id}`)
        .send({ pvActuels: 20, modifieLe: '2099-06-01T09:00:00.000Z' });

      expect(reponse.status).toBe(409);
      expect(reponse.body.versionServeur.pvActuels).toBe(5); // version gagnante renvoyée au mobile

      const { body: final } = await request(app).get(`/personnages/${cree.id}`);
      expect(final.pvActuels).toBe(5);
    });

    it("retourne 404 pour le personnage d'un autre compte", async () => {
      const { body: cree } = await creerPersonnage();
      utilisateurConnecte = rival.utilisateurId;

      expect((await request(app).patch(`/personnages/${cree.id}`).send({ pvActuels: 1 })).status).toBe(404);
    });
  });

  describe('GET /campagnes/:id/personnages', () => {
    it('liste les personnages de la campagne par ordre alphabétique', async () => {
      const reponse = await request(app).get(`/campagnes/${joueur.campagneId}/personnages`);

      expect(reponse.status).toBe(200);
      const noms = reponse.body.map((p) => p.nom);
      expect(noms).toEqual([...noms].sort((a, b) => a.localeCompare(b)));
      expect(reponse.body.every((p) => p.campagneId === joueur.campagneId)).toBe(true);
    });

    it("retourne 404 pour la campagne d'un autre compte", async () => {
      utilisateurConnecte = rival.utilisateurId;
      expect((await request(app).get(`/campagnes/${joueur.campagneId}/personnages`)).status).toBe(404);
    });
  });
});
