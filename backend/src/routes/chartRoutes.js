import express from 'express';
import * as chartController from '../controllers/chartController.js';

const router = express.Router();

// POST /api/charts/distribution - Get tag distribution data for pie/bar charts
router.post('/distribution', chartController.getDistributionData);

// POST /api/charts/axis - Get axis chart data
router.post('/axis', chartController.getAxisData);

export default router;
