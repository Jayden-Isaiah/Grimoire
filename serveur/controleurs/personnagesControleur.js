// Contrôleur des personnages. Responsable : Jayden.
// Routes (routes/personnagesRoutes.js et routes/campagnesRoutes.js) :
//   GET   /personnages/:id             → 200 + personnage ; 404
//   POST  /personnages                 → 201 + personnage ; 200 si déjà reçu ; 400 ; 404 ; 409 ; 410
//   PATCH /personnages/:id             → 200 + personnage ; 400 ; 404 ; 409 + versionServeur
//   DELETE /personnages/:id            → 204 (aussi si déjà supprimé) ; 404
//   GET   /campagnes/:id/personnages   → 200 + tableau ; 404
//
// Le contrôleur s'occupe du HTTP (lire req, choisir le code, répondre) ;
// le SQL est dans services/personnagesService.js.
// req.utilisateur.id est fourni par le middleware authentifier (Sarragossa).
import * as personnagesService from '../services/personnagesService.js';
import { validerModification, validerNouveauPersonnage } from '../validateurs/personnageValidateur.js';

const PERSONNAGE_INTROUVABLE = { erreur: 'Personnage introuvable' };
const donneesInvalides = (erreurs) => ({ erreur: 'Données invalides', details: erreurs });

export const detail = async (req, res, next) => {
  try {
    const personnage = await personnagesService.trouverPourUtilisateur(req.params.id, req.utilisateur.id);
    if (!personnage) return res.status(404).json(PERSONNAGE_INTROUVABLE);

    res.status(200).json(personnage);
  } catch (erreur) {
    next(erreur);
  }
};

export const creer = async (req, res, next) => {
  try {
    // 1. Validation AVANT tout accès à la base
    const { valide, erreurs } = validerNouveauPersonnage(req.body);
    if (!valide) return res.status(400).json(donneesInvalides(erreurs));

    // 2. Enregistrement (avec contrôle du propriétaire de la campagne)
    const resultat = await personnagesService.creer(req.body, req.utilisateur.id);

    if (!resultat) return res.status(404).json({ erreur: 'Campagne introuvable' });
    if (resultat.conflit) {
      return res.status(409).json({ erreur: 'Cet identifiant est déjà utilisé par un autre personnage' });
    }
    // 410 Gone : déjà reçu, puis supprimé. Le mobile peut retirer l'opération de sa file.
    if (resultat.supprime) return res.status(410).json({ erreur: 'Ce personnage a été supprimé' });

    // 201 = créé maintenant ; 200 = le téléphone l'avait déjà envoyé
    res.status(resultat.dejaRecu ? 200 : 201).json(resultat.personnage);
  } catch (erreur) {
    next(erreur);
  }
};

export const modifier = async (req, res, next) => {
  try {
    const { valide, erreurs } = validerModification(req.body);
    if (!valide) return res.status(400).json(donneesInvalides(erreurs));

    const resultat = await personnagesService.modifier(req.params.id, req.body, req.utilisateur.id);

    if (!resultat) return res.status(404).json(PERSONNAGE_INTROUVABLE);
    if (resultat.erreurs) return res.status(400).json(donneesInvalides(resultat.erreurs));
    if (resultat.conflit) {
      // Le mobile reçoit la version gagnante pour mettre sa copie locale à jour
      return res.status(409).json({
        erreur: 'Le personnage a été modifié plus récemment sur un autre appareil',
        versionServeur: resultat.versionServeur,
      });
    }

    res.status(200).json(resultat.personnage);
  } catch (erreur) {
    next(erreur);
  }
};

// DELETE /personnages/:id : suppression douce, idempotente
export const supprimer = async (req, res, next) => {
  try {
    const resultat = await personnagesService.supprimer(req.params.id, req.utilisateur.id);
    if (!resultat) return res.status(404).json(PERSONNAGE_INTROUVABLE);

    // 204 No Content : réussi, rien à renvoyer. Même réponse si c'était déjà fait,
    // pour qu'un DELETE rejoué par la file de synchronisation ne soit pas une erreur.
    res.status(204).end();
  } catch (erreur) {
    next(erreur);
  }
};

// GET /campagnes/:id/personnages (réexporté par campagnesControleur.js)
export const listerParCampagne = async (req, res, next) => {
  try {
    const personnages = await personnagesService.listerParCampagne(req.params.id, req.utilisateur.id);
    if (!personnages) return res.status(404).json({ erreur: 'Campagne introuvable' });

    res.status(200).json(personnages);
  } catch (erreur) {
    next(erreur);
  }
};
