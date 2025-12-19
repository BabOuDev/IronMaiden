// Job Controller
// Handles HTTP requests for research job operations

import * as db from '../services/databaseService.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Create research job(s)
 * POST /api/jobs/research
 * Body: { name: string, speechText?: string, speechUrl?: string, sessionId?: string }
 *    OR { names: string[], sessionId?: string }
 */
export const createResearchJob = async (req, res, next) => {
  try {
    const { name, names, speechText, speechUrl, sessionId } = req.body;

    // Validate input
    if (!name && (!names || !Array.isArray(names) || names.length === 0)) {
      return res.status(400).json({
        success: false,
        error: 'Either "name" or "names" array is required',
      });
    }

    const ministerNames = name ? [name] : names;
    const batchId = ministerNames.length > 1 ? uuidv4() : null;
    const jobs = [];

    // Create jobs for each minister
    for (let i = 0; i < ministerNames.length; i++) {
      const ministerName = ministerNames[i];

      const jobData = {
        session_id: sessionId || null,
        type: 'MINISTER_RESEARCH',
        data: {
          name: ministerName,
          speechText: speechText || null,
          speechUrl: speechUrl || null,
        },
        batch_id: batchId,
        batch_index: batchId ? i : null,
      };

      const job = await db.createResearchJob(jobData);
      jobs.push(job);
    }

    console.log(`✅ Created ${jobs.length} research job(s)`);

    res.json({
      success: true,
      jobs: jobs.map(j => ({
        id: j.id,
        status: j.status,
        type: j.type,
        created_at: j.created_at,
      })),
      batch_id: batchId,
      message: jobs.length === 1
        ? 'Research job created! Check the task monitor for progress.'
        : `${jobs.length} research jobs created! Check the task monitor for progress.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get job status by ID
 * GET /api/jobs/:jobId
 */
export const getJobStatus = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    const job = await db.getResearchJobById(jobId);

    res.json({
      success: true,
      job: {
        id: job.id,
        type: job.type,
        status: job.status,
        progress: job.progress,
        progress_message: job.progress_message,
        total_steps: job.total_steps,
        data: job.data,
        result: job.result,
        error_message: job.error_message,
        created_at: job.created_at,
        started_at: job.started_at,
        completed_at: job.completed_at,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List active jobs (optionally filtered by session)
 * GET /api/jobs?sessionId=xxx
 */
export const listJobs = async (req, res, next) => {
  try {
    const { sessionId, limit = 50 } = req.query;

    const jobs = await db.getActiveResearchJobs(sessionId, parseInt(limit));

    res.json({
      success: true,
      jobs: jobs.map(j => ({
        id: j.id,
        type: j.type,
        status: j.status,
        progress: j.progress,
        progress_message: j.progress_message,
        total_steps: j.total_steps,
        data: j.data,
        result: j.result,
        error_message: j.error_message,
        batch_id: j.batch_id,
        created_at: j.created_at,
        started_at: j.started_at,
      })),
      count: jobs.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get jobs by batch ID
 * GET /api/jobs/batch/:batchId
 */
export const getBatchJobs = async (req, res, next) => {
  try {
    const { batchId } = req.params;

    const jobs = await db.getJobsByBatchId(batchId);

    res.json({
      success: true,
      batch_id: batchId,
      jobs: jobs.map(j => ({
        id: j.id,
        type: j.type,
        status: j.status,
        progress: j.progress,
        progress_message: j.progress_message,
        data: j.data,
        result: j.result,
        error_message: j.error_message,
        batch_index: j.batch_index,
        created_at: j.created_at,
      })),
      count: jobs.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel a job
 * POST /api/jobs/:jobId/cancel
 */
export const cancelJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    const job = await db.cancelJob(jobId);

    res.json({
      success: true,
      job: {
        id: job.id,
        status: job.status,
        completed_at: job.completed_at,
      },
      message: 'Job cancelled successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Retry a failed job
 * POST /api/jobs/:jobId/retry
 */
export const retryJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    // Get the failed job
    const oldJob = await db.getResearchJobById(jobId);

    if (oldJob.status !== 'failed') {
      return res.status(400).json({
        success: false,
        error: 'Only failed jobs can be retried',
      });
    }

    // Create a new job with the same data
    const newJob = await db.createResearchJob({
      session_id: oldJob.session_id,
      type: oldJob.type,
      data: oldJob.data,
      batch_id: oldJob.batch_id,
      batch_index: oldJob.batch_index,
    });

    res.json({
      success: true,
      old_job_id: jobId,
      new_job: {
        id: newJob.id,
        status: newJob.status,
        created_at: newJob.created_at,
      },
      message: 'Job retried successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Server-Sent Events (SSE) stream for job updates
 * GET /api/jobs/stream?sessionId=xxx
 */
export const streamJobs = async (req, res, next) => {
  const { sessionId } = req.query;

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

  console.log(`📡 SSE client connected (session: ${sessionId || 'none'})`);

  // Send initial connection message
  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);

  // Poll database and send updates
  let pollInterval;
  let lastJobStates = new Map();

  const sendJobUpdates = async () => {
    try {
      // Get recent jobs (both active and recently completed)
      const jobs = await db.getRecentResearchJobs(sessionId, 50);

      // Filter for jobs in progress or recently completed (last 60 seconds)
      const relevantJobs = jobs.filter(j => {
        if (['queued', 'active'].includes(j.status)) return true;
        if (['completed', 'failed', 'cancelled'].includes(j.status)) {
          const completedAt = new Date(j.completed_at);
          const now = new Date();
          return (now - completedAt) < 60000; // Show for 60 seconds after completion
        }
        return false;
      });

      // Check for changes
      for (const job of relevantJobs) {
        const lastState = lastJobStates.get(job.id);
        const currentState = JSON.stringify({
          status: job.status,
          progress: job.progress,
          progress_message: job.progress_message,
        });

        if (lastState !== currentState) {
          // Job changed, send update
          const update = {
            type: 'job_update',
            job: {
              id: job.id,
              type: job.type,
              status: job.status,
              progress: job.progress,
              progress_message: job.progress_message,
              total_steps: job.total_steps,
              data: job.data,
              result: job.result,
              error_message: job.error_message,
              batch_id: job.batch_id,
              created_at: job.created_at,
              started_at: job.started_at,
              completed_at: job.completed_at,
            },
            timestamp: new Date().toISOString(),
          };

          res.write(`data: ${JSON.stringify(update)}\n\n`);
          lastJobStates.set(job.id, currentState);
        }
      }

      // Clean up old job states
      const currentJobIds = new Set(relevantJobs.map(j => j.id));
      for (const [jobId] of lastJobStates) {
        if (!currentJobIds.has(jobId)) {
          lastJobStates.delete(jobId);
        }
      }
    } catch (error) {
      console.error('Error sending job updates:', error.message);
    }
  };

  // Poll every 2 seconds
  pollInterval = setInterval(sendJobUpdates, 2000);

  // Send initial update immediately
  sendJobUpdates();

  // Handle client disconnect
  req.on('close', () => {
    console.log(`📡 SSE client disconnected (session: ${sessionId || 'none'})`);
    clearInterval(pollInterval);
    lastJobStates.clear();
  });
};
