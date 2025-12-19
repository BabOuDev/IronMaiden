<template>
  <section class="bg-white py-12">
    <div class="container mx-auto px-4">
      <h2 class="text-3xl font-bold text-gray-900 mb-8">Add Tag</h2>

      <div class="max-w-2xl mx-auto bg-gray-50 p-6 rounded-lg">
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
            Single Tag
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

        <!-- Single Tag Mode -->
        <div v-if="mode === 'single'" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Tag Name <span class="text-red-500">*</span>
            </label>
            <input
              v-model="tagName"
              type="text"
              placeholder="e.g., pro-environment, left-wing, pro-business"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p class="text-xs text-gray-500 mt-1">
              Use lowercase with hyphens. Maximum 3 keywords (e.g., pro-environment)
            </p>
            <p v-if="validationError" class="text-xs text-red-600 mt-1">
              {{ validationError }}
            </p>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              v-model="tagDescription"
              placeholder="Describe what this tag represents..."
              rows="3"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            ></textarea>
          </div>

          <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div class="flex items-start">
              <div class="flex-shrink-0">
                <svg class="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
                </svg>
              </div>
              <div class="ml-3">
                <h3 class="text-sm font-medium text-blue-800">Auto-Assignment</h3>
                <div class="mt-2 text-sm text-blue-700">
                  <label class="flex items-center gap-2">
                    <input
                      type="checkbox"
                      v-model="autoAssign"
                      class="rounded border-blue-300"
                    />
                    Automatically assign this tag to all relevant ministers using AI
                  </label>
                  <p class="text-xs mt-1 ml-6">
                    AI will analyze each minister's speeches to determine if this tag applies
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button
            @click="handleCreateTag"
            :disabled="loading || !tagName.trim()"
            class="w-full px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg"
          >
            {{ loading ? 'Creating...' : 'Create Tag' }}
          </button>
        </div>

        <!-- Batch Mode -->
        <div v-if="mode === 'batch'" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Tag Names (Comma Separated) <span class="text-red-500">*</span>
            </label>
            <textarea
              v-model="batchTags"
              placeholder="pro-environment, healthcare-reform, climate-action, education-funding"
              rows="5"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            ></textarea>
            <p class="text-xs text-gray-500 mt-1">
              Separate tag names with commas. Each tag must follow the validation rules (max 5 words, no quotes or punctuation).
            </p>
          </div>

          <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div class="flex items-start">
              <div class="flex-shrink-0">
                <svg class="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
                </svg>
              </div>
              <div class="ml-3">
                <h3 class="text-sm font-medium text-blue-800">Auto-Assignment</h3>
                <p class="text-sm text-blue-700 mt-1">
                  All tags will be automatically assigned to relevant ministers using AI. Invalid tags will be skipped.
                </p>
              </div>
            </div>
          </div>

          <button
            @click="handleBatchCreateTags"
            :disabled="loading || !batchTags.trim()"
            class="w-full px-6 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg"
          >
            {{ loading ? 'Creating...' : `Create ${tagCount} Tags` }}
          </button>
        </div>

        <!-- Progress for Auto-Assignment -->
        <div v-if="loading && autoAssign" class="mt-6">
          <div class="flex items-center justify-center space-x-3">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span class="text-gray-600">AI is evaluating ministers...</span>
          </div>
          <p class="text-sm text-gray-500 text-center mt-2">
            This may take a few minutes depending on the number of ministers
          </p>
        </div>

        <!-- Success Message -->
        <div v-if="success" class="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p class="text-green-700 font-medium">{{ success }}</p>
          <div v-if="assignmentResults" class="mt-2 text-sm text-green-600">
            <p>✅ Assigned to {{ assignmentResults.summary.assigned }} ministers</p>
            <p>⏭️  Skipped {{ assignmentResults.summary.skipped }} ministers</p>
          </div>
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
              v-for="(result, index) in batchResults.success"
              :key="index"
              class="p-3 bg-green-50 border border-green-200 rounded"
            >
              ✅ {{ result.name }} - Successfully created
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

        <!-- Assignment Details -->
        <div v-if="assignmentResults && showDetails" class="mt-6">
          <button
            @click="showDetails = !showDetails"
            class="text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            {{ showDetails ? 'Hide' : 'Show' }} Assignment Details
          </button>

          <div v-if="showDetails" class="mt-4 space-y-2 max-h-64 overflow-y-auto">
            <div class="text-sm font-medium text-gray-700 mb-2">Ministers Tagged:</div>
            <div
              v-for="(item, index) in assignmentResults.details.assigned"
              :key="index"
              class="p-2 bg-green-50 border border-green-200 rounded text-sm"
            >
              <div class="font-medium">{{ item.minister }}</div>
              <div class="text-xs text-gray-600">
                Confidence: {{ (item.confidence * 100).toFixed(0) }}% - {{ item.reasoning }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { tagsApi } from '../services/api';

export default {
  name: 'AddTagSection',

  data() {
    return {
      mode: 'single',

      // Single mode
      tagName: '',
      tagDescription: '',
      autoAssign: true,

      // Batch mode
      batchTags: '',

      // State
      loading: false,
      success: null,
      error: null,
      validationError: null,
      assignmentResults: null,
      batchResults: null,
      showDetails: false,
    };
  },

  computed: {
    tagCount() {
      if (!this.batchTags.trim()) return 0;
      return this.batchTags.split(',').filter(n => n.trim()).length;
    },
  },

  watch: {
    tagName(newValue) {
      // Clear validation error when user types
      if (newValue && this.validationError) {
        this.validateTagName();
      }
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

    validateTagName() {
      const name = this.tagName.trim();

      // Empty check
      if (!name) {
        this.validationError = null;
        return false;
      }

      // Check for quotes
      if (name.includes('"') || name.includes("'") || name.includes('"') || name.includes('"')) {
        this.validationError = 'Tags cannot contain quotes';
        return false;
      }

      // Check for sentence punctuation
      if (name.includes('.') || name.includes(',') || name.includes('!') || name.includes('?') || name.includes(';')) {
        this.validationError = 'Tags cannot contain sentence punctuation (.,!?;)';
        return false;
      }

      // Check length - max 50 characters
      if (name.length > 50) {
        this.validationError = 'Tag must be 50 characters or less';
        return false;
      }

      // Check word count - max 5 words (allowing some flexibility)
      const wordCount = name.split(/\s+/).filter(word => word.length > 0).length;
      if (wordCount > 5) {
        this.validationError = 'Tag must be 5 words or less (ideally 1-3 keywords)';
        return false;
      }

      // All checks passed
      this.validationError = null;
      return true;
    },

    async handleCreateTag() {
      if (!this.tagName.trim()) return;

      // Validate the tag name
      if (!this.validateTagName()) {
        return;
      }

      try {
        this.loading = true;
        this.error = null;
        this.success = null;
        this.validationError = null;
        this.assignmentResults = null;
        this.showDetails = false;

        const sessionId = this.getSessionId();

        // Create the tag (auto-tagging job is created automatically)
        const createResponse = await tagsApi.create({
          name: this.tagName.trim(),
          description: this.tagDescription.trim() || null,
          sessionId: sessionId,
        });

        // Show success message
        if (createResponse.data.message) {
          this.success = createResponse.data.message;
        } else {
          this.success = `Tag "${this.tagName}" created! AI is analyzing all ministers to auto-assign this tag.`;
        }

        // Reset form
        this.tagName = '';
        this.tagDescription = '';

        this.$emit('tag-created', createResponse.data);
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to create tag';
      } finally {
        this.loading = false;
      }
    },

    async handleBatchCreateTags() {
      if (!this.batchTags.trim()) return;

      const tagNames = this.batchTags
        .split(',')
        .map(n => n.trim())
        .filter(n => n.length > 0);

      if (tagNames.length === 0) return;

      try {
        this.loading = true;
        this.error = null;
        this.success = null;
        this.batchResults = null;
        this.validationError = null;

        const sessionId = this.getSessionId();
        const successResults = [];
        const errorResults = [];

        // Validate and create each tag
        for (const tagName of tagNames) {
          // Store original tagName for validation
          this.tagName = tagName;

          // Validate the tag
          if (!this.validateTagName()) {
            errorResults.push({
              name: tagName,
              error: this.validationError,
            });
            continue;
          }

          // Try to create the tag
          try {
            const response = await tagsApi.create({
              name: tagName,
              description: null,
              sessionId: sessionId,
            });

            successResults.push({
              name: tagName,
              data: response.data,
            });
          } catch (error) {
            errorResults.push({
              name: tagName,
              error: error.response?.data?.error || 'Failed to create tag',
            });
          }
        }

        // Clear the tagName used for validation
        this.tagName = '';
        this.validationError = null;

        // Show results
        this.batchResults = {
          success: successResults,
          errors: errorResults,
        };

        // Show summary message
        if (successResults.length > 0 && errorResults.length === 0) {
          this.success = `Successfully created ${successResults.length} tags! AI is analyzing all ministers to auto-assign these tags.`;
          this.batchTags = '';
        } else if (successResults.length > 0) {
          this.success = `Created ${successResults.length} tags. ${errorResults.length} tags failed validation.`;
        } else {
          this.error = `All ${errorResults.length} tags failed validation. Check the results below.`;
        }

        // Emit events for successful tags
        successResults.forEach(result => {
          this.$emit('tag-created', result.data);
        });
      } catch (error) {
        this.error = 'Failed to process batch tags';
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
