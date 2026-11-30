import { CARACTERISTIQUES } from '../constants';
import { trouverClasse } from '../constants/classes';

export const TABLEAU_STANDARD = [15, 14, 13, 12, 10, 8];

export const BUDGET_ACHAT = 27;

const COUTS_ACHAT = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

const ORDRE_PAR_DEFAUT = CARACTERISTIQUES.map(({ cle }) => cle);

export const repartirTableauStandard = (nomClasse) => {
  const ordre = trouverClasse(nomClasse)?.priorites ?? ORDRE_PAR_DEFAUT;
  return Object.fromEntries(ordre.map((cle, index) => [cle, TABLEAU_STANDARD[index]]));
};

export const lancer4d6 = (aleatoire = Math.random) => {
  const des = Array.from({ length: 4 }, () => Math.floor(aleatoire() * 6) + 1);
  const [premier, deuxieme, troisieme] = des.sort((a, b) => b - a);
  return premier + deuxieme + troisieme;
};

export const genererParLancers = (aleatoire = Math.random) =>
  Object.fromEntries(ORDRE_PAR_DEFAUT.map((cle) => [cle, lancer4d6(aleatoire)]));

export const calculerCoutAchat = (valeurs) => {
  let total = 0;
  for (const cle of ORDRE_PAR_DEFAUT) {
    const cout = COUTS_ACHAT[valeurs[cle]];
    if (cout === undefined) {
      return null;
    }
    total += cout;
  }
  return total;
};
