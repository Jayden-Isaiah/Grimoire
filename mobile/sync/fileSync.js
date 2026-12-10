import * as Crypto from 'expo-crypto';
import { obtenirBaseLocale } from '../database/baseLocale';
import { chiffrer, dechiffrer } from '../securite/chiffrement';

export const ajouterOperation = async ({ typeEntite, idEntite, operation, donnees = null }) => {
  const bd = await obtenirBaseLocale();
  const donneesChiffrees = donnees ? await chiffrer(donnees) : null;
  await bd.runAsync(
    `INSERT INTO OperationSync (id, typeEntite, idEntite, operation, donneesChiffrees, creeLe)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [Crypto.randomUUID(), typeEntite, idEntite, operation, donneesChiffrees, Date.now()],
  );
};

export const listerOperations = async () => {
  const bd = await obtenirBaseLocale();
  const lignes = await bd.getAllAsync('SELECT * FROM OperationSync ORDER BY creeLe ASC');
  return Promise.all(
    lignes.map(async (ligne) => ({
      ...ligne,
      donnees: ligne.donneesChiffrees ? await dechiffrer(ligne.donneesChiffrees) : null,
    })),
  );
};

export const compterOperations = async () => {
  const bd = await obtenirBaseLocale();
  const ligne = await bd.getFirstAsync('SELECT COUNT(id) AS total FROM OperationSync');
  return ligne?.total ?? 0;
};

export const aDesOperationsEnAttente = async (idEntite) => {
  const bd = await obtenirBaseLocale();
  const ligne = await bd.getFirstAsync('SELECT COUNT(id) AS total FROM OperationSync WHERE idEntite = ?', [idEntite]);
  return (ligne?.total ?? 0) > 0;
};

export const supprimerOperation = async (id) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('DELETE FROM OperationSync WHERE id = ?', [id]);
};

export const noterEchec = async (id, message) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync(
    'UPDATE OperationSync SET derniereErreur = ?, tentatives = tentatives + 1 WHERE id = ?',
    [message, id],
  );
};
