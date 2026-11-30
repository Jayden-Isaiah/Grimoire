import { filtrerPersonnages, listerClassesPresentes } from '../utils/filtrerPersonnages';

const personnages = [
  { nom: 'Aldric', classe: 'Guerrier' },
  { nom: 'Lyra', classe: 'Magicien' },
  { nom: 'Borin', classe: 'Clerc' },
  { nom: 'Kael', classe: 'Guerrier' },
];

describe('filtrerPersonnages', () => {
  it('retourne tout sans texte ni classe', () => {
    expect(filtrerPersonnages(personnages, '', null)).toHaveLength(4);
  });

  it('filtre par nom ou par classe, sans tenir compte des majuscules', () => {
    expect(filtrerPersonnages(personnages, 'LY', null).map((p) => p.nom)).toEqual(['Lyra']);
    expect(filtrerPersonnages(personnages, 'guer', null)).toHaveLength(2);
  });

  it('combine la recherche et la classe choisie', () => {
    expect(filtrerPersonnages(personnages, '', 'Guerrier').map((p) => p.nom)).toEqual(['Aldric', 'Kael']);
    expect(filtrerPersonnages(personnages, 'kae', 'Guerrier').map((p) => p.nom)).toEqual(['Kael']);
    expect(filtrerPersonnages(personnages, 'lyra', 'Guerrier')).toHaveLength(0);
  });
});

describe('listerClassesPresentes', () => {
  it('donne chaque classe une seule fois, en ordre alphabétique', () => {
    expect(listerClassesPresentes(personnages)).toEqual(['Clerc', 'Guerrier', 'Magicien']);
  });
});
