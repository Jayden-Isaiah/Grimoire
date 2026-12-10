// GET /sync?depuis= : « qu'est-ce qui a changé sur le serveur depuis ma dernière
// synchronisation ? ». Responsable : Jayden. Utilisé par tirerChangements (Kevin).
//
// Réponse :
//   {
//     serveurTimestamp: 1765263600000,           // à renvoyer dans ?depuis= la prochaine fois
//     serveurLe: '2026-12-09T06:00:00.000Z',      // la même date, lisible
//     campagnes:      [{ ..., supprime: false }],
//     personnages:    [{ ..., supprime: true }],  // supprime: true → retirer la copie locale
//     entreesJournal: [{ ... }],
//   }
//
// Seulement les données du compte connecté (jointure sur Campagne.utilisateurId).
import pool from '../database.js';

// Colonnes renvoyées : mêmes noms que les autres routes, plus `supprime`
const COLONNES_CAMPAGNE = 'c.id, c.nom, c.description, c.avatar, c.supprime, c.creeLe, c.modifieLe';
const COLONNES_PERSONNAGE = `p.id, p.campagneId, p.nom, p.race, p.classe, p.niveau, p.pvMax, p.pvActuels,
  p.\`force\`, p.dexterite, p.constitution, p.intelligence, p.sagesse, p.charisme,
  p.biographie, p.image, p.supprime, p.creeLe, p.modifieLe`;
const COLONNES_JOURNAL = 'e.id, e.personnageId, e.titre, e.contenu, e.dateSession, e.creeLe';

/**
 * Marge de sécurité : une écriture commencée juste avant la synchro, mais
 * enregistrée juste après, pourrait passer entre deux synchros. En reculant
 * la date renvoyée d'une seconde, elle sera tirée la fois suivante.
 * Recevoir deux fois le même élément est sans danger : le mobile fait un
 * « upsert » (insérer ou remplacer) par id.
 */
const MARGE_MS = 1000;

// MySQL renvoie les booléens sous forme de 0 / 1 : on les convertit pour le mobile
const avecBooleen = (ligne) => ({ ...ligne, supprime: Boolean(ligne.supprime) });

/**
 * @param {string} utilisateurId Compte connecté (req.utilisateur.id)
 * @param {Date|null} depuis     Dernière synchro, ou null pour la première
 */
export const tirerChangements = async (utilisateurId, depuis) => {
  // 1. L'heure du SERVEUR au début de la lecture (pas celle du téléphone,
  //    qui peut être décalée). NOW(3) est en UTC grâce à database.js.
  const [[{ maintenant }]] = await pool.query('SELECT NOW(3) AS maintenant');
  const serveurLe = new Date(new Date(`${maintenant.replace(' ', 'T')}Z`).getTime() - MARGE_MS);

  // 2. Le filtre change selon le cas :
  //    - première synchro → tout ce qui EXISTE (les supprimés n'intéressent pas
  //      un téléphone qui n'en a jamais eu de copie) ;
  //    - synchro suivante → tout ce que le serveur a REÇU depuis, supprimés compris.
  //    recuLe (date du serveur) et non modifieLe (date du téléphone) : voir schema.sql.
  const premiere = depuis === null;
  const params = premiere ? [utilisateurId] : [utilisateurId, depuis];

  const [[campagnes], [personnages], [entreesJournal]] = await Promise.all([
    pool.query(
      `SELECT ${COLONNES_CAMPAGNE} FROM Campagne c
       WHERE c.utilisateurId = ? ${premiere ? 'AND c.supprime = FALSE' : 'AND c.recuLe >= ?'}
       ORDER BY c.recuLe`,
      params,
    ),
    pool.query(
      `SELECT ${COLONNES_PERSONNAGE} FROM Personnage p
       JOIN Campagne c ON c.id = p.campagneId AND c.utilisateurId = ?
       WHERE ${premiere ? 'p.supprime = FALSE AND c.supprime = FALSE' : 'p.recuLe >= ?'}
       ORDER BY p.recuLe`,
      params,
    ),
    // Le journal ne se modifie pas : creeLe (date du serveur) suffit
    pool.query(
      `SELECT ${COLONNES_JOURNAL} FROM EntreeJournal e
       JOIN Personnage p ON p.id = e.personnageId
       JOIN Campagne c ON c.id = p.campagneId AND c.utilisateurId = ?
       WHERE ${premiere ? 'p.supprime = FALSE AND c.supprime = FALSE' : 'e.creeLe >= ?'}
       ORDER BY e.creeLe`,
      params,
    ),
  ]);

  return {
    serveurTimestamp: serveurLe.getTime(),
    serveurLe: serveurLe.toISOString(),
    campagnes: campagnes.map(avecBooleen),
    personnages: personnages.map(avecBooleen),
    entreesJournal,
  };
};
