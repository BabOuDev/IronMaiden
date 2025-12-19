// Embedding Service
// Handles generation and storage of vector embeddings for semantic search

import openai from '../config/openai.js';
import * as db from './databaseService.js';

const EMBEDDING_MODEL = 'text-embedding-3-small';
const EMBEDDING_DIMENSIONS = 1536;

/**
 * Generate embedding for a single text
 */
export async function generateEmbedding(text) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  if (!text || text.trim().length === 0) {
    throw new Error('Text cannot be empty');
  }

  try {
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text.substring(0, 8000), // Limit to ~8k characters to stay within token limits
      encoding_format: 'float',
    });

    return response.data[0].embedding;
  } catch (error) {
    throw new Error(`Failed to generate embedding: ${error.message}`);
  }
}

/**
 * Generate embeddings for multiple texts in batch
 */
export async function generateEmbeddings(texts) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  if (!Array.isArray(texts) || texts.length === 0) {
    throw new Error('Texts must be a non-empty array');
  }

  try {
    // Process texts (limit length and filter empty)
    const processedTexts = texts
      .filter(text => text && text.trim().length > 0)
      .map(text => text.substring(0, 8000));

    if (processedTexts.length === 0) {
      throw new Error('No valid texts to embed');
    }

    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: processedTexts,
      encoding_format: 'float',
    });

    return response.data.map(item => item.embedding);
  } catch (error) {
    throw new Error(`Failed to generate embeddings: ${error.message}`);
  }
}

/**
 * Store embedding in database
 */
export async function storeEmbedding(contentType, contentId, text) {
  try {
    // Check if embedding already exists
    const existing = await db.getEmbeddingByContent(contentType, contentId);
    if (existing) {
      console.log(`Embedding already exists for ${contentType}:${contentId}`);
      return existing;
    }

    // Generate embedding
    const embedding = await generateEmbedding(text);

    // Store in database
    const stored = await db.createEmbedding({
      content_type: contentType,
      content_id: contentId,
      embedding: JSON.stringify(embedding), // Store as JSON string for pgvector
    });

    return stored;
  } catch (error) {
    throw new Error(`Failed to store embedding: ${error.message}`);
  }
}

/**
 * Store multiple embeddings at once
 */
export async function storeMultipleEmbeddings(items) {
  // items: [{ contentType, contentId, text }, ...]
  const results = [];
  const errors = [];

  for (const item of items) {
    try {
      const result = await storeEmbedding(item.contentType, item.contentId, item.text);
      results.push(result);
    } catch (error) {
      errors.push({ item, error: error.message });
    }
  }

  return { results, errors };
}

/**
 * Search for similar content using embeddings
 */
export async function searchSimilar(queryText, threshold = 0.7, limit = 20) {
  if (!queryText || queryText.trim().length === 0) {
    throw new Error('Query text cannot be empty');
  }

  try {
    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(queryText);

    // Search in database
    const results = await db.searchSimilarEmbeddings(
      JSON.stringify(queryEmbedding),
      threshold,
      limit
    );

    return results;
  } catch (error) {
    throw new Error(`Failed to search similar embeddings: ${error.message}`);
  }
}

/**
 * Generate embeddings for a minister's speech and promises
 */
export async function generateMinisterEmbeddings(ministerId) {
  try {
    // Get minister's speeches
    const speeches = await db.getSpeechesByMinisterId(ministerId);

    if (!speeches || speeches.length === 0) {
      throw new Error('No speeches found for minister');
    }

    const embeddingsCreated = [];

    for (const speech of speeches) {
      // Embed full speech
      if (speech.speech_text) {
        const speechEmbed = await storeEmbedding('speech', speech.id, speech.speech_text);
        embeddingsCreated.push(speechEmbed);
      }

      // Embed summary if exists
      if (speech.summary) {
        const summaryEmbed = await storeEmbedding('summary', speech.id, speech.summary);
        embeddingsCreated.push(summaryEmbed);
      }

      // Embed promises
      if (speech.promises && speech.promises.length > 0) {
        for (const promise of speech.promises) {
          const promiseEmbed = await storeEmbedding('promise', promise.id, promise.promise_text);
          embeddingsCreated.push(promiseEmbed);
        }
      }
    }

    return {
      success: true,
      count: embeddingsCreated.length,
      embeddings: embeddingsCreated,
    };
  } catch (error) {
    throw new Error(`Failed to generate minister embeddings: ${error.message}`);
  }
}

/**
 * Search ministers by semantic query
 */
export async function searchMinisters(query, threshold = 0.7, limit = 20) {
  try {
    // Get similar embeddings
    const similarEmbeddings = await searchSimilar(query, threshold, limit);

    if (!similarEmbeddings || similarEmbeddings.length === 0) {
      return [];
    }

    // Group by content type and get associated ministers
    const speechIds = [];
    const promiseIds = [];

    for (const emb of similarEmbeddings) {
      if (emb.content_type === 'speech' || emb.content_type === 'summary') {
        speechIds.push(emb.content_id);
      } else if (emb.content_type === 'promise') {
        promiseIds.push(emb.content_id);
      }
    }

    // Get ministers from speeches
    const ministerMap = new Map();

    if (speechIds.length > 0) {
      const { data: speeches } = await db.supabase
        .from('speeches')
        .select('minister_id, ministers(*)')
        .in('id', speechIds);

      speeches?.forEach(speech => {
        if (speech.ministers) {
          ministerMap.set(speech.minister_id, speech.ministers);
        }
      });
    }

    // Get ministers from promises (through speeches)
    if (promiseIds.length > 0) {
      const { data: promises } = await db.supabase
        .from('promises')
        .select('speech_id, speeches(minister_id, ministers(*))')
        .in('id', promiseIds);

      promises?.forEach(promise => {
        if (promise.speeches?.ministers) {
          ministerMap.set(promise.speeches.minister_id, promise.speeches.ministers);
        }
      });
    }

    // Return unique ministers with relevance scores
    const ministers = Array.from(ministerMap.values()).map((minister, index) => ({
      ...minister,
      relevance_score: similarEmbeddings[index]?.similarity || 0,
    }));

    return ministers;
  } catch (error) {
    throw new Error(`Failed to search ministers: ${error.message}`);
  }
}

/**
 * Get embedding info/stats
 */
export async function getEmbeddingStats() {
  try {
    const { data, error } = await db.supabase
      .from('embeddings')
      .select('content_type')
      .select('content_type', { count: 'exact' });

    if (error) throw error;

    const stats = {
      total: data?.length || 0,
      by_type: {},
    };

    data?.forEach(item => {
      stats.by_type[item.content_type] = (stats.by_type[item.content_type] || 0) + 1;
    });

    return stats;
  } catch (error) {
    throw new Error(`Failed to get embedding stats: ${error.message}`);
  }
}

export default {
  generateEmbedding,
  generateEmbeddings,
  storeEmbedding,
  storeMultipleEmbeddings,
  searchSimilar,
  generateMinisterEmbeddings,
  searchMinisters,
  getEmbeddingStats,
};
