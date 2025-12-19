import express from 'express';
import * as ministerController from '../controllers/ministerController.js';

const router = express.Router();

// GET /api/ministers - List all ministers
router.get('/', ministerController.getAllMinisters);

// GET /api/ministers/:id - Get minister by ID
router.get('/:id', ministerController.getMinisterById);

// POST /api/ministers - Create minister manually
router.post('/', ministerController.createMinister);

// POST /api/ministers/research - Start research job for minister(s)
router.post('/research', ministerController.researchMinisters);

// DELETE /api/ministers/:id - Delete minister
router.delete('/:id', ministerController.deleteMinister);

export default router;
