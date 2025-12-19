<template>
  <section class="bg-gray-50 py-12">
    <div class="container mx-auto px-4">
      <h2 class="text-3xl font-bold text-gray-900 mb-8">Add Accountable Person</h2>

      <div class="max-w-3xl mx-auto bg-white p-6 rounded-lg shadow-sm">
        <!-- Mode Toggle -->
        <div class="flex gap-2 mb-6">
          <button
            @click="mode = 'single'"
            :class="[
              'px-4 py-2 rounded-lg font-medium transition-all',
              mode === 'single'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            ]"
          >
            Single Person
          </button>
          <button
            @click="mode = 'batch'"
            :class="[
              'px-4 py-2 rounded-lg font-medium transition-all',
              mode === 'batch'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            ]"
          >
            Batch (Multiple)
          </button>
        </div>

        <!-- Single Person Mode -->
        <div v-if="mode === 'single'" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Minister Name <span class="text-red-500">*</span>
            </label>
            <input
              v-model="singleName"
              type="text"
              placeholder="e.g., Anthony Albanese"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Speech Text (Optional)
            </label>
            <textarea
              v-model="speechText"
              placeholder="Paste the maiden speech text here if you have it..."
              rows="6"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            ></textarea>
            <p class="text-xs text-gray-500 mt-1">
              If not provided, AI will attempt to find the speech online
            </p>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Speech URL (Optional)
            </label>
            <input
              v-model="speechUrl"
              type="url"
              placeholder="https://..."
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <button
            @click="handleSingleResearch"
            :disabled="loading || !singleName.trim()"
            class="w-full px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg"
          >
            {{ loading ? 'Researching...' : 'Research & Add Minister' }}
          </button>
        </div>

        <!-- Batch Mode -->
        <div v-if="mode === 'batch'" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Minister Names (Comma Separated) <span class="text-red-500">*</span>
            </label>
            <textarea
              v-model="batchNames"
              placeholder="Anthony Albanese, Scott Morrison, Julia Gillard"
              rows="5"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            ></textarea>
            <p class="text-xs text-gray-500 mt-1">
              Separate names with commas. Processing happens sequentially with 2-3 concurrent jobs.
            </p>
          </div>

          <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p class="text-sm text-yellow-800">
              <strong>Note:</strong> Batch processing may take several minutes. Each minister requires AI analysis (~10-15 seconds per minister).
            </p>
          </div>

          <button
            @click="handleBatchResearch"
            :disabled="loading || !batchNames.trim()"
            class="w-full px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg"
          >
            {{ loading ? 'Processing Batch...' : `Research ${nameCount} Ministers` }}
          </button>
        </div>

        <!-- Progress -->
        <div v-if="loading" class="mt-6">
          <div class="flex items-center justify-center space-x-3">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span class="text-gray-600">{{ loadingMessage }}</span>
          </div>
          <div v-if="progress" class="mt-4">
            <div class="bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                class="bg-blue-600 h-full transition-all duration-300"
                :style="{ width: `${(progress.completed / progress.total) * 100}%` }"
              ></div>
            </div>
            <p class="text-sm text-gray-600 text-center mt-2">
              {{ progress.completed }} / {{ progress.total }} completed
            </p>
          </div>
        </div>

        <!-- Success Message -->
        <div v-if="success" class="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p class="text-green-700">{{ success }}</p>
        </div>

        <!-- Error Message -->
        <div v-if="error" class="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p class="text-red-700"><strong>Error:</strong> {{ error }}</p>
        </div>

        <!-- Batch Results -->
        <div v-if="batchResults" class="mt-6 space-y-2">
          <h3 class="font-semibold text-lg">Batch Results:</h3>
          <div class="space-y-2">
            <div
              v-for="(result, index) in batchResults.results"
              :key="index"
              class="p-3 bg-green-50 border border-green-200 rounded"
            >
              ✅ {{ result.name }} - Successfully added
            </div>
            <div
              v-for="(error, index) in batchResults.errors"
              :key="`error-${index}`"
              class="p-3 bg-red-50 border border-red-200 rounded"
            >
              ❌ {{ error.name }} - {{ error.error }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { jobsApi } from '../services/api';

export default {
  name: 'AddPersonSection',

  data() {
    return {
      mode: 'single',

      // Single mode
      singleName: '',
      speechText: '',
      speechUrl: '',

      // Batch mode
      batchNames: '',

      // State
      loading: false,
      loadingMessage: 'Processing...',
      progress: null,
      success: null,
      error: null,
      batchResults: null,
    };
  },

  computed: {
    nameCount() {
      if (!this.batchNames.trim()) return 0;
      return this.batchNames.split(',').filter(n => n.trim()).length;
    },
  },

  methods: {
    getSessionId() {
      let sessionId = localStorage.getItem('research_session_id');
      if (!sessionId) {
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        localStorage.setItem('research_session_id', sessionId);
      }
      return sessionId;
    },

    async handleSingleResearch() {
      if (!this.singleName.trim()) return;

      try {
        this.loading = true;
        this.error = null;
        this.success = null;
        this.batchResults = null;

        const sessionId = this.getSessionId();
        const response = await jobsApi.createResearch(
          this.singleName,
          null,
          this.speechText || null,
          this.speechUrl || null,
          sessionId
        );

        if (response.data.success) {
          this.success = response.data.message || 'Research job created! Check the task monitor for progress.';
          this.singleName = '';
          this.speechText = '';
          this.speechUrl = '';
        } else {
          this.error = response.data.error || 'Failed to create research job';
        }
      } catch (error) {
        if (error.response?.data?.error) {
          this.error = error.response.data.error;
        } else {
          this.error = error.message || 'Failed to create research job';
        }
      } finally {
        this.loading = false;
      }
    },

    async handleBatchResearch() {
      if (!this.batchNames.trim()) return;

      const names = this.batchNames
        .split(',')
        .map(n => n.trim())
        .filter(n => n.length > 0);

      if (names.length === 0) return;

      try {
        this.loading = true;
        this.error = null;
        this.success = null;
        this.batchResults = null;

        const sessionId = this.getSessionId();
        const response = await jobsApi.createResearch(null, names, null, null, sessionId);

        if (response.data.success) {
          this.success = response.data.message || `${names.length} research jobs created! Check the task monitor for progress.`;
          this.batchNames = '';
        } else {
          this.error = response.data.error || 'Failed to create research jobs';
        }
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to create research jobs';
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
