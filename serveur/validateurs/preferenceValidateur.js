// Validation de PUT /preferences. Responsable : Sarragossa.
// Les thèmes permis sont ceux de l'ENUM de PreferenceUtilisateur (bd/schema.sql).
export const THEMES = ['PARCHEMIN', 'DONJON', 'ARCANE'];

/** Le mobile envoie « parchemin » en minuscules : on accepte les deux écritures. */
export const normaliserTheme = (theme) => (typeof theme === 'string' ? theme.trim().toUpperCase() : null);

export const validerPreferences = (donnees) => {
  const erreurs = {};

  if (!THEMES.includes(normaliserTheme(donnees?.theme))) {
    erreurs.theme = `Le thème doit être l'un de : ${THEMES.join(', ')}.`;
  }

  return { valide: Object.keys(erreurs).length === 0, erreurs };
};
