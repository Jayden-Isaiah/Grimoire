import * as SQLite from 'expo-sqlite';
import { appliquerMigrations } from './migrations';

const NOM_BASE = 'grimoire.db';

const TABLES = ['OperationSync', 'EntreeJournal', 'Personnage', 'Campagne', 'Preference'];

let bd = null;

export async function ouvrirBaseLocale() {
  const db = await SQLite.openDatabaseAsync(NOM_BASE);
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await appliquerMigrations(db);
  return db;
}

export function obtenirBaseLocale() {
  if (!bd) {
    bd = ouvrirBaseLocale().catch((erreur) => {
      bd = null;
      throw erreur;
    });
  }
  return bd;
}

export async function viderBaseLocale() {
  const db = await obtenirBaseLocale();
  await db.withExclusiveTransactionAsync(async (txn) => {
    for (const table of TABLES) {
      await txn.runAsync(`DELETE FROM ${table}`);
    }
  });
}