import { STATUTS_SYNC } from '../constants';
import { chiffrer, dechiffrer } from '../securite/chiffrement';
import { versMillisecondes } from '../utils/dates';
import { obtenirBaseLocale } from './baseLocale';

const versPersonnage = async (ligne) => ({
  ...(await dechiffrer(ligne.donneesChiffrees)),
  id: ligne.id,
  campagneId: ligne.campagneId,
  statutSync: ligne.statutSync,
});

export const listerPersonnagesLocaux = async (campagneId) => {
  const bd = await obtenirBaseLocale();
  const lignes = await bd.getAllAsync(
    'SELECT * FROM Personnage WHERE est_supprime = 0 AND campagneId = ?',
    [campagneId],
  );
  const personnages = await Promise.all(lignes.map(versPersonnage));
  return personnages.sort((a, b) => a.nom.localeCompare(b.nom));
};

export const trouverPersonnageLocal = async (id) => {
  const bd = await obtenirBaseLocale();
  const ligne = await bd.getFirstAsync('SELECT * FROM Personnage WHERE est_supprime = 0 AND id = ?', [id]);
  return ligne ? versPersonnage(ligne) : null;
};

export const enregistrerPersonnageLocal = async (personnage, statutSync = STATUTS_SYNC.EN_ATTENTE) => {
  const bd = await obtenirBaseLocale();
  const { statutSync: _ignore, ...donnees } = personnage;
  const donneesChiffrees = await chiffrer(donnees);
  await bd.runAsync(
    `INSERT OR REPLACE INTO Personnage (id, campagneId, donneesChiffrees, modifieLe, statutSync, est_supprime)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [
      personnage.id,
      personnage.campagneId,
      donneesChiffrees,
      versMillisecondes(personnage.modifieLe) ?? Date.now(),
      statutSync,
    ],
  );
};

export const changerStatutSync = async (id, statutSync) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('UPDATE Personnage SET statutSync = ? WHERE id = ?', [statutSync, id]);
};

export const marquerPersonnageSupprime = async (id) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('UPDATE Personnage SET est_supprime = 1, modifieLe = ? WHERE id = ?', [Date.now(), id]);
};

export const retirerPersonnageLocal = async (id) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('DELETE FROM EntreeJournal WHERE personnageId = ?', [id]);
  await bd.runAsync('DELETE FROM Personnage WHERE id = ?', [id]);
};
