export const VERSION_ACTUELLE = 3;

const MIGRATIONS = [
  `
  CREATE TABLE IF NOT EXISTS Campagne (
    id TEXT PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    avatar TEXT,
    modifieLe INTEGER NOT NULL,
    statutSync TEXT NOT NULL DEFAULT 'en_attente',
    est_supprime INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS Personnage (
    id TEXT PRIMARY KEY NOT NULL,
    campagneId TEXT NOT NULL,
    donneesChiffrees TEXT NOT NULL,
    modifieLe INTEGER NOT NULL,
    statutSync TEXT NOT NULL DEFAULT 'en_attente',
    est_supprime INTEGER DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_personnage_campagne ON Personnage (campagneId);

  CREATE TABLE IF NOT EXISTS OperationSync (
    id TEXT PRIMARY KEY NOT NULL,
    typeEntite TEXT NOT NULL,
    idEntite TEXT NOT NULL,
    operation TEXT NOT NULL,
    donneesChiffrees TEXT,
    tentatives INTEGER NOT NULL DEFAULT 0,
    derniereErreur TEXT,
    creeLe INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_operationsync_creele ON OperationSync (creeLe);

  CREATE TABLE IF NOT EXISTS Preference (
    cle TEXT PRIMARY KEY NOT NULL,
    valeur TEXT
  );
  `,
  `
  ALTER TABLE Campagne ADD COLUMN description TEXT;
  `,
  `
  CREATE TABLE IF NOT EXISTS EntreeJournal (
    id TEXT PRIMARY KEY NOT NULL,
    personnageId TEXT NOT NULL,
    dateSession TEXT NOT NULL,
    donneesChiffrees TEXT NOT NULL,
    creeLe INTEGER NOT NULL,
    statutSync TEXT NOT NULL DEFAULT 'en_attente'
  );
  CREATE INDEX IF NOT EXISTS idx_entreejournal_personnage ON EntreeJournal (personnageId);
  `,
];

export const appliquerMigrations = async (bd) => {
  const ligne = await bd.getFirstAsync('PRAGMA user_version');
  const versionDepart = ligne?.user_version ?? 0;

  if (versionDepart >= VERSION_ACTUELLE) return;

  await bd.withExclusiveTransactionAsync(async (txn) => {
    for (let v = versionDepart; v < VERSION_ACTUELLE; v++) {
      await txn.execAsync(MIGRATIONS[v]);
      await txn.execAsync(`PRAGMA user_version = ${v + 1}`);
    }
  });
};
