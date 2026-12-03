import { obtenirBaseLocale } from './baseLocale';

const bd = null;
if (!bd) {
    bd = obtenirBaseLocale();
}

export const lirePreference = async (cle) => {
    try {
        const listesPreferences = await bd.execAsync(`
            SELECT * FROM Preference WHERE cle = ?;
        `, [cle]);

        return listesPreferences.valeur;
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const ecrirePreference = async (cle, valeur) => {
    try {
        await bd.execAsync(`
            INSERT INTO Preference (cle, valeur) 
            VALUES (?, ?)
        `, [cle, valeur]);
    } catch (err) {
        console.log(err);
    }
};