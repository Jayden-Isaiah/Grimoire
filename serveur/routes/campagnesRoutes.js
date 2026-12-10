import express from 'express';
import { creer, lister, listerPersonnages, modifier, resume, supprimer } from '../controleurs/campagnesControleur.js';
import authentifier from '../middleware/authentifier.js';

const router = express.Router();

router.use(authentifier);
router.get('/', lister);
router.post('/', creer);
router.patch('/:id', modifier);
router.delete('/:id', supprimer);
router.get('/:id/personnages', listerPersonnages);
router.get('/:id/resume', resume);

export default router;
