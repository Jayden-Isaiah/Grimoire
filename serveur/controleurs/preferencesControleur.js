// Contrôleur des préférences (thème). Responsable : Sarragossa.
//   GET /preferences → 200 + { theme }
//   PUT /preferences → 200 + { theme } ; 400 si le thème est inconnu
import * as preferencesService from '../services/preferencesService.js';
import { normaliserTheme, validerPreferences } from '../validateurs/preferenceValidateur.js';

export const lire = async (req, res, next) => {
  try {
    res.status(200).json(await preferencesService.lire(req.utilisateur.id));
  } catch (erreur) {
    next(erreur);
  }
};

export const enregistrer = async (req, res, next) => {
  try {
    const { valide, erreurs } = validerPreferences(req.body);
    if (!valide) {
      return res.status(400).json({ erreur: 'Données invalides', details: erreurs });
    }

    const preferences = await preferencesService.enregistrer(req.utilisateur.id, normaliserTheme(req.body.theme));
    res.status(200).json(preferences);
  } catch (erreur) {
    next(erreur);
  }
};
