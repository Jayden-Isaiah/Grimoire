import { listerOperations, supprimerOperation } from "./fileSync";

export const pousserChangements = async (bd) => {
    const operations = await listerOperations(bd);
    let pousses = 0;
    let echoues = 0;

    for (const op of operations) {
        try {
            await envoyerOperationAuServeur(op);
            await supprimerOperation(bd, op.id);

            if (op.typeEntite === "Campagne") {
                await bd.runAsync(
                    `UPDATE Campagne SET statutSync = 'synchronise' WHERE id = ?`,
                    [op.idEntite]
                );
            } else if (op.typeEntite === "Personnage") {
                await bd.runAsync(
                    `UPDATE Personnage SET statutSync = 'synchronise' WHERE id = ?`,
                    [op.idEntite]
                );
            }

            pousses += 1;
        } catch (err) {
            echoues += 1;
            const message = err instanceof Error ? err.message : String(err);
            await noterEchec(bd, op.id, message);
        }
    }

    return { pousses, echoues };
};

export const tirerChangements = async (bd) => {
    const derniereSynchro = Number(await lirePreference(bd, "derniereSynchro")) || 0;
    const payload = await recupererChangementsDepuisServeur(derniereSynchro);

    const campagnes = payload.campagnes ?? [];
    const personnages = payload.personnages ?? [];

    await bd.withExclusiveTransactionAsync(async () => {
        for (const c of campagnes) {
            await appliquerCampagneDistante(bd, c);
        }
        for (const p of personnages) {
            await appliquerPersonnageDistant(bd, p);
        }
        if (payload.serveurTimestamp) {
            await ecrirePreference(bd, "derniereSynchro", payload.serveurTimestamp);
        }
    });

    return {
        campagnesRecues: campagnes.length,
        personnagesRecus: personnages.length,
    };
};

let synchroEnCours = null;

export const synchroniser = async (bd) => {
    if (synchroEnCours) {
        return synchroEnCours;
    }

    synchroEnCours = (async () => {
        try {
            await appliquerMigrations(bd);
            const pushResult = await pousserChangements(bd);
            const pullResult = await tirerChangements(bd);
            return { ok: true, ...pushResult, ...pullResult };
        } catch (err) {
            console.error("synchroniser:", err);
            return {
                ok: false,
                erreur: err instanceof Error ? err.message : String(err),
            };
        } finally {
            synchroEnCours = null;
        }
    })();

    return synchroEnCours;
};