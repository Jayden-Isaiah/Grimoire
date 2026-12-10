import express from 'express';
import { enregistrer, lire } from '../controleurs/preferencesControleur.js';
import authentifier from '../middleware/authentifier.js';

const router = express.Router();

router.use(authentifier);
router.get('/', lire);
router.put('/', enregistrer);

export default router;
