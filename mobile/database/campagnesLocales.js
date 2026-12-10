import { STATUTS_SYNC } from '../constants';
import { versMillisecondes } from '../utils/dates';
import { obtenirBaseLocale } from './baseLocale';

const versCampagne = (ligne) => ({
  id: ligne.id,
  nom: ligne.nom,
  description: ligne.description,
  avatar: ligne.avatar,
  modifieLe: ligne.modifieLe,
  statutSync: ligne.statutSync,
});

export const listerCampagnesLocales = async () => {
  const bd = await obtenirBaseLocale();
  const lignes = await bd.getAllAsync('SELECT * FROM Campagne WHERE est_supprime = 0 ORDER BY nom');
  return lignes.map(versCampagne);
};

export const trouverCampagneLocale = async (id) => {
  const bd = await obtenirBaseLocale();
  const ligne = await bd.getFirstAsync('SELECT * FROM Campagne WHERE id = ? AND est_supprime = 0', [id]);
  return ligne ? versCampagne(ligne) : null;
};

export const enregistrerCampagneLocale = async (campagne, statutSync = STATUTS_SYNC.EN_ATTENTE) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync(
    `INSERT OR REPLACE INTO Campagne (id, nom, description, avatar, modifieLe, statutSync, est_supprime)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [
      campagne.id,
      campagne.nom,
      campagne.description ?? null,
      campagne.avatar ?? null,
      versMillisecondes(campagne.modifieLe) ?? Date.now(),
      statutSync,
    ],
  );
};

export const changerStatutCampagne = async (id, statutSync) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('UPDATE Campagne SET statutSync = ? WHERE id = ?', [statutSync, id]);
};

export const retirerCampagneLocale = async (id) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync(
    'DELETE FROM EntreeJournal WHERE personnageId IN (SELECT id FROM Personnage WHERE campagneId = ?)',
    [id],
  );
  await bd.runAsync('DELETE FROM Personnage WHERE campagneId = ?', [id]);
  await bd.runAsync('DELETE FROM Campagne WHERE id = ?', [id]);
};
