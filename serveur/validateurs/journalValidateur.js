// Validation d'une entrée de journal (POST /personnages/:id/journal). Responsable : Jayden.
// Règles du Livrable 1 (section 5) : titre et contenu requis, date valide.
// Les mêmes règles sont imposées par les CHECK de bd/schema.sql.
//
// Retour : { valide: boolean, erreurs: { champ: 'message' } }
// Le mobile affiche erreurs.titre sous le champ Titre, etc.
import { estDateValide, estTexteNonVide, estUuid, resultat } from './regles.js';

export const TITRE_MAX = 100; // = VARCHAR(100) dans schema.sql

// Réexporté pour les fichiers qui l'importaient déjà d'ici
export { estDateValide };

export const validerEntreeJournal = (donnees) => {
  const { id, titre, contenu, dateSession } = donnees ?? {};
  const erreurs = {};

  // L'id vient du téléphone (offline first) : il doit être un UUID
  if (!estUuid(id)) {
    erreurs.id = 'Identifiant UUID requis';
  }

  if (!estTexteNonVide(titre)) {
    erreurs.titre = 'Le titre est requis';
  } else if (titre.trim().length > TITRE_MAX) {
    erreurs.titre = `Le titre ne doit pas dépasser ${TITRE_MAX} caractères`;
  }

  if (!estTexteNonVide(contenu)) {
    erreurs.contenu = 'Le contenu est requis';
  }

  if (!estDateValide(dateSession)) {
    erreurs.dateSession = 'Date de session invalide (format AAAA-MM-JJ)';
  }

  return resultat(erreurs);
};
