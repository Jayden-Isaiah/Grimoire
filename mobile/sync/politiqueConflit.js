import { versMillisecondes } from '../utils/dates';

export const TYPES_ENTITE = {
  CAMPAGNE: 'Campagne',
  PERSONNAGE: 'Personnage',
  ENTREE_JOURNAL: 'EntreeJournal',
};

export const OPERATIONS = {
  CREER: 'CREER',
  MODIFIER: 'MODIFIER',
  SUPPRIMER: 'SUPPRIMER',
};

export const ISSUES = {
  REUSSIE: 'REUSSIE',
  VERSION_SERVEUR: 'VERSION_SERVEUR',
  ENTITE_DISPARUE: 'ENTITE_DISPARUE',
  REFUSEE: 'REFUSEE',
  REESSAYER_PLUS_TARD: 'REESSAYER_PLUS_TARD',
};

const CHEMINS = {
  [TYPES_ENTITE.CAMPAGNE]: () => '/campagnes',
  [TYPES_ENTITE.PERSONNAGE]: () => '/personnages',
  [TYPES_ENTITE.ENTREE_JOURNAL]: (donnees) => `/personnages/${donnees?.personnageId}/journal`,
};

export const construireRequete = (operation) => {
  const chemin = CHEMINS[operation.typeEntite]?.(operation.donnees);
  if (!chemin) {
    throw new Error(`Type d'entité inconnu : ${operation.typeEntite}`);
  }
  switch (operation.operation) {
    case OPERATIONS.CREER:
      return { methode: 'post', url: chemin, corps: { ...operation.donnees, id: operation.idEntite } };
    case OPERATIONS.MODIFIER:
      return { methode: 'patch', url: `${chemin}/${operation.idEntite}`, corps: operation.donnees };
    case OPERATIONS.SUPPRIMER:
      return { methode: 'delete', url: `${chemin}/${operation.idEntite}`, corps: undefined };
    default:
      throw new Error(`Opération inconnue : ${operation.operation}`);
  }
};

export const interpreterReponse = (operation, statut, corps) => {
  if (statut >= 200 && statut < 300) return ISSUES.REUSSIE;
  if (statut === 409 && operation.operation === OPERATIONS.MODIFIER && corps?.versionServeur) {
    return ISSUES.VERSION_SERVEUR;
  }
  if (statut === 410) return ISSUES.ENTITE_DISPARUE;
  if (statut === 404) {
    return operation.operation === OPERATIONS.SUPPRIMER ? ISSUES.REUSSIE : ISSUES.ENTITE_DISPARUE;
  }
  if (statut === 401 || statut === 408 || statut === 429 || statut >= 500) return ISSUES.REESSAYER_PLUS_TARD;
  return ISSUES.REFUSEE;
};

export const choisirVersion = (versionLocale, versionServeur) =>
  (versMillisecondes(versionLocale?.modifieLe) ?? 0) > (versMillisecondes(versionServeur?.modifieLe) ?? 0)
    ? versionLocale
    : versionServeur;
