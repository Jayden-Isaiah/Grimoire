import {
  ISSUES,
  OPERATIONS,
  TYPES_ENTITE,
  choisirVersion,
  construireRequete,
  interpreterReponse,
} from '../sync/politiqueConflit';
import { versMillisecondes } from '../utils/dates';

const operation = (typeEntite, type, donnees = null) => ({
  typeEntite,
  idEntite: 'abc',
  operation: type,
  donnees,
});

describe('construireRequete', () => {
  it('crée une campagne avec un POST qui contient son id', () => {
    const requete = construireRequete(operation(TYPES_ENTITE.CAMPAGNE, OPERATIONS.CREER, { nom: 'Nord' }));
    expect(requete).toEqual({ methode: 'post', url: '/campagnes', corps: { nom: 'Nord', id: 'abc' } });
  });

  it('modifie un personnage avec un PATCH sur son id', () => {
    const donnees = { pvActuels: 5, modifieLe: '2026-12-10T14:00:00.000Z' };
    const requete = construireRequete(operation(TYPES_ENTITE.PERSONNAGE, OPERATIONS.MODIFIER, donnees));
    expect(requete).toEqual({ methode: 'patch', url: '/personnages/abc', corps: donnees });
  });

  it('supprime un personnage avec un DELETE sans corps', () => {
    const requete = construireRequete(operation(TYPES_ENTITE.PERSONNAGE, OPERATIONS.SUPPRIMER));
    expect(requete).toEqual({ methode: 'delete', url: '/personnages/abc', corps: undefined });
  });

  it('ajoute une entrée de journal sous son personnage', () => {
    const donnees = { personnageId: 'p1', titre: 'Embuscade', contenu: 'Des gobelins', dateSession: '2026-12-10' };
    const requete = construireRequete(operation(TYPES_ENTITE.ENTREE_JOURNAL, OPERATIONS.CREER, donnees));
    expect(requete).toEqual({ methode: 'post', url: '/personnages/p1/journal', corps: { ...donnees, id: 'abc' } });
  });

  it('refuse un type ou une opération inconnus', () => {
    expect(() => construireRequete(operation('Dragon', OPERATIONS.CREER))).toThrow();
    expect(() => construireRequete(operation(TYPES_ENTITE.CAMPAGNE, 'VOLER'))).toThrow();
  });
});

describe('interpreterReponse', () => {
  const creer = operation(TYPES_ENTITE.PERSONNAGE, OPERATIONS.CREER);
  const modifier = operation(TYPES_ENTITE.PERSONNAGE, OPERATIONS.MODIFIER);
  const supprimer = operation(TYPES_ENTITE.PERSONNAGE, OPERATIONS.SUPPRIMER);

  it('considère 200, 201 et 204 comme réussis', () => {
    expect(interpreterReponse(creer, 201)).toBe(ISSUES.REUSSIE);
    expect(interpreterReponse(creer, 200)).toBe(ISSUES.REUSSIE);
    expect(interpreterReponse(supprimer, 204)).toBe(ISSUES.REUSSIE);
  });

  it('garde la version du serveur sur un conflit 409 de PATCH', () => {
    expect(interpreterReponse(modifier, 409, { versionServeur: { id: 'abc' } })).toBe(ISSUES.VERSION_SERVEUR);
  });

  it('considère un 409 de création comme refusé', () => {
    expect(interpreterReponse(creer, 409, { erreur: 'Identifiant déjà utilisé' })).toBe(ISSUES.REFUSEE);
  });

  it('retire la copie locale si le serveur a supprimé l’entité', () => {
    expect(interpreterReponse(creer, 410)).toBe(ISSUES.ENTITE_DISPARUE);
    expect(interpreterReponse(modifier, 404)).toBe(ISSUES.ENTITE_DISPARUE);
  });

  it('considère un DELETE déjà absent comme réussi', () => {
    expect(interpreterReponse(supprimer, 404)).toBe(ISSUES.REUSSIE);
  });

  it('réessaie plus tard sur 401 et les erreurs du serveur', () => {
    expect(interpreterReponse(creer, 401)).toBe(ISSUES.REESSAYER_PLUS_TARD);
    expect(interpreterReponse(creer, 500)).toBe(ISSUES.REESSAYER_PLUS_TARD);
  });

  it('refuse définitivement une donnée invalide (400)', () => {
    expect(interpreterReponse(creer, 400, { details: { nom: 'trop court' } })).toBe(ISSUES.REFUSEE);
  });
});

describe('choisirVersion', () => {
  it('garde la version la plus récente', () => {
    const locale = { nom: 'local', modifieLe: '2026-12-10T15:00:00.000Z' };
    const serveur = { nom: 'serveur', modifieLe: '2026-12-10 14:00:00.000' };
    expect(choisirVersion(locale, serveur)).toBe(locale);
    expect(choisirVersion({ ...locale, modifieLe: '2026-12-10T13:00:00.000Z' }, serveur)).toBe(serveur);
  });

  it('donne raison au serveur en cas d’égalité', () => {
    const serveur = { modifieLe: '2026-12-10 14:00:00.000' };
    expect(choisirVersion({ modifieLe: '2026-12-10T14:00:00.000Z' }, serveur)).toBe(serveur);
  });
});

describe('versMillisecondes', () => {
  it('lit une date MySQL en UTC', () => {
    expect(versMillisecondes('2026-12-10 14:00:00.000')).toBe(Date.UTC(2026, 11, 10, 14));
  });

  it('lit une date ISO et garde un nombre tel quel', () => {
    expect(versMillisecondes('2026-12-10T14:00:00.000Z')).toBe(Date.UTC(2026, 11, 10, 14));
    expect(versMillisecondes(1765375200000)).toBe(1765375200000);
  });

  it('retourne null pour une valeur absente ou invalide', () => {
    expect(versMillisecondes(null)).toBeNull();
    expect(versMillisecondes('pas une date')).toBeNull();
  });
});
