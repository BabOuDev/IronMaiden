import express from 'express';
import * as jobController from '../controllers/jobController.js';

const router = express.Router();

// POST /api/jobs/research - Create research job(s)
router.post('/research', jobController.createResearchJob);

// GET /api/jobs/stream - Server-Sent Events stream for job updates
router.get('/stream', jobController.streamJobs);

// GET /api/jobs/batch/:batchId - Get jobs by batch ID
router.get('/batch/:batchId', jobController.getBatchJobs);

// GET /api/jobs/:jobId - Get job status by ID
router.get('/:jobId', jobController.getJobStatus);

// GET /api/jobs - List active jobs (with optional sessionId filter)
router.get('/', jobController.listJobs);

// POST /api/jobs/:jobId/cancel - Cancel a job
router.post('/:jobId/cancel', jobController.cancelJob);

// POST /api/jobs/:jobId/retry - Retry a failed job
router.post('/:jobId/retry', jobController.retryJob);

export default router;
