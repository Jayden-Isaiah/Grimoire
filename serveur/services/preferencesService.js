import crypto from 'node:crypto';
import pool from '../database.js';

const THEME_PAR_DEFAUT = 'PARCHEMIN';

/** Thème du compte ; un compte sans ligne de préférence reçoit le thème par défaut. */
export const lire = async (utilisateurId) => {
  const [lignes] = await pool.query('SELECT theme FROM PreferenceUtilisateur WHERE utilisateurId = ?', [
    utilisateurId,
  ]);
  return { theme: lignes[0]?.theme ?? THEME_PAR_DEFAUT };
};

/**
 * Enregistre le thème. La colonne utilisateurId est UNIQUE : si la ligne existe
 * déjà, MySQL exécute le UPDATE au lieu de l'INSERT (un seul aller-retour).
 */
export const enregistrer = async (utilisateurId, theme) => {
  await pool.query(
    `INSERT INTO PreferenceUtilisateur (id, utilisateurId, theme) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE theme = ?`,
    [crypto.randomUUID(), utilisateurId, theme, theme],
  );
  return lire(utilisateurId);
};
