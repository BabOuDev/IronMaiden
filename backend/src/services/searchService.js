// Search Service
// Unified search operations for ministers

import * as db from './databaseService.js';
import * as embeddingService from './embeddingService.js';

/**
 * Search ministers by name (autocomplete style)
 */
export async function searchByName(searchTerm) {
  try {
    if (!searchTerm || searchTerm.trim().length === 0) {
      throw new Error('Search term is required');
    }

    const ministers = await db.searchMinistersByName(searchTerm);

    return {
      success: true,
      count: ministers.length,
      ministers,
      searchType: 'name',
      query: searchTerm,
    };
  } catch (error) {
    throw new Error(`Name search failed: ${error.message}`);
  }
}

/**
 * Search ministers by tags
 */
export async function searchByTags(tagIds, matchAll = false) {
  try {
    if (!Array.isArray(tagIds) || tagIds.length === 0) {
      throw new Error('At least one tag ID is required');
    }

    const ministers = await db.getMinistersByTags(tagIds, matchAll);

    return {
      success: true,
      count: ministers.length,
      ministers,
      searchType: 'tags',
      query: { tagIds, matchAll },
    };
  } catch (error) {
    throw new Error(`Tag search failed: ${error.message}`);
  }
}

/**
 * Semantic search using natural language query
 */
export async function semanticSearch(query, threshold = 0.65, limit = 20) {
  try {
    if (!query || query.trim().length === 0) {
      throw new Error('Search query is required');
    }

    if (query.trim().length < 3) {
      throw new Error('Search query must be at least 3 characters');
    }

    // Use embedding service to search
    const ministers = await embeddingService.searchMinisters(query, threshold, limit);

    return {
      success: true,
      count: ministers.length,
      ministers,
      searchType: 'semantic',
      query,
      threshold,
    };
  } catch (error) {
    throw new Error(`Semantic search failed: ${error.message}`);
  }
}

/**
 * Advanced search with multiple filters
 */
export async function advancedSearch(filters) {
  try {
    let results = [];

    // Start with all ministers or a subset based on filters
    if (filters.tags && filters.tags.length > 0) {
      results = await db.getMinistersByTags(filters.tags, filters.matchAllTags || false);
    } else {
      const { data } = await db.getAllMinisters({ limit: 1000 });
      results = data;
    }

    // Apply name filter
    if (filters.name) {
      results = results.filter(m =>
        m.name.toLowerCase().includes(filters.name.toLowerCase())
      );
    }

    // Apply country filter
    if (filters.country) {
      results = results.filter(m =>
        m.country?.toLowerCase() === filters.country.toLowerCase()
      );
    }

    // Apply semantic filter if query provided
    if (filters.semanticQuery) {
      const semanticResults = await embeddingService.searchMinisters(
        filters.semanticQuery,
        filters.threshold || 0.65,
        100
      );

      // Intersect with existing results
      const semanticIds = new Set(semanticResults.map(m => m.id));
      results = results.filter(m => semanticIds.has(m.id));
    }

    return {
      success: true,
      count: results.length,
      ministers: results,
      searchType: 'advanced',
      filters,
    };
  } catch (error) {
    throw new Error(`Advanced search failed: ${error.message}`);
  }
}

export default {
  searchByName,
  searchByTags,
  semanticSearch,
  advancedSearch,
};
