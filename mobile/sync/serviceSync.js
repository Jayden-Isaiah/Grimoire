import axios from "axios";
import { listerOperations, supprimerOperation, noterEchec } from "./fileSync";

const apiSync = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

const synchrosEnCours = new WeakMap();

export const pousserChangements = async (bd) => {
  const operations = await listerOperations(bd);
  let pousses = 0;
  let echoues = 0;

  for (const op of operations) {
    try {
      await apiSync.post("/sync", {
        operationId: op.id,
        typeEntite: op.typeEntite,
        idEntite: op.idEntite,
        operation: op.operation,
        donneesChiffrees: op.donneesChiffrees ?? null,
        creeLe: op.creeLe,
      });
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
      const message = axios.isAxiosError(err) && err.response?.data?.erreur
        ? `${err.response.data.erreur}: ${JSON.stringify(err.response.data.details ?? "")}`
        : err instanceof Error ? err.message : String(err);
      await noterEchec(bd, op.id, message);
    }
  }

  return { pousses, echoues };
};

export const tirerChangements = async (bd) => {
  const derniereSynchro = Number(await lirePreference(bd, "derniereSynchro")) || 0;
  const params =
    derniereSynchro > 0
      ? { depuis: new Date(derniereSynchro).toISOString() }
      : {};

  const { data: payload } = await apiSync.get("/sync", { params });
  const campagnes = Array.isArray(payload?.campagnes) ? payload.campagnes : [];
  const personnages = Array.isArray(payload?.personnages) ? payload.personnages : [];

  await bd.withExclusiveTransactionAsync(async () => {
    for (const c of campagnes) {
      await appliquerCampagneDistante(bd, c);
    }
    for (const p of personnages) {
      await appliquerPersonnageDistant(bd, p);
    }
    const horodatage = payload?.serveurTimestamp
      ? new Date(payload.serveurTimestamp).getTime() || Number(payload.serveurTimestamp)
      : Date.now();
    if (horodatage) {
      await ecrirePreference(bd, "derniereSynchro", horodatage);
    }
  });

  return {
    campagnesRecues: campagnes.length,
    personnagesRecus: personnages.length,
  };
};

export const synchroniser = async (bd) => {
  if (synchrosEnCours.has(bd)) {
    return synchrosEnCours.get(bd);
  }

  const promesse = (async () => {
    try {
      await appliquerMigrations(bd);
      const pushResult = await pousserChangements(bd);
      const pullResult = await tirerChangements(bd);
      return { ok: true, ...pushResult, ...pullResult };
    } catch (err) {
      const erreur = err instanceof Error ? err.message : String(err);
      console.error("synchroniser:", err);
      return { ok: false, erreur };
    } finally {
      synchrosEnCours.delete(bd);
    }
  })();

  synchrosEnCours.set(bd, promesse);
  return promesse;
};