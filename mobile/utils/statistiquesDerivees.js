import { calculerModificateur } from './caracteristiques';

export const calculerBonusMaitrise = (niveau) => Math.ceil(niveau / 4) + 1;

export const calculerClasseArmureBase = (dexterite) => 10 + calculerModificateur(dexterite);

export const calculerInitiative = (dexterite) => calculerModificateur(dexterite);
