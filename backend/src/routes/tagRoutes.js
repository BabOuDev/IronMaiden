import express from 'express';
import * as tagController from '../controllers/tagController.js';

const router = express.Router();

// GET /api/tags - List all tags
router.get('/', tagController.getAllTags);

// POST /api/tags - Create new tag
router.post('/', tagController.createTag);

// POST /api/tags/:id/assign - Assign tag to all ministers
router.post('/:id/assign', tagController.assignTagToAll);

export default router;
