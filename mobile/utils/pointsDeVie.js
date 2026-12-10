import { trouverClasse } from '../constants/classes';
import { calculerModificateur } from './caracteristiques';

export const calculerPvMax = (nomClasse, niveau, constitution) => {
  const classe = trouverClasse(nomClasse);
  if (!classe || !Number.isInteger(niveau) || niveau < 1 || !Number.isInteger(constitution)) {
    return NaN;
  }
  const modificateur = calculerModificateur(constitution);
  const premierNiveau = Math.max(1, classe.deVie + modificateur);
  const parNiveauSuivant = Math.max(1, classe.deVie / 2 + 1 + modificateur);
  return premierNiveau + (niveau - 1) * parNiveauSuivant;
};

export const appliquerDegats = (pvActuels, montant) => Math.max(0, pvActuels - montant);

export const appliquerSoins = (pvActuels, pvMax, montant) => Math.min(pvMax, pvActuels + montant);

export const calculerMonteeNiveau = (personnage) => {
  if (personnage.niveau >= 20) return null;
  const niveau = personnage.niveau + 1;
  const pvMax = calculerPvMax(personnage.classe, niveau, personnage.constitution);
  if (Number.isNaN(pvMax)) return null;
  const gain = pvMax - personnage.pvMax;
  return { niveau, pvMax, pvActuels: Math.min(pvMax, Math.max(0, personnage.pvActuels + gain)) };
};
