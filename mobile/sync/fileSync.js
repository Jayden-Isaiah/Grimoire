export const ajouterOperation = async (bd, operation) => {
  try {
    const creeLe = Date.now();
    await bd.runAsync(
      `
      INSERT INTO OperationSync (
        id,
        typeEntite,
        idEntite,
        operation,
        donneesChiffrees,
        creeLe
      ) VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        operation.id,
        operation.typeEntite,
        operation.idEntite,
        operation.operation,
        operation.donneesChiffrees ?? null,
        creeLe,
      ]
    );
  } catch (err) {
    console.error("ajouterOperation:", err);
    throw err;
  }
};

export const listerOperations = async (bd) => {
  try {
    return await bd.getAllAsync(
      `SELECT * FROM OperationSync ORDER BY creeLe ASC`
    );
  } catch (err) {
    console.error("listerOperations:", err);
    return [];
  }
};

export const compterOperations = async (bd) => {
  try {
    const row = await bd.getFirstAsync(
      `SELECT COUNT(id) AS total FROM OperationSync`
    );
    return row?.total ?? 0;
  } catch (err) {
    console.error("compterOperations:", err);
    return 0;
  }
};

export const supprimerOperation = async (bd, id) => {
  try {
    await bd.runAsync(`DELETE FROM OperationSync WHERE id = ?`, [id]);
  } catch (err) {
    console.error("supprimerOperation:", err);
    throw err;
  }
};

export const noterEchec = async (bd, id, message) => {
  try {
    await bd.runAsync(
      `
      UPDATE OperationSync
      SET derniereErreur = ?,
          tentatives = tentatives + 1
      WHERE id = ?
      `,
      [message, id]
    );
  } catch (err) {
    console.error("noterEchec:", err);
    throw err;
  }
};