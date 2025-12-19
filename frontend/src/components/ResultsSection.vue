<template>
  <section v-if="hasResults" class="bg-gray-50 py-12">
    <div class="container mx-auto px-4">
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-3xl font-bold text-gray-900">
          {{ title }}
        </h2>

        <button
          @click="$emit('clear-results')"
          class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-white rounded-lg transition-all"
        >
          Clear Results
        </button>
      </div>

      <!-- Results Summary -->
      <div class="mb-6 p-4 bg-white rounded-lg shadow-sm border border-gray-200">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="text-sm text-gray-600">
              Found <span class="font-bold text-gray-900">{{ results.count }}</span>
              {{ results.count === 1 ? 'minister' : 'ministers' }}
            </div>
            <div v-if="results.searchType" class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
              {{ searchTypeLabel }}
            </div>
          </div>

          <div v-if="results.query" class="text-sm text-gray-500">
            Query: <span class="font-medium text-gray-700">"{{ queryText }}"</span>
          </div>
        </div>
      </div>

      <!-- No Results -->
      <div v-if="results.count === 0" class="text-center py-12">
        <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3 class="mt-2 text-lg font-medium text-gray-900">No ministers found</h3>
        <p class="mt-1 text-sm text-gray-500">
          Try adjusting your search criteria or add more ministers to the database.
        </p>
      </div>

      <!-- Results Grid -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <MinisterCard
          v-for="minister in results.ministers"
          :key="minister.id"
          :minister="minister"
          @view-details="handleViewDetails"
        />
      </div>
    </div>

    <!-- Minister Detail Modal -->
    <MinisterDetailModal
      v-if="selectedMinister"
      :minister="selectedMinister"
      @close="selectedMinister = null"
    />
  </section>
</template>

<script>
import MinisterCard from './MinisterCard.vue';
import MinisterDetailModal from './MinisterDetailModal.vue';

export default {
  name: 'ResultsSection',

  components: {
    MinisterCard,
    MinisterDetailModal,
  },

  props: {
    results: {
      type: Object,
      default: null,
    },
  },

  data() {
    return {
      selectedMinister: null,
    };
  },

  computed: {
    hasResults() {
      return this.results && this.results.ministers;
    },

    title() {
      if (!this.results) return 'Results';
      return `Search Results (${this.results.count})`;
    },

    searchTypeLabel() {
      const typeMap = {
        name: 'Name Search',
        tags: 'Tag Search',
        semantic: 'AI Search',
        advanced: 'Advanced Search',
      };
      return typeMap[this.results.searchType] || 'Search';
    },

    queryText() {
      if (!this.results.query) return '';
      if (typeof this.results.query === 'string') return this.results.query;
      if (Array.isArray(this.results.query)) return this.results.query.join(', ');
      return JSON.stringify(this.results.query);
    },
  },

  methods: {
    async handleViewDetails(minister) {
      try {
        // Fetch full minister details including speeches
        const { ministersApi } = await import('../services/api');
        const response = await ministersApi.getById(minister.id);

        this.selectedMinister = response.data?.minister || response.data;
      } catch (error) {
        console.error('Failed to fetch minister details:', error);
        // Fallback to the minister data we have
        this.selectedMinister = minister;
      }
    },
  },
};
</script>
