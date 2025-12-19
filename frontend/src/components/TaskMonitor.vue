<template>
  <div v-if="hasVisibleJobs" class="fixed bottom-4 right-4 w-96 z-50">
    <!-- Connection Status -->
    <div class="mb-2 text-right">
      <span
        v-if="connectionStatus === 'connecting'"
        class="inline-block px-2 py-1 text-xs bg-yellow-100 text-yellow-700 rounded"
      >
        ⏳ Connecting...
      </span>
      <span
        v-else-if="connectionStatus === 'connected'"
        class="inline-block px-2 py-1 text-xs bg-green-100 text-green-700 rounded"
      >
        ✓ Connected
      </span>
      <span
        v-else-if="connectionStatus === 'error'"
        class="inline-block px-2 py-1 text-xs bg-red-100 text-red-700 rounded"
      >
        ⚠ Connection Error
      </span>
    </div>

    <!-- Task List -->
    <div class="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
      <!-- Header -->
      <div class="bg-gray-50 px-4 py-3 border-b border-gray-200">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold text-gray-900">
            Tasks ({{ visibleJobs.length }})
          </h3>
          <button
            v-if="hasCompletedJobs"
            @click="dismissAll"
            class="text-xs text-gray-600 hover:text-gray-900"
          >
            Dismiss All
          </button>
        </div>
      </div>

      <!-- Jobs -->
      <div class="max-h-96 overflow-y-auto">
        <div
          v-for="job in visibleJobs"
          :key="job.id"
          class="px-4 py-3 border-b border-gray-100 last:border-b-0"
        >
          <!-- Job Header -->
          <div class="flex items-start justify-between mb-2">
            <div class="flex items-center gap-2 flex-1 min-w-0">
              <span class="text-lg flex-shrink-0">{{ getStatusIcon(job.status) }}</span>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-gray-900 truncate">
                  {{ job.data.name }}
                </p>
                <p class="text-xs text-gray-500">
                  {{ getStatusLabel(job.status) }}
                </p>
              </div>
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-1 ml-2">
              <button
                v-if="canCancel(job)"
                @click="cancelJob(job.id)"
                class="p-1 text-gray-400 hover:text-red-600 transition-colors"
                title="Cancel"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              <button
                v-if="canRetry(job)"
                @click="retryJob(job.id)"
                class="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                title="Retry"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>

              <button
                v-if="canDismiss(job)"
                @click="dismissJob(job.id)"
                class="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                title="Dismiss"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Progress Bar -->
          <div v-if="isInProgress(job)" class="mb-2">
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div
                class="bg-blue-600 h-2 rounded-full transition-all duration-300"
                :style="{ width: `${job.progress || 0}%` }"
              ></div>
            </div>
            <p v-if="job.progress_message" class="text-xs text-gray-600 mt-1">
              {{ job.progress_message }}
            </p>
          </div>

          <!-- Error Message -->
          <div v-if="job.status === 'failed' && job.error_message" class="mt-2">
            <p class="text-xs text-red-600">{{ job.error_message }}</p>
          </div>

          <!-- Success Message -->
          <div v-if="job.status === 'completed' && job.result" class="mt-2">
            <p class="text-xs text-green-600">
              Successfully added {{ job.result.minister_name }}
            </p>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="visibleJobs.length === 0" class="px-4 py-8 text-center text-gray-500 text-sm">
          No active tasks
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { jobsApi } from '../services/api';

export default {
  name: 'TaskMonitor',

  data() {
    return {
      jobs: [],
      dismissedJobs: new Set(),
      connectionStatus: 'connecting',
      eventSource: null,
      pollingInterval: null,
      sessionId: null,
      autoDismissTimeouts: new Map(),
    };
  },

  computed: {
    visibleJobs() {
      const filtered = this.jobs.filter(job => !this.dismissedJobs.has(job.id));

      // Sort by priority: active > queued > failed > completed
      const statusPriority = {
        active: 1,
        queued: 2,
        failed: 3,
        completed: 4,
        cancelled: 5,
      };

      return filtered
        .sort((a, b) => {
          const priorityDiff = statusPriority[a.status] - statusPriority[b.status];
          if (priorityDiff !== 0) return priorityDiff;
          return new Date(b.created_at) - new Date(a.created_at);
        })
        .slice(0, 5); // Show max 5 tasks
    },

    hasVisibleJobs() {
      return this.visibleJobs.length > 0;
    },

    hasCompletedJobs() {
      return this.visibleJobs.some(j => ['completed', 'failed', 'cancelled'].includes(j.status));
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
      // Get or create session ID
      let sessionId = localStorage.getItem('research_session_id');
      if (!sessionId) {
        sessionId = this.generateSessionId();
        localStorage.setItem('research_session_id', sessionId);
      }
      this.sessionId = sessionId;
    },

    generateSessionId() {
      return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    },

    connectToStream() {
      this.connectionStatus = 'connecting';

      try {
        // Try SSE first
        const streamUrl = jobsApi.getStreamUrl(this.sessionId);
        this.eventSource = new EventSource(streamUrl);

        this.eventSource.onopen = () => {
          console.log('📡 SSE connection opened');
          this.connectionStatus = 'connected';

          // Clear polling interval if it exists
          if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
          }
        };

        this.eventSource.onmessage = (event) => {
          const data = JSON.parse(event.data);

          if (data.type === 'connected') {
            console.log('📡 SSE connection established');
          } else if (data.type === 'job_update') {
            this.updateJob(data.job);
          }
        };

        this.eventSource.onerror = (error) => {
          console.error('📡 SSE connection error:', error);
          this.connectionStatus = 'error';
          this.eventSource.close();

          // Fallback to polling
          setTimeout(() => {
            this.startPolling();
          }, 1000);
        };
      } catch (error) {
        console.error('Failed to connect to SSE:', error);
        this.startPolling();
      }
    },

    startPolling() {
      if (this.pollingInterval) return;

      console.log('📊 Starting polling fallback');
      this.connectionStatus = 'connected';

      // Poll every 3 seconds
      this.pollingInterval = setInterval(() => {
        this.fetchJobs();
      }, 3000);

      // Fetch immediately
      this.fetchJobs();
    },

    async fetchJobs() {
      try {
        const response = await jobsApi.getActive(this.sessionId);
        if (response.data && response.data.jobs) {
          response.data.jobs.forEach(job => this.updateJob(job));
        }
      } catch (error) {
        console.error('Failed to fetch jobs:', error);
      }
    },

    updateJob(job) {
      const index = this.jobs.findIndex(j => j.id === job.id);

      if (index >= 0) {
        // Update existing job
        this.jobs[index] = job;
      } else {
        // Add new job
        this.jobs.push(job);
      }

      // Auto-dismiss completed jobs after 10 seconds
      if (job.status === 'completed' && !this.autoDismissTimeouts.has(job.id)) {
        const timeout = setTimeout(() => {
          this.dismissJob(job.id);
          this.autoDismissTimeouts.delete(job.id);
        }, 10000);
        this.autoDismissTimeouts.set(job.id, timeout);
      }

      // Clean up timeout if job is no longer completed
      if (job.status !== 'completed' && this.autoDismissTimeouts.has(job.id)) {
        clearTimeout(this.autoDismissTimeouts.get(job.id));
        this.autoDismissTimeouts.delete(job.id);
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
        const response = await jobsApi.retry(jobId);
        if (response.data && response.data.new_job) {
          // Remove old job from view and add new job
          this.dismissJob(jobId);
        }
      } catch (error) {
        console.error('Failed to retry job:', error);
      }
    },

    dismissJob(jobId) {
      this.dismissedJobs.add(jobId);

      // Clear auto-dismiss timeout if exists
      if (this.autoDismissTimeouts.has(jobId)) {
        clearTimeout(this.autoDismissTimeouts.get(jobId));
        this.autoDismissTimeouts.delete(jobId);
      }

      // Remove from jobs array after animation
      setTimeout(() => {
        const index = this.jobs.findIndex(j => j.id === jobId);
        if (index >= 0) {
          this.jobs.splice(index, 1);
        }
        this.dismissedJobs.delete(jobId);
      }, 300);
    },

    dismissAll() {
      const completedJobs = this.visibleJobs.filter(j =>
        ['completed', 'failed', 'cancelled'].includes(j.status)
      );
      completedJobs.forEach(job => this.dismissJob(job.id));
    },

    disconnect() {
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }

      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
        this.pollingInterval = null;
      }

      // Clear all auto-dismiss timeouts
      for (const timeout of this.autoDismissTimeouts.values()) {
        clearTimeout(timeout);
      }
      this.autoDismissTimeouts.clear();
    },

    getStatusIcon(status) {
      const icons = {
        queued: '⏳',
        active: '🔄',
        completed: '✅',
        failed: '❌',
        cancelled: '🚫',
      };
      return icons[status] || '📝';
    },

    getStatusLabel(status) {
      const labels = {
        queued: 'Queued',
        active: 'In Progress',
        completed: 'Completed',
        failed: 'Failed',
        cancelled: 'Cancelled',
      };
      return labels[status] || status;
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

    canDismiss(job) {
      return ['completed', 'failed', 'cancelled'].includes(job.status);
    },
  },
};
</script>
