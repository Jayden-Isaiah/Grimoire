import { STATUTS_SYNC } from '../constants';
import { chiffrer, dechiffrer } from '../securite/chiffrement';
import { versMillisecondes } from '../utils/dates';
import { obtenirBaseLocale } from './baseLocale';

const versEntree = async (ligne) => ({
  ...(await dechiffrer(ligne.donneesChiffrees)),
  id: ligne.id,
  personnageId: ligne.personnageId,
  dateSession: ligne.dateSession,
  creeLe: ligne.creeLe,
  statutSync: ligne.statutSync,
});

export const listerEntreesLocales = async (personnageIds) => {
  if (personnageIds.length === 0) return [];
  const bd = await obtenirBaseLocale();
  const marqueurs = personnageIds.map(() => '?').join(', ');
  const lignes = await bd.getAllAsync(
    `SELECT * FROM EntreeJournal WHERE personnageId IN (${marqueurs}) ORDER BY dateSession DESC, creeLe DESC`,
    personnageIds,
  );
  return Promise.all(lignes.map(versEntree));
};

export const enregistrerEntreeLocale = async (entree, statutSync = STATUTS_SYNC.EN_ATTENTE) => {
  const bd = await obtenirBaseLocale();
  const donneesChiffrees = await chiffrer({ titre: entree.titre, contenu: entree.contenu });
  await bd.runAsync(
    `INSERT OR REPLACE INTO EntreeJournal (id, personnageId, dateSession, donneesChiffrees, creeLe, statutSync)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      entree.id,
      entree.personnageId,
      entree.dateSession,
      donneesChiffrees,
      versMillisecondes(entree.creeLe) ?? Date.now(),
      statutSync,
    ],
  );
};

export const changerStatutEntree = async (id, statutSync) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('UPDATE EntreeJournal SET statutSync = ? WHERE id = ?', [statutSync, id]);
};

export const retirerEntreeLocale = async (id) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('DELETE FROM EntreeJournal WHERE id = ?', [id]);
};
