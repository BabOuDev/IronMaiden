<template>
  <div class="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6 border border-gray-200">
    <!-- Header -->
    <div class="flex items-start justify-between mb-4">
      <div class="flex-1">
        <h3 class="text-xl font-bold text-gray-900">{{ minister.name }}</h3>
        <p v-if="minister.title" class="text-sm text-gray-600 mt-1">{{ minister.title }}</p>
        <p v-if="minister.country" class="text-sm text-gray-500">{{ minister.country }}</p>
      </div>

      <button
        @click="$emit('view-details', minister)"
        class="text-blue-600 hover:text-blue-700 text-sm font-medium"
      >
        View Details →
      </button>
    </div>

    <!-- Tags -->
    <div v-if="hasTags" class="flex flex-wrap gap-2 mb-4">
      <span
        v-for="tag in visibleTags"
        :key="tag.tag_id"
        class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium"
      >
        {{ tag.tags?.name || tag.name }}
      </span>
      <span
        v-if="remainingTagsCount > 0"
        class="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs"
      >
        +{{ remainingTagsCount }} more
      </span>
    </div>

    <!-- Speech Summary -->
    <div v-if="hasSummary" class="mb-4">
      <p class="text-sm text-gray-700 line-clamp-3">
        {{ speechSummary }}
      </p>
    </div>

    <!-- Stats -->
    <div class="flex items-center gap-4 text-sm text-gray-500 pt-4 border-t border-gray-200">
      <div v-if="speechCount" class="flex items-center gap-1">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
        </svg>
        <span>{{ speechCount }} {{ speechCount === 1 ? 'speech' : 'speeches' }}</span>
      </div>

      <div v-if="promiseCount" class="flex items-center gap-1">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
        <span>{{ promiseCount }} {{ promiseCount === 1 ? 'promise' : 'promises' }}</span>
      </div>

      <div v-if="minister.relevance_score" class="ml-auto flex items-center gap-1">
        <svg class="w-4 h-4 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
        <span>{{ (minister.relevance_score * 100).toFixed(0) }}% match</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'MinisterCard',

  props: {
    minister: {
      type: Object,
      required: true,
    },
    maxTags: {
      type: Number,
      default: 5,
    },
  },

  computed: {
    hasTags() {
      return this.minister.tags && this.minister.tags.length > 0;
    },

    visibleTags() {
      if (!this.hasTags) return [];
      return this.minister.tags.slice(0, this.maxTags);
    },

    remainingTagsCount() {
      if (!this.hasTags) return 0;
      return Math.max(0, this.minister.tags.length - this.maxTags);
    },

    hasSummary() {
      return this.minister.speeches &&
             this.minister.speeches.length > 0 &&
             this.minister.speeches[0].summary;
    },

    speechSummary() {
      if (!this.hasSummary) return '';
      return this.minister.speeches[0].summary;
    },

    speechCount() {
      return this.minister.speeches?.length || 0;
    },

    promiseCount() {
      if (!this.minister.speeches) return 0;
      return this.minister.speeches.reduce((total, speech) => {
        return total + (speech.promises?.length || 0);
      }, 0);
    },
  },
};
</script>

<style scoped>
.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
