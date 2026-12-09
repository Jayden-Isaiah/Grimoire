// Requêtes SQL des personnages. Responsable : Jayden.
//
// Contrôle du propriétaire : chaque fonction reçoit utilisateurId et vérifie EN SQL
// (jointure avec Campagne) que le personnage appartient à une campagne non
// supprimée de ce compte. Sinon, elle répond comme si le personnage n'existait
// pas (→ 404, Livrable 1 section 6 : ne pas révéler son existence).
import pool, { transaction } from '../database.js';
import { CHAMPS_MODIFIABLES, validerPersonnage } from '../validateurs/personnageValidateur.js';

// Colonnes renvoyées au mobile. `force` est un mot réservé de MySQL : accents graves.
const COLONNES = `p.id, p.campagneId, p.nom, p.race, p.classe, p.niveau, p.pvMax, p.pvActuels,
  p.\`force\`, p.dexterite, p.constitution, p.intelligence, p.sagesse, p.charisme,
  p.biographie, p.image, p.creeLe, p.modifieLe`;

// Condition « appartient au compte » réutilisée par toutes les requêtes
const DU_COMPTE = 'JOIN Campagne c ON c.id = p.campagneId AND c.utilisateurId = ? AND c.supprime = FALSE';

// Un personnage supprimé (suppression douce) est traité comme inexistant : 404.
// Seul GET /sync le renvoie encore, pour que les autres téléphones le retirent.
const NON_SUPPRIME = 'p.supprime = FALSE';

/**
 * Convertit une date MySQL (texte « 2026-11-30 14:05:00.000 », en UTC grâce à
 * database.js) en objet Date, pour la comparer à la date envoyée par le téléphone.
 */
const dateMysqlVersDate = (texte) => new Date(`${texte.replace(' ', 'T')}Z`);

/** Vrai si la campagne existe, n'est pas supprimée et appartient au compte. */
const campagneAppartientA = async (campagneId, utilisateurId) => {
  const [lignes] = await pool.query(
    'SELECT id FROM Campagne WHERE id = ? AND utilisateurId = ? AND supprime = FALSE',
    [campagneId, utilisateurId],
  );
  return lignes.length > 0;
};

/**
 * Personnages d'une campagne, par ordre alphabétique (GET /campagnes/:id/personnages).
 * @returns Un tableau, ou null si la campagne n'est pas accessible.
 */
export const listerParCampagne = async (campagneId, utilisateurId) => {
  if (!(await campagneAppartientA(campagneId, utilisateurId))) return null;

  const [personnages] = await pool.query(
    `SELECT ${COLONNES} FROM Personnage p WHERE p.campagneId = ? AND ${NON_SUPPRIME} ORDER BY p.nom ASC`,
    [campagneId],
  );
  return personnages;
};

/**
 * Détail d'un personnage du compte (GET /personnages/:id).
 * @returns Le personnage, ou null (absent, supprimé ou d'un autre compte).
 */
export const trouverPourUtilisateur = async (id, utilisateurId) => {
  const [lignes] = await pool.query(
    `SELECT ${COLONNES} FROM Personnage p ${DU_COMPTE} WHERE p.id = ? AND ${NON_SUPPRIME}`,
    [utilisateurId, id],
  );
  return lignes[0] ?? null;
};

/**
 * Création avec l'id généré par le téléphone (POST /personnages). IDEMPOTENTE :
 * un POST rejoué après une coupure renvoie le personnage déjà enregistré au lieu
 * d'en créer un deuxième (Livrable 1, section 5.2).
 *
 * @param {object} personnage Données déjà validées (validerNouveauPersonnage)
 * @returns
 *   null                                → campagne absente ou d'un autre compte (404)
 *   { personnage, dejaRecu: false }     → créé (201)
 *   { personnage, dejaRecu: true }      → déjà reçu, rien de créé (200)
 *   { conflit: true }                   → cet id est déjà pris ailleurs (409)
 *   { supprime: true }                  → déjà reçu, puis supprimé depuis (410)
 */
export const creer = async (personnage, utilisateurId) => {
  if (!(await campagneAppartientA(personnage.campagneId, utilisateurId))) return null;

  const p = personnage;
  let dejaRecu = false;
  try {
    await pool.query(
      `INSERT INTO Personnage
         (id, campagneId, nom, race, classe, niveau, pvMax, pvActuels,
          \`force\`, dexterite, constitution, intelligence, sagesse, charisme, biographie, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id, p.campagneId, p.nom.trim(), p.race.trim(), p.classe.trim(), p.niveau, p.pvMax, p.pvActuels,
        p.force, p.dexterite, p.constitution, p.intelligence, p.sagesse, p.charisme,
        p.biographie?.trim() || null, p.image ?? null,
      ],
    );
  } catch (erreur) {
    // ER_DUP_ENTRY : la clé primaire (id) existe déjà → requête rejouée
    if (erreur.code !== 'ER_DUP_ENTRY') throw erreur;
    dejaRecu = true;
  }

  // Recherche SANS filtrer les supprimés : un POST rejoué après une suppression
  // doit être reconnu comme tel, et non pris pour un conflit.
  const [lignes] = await pool.query(
    `SELECT ${COLONNES}, p.supprime FROM Personnage p ${DU_COMPTE} WHERE p.id = ?`,
    [utilisateurId, p.id],
  );
  const { supprime, ...enregistre } = lignes[0] ?? {};

  // Même id, mais dans une autre campagne ou un autre compte : ce n'est pas un simple rejeu
  if (!lignes[0] || enregistre.campagneId !== p.campagneId) return { conflit: true };
  if (supprime) return { supprime: true };

  return { personnage: enregistre, dejaRecu };
};

/**
 * Suppression DOUCE (DELETE /personnages/:id) : supprime = TRUE, la ligne reste.
 *
 * Pourquoi ne pas faire un vrai DELETE ? Les autres téléphones du joueur ont une
 * copie locale du personnage. GET /sync leur renvoie la ligne avec supprime = true
 * pour qu'ils la retirent ; une ligne effacée, elle, ne pourrait plus être signalée.
 *
 * Politique de conflit : la suppression gagne toujours (« Last-Delete-Wins »).
 * Un PATCH arrivé après la suppression reçoit 404 : on ne ressuscite pas un personnage.
 *
 * IDEMPOTENTE : supprimer deux fois le même personnage (rejeu de la file de
 * synchronisation) donne le même résultat qu'une fois.
 *
 * @returns
 *   null                         → absent ou d'un autre compte (404)
 *   { dejaSupprime: false }      → supprimé maintenant (204)
 *   { dejaSupprime: true }       → l'était déjà, rien ne change (204)
 */
export const supprimer = async (id, utilisateurId) =>
  transaction(async (connexion) => {
    const [lignes] = await connexion.query(
      `SELECT p.id, p.supprime FROM Personnage p ${DU_COMPTE} WHERE p.id = ? FOR UPDATE`,
      [utilisateurId, id],
    );
    if (lignes.length === 0) return null;
    if (lignes[0].supprime) return { dejaSupprime: true };

    // Heure de MySQL (pas de Node) ; recuLe est mis à jour par MySQL (ON UPDATE)
    await connexion.query(
      'UPDATE Personnage SET supprime = TRUE, modifieLe = CURRENT_TIMESTAMP(3) WHERE id = ?',
      [id],
    );
    return { dejaSupprime: false };
  });

/**
 * Modification partielle (PATCH /personnages/:id), avec la politique de conflit
 * du Livrable 1 (section 5.2) : LA DERNIÈRE ÉCRITURE GAGNE selon modifieLe.
 *
 * - changements.modifieLe = moment de la modification sur le téléphone.
 * - Si le serveur a une version PLUS RÉCENTE → conflit : rien n'est modifié et
 *   on renvoie la version du serveur (le mobile la garde, voir politiqueConflit.js).
 * - Sinon, la modification est appliquée et modifieLe prend la date du téléphone.
 * - Sans modifieLe (ex. test avec Thunder Client) : appliquée SANS comparaison,
 *   datée par MySQL (CURRENT_TIMESTAMP). On ne compare jamais l'horloge de Node à
 *   celle de MySQL : elles peuvent être décalées (MySQL dans Docker ou WSL, PC en veille).
 *
 * @param {object} changements Champs à modifier (déjà vérifiés par validerModification)
 * @returns
 *   null                                → personnage absent, supprimé ou d'un autre compte (404)
 *   { erreurs }                         → la fiche après modification serait invalide (400)
 *   { conflit: true, versionServeur }   → version du serveur plus récente (409)
 *   { personnage }                      → modifié (200)
 */
export const modifier = async (id, changements, utilisateurId) =>
  // Transaction + FOR UPDATE : deux PATCH simultanés sur le même personnage
  // s'exécutent l'un après l'autre (le 2e lit la version écrite par le 1er).
  transaction(async (connexion) => {
    const [lignes] = await connexion.query(
      `SELECT ${COLONNES} FROM Personnage p ${DU_COMPTE} WHERE p.id = ? AND ${NON_SUPPRIME} FOR UPDATE`,
      [utilisateurId, id],
    );
    const actuel = lignes[0];
    if (!actuel) return null;

    // 1. Politique de conflit : dernière écriture gagnante.
    //    Seulement si le téléphone a daté sa modification : on compare alors
    //    deux dates venues des téléphones (celle envoyée et celle enregistrée).
    const dateTelephone = changements.modifieLe ? new Date(changements.modifieLe) : null;
    if (dateTelephone && dateTelephone < dateMysqlVersDate(actuel.modifieLe)) {
      return { conflit: true, versionServeur: actuel };
    }

    // 2. Fiche fusionnée = fiche enregistrée + champs modifiés, puis validation complète
    //    (ex. pvActuels: 30 est refusé si les PV max enregistrés valent 28)
    const fusion = { ...actuel };
    for (const cle of CHAMPS_MODIFIABLES) {
      if (cle in changements) fusion[cle] = changements[cle];
    }
    const { valide, erreurs } = validerPersonnage(fusion);
    if (!valide) return { erreurs };

    // 3. Enregistrement de TOUS les champs modifiables (simple et sans requête dynamique)
    await connexion.query(
      `UPDATE Personnage SET
         nom = ?, race = ?, classe = ?, niveau = ?, pvMax = ?, pvActuels = ?,
         \`force\` = ?, dexterite = ?, constitution = ?, intelligence = ?, sagesse = ?, charisme = ?,
         biographie = ?, image = ?,
         modifieLe = COALESCE(?, CURRENT_TIMESTAMP(3))  -- date du téléphone, sinon l'heure de MySQL
       WHERE id = ?`,
      [
        fusion.nom.trim(), fusion.race.trim(), fusion.classe.trim(), fusion.niveau, fusion.pvMax, fusion.pvActuels,
        fusion.force, fusion.dexterite, fusion.constitution, fusion.intelligence, fusion.sagesse, fusion.charisme,
        fusion.biographie?.trim() || null, fusion.image ?? null, dateTelephone, id,
      ],
    );

    const [[personnage]] = await connexion.query(`SELECT ${COLONNES} FROM Personnage p WHERE p.id = ?`, [id]);
    return { personnage };
  });
