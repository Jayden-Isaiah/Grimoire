import { obtenirBaseLocale } from './baseLocale';

export const lirePreference = async (cle) => {
  const bd = await obtenirBaseLocale();
  const ligne = await bd.getFirstAsync('SELECT valeur FROM Preference WHERE cle = ?', [cle]);
  return ligne?.valeur ?? null;
};

export const ecrirePreference = async (cle, valeur) => {
  const bd = await obtenirBaseLocale();
  await bd.runAsync('INSERT OR REPLACE INTO Preference (cle, valeur) VALUES (?, ?)', [cle, String(valeur)]);
};
