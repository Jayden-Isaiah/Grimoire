import { trouverUtilisateurParJeton } from '../services/authService.js';

const authentifier = async (req, res, next) => {
  try {
    const autorisation = req.headers.authorization ?? '';
    if (!autorisation.startsWith('Bearer ')) {
      return res.status(401).json({ erreur: 'Authentification requise' });
    }

    const jeton = autorisation.slice('Bearer '.length);
    const utilisateur = await trouverUtilisateurParJeton(jeton);
    if (!utilisateur) {
      return res.status(401).json({ erreur: 'Session invalide ou expirée' });
    }

    req.utilisateur = utilisateur;
    req.jeton = jeton;
    next();
  } catch (erreur) {
    next(erreur);
  }
};

export default authentifier;
