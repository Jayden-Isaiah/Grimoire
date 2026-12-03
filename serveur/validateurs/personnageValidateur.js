// Validation d'un personnage (POST /personnages et PATCH /personnages/:id).
// Responsable : Jayden.
//
// Mêmes règles et mêmes messages que mobile/utils/validation.js : le formulaire
// et l'API refusent exactement les mêmes données (Livrable 1, section 9.4 :
// « Validation effectuée dans le mobile et dans l'API »). Les CHECK de
// bd/schema.sql sont un dernier filet de sécurité.
//
// Retour de chaque fonction : { valide: boolean, erreurs: { champ: 'message' } }
import {
  estDateHeureIso, estEntierEntre, estTexteNonVide, estUuid, longueurTexte, resultat,
} from './regles.js';

/** Clés des six caractéristiques (mêmes noms que les colonnes et que le mobile). */
export const CARACTERISTIQUES = ['force', 'dexterite', 'constitution', 'intelligence', 'sagesse', 'charisme'];

/** Champs qu'un PATCH a le droit de modifier (jamais id, campagneId ni creeLe). */
export const CHAMPS_MODIFIABLES = [
  'nom', 'race', 'classe', 'niveau', 'pvMax', 'pvActuels', ...CARACTERISTIQUES, 'biographie', 'image',
];

const TEXTE_COURT_MAX = 40; // race et classe : VARCHAR(40)
const PV_MAX_LIMITE = 999; // même limite que le mobile
const BIOGRAPHIE_MAX = 5000;
const IMAGE_MAX = 2048; // VARCHAR(2048)

/**
 * Valide la fiche COMPLÈTE d'un personnage (tous les champs de jeu).
 * Utilisée telle quelle pour la création, et sur la fiche fusionnée pour un PATCH.
 */
export const validerPersonnage = (personnage) => {
  const p = personnage ?? {};
  const erreurs = {};

  if (longueurTexte(p.nom) < 2 || longueurTexte(p.nom) > 40) {
    erreurs.nom = 'Le nom doit contenir entre 2 et 40 caractères.';
  }

  // Classes et races : texte requis. La liste fermée est gérée par le mobile
  // (SelecteurClasse, SelecteurOptions) ; l'API accepte aussi une valeur libre.
  if (!estTexteNonVide(p.race)) {
    erreurs.race = 'La race est requise.';
  } else if (longueurTexte(p.race) > TEXTE_COURT_MAX) {
    erreurs.race = `${TEXTE_COURT_MAX} caractères maximum.`;
  }
  if (!estTexteNonVide(p.classe)) {
    erreurs.classe = 'La classe est requise.';
  } else if (longueurTexte(p.classe) > TEXTE_COURT_MAX) {
    erreurs.classe = `${TEXTE_COURT_MAX} caractères maximum.`;
  }

  if (!estEntierEntre(p.niveau, 1, 20)) {
    erreurs.niveau = 'Entre 1 et 20.';
  }
  if (!estEntierEntre(p.pvMax, 1, PV_MAX_LIMITE)) {
    erreurs.pvMax = 'Au moins 1.';
  }
  // PV actuels toujours entre 0 et les PV max (Livrable 1, P1 « Modifier les PV »)
  if (!estEntierEntre(p.pvActuels, 0, Number.isInteger(p.pvMax) ? p.pvMax : PV_MAX_LIMITE)) {
    erreurs.pvActuels = 'Entre 0 et les PV max.';
  }

  for (const cle of CARACTERISTIQUES) {
    if (!estEntierEntre(p[cle], 1, 20)) {
      erreurs[cle] = 'Entre 1 et 20.';
    }
  }

  // Champs facultatifs : absents, null, ou du texte de taille raisonnable
  if (p.biographie != null && (typeof p.biographie !== 'string' || p.biographie.length > BIOGRAPHIE_MAX)) {
    erreurs.biographie = `${BIOGRAPHIE_MAX} caractères maximum.`;
  }
  if (p.image != null && (!estTexteNonVide(p.image) || p.image.length > IMAGE_MAX)) {
    erreurs.image = 'Image invalide.';
  }

  return resultat(erreurs);
};

/**
 * Création (POST /personnages) : la fiche complète + les identifiants fournis
 * par le téléphone (offline first : l'id est généré sur l'appareil).
 */
export const validerNouveauPersonnage = (donnees) => {
  const { erreurs } = validerPersonnage(donnees);

  if (!estUuid(donnees?.id)) {
    erreurs.id = 'Identifiant UUID requis';
  }
  if (!estUuid(donnees?.campagneId)) {
    erreurs.campagneId = 'Campagne requise';
  }

  return resultat(erreurs);
};

/**
 * Forme d'une modification (PATCH) AVANT la fusion avec la fiche enregistrée :
 * au moins un champ, seulement des champs modifiables, modifieLe au format ISO.
 * Les valeurs elles-mêmes sont vérifiées ensuite par validerPersonnage, sur la
 * fiche fusionnée (ex. pvActuels comparé aux PV max déjà enregistrés).
 */
export const validerModification = (changements) => {
  const erreurs = {};

  if (!changements || typeof changements !== 'object' || Array.isArray(changements)) {
    return resultat({ corps: 'Objet JSON requis' });
  }

  const cles = Object.keys(changements).filter((cle) => cle !== 'modifieLe');
  if (cles.length === 0) {
    erreurs.corps = 'Aucun champ à modifier';
  }
  for (const cle of cles) {
    if (!CHAMPS_MODIFIABLES.includes(cle)) {
      erreurs[cle] = 'Ce champ ne peut pas être modifié.';
    }
  }

  // modifieLe : moment de la modification SUR LE TÉLÉPHONE (sert à la politique de conflit)
  if (changements.modifieLe !== undefined && !estDateHeureIso(changements.modifieLe)) {
    erreurs.modifieLe = 'Date ISO requise (ex. 2026-11-30T14:05:00.000Z).';
  }

  return resultat(erreurs);
};
