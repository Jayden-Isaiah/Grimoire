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
