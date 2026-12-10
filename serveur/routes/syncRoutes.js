// Route de synchronisation. Responsable : Jayden.
import express from 'express';
import { tirer } from '../controleurs/syncControleur.js';
import authentifier from '../middleware/authentifier.js';

const router = express.Router();

router.use(authentifier);
router.get('/', tirer);

export default router;
