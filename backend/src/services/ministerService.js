// Minister Service
// Business logic layer for minister operations

import * as db from './databaseService.js';
import * as researchService from './researchService.js';

/**
 * Get all ministers with optional filtering and pagination
 */
export async function getAllMinisters(options = {}) {
  try {
    const result = await db.getAllMinisters(options);
    return result;
  } catch (error) {
    throw new Error(`Failed to get ministers: ${error.message}`);
  }
}

/**
 * Get a single minister by ID with full details
 */
export async function getMinisterById(id) {
  try {
    const minister = await db.getMinisterById(id);
    return minister;
  } catch (error) {
    throw new Error(`Failed to get minister: ${error.message}`);
  }
}

/**
 * Create a minister manually (without research)
 */
export async function createMinister(ministerData) {
  try {
    // Validate required fields
    if (!ministerData.name || ministerData.name.trim().length === 0) {
      throw new Error('Minister name is required');
    }

    // Check if minister already exists
    const existing = await db.searchMinistersByName(ministerData.name);
    if (existing && existing.length > 0) {
      const exactMatch = existing.find(
        m => m.name.toLowerCase() === ministerData.name.trim().toLowerCase()
      );
      if (exactMatch) {
        throw new Error(`Minister "${ministerData.name}" already exists`);
      }
    }

    const minister = await db.createMinister(ministerData);
    return minister;
  } catch (error) {
    throw new Error(`Failed to create minister: ${error.message}`);
  }
}

/**
 * Update a minister's information
 */
export async function updateMinister(id, updates) {
  try {
    // Remove fields that shouldn't be updated directly
    delete updates.id;
    delete updates.created_at;

    const minister = await db.updateMinister(id, updates);
    return minister;
  } catch (error) {
    throw new Error(`Failed to update minister: ${error.message}`);
  }
}

/**
 * Delete a minister and all associated data
 */
export async function deleteMinister(id) {
  try {
    // Verify minister exists first
    await db.getMinisterById(id);

    await db.deleteMinister(id);
    return { success: true, message: 'Minister deleted successfully' };
  } catch (error) {
    throw new Error(`Failed to delete minister: ${error.message}`);
  }
}

/**
 * Search ministers by name
 */
export async function searchByName(searchTerm) {
  try {
    if (!searchTerm || searchTerm.trim().length === 0) {
      throw new Error('Search term is required');
    }

    const ministers = await db.searchMinistersByName(searchTerm);
    return ministers;
  } catch (error) {
    throw new Error(`Failed to search ministers: ${error.message}`);
  }
}

/**
 * Search ministers by tags
 */
export async function searchByTags(tagIds, matchAll = false) {
  try {
    if (!Array.isArray(tagIds) || tagIds.length === 0) {
      throw new Error('Tag IDs array is required');
    }

    const ministers = await db.getMinistersByTags(tagIds, matchAll);
    return ministers;
  } catch (error) {
    throw new Error(`Failed to search by tags: ${error.message}`);
  }
}

/**
 * Research and add a new minister
 */
export async function researchAndAddMinister(ministerName, speechText = null, speechUrl = null) {
  try {
    // Validate name
    const validatedName = researchService.validateMinisterName(ministerName);

    // Check if already exists
    const existing = await db.searchMinistersByName(validatedName);
    if (existing && existing.length > 0) {
      const exactMatch = existing.find(
        m => m.name.toLowerCase() === validatedName.toLowerCase()
      );
      if (exactMatch) {
        throw new Error(`Minister "${validatedName}" already exists with ID: ${exactMatch.id}`);
      }
    }

    // Perform research
    const result = await researchService.researchMinister(validatedName, speechText, speechUrl);
    return result;
  } catch (error) {
    throw new Error(`Failed to research minister: ${error.message}`);
  }
}

/**
 * Get minister statistics
 */
export async function getStats() {
  try {
    const stats = await db.getStats();
    return stats;
  } catch (error) {
    throw new Error(`Failed to get stats: ${error.message}`);
  }
}

export default {
  getAllMinisters,
  getMinisterById,
  createMinister,
  updateMinister,
  deleteMinister,
  searchByName,
  searchByTags,
  researchAndAddMinister,
  getStats,
};
