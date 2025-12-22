<template>
  <section class="bg-white py-12">
    <div class="container mx-auto px-4">
      <h2 class="text-3xl font-bold text-gray-900 mb-8">Data Visualization</h2>

      <!-- Chart Type Selection -->
      <div class="bg-gray-50 p-6 rounded-lg mb-6">
        <label class="block text-sm font-medium text-gray-700 mb-3">
          Select Chart Type
        </label>
        <div class="flex flex-wrap gap-3">
          <button
            v-for="type in chartTypes"
            :key="type.id"
            @click="selectedChartType = type.id"
            :class="[
              'px-6 py-3 rounded-lg font-medium transition-all',
              selectedChartType === type.id
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-white text-gray-700 border border-gray-300 hover:border-blue-400'
            ]"
          >
            {{ type.icon }} {{ type.label }}
          </button>
        </div>
      </div>

      <!-- Configuration based on chart type -->
      <div class="bg-gray-50 p-6 rounded-lg mb-6">
        <!-- Pie/Bar Chart Configuration -->
        <div v-if="selectedChartType === 'pie' || selectedChartType === 'bar'" class="space-y-4">
          <label class="block text-sm font-medium text-gray-700">
            Select Tags to Compare
          </label>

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

          <!-- Tags list with scroll -->
          <div class="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
            <label
              v-for="tag in filteredTags"
              :key="tag.id"
              :class="[
                'px-4 py-2 rounded-full cursor-pointer transition-all border-2',
                selectedDistributionTags.includes(tag.id)
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
              ]"
            >
              <input
                type="checkbox"
                :value="tag.id"
                v-model="selectedDistributionTags"
                class="hidden"
              />
              {{ tag.name }}
            </label>
          </div>

          <div v-if="filteredTags.length === 0" class="text-gray-500 text-center py-4">
            No tags match "{{ tagSearchQuery }}"
          </div>

          <p class="text-sm text-gray-600">
            Select tags to see the distribution of ministers across each tag
          </p>
        </div>

        <!-- Axis Chart Configuration -->
        <div v-else-if="selectedChartType === 'scatter'" class="space-y-6">
          <!-- X Axis -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              X Axis Configuration
            </label>
            <div class="space-y-3">
              <div class="flex gap-4">
                <label class="flex items-center gap-2">
                  <input type="radio" value="categorical" v-model="xAxisType" />
                  <span class="text-sm">Multiple Tags (Categorical)</span>
                </label>
                <label class="flex items-center gap-2">
                  <input type="radio" value="confidence" v-model="xAxisType" />
                  <span class="text-sm">Single Tag (Confidence %)</span>
                </label>
              </div>

              <!-- X Axis Tag Search -->
              <div class="relative">
                <input
                  v-model="xAxisSearchQuery"
                  type="text"
                  placeholder="Filter X axis tags..."
                  class="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <svg class="absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <div v-if="xAxisSearchQuery" class="absolute right-3 top-2.5 text-xs text-gray-500">
                  {{ filteredXAxisTags.length }} of {{ availableTags.length }}
                </div>
              </div>

              <!-- Categorical X -->
              <div v-if="xAxisType === 'categorical'" class="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                <label
                  v-for="tag in filteredXAxisTags"
                  :key="'x-' + tag.id"
                  :class="[
                    'px-3 py-1.5 rounded-full cursor-pointer text-sm border-2',
                    xAxisTags.includes(tag.id)
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-purple-400'
                  ]"
                >
                  <input type="checkbox" :value="tag.id" v-model="xAxisTags" class="hidden" />
                  {{ tag.name }}
                </label>
              </div>

              <!-- Confidence X -->
              <div v-else class="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                <label
                  v-for="tag in filteredXAxisTags"
                  :key="'x-conf-' + tag.id"
                  :class="[
                    'px-3 py-1.5 rounded-full cursor-pointer text-sm border-2',
                    xAxisTag === tag.id
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-purple-400'
                  ]"
                >
                  <input type="radio" :value="tag.id" v-model="xAxisTag" class="hidden" />
                  {{ tag.name }}
                </label>
              </div>
            </div>
          </div>

          <!-- Y Axis -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">
              Y Axis Configuration (Numerical Value)
            </label>
            <div class="space-y-3">
              <div class="flex gap-4">
                <label class="flex items-center gap-2">
                  <input type="radio" value="count" v-model="yAxisType" />
                  <span class="text-sm">Count of Ministers</span>
                </label>
                <label class="flex items-center gap-2">
                  <input type="radio" value="confidence" v-model="yAxisType" />
                  <span class="text-sm">Confidence % (Select Tag)</span>
                </label>
              </div>

              <!-- Confidence Y - Show tag selection only when confidence is selected -->
              <template v-if="yAxisType === 'confidence'">
                <!-- Y Axis Tag Search -->
                <div class="relative">
                  <input
                    v-model="yAxisSearchQuery"
                    type="text"
                    placeholder="Filter Y axis tags..."
                    class="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                  <svg class="absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <div v-if="yAxisSearchQuery" class="absolute right-3 top-2.5 text-xs text-gray-500">
                    {{ filteredYAxisTags.length }} of {{ availableTags.length }}
                  </div>
                </div>

                <!-- Confidence tag selection -->
                <div class="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                  <label
                    v-for="tag in filteredYAxisTags"
                    :key="'y-conf-' + tag.id"
                    :class="[
                      'px-3 py-1.5 rounded-full cursor-pointer text-sm border-2',
                      yAxisTag === tag.id
                        ? 'bg-green-600 text-white border-green-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-green-400'
                    ]"
                  >
                    <input type="radio" :value="tag.id" v-model="yAxisTag" class="hidden" />
                    {{ tag.name }}
                  </label>
                </div>
              </template>

              <!-- Count Y - Show explanation -->
              <div v-else class="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                Will show the count of ministers in each X axis category
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Generate Button -->
      <div class="text-center mb-6">
        <button
          @click="generateChart"
          :disabled="!canGenerate || loading"
          class="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-lg shadow-lg transition-all"
        >
          {{ loading ? 'Generating...' : 'Generate Chart' }}
        </button>
      </div>

      <!-- Error Message -->
      <div v-if="error" class="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
        <strong>Error:</strong> {{ error }}
      </div>

      <!-- Chart Display -->
      <div v-if="chartData" class="bg-white p-6 rounded-lg shadow-lg border border-gray-200">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-xl font-semibold text-gray-900">{{ chartTitle }}</h3>
          <button
            @click="clearChart"
            class="text-sm text-gray-600 hover:text-gray-900"
          >
            Clear Chart
          </button>
        </div>

        <div class="relative" style="height: 400px;">
          <!-- Pie Chart -->
          <Pie v-if="selectedChartType === 'pie'" :data="chartData" :options="chartOptions" />

          <!-- Bar Chart -->
          <Bar v-else-if="selectedChartType === 'bar'" :data="chartData" :options="chartOptions" />

          <!-- Scatter Chart -->
          <Scatter v-else-if="selectedChartType === 'scatter'" :data="chartData" :options="chartOptions" />
        </div>

        <!-- Chart Info -->
        <div v-if="chartInfo" class="mt-4 text-sm text-gray-600">
          {{ chartInfo }}
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { Pie, Bar, Scatter } from 'vue-chartjs';
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
  PointElement,
} from 'chart.js';
import { tagsApi, chartsApi } from '../services/api';

// Register Chart.js components
ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
  PointElement
);

export default {
  name: 'ChartBuilder',

  components: {
    Pie,
    Bar,
    Scatter,
  },

  data() {
    return {
      chartTypes: [
        { id: 'pie', label: 'Pie Chart', icon: '🥧' },
        { id: 'bar', label: 'Bar Chart', icon: '📊' },
        // { id: 'scatter', label: 'Axis Chart', icon: '📈' },
      ],
      selectedChartType: 'pie',
      availableTags: [],
      tagSearchQuery: '',
      xAxisSearchQuery: '',
      yAxisSearchQuery: '',
      loading: false,
      error: null,

      // Distribution chart (pie/bar)
      selectedDistributionTags: [],

      // Axis chart
      xAxisType: 'categorical',
      yAxisType: 'count',
      xAxisTags: [],
      xAxisTag: null,
      yAxisTag: null,

      // Chart data
      chartData: null,
      chartOptions: null,
      chartInfo: null,
    };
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

    filteredXAxisTags() {
      if (!this.xAxisSearchQuery.trim()) {
        return this.availableTags;
      }

      const query = this.xAxisSearchQuery.toLowerCase();
      return this.availableTags.filter(tag =>
        tag.name.toLowerCase().includes(query) ||
        (tag.description && tag.description.toLowerCase().includes(query))
      );
    },

    filteredYAxisTags() {
      if (!this.yAxisSearchQuery.trim()) {
        return this.availableTags;
      }

      const query = this.yAxisSearchQuery.toLowerCase();
      return this.availableTags.filter(tag =>
        tag.name.toLowerCase().includes(query) ||
        (tag.description && tag.description.toLowerCase().includes(query))
      );
    },

    canGenerate() {
      if (this.selectedChartType === 'pie' || this.selectedChartType === 'bar') {
        return this.selectedDistributionTags.length > 0;
      } else if (this.selectedChartType === 'scatter') {
        // X axis must have valid selection
        const xValid = this.xAxisType === 'categorical'
          ? this.xAxisTags.length > 0
          : this.xAxisTag !== null;

        // Y axis: count needs no selection, confidence needs a tag
        const yValid = this.yAxisType === 'count'
          ? true
          : this.yAxisTag !== null;

        return xValid && yValid;
      }
      return false;
    },

    chartTitle() {
      if (this.selectedChartType === 'pie') return 'Tag Distribution (Pie Chart)';
      if (this.selectedChartType === 'bar') return 'Tag Distribution (Bar Chart)';
      if (this.selectedChartType === 'scatter') return 'Axis Chart';
      return 'Chart';
    },
  },

  mounted() {
    this.loadTags();
  },

  methods: {
    async loadTags() {
      try {
        const response = await tagsApi.getAll();
        this.availableTags = response.data.tags || [];
      } catch (error) {
        this.error = 'Failed to load tags';
      }
    },

    async generateChart() {
      this.loading = true;
      this.error = null;
      this.chartData = null;

      try {
        if (this.selectedChartType === 'pie' || this.selectedChartType === 'bar') {
          await this.generateDistributionChart();
        } else if (this.selectedChartType === 'scatter') {
          await this.generateAxisChart();
        }
      } catch (error) {
        this.error = error.response?.data?.error || 'Failed to generate chart';
      } finally {
        this.loading = false;
      }
    },

    async generateDistributionChart() {
      const response = await chartsApi.getDistribution(this.selectedDistributionTags);
      const data = response.data.data;

      const labels = data.map(d => d.tagName);
      const counts = data.map(d => d.count);
      const colors = this.generateColors(data.length);

      this.chartData = {
        labels,
        datasets: [{
          label: 'Number of Ministers',
          data: counts,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#fff',
        }],
      };

      this.chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                return `${context.label}: ${context.parsed} ministers`;
              },
            },
          },
        },
      };

      const total = counts.reduce((a, b) => a + b, 0);
      this.chartInfo = `Total ministers: ${total} across ${data.length} tags`;
    },

    async generateAxisChart() {
      const xAxisConfig = {
        type: this.xAxisType,
        ...(this.xAxisType === 'categorical' ? { tagIds: this.xAxisTags } : { tagId: this.xAxisTag }),
      };

      const yAxisConfig = {
        type: this.yAxisType,
        ...(this.yAxisType === 'confidence' ? { tagId: this.yAxisTag } : {}),
      };

      const response = await chartsApi.getAxis(xAxisConfig, yAxisConfig);
      const chartData = response.data;

      // Backend returns chart-ready data
      this.chartData = chartData.data;
      this.chartOptions = chartData.options;
      this.chartInfo = chartData.info || null;
    },

    generateColors(count) {
      const colors = [
        'rgba(59, 130, 246, 0.7)',   // blue
        'rgba(16, 185, 129, 0.7)',   // green
        'rgba(245, 158, 11, 0.7)',   // amber
        'rgba(239, 68, 68, 0.7)',    // red
        'rgba(168, 85, 247, 0.7)',   // purple
        'rgba(236, 72, 153, 0.7)',   // pink
        'rgba(20, 184, 166, 0.7)',   // teal
        'rgba(251, 146, 60, 0.7)',   // orange
      ];
      return colors.slice(0, count);
    },

    clearChart() {
      this.chartData = null;
      this.chartInfo = null;
      this.error = null;
    },
  },
};
</script>
