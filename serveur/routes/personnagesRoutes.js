import express from 'express';
import { creer, detail, modifier, supprimer } from '../controleurs/personnagesControleur.js';
import authentifier from '../middleware/authentifier.js';

const router = express.Router();

router.use(authentifier);
router.get('/:id', detail);
router.post('/', creer);
router.patch('/:id', modifier);
router.delete('/:id', supprimer);

export default router;
