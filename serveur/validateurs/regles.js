// Petites fonctions de validation réutilisées par plusieurs validateurs. Responsable : Jayden.
// Les validateurs du journal et des personnages s'en servent, pour que les mêmes
// règles s'écrivent une seule fois.

// UUID v1 à v8 (le mobile génère des v4 avec expo-crypto)
const FORMAT_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Vrai pour un identifiant au format UUID (ex. « 3f2b…-…-4…-a…-… »). */
export const estUuid = (valeur) => typeof valeur === 'string' && FORMAT_UUID.test(valeur);

/** Vrai pour du texte qui contient autre chose que des espaces. */
export const estTexteNonVide = (valeur) => typeof valeur === 'string' && valeur.trim() !== '';

/** Longueur sans les espaces du début et de la fin (0 si ce n'est pas du texte). */
export const longueurTexte = (valeur) => (typeof valeur === 'string' ? valeur.trim().length : 0);

/**
 * Vrai pour un nombre ENTIER compris entre min et max (inclus).
 * Refuse le texte « 3 » : le mobile envoie de vrais nombres (convertirFormulaire).
 */
export const estEntierEntre = (valeur, min, max) =>
  Number.isInteger(valeur) && valeur >= min && valeur <= max;

/** Vrai pour une vraie date « AAAA-MM-JJ » (refuse 2026-02-30, 2026-13-01…). */
export const estDateValide = (valeur) => {
  if (typeof valeur !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false;

  const [annee, mois, jour] = valeur.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  // JavaScript « corrige » le 30 février en 2 mars : si la date a changé, elle était invalide
  return date.getUTCFullYear() === annee && date.getUTCMonth() === mois - 1 && date.getUTCDate() === jour;
};

/**
 * Vrai pour une date-heure complète au format ISO 8601, celle de
 * new Date().toISOString() : « 2026-11-30T14:05:00.000Z ».
 */
export const estDateHeureIso = (valeur) =>
  typeof valeur === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(valeur) &&
  !Number.isNaN(Date.parse(valeur));

/** Format de réponse commun : { valide, erreurs }. */
export const resultat = (erreurs) => ({ valide: Object.keys(erreurs).length === 0, erreurs });
