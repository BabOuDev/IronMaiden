<template>
  <div class="fixed inset-0 z-50 overflow-y-auto" @click.self="$emit('close')">
    <div class="flex min-h-screen items-center justify-center p-4">
      <!-- Backdrop -->
      <div class="fixed inset-0 bg-black bg-opacity-50 transition-opacity"></div>

      <!-- Modal -->
      <div class="relative bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <!-- Header -->
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 class="text-2xl font-bold text-gray-900">{{ minister.name }}</h2>
            <p v-if="minister.title" class="text-sm text-gray-600">{{ minister.title }}</p>
          </div>
          <button
            @click="$emit('close')"
            class="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Content -->
        <div class="p-6 space-y-6">
          <!-- Basic Info -->
          <div class="grid grid-cols-2 gap-4">
            <div v-if="minister.country">
              <div class="text-sm text-gray-500">Country</div>
              <div class="font-medium">{{ minister.country }}</div>
            </div>
            <div v-if="minister.mandate_dates">
              <div class="text-sm text-gray-500">Mandate</div>
              <div class="font-medium">{{ formatMandateDates }}</div>
            </div>
          </div>

          <!-- Tags -->
          <div v-if="hasTags">
            <h3 class="text-lg font-semibold mb-3">Political Positions & Tags</h3>
            <div class="space-y-2">
              <div
                v-for="tag in minister.tags"
                :key="tag.tag_id"
                class="bg-blue-50 border border-blue-200 rounded-lg p-3"
              >
                <div class="flex items-start justify-between">
                  <div class="flex-1">
                    <div class="flex items-center gap-2">
                      <span class="font-semibold text-blue-900">
                        {{ tag.tags?.name || tag.name }}
                      </span>
                      <span v-if="tag.confidence_score" class="px-2 py-0.5 bg-blue-200 text-blue-800 rounded text-xs font-medium">
                        {{ (tag.confidence_score * 100).toFixed(0) }}% confidence
                      </span>
                    </div>
                    <p v-if="tag.tags?.description" class="text-sm text-gray-600 mt-1">
                      {{ tag.tags.description }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div class="mt-2 text-xs text-gray-500">
              Showing {{ minister.tags.length }} tag{{ minister.tags.length !== 1 ? 's' : '' }}
            </div>
          </div>

          <!-- Speeches -->
          <div v-if="hasSpeeches">
            <h3 class="text-lg font-semibold mb-3">Maiden Speech{{ minister.speeches.length > 1 ? 'es' : '' }}</h3>

            <div v-for="(speech, index) in minister.speeches" :key="speech.id" class="mb-6">
              <div class="bg-gray-50 rounded-lg p-4">
                <div class="flex items-center justify-between mb-3">
                  <div class="text-sm text-gray-500">
                    {{ formatSpeechDate(speech.speech_date) }}
                  </div>
                  <div v-if="speech.source_urls && speech.source_urls.length > 0">
                    <a
                      :href="speech.source_urls[0]"
                      target="_blank"
                      class="text-sm text-blue-600 hover:text-blue-700"
                    >
                      Source →
                    </a>
                  </div>
                </div>

                <!-- Summary -->
                <div v-if="speech.summary" class="mb-4">
                  <h4 class="font-medium text-gray-900 mb-2">Summary</h4>
                  <p class="text-gray-700 text-sm leading-relaxed">{{ speech.summary }}</p>
                </div>

                <!-- Full Speech -->
                <div v-if="speech.speech_text">
                  <button
                    @click="toggleSpeechExpanded(speech.id)"
                    class="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    {{ expandedSpeeches[speech.id] ? 'Hide' : 'Show' }} Full Speech
                  </button>

                  <div v-if="expandedSpeeches[speech.id]" class="mt-3 p-4 bg-white rounded border border-gray-200">
                    <p class="text-sm text-gray-700 whitespace-pre-wrap">{{ speech.speech_text }}</p>
                  </div>
                </div>

                <!-- Topics -->
                <div v-if="speech.topics && speech.topics.length > 0" class="mt-4">
                  <h4 class="font-medium text-gray-900 mb-2">Topics Discussed</h4>
                  <div class="space-y-2">
                    <div
                      v-for="topic in speech.topics"
                      :key="topic.topic_id"
                      class="flex items-center justify-between text-sm"
                    >
                      <span class="text-gray-700">{{ topic.topics?.name }}</span>
                      <span
                        :class="[
                          'px-2 py-1 rounded text-xs font-medium',
                          getPositionColor(topic.position)
                        ]"
                      >
                        {{ formatPosition(topic.position) }}
                      </span>
                    </div>
                  </div>
                </div>

                <!-- Promises -->
                <div v-if="speech.promises && speech.promises.length > 0" class="mt-4">
                  <h4 class="font-medium text-gray-900 mb-2">Promises Made</h4>
                  <ul class="space-y-2">
                    <li
                      v-for="promise in speech.promises"
                      :key="promise.id"
                      class="flex items-start gap-2 text-sm"
                    >
                      <span class="text-blue-600 mt-1">•</span>
                      <span class="text-gray-700">{{ promise.promise_text }}</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <!-- No Speeches -->
          <div v-else class="text-center py-8 text-gray-500">
            <p>No speeches available for this minister.</p>
          </div>
        </div>

        <!-- Footer -->
        <div class="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4">
          <button
            @click="$emit('close')"
            class="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'MinisterDetailModal',

  props: {
    minister: {
      type: Object,
      required: true,
    },
  },

  data() {
    return {
      expandedSpeeches: {},
    };
  },

  computed: {
    hasTags() {
      return this.minister.tags && this.minister.tags.length > 0;
    },

    hasSpeeches() {
      return this.minister.speeches && this.minister.speeches.length > 0;
    },

    formatMandateDates() {
      if (!this.minister.mandate_dates) return 'N/A';
      const dates = Array.isArray(this.minister.mandate_dates)
        ? this.minister.mandate_dates
        : [this.minister.mandate_dates];

      return dates.map(d => {
        const start = d.start || 'Unknown';
        const end = d.end || 'Present';
        return `${start} - ${end}`;
      }).join(', ');
    },
  },

  methods: {
    toggleSpeechExpanded(speechId) {
      this.expandedSpeeches = {
        ...this.expandedSpeeches,
        [speechId]: !this.expandedSpeeches[speechId],
      };
    },

    formatSpeechDate(date) {
      if (!date) return 'Date unknown';
      return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    },

    formatPosition(position) {
      const positionMap = {
        for: 'Supports',
        against: 'Opposes',
        neutral: 'Neutral',
        mentioned: 'Mentioned',
      };
      return positionMap[position] || position;
    },

    getPositionColor(position) {
      const colorMap = {
        for: 'bg-green-100 text-green-700',
        against: 'bg-red-100 text-red-700',
        neutral: 'bg-gray-100 text-gray-700',
        mentioned: 'bg-blue-100 text-blue-700',
      };
      return colorMap[position] || 'bg-gray-100 text-gray-700';
    },
  },

  mounted() {
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
  },

  beforeUnmount() {
    // Restore body scroll
    document.body.style.overflow = '';
  },
};
</script>
