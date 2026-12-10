import { estUuid, longueurTexte } from './regles.js';

const AVATARS = ['epee', 'dragon', 'chateau', 'grimoire', 'crane', 'etoile'];

export const validerCampagne = (donnees) => {
  const erreurs = {};

  if (donnees.id !== undefined && !estUuid(donnees.id)) {
    erreurs.id = 'Identifiant invalide.';
  }
  if (longueurTexte(donnees.nom) < 2 || longueurTexte(donnees.nom) > 60) {
    erreurs.nom = 'Le nom doit contenir entre 2 et 60 caractères.';
  }
  if (!AVATARS.includes(donnees.avatar)) {
    erreurs.avatar = 'Choisissez un avatar.';
  }
  if (donnees.description !== undefined && donnees.description !== null && typeof donnees.description !== 'string') {
    erreurs.description = 'Description invalide.';
  }

  return { valide: Object.keys(erreurs).length === 0, erreurs };
};

/**
 * Validation d'un PATCH /campagnes/:id : seuls les champs envoyés sont vérifiés,
 * mais il en faut au moins un parmi nom, description et avatar.
 */
export const validerModificationCampagne = (donnees) => {
  const erreurs = {};
  const champs = ['nom', 'description', 'avatar'].filter((champ) => donnees?.[champ] !== undefined);

  if (champs.length === 0) {
    erreurs.corps = 'Aucun champ à modifier.';
    return { valide: false, erreurs };
  }
  if (donnees.nom !== undefined && (longueurTexte(donnees.nom) < 2 || longueurTexte(donnees.nom) > 60)) {
    erreurs.nom = 'Le nom doit contenir entre 2 et 60 caractères.';
  }
  if (donnees.avatar !== undefined && !AVATARS.includes(donnees.avatar)) {
    erreurs.avatar = 'Choisissez un avatar.';
  }
  if (donnees.description !== undefined && donnees.description !== null && typeof donnees.description !== 'string') {
    erreurs.description = 'Description invalide.';
  }

  return { valide: Object.keys(erreurs).length === 0, erreurs };
};
