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
 * Two axes, each can be either multiple tags (categorical) or single tag (confidence score)
 */
export async function getAxisChartData(xAxisConfig, yAxisConfig) {
  try {
    // Validate axis configurations
    if (!xAxisConfig || !yAxisConfig) {
      throw new Error('Both X and Y axis configurations are required');
    }

    // Get all ministers
    const { data: allMinisters } = await db.getAllMinisters({ limit: 1000 });

    // Get ministers with their tag associations
    const dataPoints = [];

    for (const minister of allMinisters) {
      // Get minister's tags with confidence scores
      const ministerTags = minister.tags || [];
      const tagsMap = new Map(
        ministerTags.map(mt => [
          mt.tag_id,
          {
            name: mt.tags?.name || 'Unknown',
            confidence: mt.confidence_score || 0,
          },
        ])
      );

      let xValue = null;
      let xLabel = null;
      let yValue = null;
      let yLabel = null;

      // Process X axis
      if (xAxisConfig.type === 'categorical' && xAxisConfig.tagIds?.length > 0) {
        // Find which tag category this minister belongs to
        for (const tagId of xAxisConfig.tagIds) {
          if (tagsMap.has(tagId)) {
            xValue = tagId;
            xLabel = tagsMap.get(tagId).name;
            break;
          }
        }
      } else if (xAxisConfig.type === 'confidence' && xAxisConfig.tagId) {
        // Use confidence score as X value
        if (tagsMap.has(xAxisConfig.tagId)) {
          xValue = tagsMap.get(xAxisConfig.tagId).confidence * 100;
          xLabel = tagsMap.get(xAxisConfig.tagId).name;
        }
      }

      // Process Y axis
      if (yAxisConfig.type === 'categorical' && yAxisConfig.tagIds?.length > 0) {
        // Find which tag category this minister belongs to
        for (const tagId of yAxisConfig.tagIds) {
          if (tagsMap.has(tagId)) {
            yValue = tagId;
            yLabel = tagsMap.get(tagId).name;
            break;
          }
        }
      } else if (yAxisConfig.type === 'confidence' && yAxisConfig.tagId) {
        // Use confidence score as Y value
        if (tagsMap.has(yAxisConfig.tagId)) {
          yValue = tagsMap.get(yAxisConfig.tagId).confidence * 100;
          yLabel = tagsMap.get(yAxisConfig.tagId).name;
        }
      }

      // Only include if we have both values
      if (xValue !== null && yValue !== null) {
        dataPoints.push({
          ministerId: minister.id,
          ministerName: minister.name,
          x: xValue,
          y: yValue,
          xLabel,
          yLabel,
        });
      }
    }

    return {
      success: true,
      chartType: 'axis',
      xAxisConfig,
      yAxisConfig,
      data: dataPoints,
      totalPoints: dataPoints.length,
    };
  } catch (error) {
    throw new Error(`Failed to get axis chart data: ${error.message}`);
  }
}

export default {
  getTagDistributionData,
  getAxisChartData,
};
