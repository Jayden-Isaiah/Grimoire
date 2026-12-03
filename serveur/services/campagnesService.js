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

export { calculerResume } from './resumeService.js';
