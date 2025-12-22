<template>
  <div class="min-h-screen bg-gray-50">
    <!-- Hero Section -->
    <HeroSection />

    <!-- Search Section -->
    <SearchSection @search-results="handleSearchResults" />

    <!-- Chart Builder Section -->
    <ChartBuilder />

    <!-- Results Section -->
    <ResultsSection
      v-if="searchResults"
      :results="searchResults"
      @clear-results="clearResults"
    />

    <!-- Add Accountable Person Section -->
    <AddPersonSection
      @minister-added="handleMinisterAdded"
      @batch-complete="handleBatchComplete"
    />

    <!-- Add Tag Section -->
    <AddTagSection @tag-created="handleTagCreated" />

    <!-- Pending Tasks Section -->
    <PendingTasksSection @job-completed="handleJobCompleted" />

    <!-- Footer -->
    <footer class="bg-gray-900 text-white py-8 mt-12">
      <div class="container mx-auto px-4 text-center">
        <p class="text-gray-400">
          Iron Maiden: Forging Political Accountability
        </p>
        <p class="text-sm text-gray-500 mt-2">
          Powered by AI | Built with Vue.js & OpenAI
        </p>
      </div>
    </footer>
  </div>
</template>

<script>
import HeroSection from '../components/HeroSection.vue';
import SearchSection from '../components/SearchSection.vue';
import ChartBuilder from '../components/ChartBuilder.vue';
import PendingTasksSection from '../components/PendingTasksSection.vue';
import ResultsSection from '../components/ResultsSection.vue';
import AddPersonSection from '../components/AddPersonSection.vue';
import AddTagSection from '../components/AddTagSection.vue';

export default {
  name: 'Home',

  components: {
    HeroSection,
    SearchSection,
    ChartBuilder,
    PendingTasksSection,
    ResultsSection,
    AddPersonSection,
    AddTagSection,
  },

  data() {
    return {
      searchResults: null,
    };
  },

  methods: {
    handleSearchResults(results) {
      this.searchResults = results;

      // Scroll to results
      this.$nextTick(() => {
        const resultsSection = document.querySelector('.bg-gray-50.py-12');
        if (resultsSection) {
          resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    },

    clearResults() {
      this.searchResults = null;
    },

    handleMinisterAdded(data) {
      console.log('Minister added:', data);
      // Optionally refresh results or show notification
      this.clearResults();
    },

    handleBatchComplete(data) {
      console.log('Batch complete:', data);
      // Optionally refresh results or show notification
      this.clearResults();
    },

    handleTagCreated(data) {
      console.log('Tag created:', data);
      // Optionally show notification
    },

    handleJobCompleted(job) {
      console.log('Research job completed:', job);
      // Optionally refresh search results or show notification
      // You could automatically refresh the minister list here
    },
  },
};
</script>
