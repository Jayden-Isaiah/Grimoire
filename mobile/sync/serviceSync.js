import { STATUTS_SYNC } from '../constants';
import { obtenirBaseLocale } from '../database/baseLocale';
import {
  changerStatutCampagne,
  enregistrerCampagneLocale,
  retirerCampagneLocale,
} from '../database/campagnesLocales';
import {
  changerStatutSync,
  enregistrerPersonnageLocal,
  retirerPersonnageLocal,
} from '../database/personnagesLocaux';
import { changerStatutEntree, enregistrerEntreeLocale, retirerEntreeLocale } from '../database/journalLocal';
import { ecrirePreference, lirePreference } from '../database/preferencesLocales';
import api, { estErreurReseau, messageErreur } from '../services/api';
import { aDesOperationsEnAttente, listerOperations, noterEchec, supprimerOperation } from './fileSync';
import { ISSUES, TYPES_ENTITE, construireRequete, interpreterReponse } from './politiqueConflit';

const CLE_DERNIERE_SYNCHRO = 'derniereSynchro';

let synchroEnCours = null;

const ACTIONS_LOCALES = {
  [TYPES_ENTITE.CAMPAGNE]: { changerStatut: changerStatutCampagne, retirer: retirerCampagneLocale },
  [TYPES_ENTITE.PERSONNAGE]: { changerStatut: changerStatutSync, retirer: retirerPersonnageLocal },
  [TYPES_ENTITE.ENTREE_JOURNAL]: { changerStatut: changerStatutEntree, retirer: retirerEntreeLocale },
};

const changerStatut = (operation, statut) =>
  ACTIONS_LOCALES[operation.typeEntite].changerStatut(operation.idEntite, statut);

const retirerLocalement = (operation) => ACTIONS_LOCALES[operation.typeEntite].retirer(operation.idEntite);

const envoyer = async (operation) => {
  const { methode, url, corps } = construireRequete(operation);
  try {
    const reponse = await api.request({ method: methode, url, data: corps });
    return { statut: reponse.status, corps: reponse.data };
  } catch (erreur) {
    if (estErreurReseau(erreur)) throw erreur;
    if (!erreur.response) throw erreur;
    return { statut: erreur.response.status, corps: erreur.response.data };
  }
};

const traiterOperation = async (operation) => {
  const { statut, corps } = await envoyer(operation);
  const issue = interpreterReponse(operation, statut, corps);

  if (issue === ISSUES.REESSAYER_PLUS_TARD) {
    await noterEchec(operation.id, corps?.erreur ?? `Erreur ${statut}`);
    return false;
  }

  await supprimerOperation(operation.id);
  const resteAEnvoyer = await aDesOperationsEnAttente(operation.idEntite);

  if (issue === ISSUES.REUSSIE) {
    if (!resteAEnvoyer) await changerStatut(operation, STATUTS_SYNC.SYNCHRONISE);
  } else if (issue === ISSUES.VERSION_SERVEUR) {
    await enregistrerPersonnageLocal(corps.versionServeur, STATUTS_SYNC.SYNCHRONISE);
  } else if (issue === ISSUES.ENTITE_DISPARUE) {
    await retirerLocalement(operation);
  } else {
    await changerStatut(operation, STATUTS_SYNC.ERREUR);
  }
  return true;
};

export const pousserChangements = async () => {
  const operations = await listerOperations();
  let pousses = 0;

  for (const operation of operations) {
    try {
      const continuer = await traiterOperation(operation);
      if (!continuer) break;
      pousses += 1;
    } catch (erreur) {
      await noterEchec(operation.id, messageErreur(erreur));
      break;
    }
  }

  return { pousses, restantes: operations.length - pousses };
};

export const tirerChangements = async () => {
  const depuis = (await lirePreference(CLE_DERNIERE_SYNCHRO)) ?? '0';
  const { data } = await api.get('/sync', { params: { depuis } });
  const campagnes = data?.campagnes ?? [];
  const personnages = data?.personnages ?? [];
  const entreesJournal = data?.entreesJournal ?? [];

  for (const campagne of campagnes) {
    if (await aDesOperationsEnAttente(campagne.id)) continue;
    if (campagne.supprime) {
      await retirerCampagneLocale(campagne.id);
    } else {
      const { supprime, ...donnees } = campagne;
      await enregistrerCampagneLocale(donnees, STATUTS_SYNC.SYNCHRONISE);
    }
  }

  for (const personnage of personnages) {
    if (await aDesOperationsEnAttente(personnage.id)) continue;
    if (personnage.supprime) {
      await retirerPersonnageLocal(personnage.id);
    } else {
      const { supprime, ...donnees } = personnage;
      await enregistrerPersonnageLocal(donnees, STATUTS_SYNC.SYNCHRONISE);
    }
  }

  for (const entree of entreesJournal) {
    if (await aDesOperationsEnAttente(entree.id)) continue;
    await enregistrerEntreeLocale(entree, STATUTS_SYNC.SYNCHRONISE);
  }

  if (data?.serveurTimestamp) {
    await ecrirePreference(CLE_DERNIERE_SYNCHRO, data.serveurTimestamp);
  }

  return {
    campagnesRecues: campagnes.length,
    personnagesRecus: personnages.length,
    entreesRecues: entreesJournal.length,
  };
};

export const synchroniser = () => {
  if (synchroEnCours) return synchroEnCours;

  synchroEnCours = (async () => {
    try {
      await obtenirBaseLocale();
      const envoi = await pousserChangements();
      const reception = await tirerChangements();
      return { ok: true, ...envoi, ...reception };
    } catch (erreur) {
      return { ok: false, erreur: messageErreur(erreur) };
    } finally {
      synchroEnCours = null;
    }
  })();

  return synchroEnCours;
};
