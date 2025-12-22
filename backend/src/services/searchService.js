// Search Service
// Unified search operations for ministers

import * as db from './databaseService.js';
import * as embeddingService from './embeddingService.js';
import openai from '../config/openai.js';

const GPT_MODEL = 'gpt-4o-mini';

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
 * Convert natural language query to tag-based search
 * Uses LLM to select the most relevant tags based on the query
 */
export async function naturalLanguageToTags(query, matchAll = false) {
  try {
    if (!query || query.trim().length === 0) {
      throw new Error('Search query is required');
    }

    if (!openai) {
      throw new Error('OpenAI client not configured');
    }

    // Get all available tags
    const tags = await db.getAllTags();

    if (tags.length === 0) {
      throw new Error('No tags available in the system');
    }

    // Prepare tags for LLM
    const tagsContext = tags.map(tag => ({
      id: tag.id,
      name: tag.name,
      description: tag.description || 'No description'
    }));

    const prompt = `You are a political search assistant. A user wants to search for ministers using this natural language query:

"${query}"

Here are all available political tags in our system:
${JSON.stringify(tagsContext, null, 2)}

Based on the user's query, select the most relevant tag IDs that would help find the ministers they're looking for. Consider the tag names and descriptions carefully.

Also determine if the user wants to match ALL tags (AND logic) or ANY tags (OR logic):
- Use AND if the query suggests multiple requirements must be met simultaneously (e.g., "climate activists who support healthcare")
- Use OR if the query is more exploratory or lists alternatives (e.g., "ministers interested in climate or environment")

Respond in JSON format:
{
  "selectedTagIds": [array of relevant tag IDs],
  "matchAll": true/false,
  "reasoning": "Brief explanation of your tag selection and logic choice"
}

Select between 1-5 of the most relevant tags. If no tags are relevant, return an empty array.`;

    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a helpful search assistant that converts natural language queries into tag-based searches for political figures.'
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const result = JSON.parse(response.choices[0].message.content);

    if (!result.selectedTagIds || result.selectedTagIds.length === 0) {
      return {
        success: false,
        message: 'No relevant tags found for your query',
        query,
        reasoning: result.reasoning,
        selectedTags: [],
        ministers: [],
        count: 0,
      };
    }

    // Perform tag search with selected tags
    const ministers = await db.getMinistersByTags(result.selectedTagIds, result.matchAll);

    // Get full tag information for the selected tags
    const selectedTags = tags.filter(tag => result.selectedTagIds.includes(tag.id));

    return {
      success: true,
      count: ministers.length,
      ministers,
      searchType: 'natural-language-to-tags',
      query,
      selectedTags,
      matchAll: result.matchAll,
      reasoning: result.reasoning,
    };
  } catch (error) {
    throw new Error(`Natural language to tags search failed: ${error.message}`);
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
  naturalLanguageToTags,
  advancedSearch,
};
