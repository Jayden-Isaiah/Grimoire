export const lister = async (req, res, next) => {
};

export const creer = async (req, res, next) => {
};

// GET /campagnes/:id/personnages : codé dans personnagesControleur.js (Jayden).
export { listerParCampagne as listerPersonnages } from './personnagesControleur.js';

// GET /campagnes/:id/resume : codé dans resumeControleur.js (Jayden).
export { resume } from './resumeControleur.js';
