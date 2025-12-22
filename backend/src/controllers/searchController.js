// Search Controller
// Handles HTTP requests for search operations

import * as searchService from '../services/searchService.js';

export const searchByTags = async (req, res, next) => {
  try {
    const { tags, matchAll } = req.body;

    if (!tags || !Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Tags array is required',
      });
    }

    const result = await searchService.searchByTags(tags, matchAll);

    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const searchByName = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Name is required',
      });
    }

    const result = await searchService.searchByName(name);

    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const semanticSearch = async (req, res, next) => {
  try {
    const { query, threshold, limit } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required',
      });
    }

    const result = await searchService.semanticSearch(
      query,
      threshold || 0.65,
      limit || 20
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const naturalLanguageToTags = async (req, res, next) => {
  try {
    const { query } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required',
      });
    }

    const result = await searchService.naturalLanguageToTags(query);

    res.json(result);
  } catch (error) {
    next(error);
  }
};
