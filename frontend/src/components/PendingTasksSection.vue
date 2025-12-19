<template>
  <section v-if="hasActiveJobs" class="bg-white border-t border-b border-gray-200 py-8">
    <div class="container mx-auto px-4">
      <div class="max-w-4xl mx-auto">
        <!-- Header -->
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-3">
            <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
            <h2 class="text-2xl font-bold text-gray-900">
              Active Research Tasks
            </h2>
            <span class="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
              {{ activeCount }}
            </span>
          </div>

          <div class="flex items-center gap-2 text-sm text-gray-600">
            <span
              :class="[
                'inline-block w-2 h-2 rounded-full',
                connectionStatus === 'connected' ? 'bg-green-500' : 'bg-yellow-500'
              ]"
            ></span>
            {{ connectionStatus === 'connected' ? 'Live Updates' : 'Connecting...' }}
          </div>
        </div>

        <!-- Jobs Grid -->
        <div class="space-y-4">
          <div
            v-for="job in activeJobs"
            :key="job.id"
            class="bg-gray-50 rounded-lg p-5 border border-gray-200"
          >
            <!-- Job Header -->
            <div class="flex items-start justify-between mb-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1">
                  <span class="text-2xl">{{ getStatusIcon(job.status) }}</span>
                  <h3 class="text-lg font-semibold text-gray-900 truncate">
                    {{ job.data.name }}
                  </h3>
                </div>
                <p class="text-sm text-gray-600">
                  {{ getStatusLabel(job.status) }}
                  <span v-if="job.started_at" class="text-gray-400">
                    • Started {{ formatTime(job.started_at) }}
                  </span>
                </p>
              </div>

              <!-- Actions -->
              <div class="flex items-center gap-2 ml-4">
                <button
                  v-if="canCancel(job)"
                  @click="cancelJob(job.id)"
                  class="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  v-if="canRetry(job)"
                  @click="retryJob(job.id)"
                  class="px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>

            <!-- Progress Bar -->
            <div v-if="isInProgress(job)" class="mb-3">
              <div class="flex items-center justify-between text-sm text-gray-600 mb-2">
                <span>{{ job.progress_message || 'Processing...' }}</span>
                <span class="font-medium">{{ job.progress || 0 }}%</span>
              </div>
              <div class="w-full bg-gray-200 rounded-full h-3">
                <div
                  class="bg-blue-600 h-3 rounded-full transition-all duration-500"
                  :style="{ width: `${job.progress || 0}%` }"
                ></div>
              </div>
              <div class="flex justify-between text-xs text-gray-500 mt-1">
                <span>Step {{ Math.floor(job.progress / 14.3) + 1 }} of 7</span>
                <span>{{ getStepName(job.progress) }}</span>
              </div>
            </div>

            <!-- Error Message -->
            <div v-if="job.status === 'failed' && job.error_message" class="mt-3">
              <div class="bg-red-50 border border-red-200 rounded-lg p-3">
                <p class="text-sm text-red-700">
                  <strong>Error:</strong> {{ job.error_message }}
                </p>
              </div>
            </div>

            <!-- Success Message -->
            <div v-if="job.status === 'completed' && job.result" class="mt-3">
              <div class="bg-green-50 border border-green-200 rounded-lg p-3">
                <p class="text-sm text-green-700">
                  ✓ Successfully added {{ job.result.minister_name }}
                  <span v-if="job.result.promises_count" class="text-green-600">
                    • {{ job.result.promises_count }} commitments
                  </span>
                  <span v-if="job.result.topics_count" class="text-green-600">
                    • {{ job.result.topics_count }} topics
                  </span>
                  <span v-if="job.result.tags_count" class="text-green-600">
                    • {{ job.result.tags_count }} tags
                  </span>
                </p>
              </div>
            </div>

            <!-- Batch Info -->
            <div v-if="job.batch_id && job.batch_index != null" class="mt-2">
              <span class="text-xs text-gray-500">
                Part of batch • Item {{ job.batch_index + 1 }}
              </span>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="activeJobs.length === 0" class="text-center py-8">
          <p class="text-gray-500">No active research tasks</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { jobsApi } from '../services/api';

export default {
  name: 'PendingTasksSection',

  data() {
    return {
      jobs: [],
      connectionStatus: 'connecting',
      eventSource: null,
      pollingInterval: null,
      sessionId: null,
      cleanupScheduled: new Set(), // Track which jobs have cleanup scheduled
    };
  },

  computed: {
    activeJobs() {
      // Show jobs that are queued, active, or recently completed/failed (last 30 seconds)
      return this.jobs.filter(job => {
        if (['queued', 'active'].includes(job.status)) return true;
        if (['completed', 'failed', 'cancelled'].includes(job.status)) {
          const completedAt = new Date(job.completed_at);
          const now = new Date();
          return (now - completedAt) < 30000; // Show for 30 seconds
        }
        return false;
      }).sort((a, b) => {
        // Sort by status priority then by created date
        const statusPriority = { active: 1, queued: 2, failed: 3, completed: 4, cancelled: 5 };
        const priorityDiff = statusPriority[a.status] - statusPriority[b.status];
        if (priorityDiff !== 0) return priorityDiff;
        return new Date(b.created_at) - new Date(a.created_at);
      });
    },

    hasActiveJobs() {
      return this.activeJobs.length > 0;
    },

    activeCount() {
      return this.activeJobs.filter(j => ['queued', 'active'].includes(j.status)).length;
    },
  },

  mounted() {
    this.initializeSession();
    this.connectToStream();
  },

  beforeUnmount() {
    this.disconnect();
  },

  methods: {
    initializeSession() {
      let sessionId = localStorage.getItem('research_session_id');
      if (!sessionId) {
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        localStorage.setItem('research_session_id', sessionId);
      }
      this.sessionId = sessionId;
    },

    connectToStream() {
      this.connectionStatus = 'connecting';

      try {
        const streamUrl = jobsApi.getStreamUrl(this.sessionId);
        this.eventSource = new EventSource(streamUrl);

        this.eventSource.onopen = () => {
          this.connectionStatus = 'connected';
          if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
          }
        };

        this.eventSource.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === 'job_update') {
            this.updateJob(data.job);
          }
        };

        this.eventSource.onerror = () => {
          this.connectionStatus = 'error';
          this.eventSource.close();
          setTimeout(() => this.startPolling(), 1000);
        };
      } catch (error) {
        this.startPolling();
      }
    },

    startPolling() {
      if (this.pollingInterval) return;
      this.connectionStatus = 'connected';
      this.pollingInterval = setInterval(() => this.fetchJobs(), 3000);
      this.fetchJobs();
    },

    async fetchJobs() {
      try {
        const response = await jobsApi.getActive(this.sessionId);
        if (response.data?.jobs) {
          response.data.jobs.forEach(job => this.updateJob(job));
        }
      } catch (error) {
        console.error('Failed to fetch jobs:', error);
      }
    },

    updateJob(job) {
      const index = this.jobs.findIndex(j => j.id === job.id);
      if (index >= 0) {
        this.jobs[index] = job;
      } else {
        this.jobs.push(job);
      }

      // Emit event when job completes successfully
      if (job.status === 'completed') {
        this.$emit('job-completed', job);
      }

      // Schedule auto-removal for terminal states (completed, failed, cancelled)
      // Only schedule once per job to avoid multiple timeouts
      if (['completed', 'failed', 'cancelled'].includes(job.status) && !this.cleanupScheduled.has(job.id)) {
        this.cleanupScheduled.add(job.id);
        setTimeout(() => {
          const idx = this.jobs.findIndex(j => j.id === job.id);
          if (idx >= 0) {
            this.jobs.splice(idx, 1);
          }
          this.cleanupScheduled.delete(job.id);
        }, 30000);
      }
    },

    async cancelJob(jobId) {
      try {
        await jobsApi.cancel(jobId);
      } catch (error) {
        console.error('Failed to cancel job:', error);
      }
    },

    async retryJob(jobId) {
      try {
        await jobsApi.retry(jobId);
      } catch (error) {
        console.error('Failed to retry job:', error);
      }
    },

    disconnect() {
      if (this.eventSource) {
        this.eventSource.close();
      }
      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
      }
    },

    getStatusIcon(status) {
      const icons = { queued: '⏳', active: '🔄', completed: '✅', failed: '❌', cancelled: '🚫' };
      return icons[status] || '📝';
    },

    getStatusLabel(status) {
      const labels = { queued: 'Queued', active: 'In Progress', completed: 'Completed', failed: 'Failed', cancelled: 'Cancelled' };
      return labels[status] || status;
    },

    getStepName(progress) {
      if (progress < 14) return 'Starting';
      if (progress < 28) return 'AI Research';
      if (progress < 42) return 'Checking Duplicates';
      if (progress < 57) return 'Storing Speech';
      if (progress < 71) return 'Storing Commitments';
      if (progress < 85) return 'Storing Topics';
      return 'Assigning Tags';
    },

    isInProgress(job) {
      return ['queued', 'active'].includes(job.status);
    },

    canCancel(job) {
      return ['queued', 'active'].includes(job.status);
    },

    canRetry(job) {
      return job.status === 'failed';
    },

    formatTime(timestamp) {
      const date = new Date(timestamp);
      const now = new Date();
      const diff = Math.floor((now - date) / 1000);

      if (diff < 60) return `${diff}s ago`;
      if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
      return `${Math.floor(diff / 3600)}h ago`;
    },
  },
};
</script>
