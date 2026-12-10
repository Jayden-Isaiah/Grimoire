import { appliquerDegats, appliquerSoins, calculerMonteeNiveau, calculerPvMax } from '../utils/pointsDeVie';

describe('calculerPvMax', () => {
  it('donne le maximum du dé + CON au niveau 1', () => {
    expect(calculerPvMax('Magicien', 1, 10)).toBe(6);
    expect(calculerPvMax('Barbare', 1, 8)).toBe(11);
  });

  it('ajoute la moyenne du dé + CON à chaque niveau suivant', () => {
    expect(calculerPvMax('Guerrier', 3, 14)).toBe(28);
    expect(calculerPvMax('Clerc', 2, 15)).toBe(17);
  });

  it('donne au moins 1 PV par niveau, même avec une très faible CON', () => {
    expect(calculerPvMax('Magicien', 2, 1)).toBe(2);
  });

  it('retourne NaN pour une classe inconnue ou un niveau invalide', () => {
    expect(calculerPvMax('Chevalier', 1, 10)).toBeNaN();
    expect(calculerPvMax('Guerrier', 0, 10)).toBeNaN();
  });
});

describe('appliquerDegats et appliquerSoins', () => {
  it('retire les dégâts sans descendre sous 0', () => {
    expect(appliquerDegats(12, 5)).toBe(7);
    expect(appliquerDegats(3, 10)).toBe(0);
  });

  it('ajoute les soins sans dépasser les PV max', () => {
    expect(appliquerSoins(5, 20, 4)).toBe(9);
    expect(appliquerSoins(18, 20, 10)).toBe(20);
  });
});

describe('calculerMonteeNiveau', () => {
  const guerrier = { classe: 'Guerrier', niveau: 1, constitution: 14, pvMax: 12, pvActuels: 8 };

  it('passe au niveau suivant et ajoute le gain aux PV max et actuels', () => {
    expect(calculerMonteeNiveau(guerrier)).toEqual({ niveau: 2, pvMax: 20, pvActuels: 16 });
  });

  it('ne dépasse pas le niveau 20', () => {
    expect(calculerMonteeNiveau({ ...guerrier, niveau: 20 })).toBeNull();
  });

  it('retourne null pour une classe inconnue', () => {
    expect(calculerMonteeNiveau({ ...guerrier, classe: 'Inconnue' })).toBeNull();
  });
});
