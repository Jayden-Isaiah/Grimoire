import crypto from 'node:crypto';
import pool from '../database.js';

const COLONNES = 'id, nom, description, avatar, creeLe, modifieLe';

export const listerParUtilisateur = async (utilisateurId) => {
  const [campagnes] = await pool.query(
    `SELECT ${COLONNES} FROM Campagne WHERE utilisateurId = ? AND supprime = FALSE ORDER BY nom ASC`,
    [utilisateurId],
  );
  return campagnes;
};

export const trouverPourUtilisateur = async (id, utilisateurId) => {
  const [lignes] = await pool.query(
    `SELECT ${COLONNES} FROM Campagne WHERE id = ? AND utilisateurId = ? AND supprime = FALSE`,
    [id, utilisateurId],
  );
  return lignes[0] ?? null;
};

export const creer = async (campagne, utilisateurId) => {
  const id = campagne.id ?? crypto.randomUUID();

  const [existantes] = await pool.query('SELECT utilisateurId FROM Campagne WHERE id = ?', [id]);
  if (existantes.length > 0) {
    if (existantes[0].utilisateurId !== utilisateurId) {
      return { conflit: true };
    }
    return { campagne: await trouverPourUtilisateur(id, utilisateurId), dejaRecue: true };
  }

  await pool.query(
    'INSERT INTO Campagne (id, utilisateurId, nom, description, avatar) VALUES (?, ?, ?, ?, ?)',
    [id, utilisateurId, campagne.nom.trim(), campagne.description?.trim() || null, campagne.avatar],
  );
  return { campagne: await trouverPourUtilisateur(id, utilisateurId), dejaRecue: false };
};

/**
 * Modifie les champs envoyés d'une campagne du compte.
 * Retourne la campagne à jour, ou null si elle n'existe pas, est supprimée
 * ou appartient à un autre compte (le contrôleur répond alors 404).
 */
export const modifier = async (id, champs, utilisateurId) => {
  const existante = await trouverPourUtilisateur(id, utilisateurId);
  if (!existante) return null;

  const modifications = [];
  const valeurs = [];
  if (champs.nom !== undefined) {
    modifications.push('nom = ?');
    valeurs.push(champs.nom.trim());
  }
  if (champs.description !== undefined) {
    modifications.push('description = ?');
    valeurs.push(champs.description?.trim() || null);
  }
  if (champs.avatar !== undefined) {
    modifications.push('avatar = ?');
    valeurs.push(champs.avatar);
  }

  await pool.query(
    `UPDATE Campagne SET ${modifications.join(', ')} WHERE id = ? AND utilisateurId = ? AND supprime = FALSE`,
    [...valeurs, id, utilisateurId],
  );
  return trouverPourUtilisateur(id, utilisateurId);
};

/**
 * Suppression logique : supprime = TRUE (la ligne reste pour la synchronisation).
 * Retourne false si la campagne n'existe pas ou appartient à un autre compte.
 * Supprimer une campagne déjà supprimée réussit encore : un DELETE rejoué
 * par la synchronisation ne doit pas produire d'erreur.
 */
export const supprimer = async (id, utilisateurId) => {
  const [lignes] = await pool.query('SELECT supprime FROM Campagne WHERE id = ? AND utilisateurId = ?', [
    id,
    utilisateurId,
  ]);
  if (lignes.length === 0) return false;

  if (!lignes[0].supprime) {
    await pool.query('UPDATE Campagne SET supprime = TRUE WHERE id = ? AND utilisateurId = ?', [id, utilisateurId]);
  }
  return true;
};

export { calculerResume } from './resumeService.js';
