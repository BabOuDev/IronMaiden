// Database Service Layer
// Handles all direct database operations with Supabase

import { supabase } from '../config/database.js';

// ==================== MINISTERS ====================

export async function createMinister(ministerData) {
  const { data, error } = await supabase
    .from('ministers')
    .insert([{
      name: ministerData.name,
      country: ministerData.country || null,
      title: ministerData.title || null,
      mandate_dates: ministerData.mandate_dates || null,
    }])
    .select()
    .single();

  if (error) throw new Error(`Failed to create minister: ${error.message}`);
  return data;
}

export async function getAllMinisters(options = {}) {
  const { limit = 100, offset = 0, orderBy = 'created_at', ascending = false } = options;

  let query = supabase
    .from('ministers')
    .select(`
      *,
      speeches:speeches(count),
      tags:minister_tags(
        tag_id,
        confidence_score,
        tags(id, name, description)
      )
    `)
    .order(orderBy, { ascending })
    .range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) throw new Error(`Failed to fetch ministers: ${error.message}`);
  return { data, count, limit, offset };
}

export async function getMinisterById(id) {
  const { data, error } = await supabase
    .from('ministers')
    .select(`
      *,
      speeches:speeches(*),
      tags:minister_tags(
        tag_id,
        confidence_score,
        tags(id, name, description)
      )
    `)
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('Minister not found');
    }
    throw new Error(`Failed to fetch minister: ${error.message}`);
  }
  return data;
}

export async function updateMinister(id, updates) {
  const { data, error } = await supabase
    .from('ministers')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update minister: ${error.message}`);
  return data;
}

export async function deleteMinister(id) {
  const { error } = await supabase
    .from('ministers')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`Failed to delete minister: ${error.message}`);
  return { success: true };
}

export async function searchMinistersByName(searchTerm) {
  const { data, error } = await supabase
    .from('ministers')
    .select('*')
    .ilike('name', `%${searchTerm}%`)
    .order('name')
    .limit(20);

  if (error) throw new Error(`Failed to search ministers: ${error.message}`);
  return data;
}

// ==================== SPEECHES ====================

export async function createSpeech(speechData) {
  const { data, error } = await supabase
    .from('speeches')
    .insert([{
      minister_id: speechData.minister_id,
      speech_text: speechData.speech_text,
      speech_date: speechData.speech_date || null,
      source_urls: speechData.source_urls || null,
      summary: speechData.summary || null,
    }])
    .select()
    .single();

  if (error) throw new Error(`Failed to create speech: ${error.message}`);
  return data;
}

export async function getSpeechesByMinisterId(ministerId) {
  const { data, error } = await supabase
    .from('speeches')
    .select(`
      *,
      promises:promises(*),
      topics:speech_topics(
        topic_id,
        position,
        confidence_score,
        topics(id, name)
      )
    `)
    .eq('minister_id', ministerId)
    .order('speech_date', { ascending: false });

  if (error) throw new Error(`Failed to fetch speeches: ${error.message}`);
  return data;
}

export async function updateSpeech(id, updates) {
  const { data, error } = await supabase
    .from('speeches')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update speech: ${error.message}`);
  return data;
}

// ==================== TAGS ====================

export async function createTag(tagData) {
  const { data, error } = await supabase
    .from('tags')
    .insert([{
      name: tagData.name,
      description: tagData.description || null,
    }])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Tag with this name already exists');
    }
    throw new Error(`Failed to create tag: ${error.message}`);
  }
  return data;
}

export async function getAllTags() {
  const { data, error } = await supabase
    .from('tags')
    .select(`
      *,
      minister_count:minister_tags(count)
    `)
    .order('name');

  if (error) throw new Error(`Failed to fetch tags: ${error.message}`);
  return data;
}

export async function getTagById(id) {
  const { data, error } = await supabase
    .from('tags')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw new Error(`Failed to fetch tag: ${error.message}`);
  return data;
}

export async function assignTagToMinister(ministerId, tagId, confidenceScore = 1.0) {
  const { data, error } = await supabase
    .from('minister_tags')
    .insert([{
      minister_id: ministerId,
      tag_id: tagId,
      confidence_score: confidenceScore,
    }])
    .select();

  if (error) {
    if (error.code === '23505') {
      // Already exists, update confidence score
      return updateMinisterTagConfidence(ministerId, tagId, confidenceScore);
    }
    throw new Error(`Failed to assign tag: ${error.message}`);
  }
  return data;
}

export async function updateMinisterTagConfidence(ministerId, tagId, confidenceScore) {
  const { data, error } = await supabase
    .from('minister_tags')
    .update({ confidence_score: confidenceScore })
    .eq('minister_id', ministerId)
    .eq('tag_id', tagId)
    .select();

  if (error) throw new Error(`Failed to update tag confidence: ${error.message}`);
  return data;
}

export async function removeTagFromMinister(ministerId, tagId) {
  const { error } = await supabase
    .from('minister_tags')
    .delete()
    .eq('minister_id', ministerId)
    .eq('tag_id', tagId);

  if (error) throw new Error(`Failed to remove tag: ${error.message}`);
  return { success: true };
}

export async function getMinistersByTags(tagIds, matchAll = false) {
  // If matchAll is true, minister must have ALL tags
  // If false, minister can have ANY of the tags

  if (matchAll) {
    // Get ministers that have all the specified tags
    const { data, error } = await supabase.rpc('get_ministers_with_all_tags', {
      tag_ids: tagIds,
    });

    if (error) {
      // Fallback if function doesn't exist
      return await getMinistersByTagsFallback(tagIds, true);
    }
    return data;
  } else {
    // Get ministers that have any of the specified tags
    const { data, error } = await supabase
      .from('ministers')
      .select(`
        *,
        tags:minister_tags!inner(
          tag_id,
          confidence_score,
          tags(id, name, description)
        )
      `)
      .in('tags.tag_id', tagIds);

    if (error) throw new Error(`Failed to fetch ministers by tags: ${error.message}`);
    return data;
  }
}

async function getMinistersByTagsFallback(tagIds, matchAll) {
  // Fallback implementation if stored procedure doesn't exist
  const { data: allMinisters, error } = await supabase
    .from('ministers')
    .select(`
      *,
      tags:minister_tags(
        tag_id,
        confidence_score,
        tags(id, name, description)
      )
    `);

  if (error) throw new Error(`Failed to fetch ministers: ${error.message}`);

  if (matchAll) {
    // Filter ministers that have all tags
    return allMinisters.filter(minister => {
      const ministerTagIds = minister.tags.map(t => t.tag_id);
      return tagIds.every(tagId => ministerTagIds.includes(tagId));
    });
  } else {
    // Filter ministers that have any tag
    return allMinisters.filter(minister => {
      const ministerTagIds = minister.tags.map(t => t.tag_id);
      return tagIds.some(tagId => ministerTagIds.includes(tagId));
    });
  }
}

// ==================== TOPICS ====================

export async function createTopic(name) {
  const { data, error } = await supabase
    .from('topics')
    .insert([{ name }])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      // Topic already exists, fetch and return it
      const { data: existingTopic } = await supabase
        .from('topics')
        .select('*')
        .eq('name', name)
        .single();
      return existingTopic;
    }
    throw new Error(`Failed to create topic: ${error.message}`);
  }
  return data;
}

export async function linkSpeechToTopic(speechId, topicId, position, confidenceScore) {
  const { data, error } = await supabase
    .from('speech_topics')
    .insert([{
      speech_id: speechId,
      topic_id: topicId,
      position: position,
      confidence_score: confidenceScore,
    }])
    .select();

  if (error) throw new Error(`Failed to link speech to topic: ${error.message}`);
  return data;
}

// ==================== PROMISES ====================

export async function createPromise(promiseData) {
  const { data, error } = await supabase
    .from('promises')
    .insert([{
      speech_id: promiseData.speech_id,
      promise_text: promiseData.promise_text,
      status: promiseData.status || 'pending',
    }])
    .select()
    .single();

  if (error) throw new Error(`Failed to create promise: ${error.message}`);
  return data;
}

export async function getPromisesBySpeechId(speechId) {
  const { data, error } = await supabase
    .from('promises')
    .select('*')
    .eq('speech_id', speechId)
    .order('created_at');

  if (error) throw new Error(`Failed to fetch promises: ${error.message}`);
  return data;
}

// ==================== EMBEDDINGS ====================

export async function createEmbedding(embeddingData) {
  const { data, error } = await supabase
    .from('embeddings')
    .insert([{
      content_type: embeddingData.content_type,
      content_id: embeddingData.content_id,
      embedding: embeddingData.embedding,
    }])
    .select()
    .single();

  if (error) throw new Error(`Failed to create embedding: ${error.message}`);
  return data;
}

export async function searchSimilarEmbeddings(queryEmbedding, threshold = 0.7, limit = 20) {
  // Use the match_embeddings function created in the schema
  const { data, error } = await supabase.rpc('match_embeddings', {
    query_embedding: queryEmbedding,
    match_threshold: threshold,
    match_count: limit,
  });

  if (error) throw new Error(`Failed to search embeddings: ${error.message}`);
  return data;
}

export async function getEmbeddingByContent(contentType, contentId) {
  const { data, error } = await supabase
    .from('embeddings')
    .select('*')
    .eq('content_type', contentType)
    .eq('content_id', contentId)
    .single();

  if (error && error.code !== 'PGRST116') {
    throw new Error(`Failed to fetch embedding: ${error.message}`);
  }
  return data;
}

// ==================== RESEARCH JOBS ====================

export async function createResearchJob(jobData) {
  const { data, error } = await supabase
    .from('research_jobs')
    .insert([{
      session_id: jobData.session_id || null,
      type: jobData.type || 'MINISTER_RESEARCH',
      status: 'queued',
      data: jobData.data,
      batch_id: jobData.batch_id || null,
      batch_index: jobData.batch_index || null,
      progress: 0,
      total_steps: 7,
    }])
    .select()
    .single();

  if (error) throw new Error(`Failed to create research job: ${error.message}`);
  return data;
}

export async function updateResearchJob(id, updates) {
  const allowedFields = [
    'status',
    'progress',
    'progress_message',
    'result',
    'error_message',
    'error_details',
    'started_at',
    'completed_at',
  ];

  const filteredUpdates = {};
  for (const key of allowedFields) {
    if (updates[key] !== undefined) {
      filteredUpdates[key] = updates[key];
    }
  }

  const { data, error } = await supabase
    .from('research_jobs')
    .update(filteredUpdates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`Failed to update research job: ${error.message}`);
  return data;
}

export async function getResearchJobById(id) {
  const { data, error } = await supabase
    .from('research_jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('Research job not found');
    }
    throw new Error(`Failed to fetch research job: ${error.message}`);
  }
  return data;
}

export async function getActiveResearchJobs(sessionId, limit = 50) {
  let query = supabase
    .from('research_jobs')
    .select('*')
    .in('status', ['queued', 'active'])
    .order('created_at', { ascending: false })
    .limit(limit);

  if (sessionId) {
    query = query.eq('session_id', sessionId);
  }

  const { data, error } = await query;

  if (error) throw new Error(`Failed to fetch active jobs: ${error.message}`);
  return data;
}

export async function getRecentResearchJobs(sessionId, limit = 100) {
  let query = supabase
    .from('research_jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (sessionId) {
    query = query.eq('session_id', sessionId);
  }

  const { data, error } = await query;

  if (error) throw new Error(`Failed to fetch recent jobs: ${error.message}`);
  return data;
}

export async function getJobsByBatchId(batchId) {
  const { data, error } = await supabase
    .from('research_jobs')
    .select('*')
    .eq('batch_id', batchId)
    .order('batch_index', { ascending: true });

  if (error) throw new Error(`Failed to fetch batch jobs: ${error.message}`);
  return data;
}

export async function getQueuedJobs(limit = 10) {
  const { data, error } = await supabase
    .from('research_jobs')
    .select('*')
    .eq('status', 'queued')
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch queued jobs: ${error.message}`);
  return data;
}

export async function claimJob(jobId) {
  const { data, error } = await supabase
    .from('research_jobs')
    .update({
      status: 'active',
      started_at: new Date().toISOString(),
    })
    .eq('id', jobId)
    .eq('status', 'queued')
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(`Failed to claim job: ${error.message}`);
  }
  return data;
}

export async function cancelJob(jobId) {
  const { data, error } = await supabase
    .from('research_jobs')
    .update({
      status: 'cancelled',
      completed_at: new Date().toISOString(),
    })
    .eq('id', jobId)
    .in('status', ['queued', 'active'])
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('Job not found or already completed');
    }
    throw new Error(`Failed to cancel job: ${error.message}`);
  }
  return data;
}

// ==================== UTILITY FUNCTIONS ====================

export async function getStats() {
  const [ministers, speeches, tags, promises] = await Promise.all([
    supabase.from('ministers').select('*', { count: 'exact', head: true }),
    supabase.from('speeches').select('*', { count: 'exact', head: true }),
    supabase.from('tags').select('*', { count: 'exact', head: true }),
    supabase.from('promises').select('*', { count: 'exact', head: true }),
  ]);

  return {
    ministers: ministers.count || 0,
    speeches: speeches.count || 0,
    tags: tags.count || 0,
    promises: promises.count || 0,
  };
}
