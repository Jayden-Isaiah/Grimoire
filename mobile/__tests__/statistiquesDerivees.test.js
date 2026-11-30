import { calculerBonusMaitrise, calculerClasseArmureBase, calculerInitiative } from '../utils/statistiquesDerivees';

describe('calculerBonusMaitrise', () => {
  it.each([
    [1, 2],
    [4, 2],
    [5, 3],
    [9, 4],
    [13, 5],
    [17, 6],
    [20, 6],
  ])('au niveau %i, le bonus est de +%i', (niveau, attendu) => {
    expect(calculerBonusMaitrise(niveau)).toBe(attendu);
  });
});

describe('calculerClasseArmureBase', () => {
  it('ajoute le modificateur de Dextérité à 10', () => {
    expect(calculerClasseArmureBase(14)).toBe(12);
    expect(calculerClasseArmureBase(10)).toBe(10);
    expect(calculerClasseArmureBase(8)).toBe(9);
  });
});

describe('calculerInitiative', () => {
  it('est égale au modificateur de Dextérité', () => {
    expect(calculerInitiative(16)).toBe(3);
    expect(calculerInitiative(9)).toBe(-1);
  });
});
