// Contrôleur de la synchronisation. Responsable : Jayden.
// Route : GET /sync?depuis=<date>  → 200 + changements ; 400 si la date est invalide.
// req.utilisateur.id est fourni par le middleware authentifier (Sarragossa).
import { tirerChangements } from '../services/syncService.js';
import { validerSync } from '../validateurs/syncValidateur.js';

export const tirer = async (req, res, next) => {
  try {
    const { valide, erreurs, depuis } = validerSync(req.query);
    if (!valide) return res.status(400).json({ erreur: 'Données invalides', details: erreurs });

    const changements = await tirerChangements(req.utilisateur.id, depuis);
    res.status(200).json(changements);
  } catch (erreur) {
    next(erreur);
  }
};
