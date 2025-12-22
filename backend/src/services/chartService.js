// Chart Service
// Business logic for generating chart data

import * as db from './databaseService.js';

/**
 * Get data for pie/bar chart
 * Returns count of ministers per tag
 */
export async function getTagDistributionData(tagIds) {
  try {
    if (!Array.isArray(tagIds) || tagIds.length === 0) {
      throw new Error('At least one tag ID is required');
    }

    // Get all tags
    const allTags = await db.getAllTags();
    const tagsMap = new Map(allTags.map(tag => [tag.id, tag]));

    // Get ministers for each tag
    const chartData = [];

    for (const tagId of tagIds) {
      const tag = tagsMap.get(tagId);
      if (!tag) continue;

      // Get ministers with this tag
      const ministers = await db.getMinistersByTags([tagId], false);

      chartData.push({
        tagId: tag.id,
        tagName: tag.name,
        count: ministers.length,
      });
    }

    return {
      success: true,
      chartType: 'distribution',
      data: chartData,
    };
  } catch (error) {
    throw new Error(`Failed to get tag distribution data: ${error.message}`);
  }
}

/**
 * Get data for axis/scatter chart
 * X axis: categorical (multiple tags) or confidence (single tag)
 * Y axis: count (number of ministers) or confidence (single tag percentage)
 */
export async function getAxisChartData(xAxisConfig, yAxisConfig) {
  try {
    // Validate axis configurations
    if (!xAxisConfig || !yAxisConfig) {
      throw new Error('Both X and Y axis configurations are required');
    }

    if (!yAxisConfig.type) {
      throw new Error('Y axis type is required');
    }

    // Get all ministers
    const { data: allMinisters } = await db.getAllMinisters({ limit: 1000 });

    // Get all tags for labeling
    const allTags = await db.getAllTags();
    const tagsMap = new Map(allTags.map(tag => [tag.id, tag]));

    // Branch based on Y axis type
    if (yAxisConfig.type === 'count') {
      return await generateCountChart(allMinisters, xAxisConfig, tagsMap);
    } else if (yAxisConfig.type === 'confidence') {
      return await generateConfidenceChart(allMinisters, xAxisConfig, yAxisConfig, tagsMap);
    } else {
      throw new Error(`Unsupported Y axis type: ${yAxisConfig.type}`);
    }
  } catch (error) {
    throw new Error(`Failed to get axis chart data: ${error.message}`);
  }
}

/**
 * Generate chart with Y axis = count of ministers
 * Returns bar chart data with counts per X category
 */
async function generateCountChart(allMinisters, xAxisConfig, tagsMap) {
  const categoryCounts = new Map();

  // Process X axis categories
  if (xAxisConfig.type === 'categorical' && xAxisConfig.tagIds?.length > 0) {
    // Initialize counts for each category
    for (const tagId of xAxisConfig.tagIds) {
      const tag = tagsMap.get(tagId);
      if (tag) {
        categoryCounts.set(tagId, { name: tag.name, count: 0 });
      }
    }

    // Count ministers in each category
    for (const minister of allMinisters) {
      const ministerTags = minister.tags || [];
      const ministerTagIds = new Set(ministerTags.map(mt => mt.tag_id));

      // Find which category this minister belongs to (first match)
      for (const tagId of xAxisConfig.tagIds) {
        if (ministerTagIds.has(tagId)) {
          const category = categoryCounts.get(tagId);
          if (category) {
            category.count++;
          }
          break; // Only count in first matching category
        }
      }
    }

    // Convert to chart data
    const labels = [];
    const counts = [];
    const colors = generateColors(categoryCounts.size);

    for (const [tagId, category] of categoryCounts) {
      labels.push(category.name);
      counts.push(category.count);
    }

    const chartData = {
      labels,
      datasets: [{
        label: 'Number of Ministers',
        data: counts,
        backgroundColor: colors,
        borderColor: colors.map(c => c.replace('0.7', '1')),
        borderWidth: 2,
      }],
    };

    const chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              return `${context.label}: ${context.parsed.y} ministers`;
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Categories',
          },
        },
        y: {
          title: {
            display: true,
            text: 'Count of Ministers',
          },
          beginAtZero: true,
          ticks: {
            stepSize: 1,
          },
        },
      },
    };

    const total = counts.reduce((a, b) => a + b, 0);

    return {
      success: true,
      data: chartData,
      options: chartOptions,
      info: `${total} ministers across ${categoryCounts.size} categories`,
    };
  } else if (xAxisConfig.type === 'confidence' && xAxisConfig.tagId) {
    // X axis is confidence score - need to create bins
    const binSize = 10; // 10% bins
    const bins = new Map();

    // Initialize bins: 0-9, 10-19, ..., 90-100
    for (let i = 0; i < 100; i += binSize) {
      const label = `${i}-${i + binSize - 1}%`;
      bins.set(label, 0);
    }

    // Count ministers in each bin
    for (const minister of allMinisters) {
      const ministerTags = minister.tags || [];
      const tagData = ministerTags.find(mt => mt.tag_id === xAxisConfig.tagId);

      if (tagData && tagData.confidence_score !== null) {
        const confidence = tagData.confidence_score * 100;
        const binIndex = Math.min(Math.floor(confidence / binSize) * binSize, 90);
        const binLabel = `${binIndex}-${binIndex + binSize - 1}%`;
        bins.set(binLabel, bins.get(binLabel) + 1);
      }
    }

    const labels = Array.from(bins.keys());
    const counts = Array.from(bins.values());
    const tag = tagsMap.get(xAxisConfig.tagId);

    const chartData = {
      labels,
      datasets: [{
        label: 'Number of Ministers',
        data: counts,
        backgroundColor: 'rgba(59, 130, 246, 0.7)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 2,
      }],
    };

    const chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              return `${context.label}: ${context.parsed.y} ministers`;
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: `${tag?.name || 'Tag'} Confidence Range`,
          },
        },
        y: {
          title: {
            display: true,
            text: 'Count of Ministers',
          },
          beginAtZero: true,
          ticks: {
            stepSize: 1,
          },
        },
      },
    };

    const total = counts.reduce((a, b) => a + b, 0);

    return {
      success: true,
      data: chartData,
      options: chartOptions,
      info: `${total} ministers with ${tag?.name || 'tag'}`,
    };
  }

  throw new Error('Invalid X axis configuration for count chart');
}

/**
 * Generate chart with Y axis = confidence percentage
 * Returns scatter/bar chart data with confidence scores
 */
async function generateConfidenceChart(allMinisters, xAxisConfig, yAxisConfig, tagsMap) {
  if (!yAxisConfig.tagId) {
    throw new Error('Y axis confidence chart requires a tagId');
  }

  const yTag = tagsMap.get(yAxisConfig.tagId);
  const dataPoints = [];

  if (xAxisConfig.type === 'categorical' && xAxisConfig.tagIds?.length > 0) {
    // X axis is categorical, Y axis is confidence
    // Create data points for each minister with both X category and Y confidence

    // Create category name mapping
    const categories = xAxisConfig.tagIds.map(id => tagsMap.get(id)?.name || 'Unknown');
    const categoryIndexMap = new Map(xAxisConfig.tagIds.map((id, idx) => [id, idx]));

    for (const minister of allMinisters) {
      const ministerTags = minister.tags || [];
      const ministerTagsMap = new Map(
        ministerTags.map(mt => [
          mt.tag_id,
          {
            name: mt.tags?.name || 'Unknown',
            confidence: mt.confidence_score || 0,
          },
        ])
      );

      // Find X category
      let xValue = null;
      let xLabel = null;
      for (const tagId of xAxisConfig.tagIds) {
        if (ministerTagsMap.has(tagId)) {
          xValue = categories[categoryIndexMap.get(tagId)]; // Use category name instead of ID
          xLabel = ministerTagsMap.get(tagId).name;
          break;
        }
      }

      // Get Y confidence
      let yValue = null;
      if (ministerTagsMap.has(yAxisConfig.tagId)) {
        yValue = ministerTagsMap.get(yAxisConfig.tagId).confidence * 100;
      }

      // Only include if we have both values
      if (xValue !== null && yValue !== null) {
        dataPoints.push({
          x: xValue,
          y: yValue,
          ministerName: minister.name,
          xLabel,
          yLabel: `${yValue.toFixed(1)}%`,
        });
      }
    }

    const chartData = {
      datasets: [{
        label: 'Ministers',
        data: dataPoints,
        backgroundColor: 'rgba(59, 130, 246, 0.6)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      }],
    };

    const chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const point = context.raw;
              return [
                `Minister: ${point.ministerName}`,
                `Category: ${point.xLabel}`,
                `${yTag?.name || 'Confidence'}: ${point.yLabel}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          type: 'category',
          labels: categories,
          title: {
            display: true,
            text: 'Categories',
          },
        },
        y: {
          title: {
            display: true,
            text: `${yTag?.name || 'Tag'} Confidence (%)`,
          },
          beginAtZero: true,
          max: 100,
        },
      },
    };

    return {
      success: true,
      data: chartData,
      options: chartOptions,
      info: `${dataPoints.length} ministers plotted`,
    };
  } else if (xAxisConfig.type === 'confidence' && xAxisConfig.tagId) {
    // Both axes are confidence scores - scatter plot
    const xTag = tagsMap.get(xAxisConfig.tagId);

    for (const minister of allMinisters) {
      const ministerTags = minister.tags || [];
      const ministerTagsMap = new Map(
        ministerTags.map(mt => [mt.tag_id, mt.confidence_score || 0])
      );

      // Get X and Y confidence
      const xConfidence = ministerTagsMap.get(xAxisConfig.tagId);
      const yConfidence = ministerTagsMap.get(yAxisConfig.tagId);

      if (xConfidence !== undefined && yConfidence !== undefined) {
        dataPoints.push({
          x: xConfidence * 100,
          y: yConfidence * 100,
          ministerName: minister.name,
          xLabel: `${(xConfidence * 100).toFixed(1)}%`,
          yLabel: `${(yConfidence * 100).toFixed(1)}%`,
        });
      }
    }

    const chartData = {
      datasets: [{
        label: 'Ministers',
        data: dataPoints,
        backgroundColor: 'rgba(59, 130, 246, 0.6)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8,
      }],
    };

    const chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const point = context.raw;
              return [
                `Minister: ${point.ministerName}`,
                `${xTag?.name || 'X'}: ${point.xLabel}`,
                `${yTag?.name || 'Y'}: ${point.yLabel}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: `${xTag?.name || 'Tag'} Confidence (%)`,
          },
          beginAtZero: true,
          max: 100,
        },
        y: {
          title: {
            display: true,
            text: `${yTag?.name || 'Tag'} Confidence (%)`,
          },
          beginAtZero: true,
          max: 100,
        },
      },
    };

    return {
      success: true,
      data: chartData,
      options: chartOptions,
      info: `${dataPoints.length} ministers plotted`,
    };
  }

  throw new Error('Invalid X axis configuration for confidence chart');
}

/**
 * Generate colors for chart
 */
function generateColors(count) {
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

  // Repeat colors if needed
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push(colors[i % colors.length]);
  }
  return result;
}

export default {
  getTagDistributionData,
  getAxisChartData,
};
