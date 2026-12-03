import { obtenirBaseLocale } from './baseLocale';

const bd = null;
if (!bd) {
    bd = obtenirBaseLocale();
}

export const listerCampagnesLocales = async () => {
    try {
        const listesCampagnes = await bd.execAsync(`
            SELECT * FROM Campagne WHERE est_supprime = 0;
        `);

        return listesCampagnes;
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const enregistrerCampagneLocale = async (campagne) => {
    try {
        const avatar = campagne?.avatar || null;
        const date = new Date().toISOString();
        await bd.execAsync(`
            INSERT INTO Campagne (id, nom, avatar, modifieLe) 
            VALUES (?, ?, ?, ?)
        `, [campagne.id, campagne.nom, avatar, date]);
    } catch (err) {
        console.log(err);
    }
};