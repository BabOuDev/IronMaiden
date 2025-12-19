-- Iron Maiden Database Schema
-- Complete schema for Supabase PostgreSQL
-- Run this in Supabase SQL Editor: https://app.supabase.com

-- =====================================================
-- STEP 1: Enable pgvector extension
-- =====================================================

CREATE EXTENSION IF NOT EXISTS vector;

-- =====================================================
-- STEP 2: Create tables
-- =====================================================

-- Ministers/Politicians table
CREATE TABLE IF NOT EXISTS ministers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  country TEXT,
  title TEXT,
  mandate_dates JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Maiden Speeches table
CREATE TABLE IF NOT EXISTS speeches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  minister_id UUID REFERENCES ministers(id) ON DELETE CASCADE,
  speech_text TEXT NOT NULL,
  speech_date DATE,
  source_urls JSONB,
  summary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Topics table
CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Promises table
CREATE TABLE IF NOT EXISTS promises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speech_id UUID REFERENCES speeches(id) ON DELETE CASCADE,
  promise_text TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tags table (political positions)
CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Minister-Tag relationships (many-to-many)
CREATE TABLE IF NOT EXISTS minister_tags (
  minister_id UUID REFERENCES ministers(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  confidence_score FLOAT,
  PRIMARY KEY (minister_id, tag_id)
);

-- Speech-Topic relationships with positions
CREATE TABLE IF NOT EXISTS speech_topics (
  speech_id UUID REFERENCES speeches(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
  position TEXT,
  confidence_score FLOAT,
  PRIMARY KEY (speech_id, topic_id)
);

-- Embeddings for semantic search (1536 dimensions for OpenAI)
CREATE TABLE IF NOT EXISTS embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL,
  content_id UUID NOT NULL,
  embedding VECTOR(1536),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Research Jobs table (for async task queue)
CREATE TABLE IF NOT EXISTS research_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT,
  type TEXT NOT NULL DEFAULT 'MINISTER_RESEARCH',
  status TEXT NOT NULL DEFAULT 'queued',
  data JSONB NOT NULL,
  progress INTEGER DEFAULT 0,
  progress_message TEXT,
  total_steps INTEGER DEFAULT 7,
  bullmq_job_id TEXT,
  batch_id UUID,
  batch_index INTEGER,
  result JSONB,
  error_message TEXT,
  error_details JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  started_at TIMESTAMP,
  completed_at TIMESTAMP
);

-- =====================================================
-- STEP 3: Create indexes for better performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_embeddings_content ON embeddings(content_type, content_id);
CREATE INDEX IF NOT EXISTS idx_minister_tags ON minister_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_speech_topics ON speech_topics(topic_id);
CREATE INDEX IF NOT EXISTS idx_ministers_name ON ministers(name);
CREATE INDEX IF NOT EXISTS idx_speeches_minister ON speeches(minister_id);
CREATE INDEX IF NOT EXISTS idx_research_jobs_status ON research_jobs(status);
CREATE INDEX IF NOT EXISTS idx_research_jobs_session ON research_jobs(session_id);
CREATE INDEX IF NOT EXISTS idx_research_jobs_batch ON research_jobs(batch_id);

-- =====================================================
-- STEP 4: Create vector similarity search function
-- =====================================================

CREATE OR REPLACE FUNCTION match_embeddings(
  query_embedding VECTOR(1536),
  match_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  content_type TEXT,
  content_id UUID,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    embeddings.id,
    embeddings.content_type,
    embeddings.content_id,
    1 - (embeddings.embedding <=> query_embedding) AS similarity
  FROM embeddings
  WHERE 1 - (embeddings.embedding <=> query_embedding) > match_threshold
  ORDER BY embeddings.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- =====================================================
-- DONE! Your database is ready.
-- =====================================================

-- Run the verification script to confirm:
-- node verify-database.js
