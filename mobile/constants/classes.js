export const CLASSES = [
  {
    nom: 'Barbare',
    deVie: 12,
    priorites: ['force', 'constitution', 'dexterite', 'sagesse', 'charisme', 'intelligence'],
  },
  {
    nom: 'Guerrier',
    deVie: 10,
    priorites: ['force', 'constitution', 'dexterite', 'sagesse', 'intelligence', 'charisme'],
  },
  {
    nom: 'Paladin',
    deVie: 10,
    priorites: ['force', 'charisme', 'constitution', 'sagesse', 'dexterite', 'intelligence'],
  },
  {
    nom: 'Rôdeur',
    deVie: 10,
    priorites: ['dexterite', 'sagesse', 'constitution', 'force', 'intelligence', 'charisme'],
  },
  {
    nom: 'Barde',
    deVie: 8,
    priorites: ['charisme', 'dexterite', 'constitution', 'sagesse', 'intelligence', 'force'],
  },
  {
    nom: 'Clerc',
    deVie: 8,
    priorites: ['sagesse', 'constitution', 'force', 'charisme', 'dexterite', 'intelligence'],
  },
  {
    nom: 'Druide',
    deVie: 8,
    priorites: ['sagesse', 'constitution', 'dexterite', 'intelligence', 'charisme', 'force'],
  },
  {
    nom: 'Moine',
    deVie: 8,
    priorites: ['dexterite', 'sagesse', 'constitution', 'force', 'intelligence', 'charisme'],
  },
  {
    nom: 'Occultiste',
    deVie: 8,
    priorites: ['charisme', 'constitution', 'dexterite', 'sagesse', 'intelligence', 'force'],
  },
  {
    nom: 'Roublard',
    deVie: 8,
    priorites: ['dexterite', 'constitution', 'intelligence', 'sagesse', 'charisme', 'force'],
  },
  {
    nom: 'Ensorceleur',
    deVie: 6,
    priorites: ['charisme', 'constitution', 'dexterite', 'sagesse', 'intelligence', 'force'],
  },
  {
    nom: 'Magicien',
    deVie: 6,
    priorites: ['intelligence', 'constitution', 'dexterite', 'sagesse', 'charisme', 'force'],
  },
];

export const trouverClasse = (nom) => CLASSES.find((classe) => classe.nom === nom) ?? null;
