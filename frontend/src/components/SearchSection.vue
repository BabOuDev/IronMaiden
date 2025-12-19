<template>
  <section class="bg-white py-12">
    <div class="container mx-auto px-4">
      <h2 class="text-3xl font-bold text-gray-900 mb-8">Search Ministers</h2>

      <!-- Search Mode Tabs -->
      <div class="flex flex-wrap gap-2 mb-6">
        <button
          v-for="mode in searchModes"
          :key="mode.id"
          @click="activeMode = mode.id"
          :class="[
            'px-6 py-3 rounded-lg font-medium transition-all',
            activeMode === mode.id
              ? 'bg-blue-600 text-white shadow-lg'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          ]"
        >
          {{ mode.icon }} {{ mode.label }}
        </button>
      </div>

      <!-- Search by Name -->
      <div v-if="activeMode === 'name'" class="bg-gray-50 p-6 rounded-lg">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Search by Minister Name
        </label>
        <div class="flex gap-2">
          <input
            v-model="searchName"
            type="text"
            placeholder="Enter minister name..."
            class="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            @keyup.enter="handleNameSearch"
          />
          <button
            @click="handleNameSearch"
            :disabled="loading || !searchName.trim()"
            class="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            Search
          </button>
        </div>
        <p class="text-sm text-gray-500 mt-2">
          Search for ministers by their name (supports partial matches)
        </p>
      </div>

      <!-- Search by Tags -->
      <div v-if="activeMode === 'tags'" class="bg-gray-50 p-6 rounded-lg">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Search by Tags
        </label>

        <!-- Loading state -->
        <div v-if="loadingTags" class="flex items-center justify-center py-8">
          <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span class="ml-3 text-gray-600">Loading tags...</span>
        </div>

        <!-- Tag selection -->
        <div v-else-if="tagsLoaded" class="space-y-4">
          <!-- Tag filter input -->
          <div class="relative">
            <input
              v-model="tagSearchQuery"
              type="text"
              placeholder="Filter tags by name..."
              class="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <svg class="absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <div v-if="tagSearchQuery" class="absolute right-3 top-2.5 text-xs text-gray-500">
              {{ filteredTags.length }} of {{ availableTags.length }}
            </div>
          </div>

          <!-- Tags list -->
          <div class="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
            <label
              v-for="tag in filteredTags"
              :key="tag.id"
              :class="[
                'px-4 py-2 rounded-full cursor-pointer transition-all border-2',
                selectedTags.includes(tag.id)
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
              ]"
            >
              <input
                type="checkbox"
                :value="tag.id"
                v-model="selectedTags"
                class="hidden"
              />
              {{ tag.name }}
            </label>
          </div>

          <div v-if="availableTags.length === 0" class="text-gray-500 text-center py-4">
            No tags available. Create tags first using the "Add Tag" section below.
          </div>

          <div v-else-if="filteredTags.length === 0" class="text-gray-500 text-center py-4">
            No tags match "{{ tagSearchQuery }}"
          </div>

          <div class="flex items-center gap-4">
            <label class="flex items-center gap-2">
              <input type="checkbox" v-model="matchAllTags" class="rounded" />
              <span class="text-sm text-gray-700">Match ALL selected tags (AND)</span>
            </label>
          </div>

          <div v-if="selectedTags.length > 0 && loading" class="flex items-center gap-2 text-blue-600">
            <div class="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
            <span class="text-sm">Searching {{ selectedTags.length }} tags...</span>
          </div>

          <div v-else-if="selectedTags.length > 0" class="text-sm text-gray-600">
            {{ selectedTags.length }} tag{{ selectedTags.length !== 1 ? 's' : '' }} selected - search runs automatically
          </div>
        </div>

        <p class="text-sm text-gray-500 mt-2">
          Select tags to automatically search for ministers with those political positions
        </p>
      </div>

      <!-- Semantic Search -->
      <div v-if="activeMode === 'semantic'" class="bg-gray-50 p-6 rounded-lg">
        <label class="block text-sm font-medium text-gray-700 mb-2">
          Semantic Search (Natural Language)
        </label>
        <div class="space-y-3">
          <textarea
            v-model="semanticQuery"
            placeholder="Ask a question in natural language, e.g., 'ministers who care about climate change' or 'who supports healthcare reform'"
            rows="3"
            class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          ></textarea>
          <button
            @click="handleSemanticSearch"
            :disabled="loading || !semanticQuery.trim()"
            class="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            Search with AI
          </button>
        </div>
        <p class="text-sm text-gray-500 mt-2">
          Use natural language to search through speeches and promises using AI-powered semantic search
        </p>
      </div>

      <!-- Error Message -->
      <div v-if="error" class="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
        <strong>Error:</strong> {{ error }}
      </div>
    </div>
  </section>
</template>

<script>
import { tagsApi, searchApi } from '../services/api';

export default {
  name: 'SearchSection',

  data() {
    return {
      activeMode: 'name',
      searchModes: [
        { id: 'name', label: 'By Name', icon: '👤' },
        { id: 'tags', label: 'By Tags', icon: '🏷️' },
        { id: 'semantic', label: 'Natural Language', icon: '🤖' },
      ],

      // Name search
      searchName: '',

      // Tag search
      availableTags: [],
      selectedTags: [],
      matchAllTags: false,
      tagsLoaded: false,
      loadingTags: false,
      tagSearchQuery: '',
      tagSearchTimeout: null,

      // Semantic search
      semanticQuery: '',

      // State
      loading: false,
      error: null,
    };
  },

  mounted() {
    // Automatically load tags when component mounts
    this.loadTags();
  },

  beforeUnmount() {
    // Clean up timeout
    if (this.tagSearchTimeout) {
      clearTimeout(this.tagSearchTimeout);
    }
  },

  computed: {
    filteredTags() {
      if (!this.tagSearchQuery.trim()) {
        return this.availableTags;
      }

      const query = this.tagSearchQuery.toLowerCase();
      return this.availableTags.filter(tag =>
        tag.name.toLowerCase().includes(query) ||
        (tag.description && tag.description.toLowerCase().includes(query))
      );
    },
  },

  watch: {
    selectedTags(newValue, oldValue) {
      // Auto-submit search when tags are selected/deselected
      // Only trigger if tags are loaded and there's at least one tag selected
      if (this.tagsLoaded && newValue.length > 0) {
        // Debounce to avoid multiple rapid searches
        clearTimeout(this.tagSearchTimeout);
        this.tagSearchTimeout = setTimeout(() => {
          this.handleTagSearch();
        }, 300);
      }
    },

    matchAllTags() {
      // Re-search when match mode changes
      if (this.tagsLoaded && this.selectedTags.length > 0) {
        clearTimeout(this.tagSearchTimeout);
        this.tagSearchTimeout = setTimeout(() => {
          this.handleTagSearch();
        }, 300);
      }
    },
  },

  methods: {
    async loadTags() {
      try {
        this.loadingTags = true;
        this.error = null;
        const response = await tagsApi.getAll();
        this.availableTags = response.data.tags || [];
        this.tagsLoaded = true;
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to load tags';
        this.tagsLoaded = true; // Still mark as loaded even on error to show the error message
      } finally {
        this.loadingTags = false;
      }
    },

    async handleNameSearch() {
      if (!this.searchName.trim()) return;

      try {
        this.loading = true;
        this.error = null;
        const response = await searchApi.byName(this.searchName);
        this.$emit('search-results', response.data);
      } catch (error) {
        this.error = error.response?.data?.error || 'Search failed';
      } finally {
        this.loading = false;
      }
    },

    async handleTagSearch() {
      if (this.selectedTags.length === 0) return;

      try {
        this.loading = true;
        this.error = null;
        const response = await searchApi.byTags(this.selectedTags, this.matchAllTags);
        this.$emit('search-results', response.data);
      } catch (error) {
        this.error = error.response?.data?.error || 'Search failed';
      } finally {
        this.loading = false;
      }
    },

    async handleSemanticSearch() {
      if (!this.semanticQuery.trim()) return;

      try {
        this.loading = true;
        this.error = null;
        const response = await searchApi.semantic(this.semanticQuery);
        this.$emit('search-results', response.data);
      } catch (error) {
        this.error = error.response?.data?.error || 'Semantic search failed';
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
