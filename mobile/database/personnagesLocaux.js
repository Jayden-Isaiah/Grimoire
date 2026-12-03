import { obtenirBaseLocale } from './baseLocale';
import { chiffrer, dechiffrer } from '../securite/chiffrement';

const bd = null;
if (!bd) {
    bd = obtenirBaseLocale();
}

export const listerPersonnagesLocaux = async (campagneId) => {
    try {
        const listesPersonnages = await bd.execAsync(`
            SELECT * FROM Personnage WHERE est_supprime = 0 AND campagneId = ?;
        `, [campagneId]);

        return listesPersonnages;
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const trouverPersonnageLocal = async (id) => {
    try {
        const listesPersonnages = await bd.execAsync(`
            SELECT * FROM Personnage WHERE est_supprime = 0 AND id = ?;
        `, [id]);

        listesPersonnages.donneesChiffrees = dechiffrer(listesPersonnages.donneesChiffrees);

        return listesPersonnages;
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const creerPersonnageLocal = async (personnage) => {
    try {
        const donneesChiffrees = chiffrer(personnage.donneesChiffrees);
        const date = new Date().toISOString();
        await bd.execAsync(`
            INSERT INTO Personnage (
                id, 
                campagneId, 
                donneesChiffrees, 
                modifieLe
            ) VALUES (?, ?, ?, ?)
        `, [personnage.id, personnage.campagneId, donneesChiffrees, date]);
    } catch (err) {
        console.log(err);
    }
};

export const enregistrerPersonnageServeur = async (personnage) => {
    try {
        const date = new Date().toISOString();
        const message = 'synced';
        await bd.execAsync(`
            INSERT INTO Personnage (
                id, 
                campagneId, 
                donneesChiffrees,
                statutSync, 
                modifieLe
            ) VALUES (?, ?, ?, ?)
        `, [
            personnage.id, 
            personnage.campagneId, 
            personnage.donneesChiffrees, 
            message, 
            date
        ]);
    } catch (err) {
        console.log(err);
    }
};

export const changerStatutSync = async (id, statutSync) => {
    try {
        await bd.execAsync(`
            UPDATE Personnage SET statutSync = ? WHERE id = ?;
        `, [statutSync, id]);
    } catch (err) {
        console.log(err);
    }
};