export const ajouterOperation = async (bd, operation) => {
    try {
        const date = new Date().toISOString();
        await bd.execAsync(`
            INSERT INTO OperationSync (
                id, 
                typeEntite, 
                idEntite, 
                operation, 
                donneesChiffrees, 
                creeLe
            ) VALUES (?, ?, ?, ?, ?, ?)
        `, [
            operation.id,
            operation.typeEntite,
            operation.idEntite,
            operation.operation,
            operation.donneesChiffrees,
            date
        ]);
    } catch (err) {
        console.log(err);
    }
};

export const listerOperations = async (bd) => {
    try {
        const listesOperations = await bd.execAsync(`
            SELECT * FROM OperationSync
        `);
        return listesOperations;
    } catch (err) {
        console.log(err);
        return [];
    }
};

export const compterOperations = async (bd) => {
    try {
        const conteOperations = await bd.execAsync(`
            SELECT COUNT(id) FROM OperationSync
        `);
        return conteOperations;
    } catch (err) {
        console.log(err);
        return 0;
    }
};

export const supprimerOperation = async (bd, id) => {
    try {
        await bd.execAsync(`
            DELETE * FROM OperationSync WHERE id = ?;
        `, [id]);
    } catch (err) {
        console.log(err);
    }
};

export const noterEchec = async (bd, id, message) => {
    try {
        await bd.execAsync(`
            UPDATE OperationSync 
            SET derniereErreur = ? 
            WHERE id = ?;
        `, [message, id]);
    } catch (err) {
        console.log(err);
    }
};