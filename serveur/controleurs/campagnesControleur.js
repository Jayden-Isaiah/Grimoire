import * as campagnesService from '../services/campagnesService.js';
import { validerCampagne } from '../validateurs/campagneValidateur.js';

export const lister = async (req, res, next) => {
  try {
    const campagnes = await campagnesService.listerParUtilisateur(req.utilisateur.id);
    res.status(200).json(campagnes);
  } catch (erreur) {
    next(erreur);
  }
};

export const creer = async (req, res, next) => {
  try {
    const { valide, erreurs } = validerCampagne(req.body ?? {});
    if (!valide) {
      return res.status(400).json({ erreur: 'Données invalides', details: erreurs });
    }

    const resultat = await campagnesService.creer(req.body, req.utilisateur.id);
    if (resultat.conflit) {
      return res.status(409).json({ erreur: 'Cet identifiant est déjà utilisé par une autre campagne' });
    }

    res.status(resultat.dejaRecue ? 200 : 201).json(resultat.campagne);
  } catch (erreur) {
    next(erreur);
  }
};

// GET /campagnes/:id/personnages : codé dans personnagesControleur.js (Jayden).
export { listerParCampagne as listerPersonnages } from './personnagesControleur.js';

// GET /campagnes/:id/resume : codé dans resumeControleur.js (Jayden).
export { resume } from './resumeControleur.js';
