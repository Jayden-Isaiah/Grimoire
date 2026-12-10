// Validation du paramètre ?depuis= de GET /sync. Responsable : Jayden.
//
// Deux formats acceptés, pour coller à ce que le mobile garde de sa dernière synchro :
//   ?depuis=1765263600000              → millisecondes depuis 1970 (serveurTimestamp,
//                                         c'est ce que garde sync/serviceSync.js de Kevin)
//   ?depuis=2026-12-09T06:00:00.000Z   → date ISO 8601 (serveurLe)
// Absent, vide ou 0 → première synchronisation : tout est renvoyé.
//
// Retour : { valide, erreurs, depuis } où depuis est un objet Date, ou null.
import { estDateHeureIso, resultat } from './regles.js';

export const validerSync = (query) => {
  const valeur = query?.depuis;

  // Première synchro : Kevin envoie 0 quand il n'a encore rien reçu
  if (valeur === undefined || valeur === '' || valeur === '0') {
    return { ...resultat({}), depuis: null };
  }

  if (typeof valeur === 'string' && /^\d+$/.test(valeur)) {
    return { ...resultat({}), depuis: new Date(Number(valeur)) };
  }

  if (estDateHeureIso(valeur)) {
    return { ...resultat({}), depuis: new Date(valeur) };
  }

  return {
    ...resultat({ depuis: 'Date invalide : millisecondes (ex. 1765263600000) ou ISO (ex. 2026-12-09T06:00:00.000Z).' }),
    depuis: null,
  };
};
