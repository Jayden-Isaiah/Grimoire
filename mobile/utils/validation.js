import { AVATARS, CARACTERISTIQUES } from '../constants';
import { trouverClasse } from '../constants/classes';
import { trouverRace } from '../constants/races';
import { calculerPvMax } from './pointsDeVie';

const estEntierEntre = (valeur, min, max) => Number.isInteger(valeur) && valeur >= min && valeur <= max;

const longueur = (texte) => (typeof texte === 'string' ? texte.trim().length : 0);

export const validerPersonnage = (personnage) => {
  const erreurs = {};

  if (longueur(personnage.nom) < 2 || longueur(personnage.nom) > 40) {
    erreurs.nom = 'Le nom doit contenir entre 2 et 40 caractères.';
  }
  if (!trouverRace(personnage.race)) {
    erreurs.race = 'Choisissez une race.';
  }
  if (!trouverClasse(personnage.classe)) {
    erreurs.classe = 'Choisissez une classe.';
  }
  if (!estEntierEntre(personnage.niveau, 1, 20)) {
    erreurs.niveau = 'Entre 1 et 20.';
  }
  if (!estEntierEntre(personnage.pvMax, 1, 999)) {
    erreurs.pvMax = 'Au moins 1.';
  }
  if (!estEntierEntre(personnage.pvActuels, 0, personnage.pvMax)) {
    erreurs.pvActuels = 'Entre 0 et les PV max.';
  }
  for (const { cle } of CARACTERISTIQUES) {
    if (!estEntierEntre(personnage[cle], 1, 20)) {
      erreurs[cle] = 'Entre 1 et 20.';
    }
  }

  return { valide: Object.keys(erreurs).length === 0, erreurs };
};

export const convertirFormulaire = (formulaire) => {
  const nombre = (texte) => (texte === '' ? NaN : Number(texte));
  const personnage = {
    nom: formulaire.nom.trim(),
    race: formulaire.race,
    classe: formulaire.classe,
    niveau: nombre(formulaire.niveau),
    biographie: formulaire.biographie.trim() || null,
    image: formulaire.image ?? null,
  };
  for (const { cle } of CARACTERISTIQUES) {
    personnage[cle] = nombre(formulaire[cle]);
  }
  personnage.pvMax = calculerPvMax(personnage.classe, personnage.niveau, personnage.constitution);
  personnage.pvActuels = formulaire.pvActuels === '' ? personnage.pvMax : nombre(formulaire.pvActuels);
  return personnage;
};
export const estDateValide = (valeur) => {
  if (typeof valeur !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) {
    return false;
  }
  const [annee, mois, jour] = valeur.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return date.getUTCFullYear() === annee && date.getUTCMonth() === mois - 1 && date.getUTCDate() === jour;
};

export const validerEntreeJournal = (entree) => {
  const erreurs = {};

  if (longueur(entree.titre) === 0) {
    erreurs.titre = 'Le titre est requis.';
  } else if (longueur(entree.titre) > 100) {
    erreurs.titre = '100 caractères maximum.';
  }
  if (longueur(entree.contenu) === 0) {
    erreurs.contenu = 'Le contenu est requis.';
  }
  if (!estDateValide(entree.dateSession)) {
    erreurs.dateSession = 'Date invalide (format AAAA-MM-JJ).';
  }

  return { valide: Object.keys(erreurs).length === 0, erreurs };
};

export const validerCampagne = (campagne) => {
  const erreurs = {};

  if (longueur(campagne.nom) < 2 || longueur(campagne.nom) > 60) {
    erreurs.nom = 'Le nom doit contenir entre 2 et 60 caractères.';
  }
  if (!AVATARS.includes(campagne.avatar)) {
    erreurs.avatar = 'Choisissez un avatar.';
  }

  return { valide: Object.keys(erreurs).length === 0, erreurs };
};

export const validerInscription = ({ nomAffiche, courriel, motDePasse, confirmation }) => {
  const erreurs = {};

  if (longueur(nomAffiche) < 2 || longueur(nomAffiche) > 60) {
    erreurs.nomAffiche = 'Le nom doit contenir entre 2 et 60 caractères.';
  }
  if (typeof courriel !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(courriel.trim())) {
    erreurs.courriel = 'Entrez un courriel valide.';
  }
  if (typeof motDePasse !== 'string' || motDePasse.length < 8) {
    erreurs.motDePasse = 'Au moins 8 caractères.';
  }
  if (confirmation !== motDePasse) {
    erreurs.confirmation = 'Les mots de passe ne correspondent pas.';
  }

  return { valide: Object.keys(erreurs).length === 0, erreurs };
};
