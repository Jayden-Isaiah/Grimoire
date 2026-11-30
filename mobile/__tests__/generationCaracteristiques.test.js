import {
  BUDGET_ACHAT,
  calculerCoutAchat,
  genererParLancers,
  lancer4d6,
  repartirTableauStandard,
} from '../utils/generationCaracteristiques';

describe('repartirTableauStandard', () => {
  it('place les meilleures valeurs dans les caractéristiques importantes de la classe', () => {
    expect(repartirTableauStandard('Magicien')).toEqual({
      intelligence: 15,
      constitution: 14,
      dexterite: 13,
      sagesse: 12,
      charisme: 10,
      force: 8,
    });
  });

  it('utilise l’ordre habituel sans classe choisie', () => {
    expect(repartirTableauStandard('')).toEqual({
      force: 15,
      dexterite: 14,
      constitution: 13,
      intelligence: 12,
      sagesse: 10,
      charisme: 8,
    });
  });
});

describe('lancer4d6', () => {
  it('garde les trois meilleurs dés sur quatre', () => {
    const valeurs = [0.99, 0.5, 0.0, 0.7];
    let index = 0;
    expect(lancer4d6(() => valeurs[index++])).toBe(6 + 5 + 4);
  });

  it('donne toujours un résultat entre 3 et 18', () => {
    expect(lancer4d6(() => 0)).toBe(3);
    expect(lancer4d6(() => 0.9999)).toBe(18);
  });
});

describe('genererParLancers', () => {
  it('donne une valeur à chacune des six caractéristiques', () => {
    expect(Object.keys(genererParLancers(() => 0.5))).toHaveLength(6);
  });
});

describe('calculerCoutAchat', () => {
  it('donne exactement le budget pour le tableau standard', () => {
    expect(calculerCoutAchat(repartirTableauStandard('Guerrier'))).toBe(BUDGET_ACHAT);
  });

  it('retourne null si une valeur est hors de 8 à 15', () => {
    expect(calculerCoutAchat({ force: 16, dexterite: 8, constitution: 8, intelligence: 8, sagesse: 8, charisme: 8 })).toBeNull();
  });
});
