// Tests de GET /sync?depuis= (validateur, service, contrôleur). Responsable : Jayden.
// Nécessite MySQL démarré (base grimoire_test, créée automatiquement).
import request from 'supertest';
import { supprimer } from '../controleurs/personnagesControleur.js';
import { tirer } from '../controleurs/syncControleur.js';
import { validerSync } from '../validateurs/syncValidateur.js';
import {
  creerAppTest, insererCompteEtCampagne, insererPersonnage, nouvelId, pool,
  preparerBaseTest, supprimerComptes,
} from './outils/donneesTest.js';

// ---------------------------------------------------------------------------
// Validateur du paramètre ?depuis=
// ---------------------------------------------------------------------------
describe('validerSync', () => {
  it.each([undefined, '', '0'])('traite %p comme une première synchro (depuis = null)', (depuis) => {
    expect(validerSync({ depuis })).toEqual({ valide: true, erreurs: {}, depuis: null });
  });

  it('accepte des millisecondes (format de serviceSync.js)', () => {
    expect(validerSync({ depuis: '1765263600000' }).depuis).toEqual(new Date(1765263600000));
  });

  it('accepte une date ISO', () => {
    expect(validerSync({ depuis: '2026-12-09T06:00:00.000Z' }).depuis.toISOString()).toBe(
      '2026-12-09T06:00:00.000Z',
    );
  });

  it.each(['hier', '2026-12-09', '-5', '12abc'])('refuse %p', (depuis) => {
    expect(validerSync({ depuis }).valide).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// API : contrôleur + service + MySQL
// ---------------------------------------------------------------------------
describe('GET /sync', () => {
  let joueur;
  let rival;
  let aldric;
  let borin;
  let personnageRival;
  let utilisateurConnecte;

  const app = creerAppTest(
    () => utilisateurConnecte,
    (a) => {
      a.get('/sync', tirer);
      a.delete('/personnages/:id', supprimer);
    },
  );

  const ids = (liste) => liste.map((element) => element.id);

  beforeAll(async () => {
    await preparerBaseTest();
    joueur = await insererCompteEtCampagne();
    rival = await insererCompteEtCampagne();
    aldric = await insererPersonnage(joueur.campagneId, { nom: 'Aldric' });
    borin = await insererPersonnage(joueur.campagneId, { nom: 'Borin' });
    personnageRival = await insererPersonnage(rival.campagneId, { nom: 'Ombre' });
    await pool.query(
      "INSERT INTO EntreeJournal (id, personnageId, titre, contenu, dateSession) VALUES (?, ?, 'Le pont', 'Texte', '2026-11-08')",
      [nouvelId(), aldric],
    );
  });

  beforeEach(() => {
    utilisateurConnecte = joueur.utilisateurId;
  });

  afterAll(async () => {
    await supprimerComptes([joueur.utilisateurId, rival.utilisateurId]);
    await pool.end();
  });

  it('première synchro : renvoie toutes les données du compte, au format attendu par le mobile', async () => {
    const { status, body } = await request(app).get('/sync');

    expect(status).toBe(200);
    expect(typeof body.serveurTimestamp).toBe('number');
    expect(new Date(body.serveurLe).getTime()).toBe(body.serveurTimestamp);
    expect(ids(body.campagnes)).toEqual([joueur.campagneId]);
    expect(ids(body.personnages).sort()).toEqual([aldric, borin].sort());
    expect(body.entreesJournal).toHaveLength(1);
    expect(body.personnages[0].supprime).toBe(false); // vrai booléen, pas 0
  });

  it("ne renvoie JAMAIS les données d'un autre compte", async () => {
    const { body } = await request(app).get('/sync');

    expect(ids(body.campagnes)).not.toContain(rival.campagneId);
    expect(ids(body.personnages)).not.toContain(personnageRival);
  });

  it('depuis une date future : rien de nouveau', async () => {
    // Date fixe très lointaine : ne dépend pas de l'horloge du PC qui lance les tests
    const { body } = await request(app).get('/sync?depuis=2100-01-01T00:00:00.000Z');

    expect(body.campagnes).toEqual([]);
    expect(body.personnages).toEqual([]);
    expect(body.entreesJournal).toEqual([]);
  });

  it('synchro suivante : renvoie seulement ce que le serveur a reçu depuis', async () => {
    // Les données du beforeAll viennent d'être créées : sans ça, la marge d'une
    // seconde les renverrait aussi (voulu, mais ça rendrait le test imprécis).
    await pool.query("UPDATE Campagne SET recuLe = '2020-01-01' WHERE id = ?", [joueur.campagneId]);
    await pool.query("UPDATE Personnage SET recuLe = '2020-01-01' WHERE campagneId = ?", [joueur.campagneId]);
    await pool.query("UPDATE EntreeJournal SET creeLe = '2020-01-01' WHERE personnageId = ?", [aldric]);

    const { body: premiere } = await request(app).get('/sync');
    const nouveau = await insererPersonnage(joueur.campagneId, { nom: 'Lyra' });
    const { body: suivante } = await request(app).get(`/sync?depuis=${premiere.serveurTimestamp}`);

    expect(ids(suivante.personnages)).toEqual([nouveau]);
    expect(suivante.campagnes).toEqual([]);
  });

  it('une modification faite HORS LIGNE dans le passé est quand même tirée (recuLe, pas modifieLe)', async () => {
    const { body: premiere } = await request(app).get('/sync');
    await new Promise((attente) => setTimeout(attente, 1100));

    // Un téléphone resté hors ligne envoie une modification datée d'il y a 2 jours
    await pool.query('UPDATE Personnage SET pvActuels = 1, modifieLe = ? WHERE id = ?', [
      new Date(Date.now() - 2 * 24 * 3600 * 1000),
      borin,
    ]);
    const { body: suivante } = await request(app).get(`/sync?depuis=${premiere.serveurTimestamp}`);

    expect(ids(suivante.personnages)).toContain(borin);
  });

  it('accepte aussi ?depuis= au format ISO (serveurLe)', async () => {
    const { body: premiere } = await request(app).get('/sync');
    const { status } = await request(app).get(`/sync?depuis=${premiere.serveurLe}`);

    expect(status).toBe(200);
  });

  it('signale un personnage supprimé (supprime: true) pour que les autres téléphones le retirent', async () => {
    const { body: premiere } = await request(app).get('/sync');
    await new Promise((attente) => setTimeout(attente, 1100));
    await request(app).delete(`/personnages/${aldric}`);

    const { body: suivante } = await request(app).get(`/sync?depuis=${premiere.serveurTimestamp}`);
    const signale = suivante.personnages.find((p) => p.id === aldric);
    expect(signale.supprime).toBe(true);

    // Une PREMIÈRE synchro (nouveau téléphone) ne reçoit pas les supprimés
    const { body: neuve } = await request(app).get('/sync');
    expect(ids(neuve.personnages)).not.toContain(aldric);
  });

  it('répond 400 pour une date invalide', async () => {
    const reponse = await request(app).get('/sync?depuis=hier');

    expect(reponse.status).toBe(400);
    expect(reponse.body.details).toHaveProperty('depuis');
  });
});
