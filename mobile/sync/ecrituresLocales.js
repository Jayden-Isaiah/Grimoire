import { STATUTS_SYNC } from '../constants';
import { enregistrerCampagneLocale } from '../database/campagnesLocales';
import { enregistrerEntreeLocale } from '../database/journalLocal';
import {
  enregistrerPersonnageLocal,
  marquerPersonnageSupprime,
  trouverPersonnageLocal,
} from '../database/personnagesLocaux';
import { ajouterOperation } from './fileSync';
import { OPERATIONS, TYPES_ENTITE } from './politiqueConflit';
import { synchroniser } from './serviceSync';

const synchroniserEnArrierePlan = () => {
  synchroniser();
};

export const creerCampagneLocale = async (campagne) => {
  const nouvelle = { ...campagne, modifieLe: new Date().toISOString() };
  await enregistrerCampagneLocale(nouvelle, STATUTS_SYNC.EN_ATTENTE);
  await ajouterOperation({
    typeEntite: TYPES_ENTITE.CAMPAGNE,
    idEntite: campagne.id,
    operation: OPERATIONS.CREER,
    donnees: { nom: campagne.nom, description: campagne.description ?? null, avatar: campagne.avatar },
  });
  synchroniserEnArrierePlan();
  return nouvelle;
};

export const creerPersonnageLocal = async (personnage) => {
  const { statutSync, ...donnees } = personnage;
  const nouveau = { ...donnees, modifieLe: new Date().toISOString() };
  await enregistrerPersonnageLocal(nouveau, STATUTS_SYNC.EN_ATTENTE);
  await ajouterOperation({
    typeEntite: TYPES_ENTITE.PERSONNAGE,
    idEntite: personnage.id,
    operation: OPERATIONS.CREER,
    donnees,
  });
  synchroniserEnArrierePlan();
  return nouveau;
};

export const modifierPersonnageLocal = async (id, changements) => {
  const actuel = await trouverPersonnageLocal(id);
  if (!actuel) return null;
  const modifieLe = new Date().toISOString();
  const { statutSync, ...donnees } = actuel;
  const modifie = { ...donnees, ...changements, modifieLe };
  await enregistrerPersonnageLocal(modifie, STATUTS_SYNC.EN_ATTENTE);
  await ajouterOperation({
    typeEntite: TYPES_ENTITE.PERSONNAGE,
    idEntite: id,
    operation: OPERATIONS.MODIFIER,
    donnees: { ...changements, modifieLe },
  });
  synchroniserEnArrierePlan();
  return { ...modifie, statutSync: STATUTS_SYNC.EN_ATTENTE };
};

export const supprimerPersonnageLocal = async (id) => {
  await marquerPersonnageSupprime(id);
  await ajouterOperation({
    typeEntite: TYPES_ENTITE.PERSONNAGE,
    idEntite: id,
    operation: OPERATIONS.SUPPRIMER,
  });
  synchroniserEnArrierePlan();
};

export const creerEntreeJournalLocale = async (entree) => {
  const nouvelle = { ...entree, creeLe: Date.now() };
  await enregistrerEntreeLocale(nouvelle, STATUTS_SYNC.EN_ATTENTE);
  await ajouterOperation({
    typeEntite: TYPES_ENTITE.ENTREE_JOURNAL,
    idEntite: entree.id,
    operation: OPERATIONS.CREER,
    donnees: {
      personnageId: entree.personnageId,
      titre: entree.titre,
      contenu: entree.contenu,
      dateSession: entree.dateSession,
    },
  });
  synchroniserEnArrierePlan();
  return nouvelle;
};
