// Research Worker
// Polls database for queued minister research jobs and processes them

import * as db from '../services/databaseService.js';
import * as assistantResearchService from '../services/assistantResearchService.js';
import * as autoTagService from '../services/autoTagService.js';

// Worker configuration
const POLL_INTERVAL = 3000; // 3 seconds
const MAX_CONCURRENT = 2; // Process 2 jobs at a time
const STEP_PROGRESS = {
  START: 0,
  ASSISTANT: 14,
  DUPLICATE_CHECK: 28,
  STORE_SPEECH: 42,
  STORE_COMMITMENTS: 57,
  STORE_TOPICS: 71,
  STORE_TAGS: 85,
  COMPLETE: 100,
};

// Track active jobs
let activeJobs = new Set();
let isShuttingDown = false;
let pollTimeout = null;

/**
 * Process a TAG_ASSIGNMENT job
 */
async function processTagAssignmentJob(job) {
  const jobId = job.id;
  const tagId = job.data.tagId;
  const tagName = job.data.tagName;

  console.log(`🏷️  Processing TAG_ASSIGNMENT job for: ${tagName}`);

  try {
    // Progress callback to update job status
    const progressCallback = async ({ progress, message }) => {
      await db.updateResearchJob(jobId, {
        progress,
        progress_message: message,
      });
    };

    // Run auto-tagging
    const results = await autoTagService.autoAssignTagToMinisters(tagId, progressCallback);

    // Complete the job
    await db.updateResearchJob(jobId, {
      status: 'completed',
      progress: 100,
      progress_message: `Assigned tag to ${results.assigned} minister${results.assigned !== 1 ? 's' : ''}`,
      result: {
        tag_id: tagId,
        tag_name: tagName,
        analyzed: results.analyzed,
        assigned: results.assigned,
        skipped: results.skipped,
        failed: results.failed,
        assignments: results.assignments,
      },
      completed_at: new Date().toISOString(),
    });

    console.log(`✅ TAG_ASSIGNMENT job ${jobId} completed successfully`);
  } catch (error) {
    console.error(`❌ TAG_ASSIGNMENT job ${jobId} failed:`, error.message);
    throw error;
  }
}

/**
 * Process a PERSON_TAG_ANALYSIS job
 */
async function processPersonTagAnalysisJob(job) {
  const jobId = job.id;
  const ministerId = job.data.ministerId;
  const ministerName = job.data.ministerName;

  console.log(`👤 Processing PERSON_TAG_ANALYSIS job for: ${ministerName}`);

  try {
    // Progress callback to update job status
    const progressCallback = async ({ progress, message }) => {
      await db.updateResearchJob(jobId, {
        progress,
        progress_message: message,
      });
    };

    // Run auto-tagging for this person
    const results = await autoTagService.autoAssignTagsToPerson(ministerId, progressCallback);

    // Complete the job
    await db.updateResearchJob(jobId, {
      status: 'completed',
      progress: 100,
      progress_message: `Assigned ${results.assigned} tag${results.assigned !== 1 ? 's' : ''} to ${ministerName}`,
      result: {
        minister_id: ministerId,
        minister_name: ministerName,
        analyzed: results.analyzed,
        assigned: results.assigned,
        skipped: results.skipped,
        failed: results.failed,
        assignments: results.assignments,
      },
      completed_at: new Date().toISOString(),
    });

    console.log(`✅ PERSON_TAG_ANALYSIS job ${jobId} completed successfully`);
  } catch (error) {
    console.error(`❌ PERSON_TAG_ANALYSIS job ${jobId} failed:`, error.message);
    throw error;
  }
}

/**
 * Process a MINISTER_RESEARCH job
 */
async function processMinisterResearchJob(job) {
  const jobId = job.id;

  try {
    // Extract minister name from job data
    const ministerName = job.data.name || job.data.ministerName;
    const speechText = job.data.speechText;
    const speechUrl = job.data.speechUrl;

    if (!ministerName) {
      throw new Error('Minister name is required in job data');
    }

    // Check if job was cancelled
    const currentJob = await db.getResearchJobById(jobId);
    if (currentJob.status === 'cancelled') {
      console.log(`   ⚠️  Job ${jobId} was cancelled`);
      activeJobs.delete(jobId);
      return;
    }

    // Step 1: Starting research
    await db.updateResearchJob(jobId, {
      progress: STEP_PROGRESS.START,
      progress_message: 'Starting research...',
    });

    // Step 2: Run assistant research
    await db.updateResearchJob(jobId, {
      progress: STEP_PROGRESS.ASSISTANT,
      progress_message: 'Running AI assistant with online search...',
    });

    // Use assistant research service
    const result = await assistantResearchService.researchMinisterWithAssistant(ministerName);

    // Check for cancellation after long operation
    const afterAssistantJob = await db.getResearchJobById(jobId);
    if (afterAssistantJob.status === 'cancelled') {
      console.log(`   ⚠️  Job ${jobId} was cancelled after assistant run`);
      activeJobs.delete(jobId);
      return;
    }

    // Step 3: Duplicate check (already done in assistant service)
    await db.updateResearchJob(jobId, {
      progress: STEP_PROGRESS.DUPLICATE_CHECK,
      progress_message: 'Checking for existing minister...',
    });

    // Step 4: Speech stored (already done in assistant service)
    await db.updateResearchJob(jobId, {
      progress: STEP_PROGRESS.STORE_SPEECH,
      progress_message: 'Storing maiden speech...',
    });

    // Step 5: Commitments stored (already done in assistant service)
    await db.updateResearchJob(jobId, {
      progress: STEP_PROGRESS.STORE_COMMITMENTS,
      progress_message: `Storing ${result.promises?.length || 0} commitments...`,
    });

    // Step 6: Topics stored (already done in assistant service)
    await db.updateResearchJob(jobId, {
      progress: STEP_PROGRESS.STORE_TOPICS,
      progress_message: `Storing ${result.topics?.length || 0} topics...`,
    });

    // Step 7: Tags and embeddings (already done in assistant service)
    await db.updateResearchJob(jobId, {
      progress: STEP_PROGRESS.STORE_TAGS,
      progress_message: `Assigning ${result.tags?.length || 0} tags and generating embeddings...`,
    });

    // Complete
    await db.updateResearchJob(jobId, {
      status: 'completed',
      progress: STEP_PROGRESS.COMPLETE,
      progress_message: `Successfully researched ${result.minister.name}`,
      result: {
        minister_id: result.minister.id,
        minister_name: result.minister.name,
        speech_id: result.speech.id,
        promises_count: result.promises?.length || 0,
        topics_count: result.topics?.length || 0,
        tags_count: result.tags?.length || 0,
      },
      completed_at: new Date().toISOString(),
    });

    console.log(`✅ MINISTER_RESEARCH job ${jobId} completed successfully`);

    // After successfully completing minister research, auto-analyze for tags
    if (result.minister && result.minister.id) {
      console.log(`   Creating PERSON_TAG_ANALYSIS job for ${result.minister.name}...`);
      try {
        await db.createResearchJob({
          session_id: job.data.sessionId || null,
          type: 'PERSON_TAG_ANALYSIS',
          data: {
            ministerId: result.minister.id,
            ministerName: result.minister.name,
          },
        });
        console.log(`   ✅ PERSON_TAG_ANALYSIS job queued for ${result.minister.name}`);
      } catch (error) {
        console.error(`   ⚠️  Failed to create PERSON_TAG_ANALYSIS job: ${error.message}`);
        // Don't fail the main job if tag analysis job creation fails
      }
    }
  } catch (error) {
    console.error(`❌ MINISTER_RESEARCH job ${jobId} failed:`, error.message);
    throw error; // Re-throw to be handled by main processJob
  }
}

/**
 * Process a job based on its type
 */
async function processJob(job) {
  const jobId = job.id;
  activeJobs.add(jobId);

  console.log(`\n🔄 Starting job ${jobId}`);
  console.log(`   Type: ${job.type}`);

  try {
    // Route to appropriate handler based on job type
    if (job.type === 'TAG_ASSIGNMENT') {
      await processTagAssignmentJob(job);
    } else if (job.type === 'PERSON_TAG_ANALYSIS') {
      await processPersonTagAnalysisJob(job);
    } else if (job.type === 'MINISTER_RESEARCH') {
      await processMinisterResearchJob(job);
    } else {
      throw new Error(`Unknown job type: ${job.type}`);
    }
  } catch (error) {
    console.error(`❌ Job ${jobId} failed:`, error.message);

    // Update job as failed
    await db.updateResearchJob(jobId, {
      status: 'failed',
      error_message: error.message,
      error_details: {
        stack: error.stack,
        timestamp: new Date().toISOString(),
      },
      completed_at: new Date().toISOString(),
    });
  } finally {
    activeJobs.delete(jobId);
  }
}

/**
 * Poll database for queued jobs
 */
async function pollForJobs() {
  if (isShuttingDown) return;

  try {
    // Check how many jobs we can process
    const availableSlots = MAX_CONCURRENT - activeJobs.size;
    if (availableSlots <= 0) {
      // Already processing max concurrent jobs
      schedulePoll();
      return;
    }

    // Get queued jobs from database
    const queuedJobs = await db.getQueuedJobs(availableSlots);

    if (queuedJobs.length === 0) {
      // No jobs to process
      schedulePoll();
      return;
    }

    console.log(`📥 Found ${queuedJobs.length} queued job(s)`);

    // Claim and process jobs
    for (const job of queuedJobs) {
      // Try to claim the job (atomic operation)
      const claimedJob = await db.claimJob(job.id);

      if (claimedJob) {
        console.log(`🔒 Claimed job ${job.id}`);
        // Process job in background (don't await)
        processJob(claimedJob).catch(err => {
          console.error(`Error processing job ${job.id}:`, err);
        });
      } else {
        console.log(`⚠️  Job ${job.id} was already claimed by another worker`);
      }
    }
  } catch (error) {
    console.error('Error polling for jobs:', error.message);
  }

  // Schedule next poll
  schedulePoll();
}

/**
 * Schedule next poll
 */
function schedulePoll() {
  if (isShuttingDown) return;
  pollTimeout = setTimeout(pollForJobs, POLL_INTERVAL);
}

/**
 * Start the worker
 */
export function startWorker() {
  console.log('🚀 Research worker started');
  console.log(`   Poll interval: ${POLL_INTERVAL}ms`);
  console.log(`   Max concurrent: ${MAX_CONCURRENT}`);
  pollForJobs();
}

/**
 * Stop the worker gracefully
 */
export async function stopWorker() {
  console.log('⏸️  Stopping research worker...');
  isShuttingDown = true;

  if (pollTimeout) {
    clearTimeout(pollTimeout);
  }

  // Wait for active jobs to complete (max 30 seconds)
  const maxWait = 30000;
  const startTime = Date.now();

  while (activeJobs.size > 0 && Date.now() - startTime < maxWait) {
    console.log(`   Waiting for ${activeJobs.size} active job(s) to complete...`);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  if (activeJobs.size > 0) {
    console.log(`   ⚠️  Forced shutdown with ${activeJobs.size} active job(s)`);
  } else {
    console.log('   ✅ All jobs completed');
  }

  console.log('✅ Research worker stopped');
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  await stopWorker();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await stopWorker();
  process.exit(0);
});

// Auto-start worker when imported
startWorker();
