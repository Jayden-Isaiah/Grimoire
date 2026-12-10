import * as campagnesService from '../services/campagnesService.js';
import { validerCampagne, validerModificationCampagne } from '../validateurs/campagneValidateur.js';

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

const CAMPAGNE_INTROUVABLE = { erreur: 'Campagne introuvable' };

export const modifier = async (req, res, next) => {
  try {
    const { valide, erreurs } = validerModificationCampagne(req.body ?? {});
    if (!valide) {
      return res.status(400).json({ erreur: 'Données invalides', details: erreurs });
    }

    const campagne = await campagnesService.modifier(req.params.id, req.body, req.utilisateur.id);
    if (!campagne) return res.status(404).json(CAMPAGNE_INTROUVABLE);

    res.status(200).json(campagne);
  } catch (erreur) {
    next(erreur);
  }
};

export const supprimer = async (req, res, next) => {
  try {
    const trouvee = await campagnesService.supprimer(req.params.id, req.utilisateur.id);
    if (!trouvee) return res.status(404).json(CAMPAGNE_INTROUVABLE);

    res.status(204).end();
  } catch (erreur) {
    next(erreur);
  }
};

// GET /campagnes/:id/personnages : codé dans personnagesControleur.js (Jayden).
export { listerParCampagne as listerPersonnages } from './personnagesControleur.js';

// GET /campagnes/:id/resume : codé dans resumeControleur.js (Jayden).
export { resume } from './resumeControleur.js';
