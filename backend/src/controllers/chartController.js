// Chart Controller
// Handles HTTP requests for chart data

import * as chartService from '../services/chartService.js';

/**
 * Get tag distribution data for pie/bar charts
 * POST /api/charts/distribution
 * Body: { tagIds: string[] }
 */
export const getDistributionData = async (req, res, next) => {
  try {
    const { tagIds } = req.body;

    if (!tagIds || !Array.isArray(tagIds) || tagIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'tagIds array is required',
      });
    }

    const result = await chartService.getTagDistributionData(tagIds);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * Get axis chart data
 * POST /api/charts/axis
 * Body: {
 *   xAxis: { type: 'categorical' | 'confidence', tagIds?: string[], tagId?: string },
 *   yAxis: { type: 'categorical' | 'confidence', tagIds?: string[], tagId?: string }
 * }
 */
export const getAxisData = async (req, res, next) => {
  try {
    const { xAxis, yAxis } = req.body;

    if (!xAxis || !yAxis) {
      return res.status(400).json({
        success: false,
        error: 'Both xAxis and yAxis configurations are required',
      });
    }

    // Validate axis configurations
    if (!['categorical', 'confidence'].includes(xAxis.type)) {
      return res.status(400).json({
        success: false,
        error: 'xAxis.type must be either "categorical" or "confidence"',
      });
    }

    if (!['categorical', 'confidence'].includes(yAxis.type)) {
      return res.status(400).json({
        success: false,
        error: 'yAxis.type must be either "categorical" or "confidence"',
      });
    }

    const result = await chartService.getAxisChartData(xAxis, yAxis);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export default {
  getDistributionData,
  getAxisData,
};
