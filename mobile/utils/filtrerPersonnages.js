export const filtrerPersonnages = (personnages, texte, classe) => {
  const terme = texte.trim().toLowerCase();
  return personnages.filter((personnage) => {
    const correspondTexte =
      !terme || personnage.nom.toLowerCase().includes(terme) || personnage.classe.toLowerCase().includes(terme);
    const correspondClasse = !classe || personnage.classe === classe;
    return correspondTexte && correspondClasse;
  });
};

export const listerClassesPresentes = (personnages) =>
  [...new Set(personnages.map((personnage) => personnage.classe))].sort((a, b) => a.localeCompare(b, 'fr'));
