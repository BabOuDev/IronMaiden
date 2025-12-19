# 🗄️ Database Setup Guide

## Quick Setup (5 minutes)

### Step 1: Open Supabase SQL Editor

Click this link to open your project's SQL Editor:
**https://app.supabase.com/project/gzlukorazmbkpflfkral/sql/new**

### Step 2: Copy the SQL Schema

The complete SQL schema is in: `/home/remy/Workspace/IronMaiden/backend/database-schema.sql`

Or copy from below:

```sql
-- Iron Maiden Database Schema
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS ministers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  country TEXT,
  title TEXT,
  mandate_dates JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS speeches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  minister_id UUID REFERENCES ministers(id) ON DELETE CASCADE,
  speech_text TEXT NOT NULL,
  speech_date DATE,
  source_urls JSONB,
  summary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speech_id UUID REFERENCES speeches(id) ON DELETE CASCADE,
  promise_text TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS minister_tags (
  minister_id UUID REFERENCES ministers(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  confidence_score FLOAT,
  PRIMARY KEY (minister_id, tag_id)
);

CREATE TABLE IF NOT EXISTS speech_topics (
  speech_id UUID REFERENCES speeches(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
  position TEXT,
  confidence_score FLOAT,
  PRIMARY KEY (speech_id, topic_id)
);

CREATE TABLE IF NOT EXISTS embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL,
  content_id UUID NOT NULL,
  embedding VECTOR(1536),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_embeddings_content ON embeddings(content_type, content_id);
CREATE INDEX IF NOT EXISTS idx_minister_tags ON minister_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_speech_topics ON speech_topics(topic_id);
CREATE INDEX IF NOT EXISTS idx_ministers_name ON ministers(name);
CREATE INDEX IF NOT EXISTS idx_speeches_minister ON speeches(minister_id);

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
```

### Step 3: Paste and Run

1. Paste the entire SQL into the SQL Editor
2. Click the **"Run"** button (or press Ctrl/Cmd + Enter)
3. Wait for "Success. No rows returned" message

### Step 4: Verify Setup

Run the verification script:

```bash
cd /home/remy/Workspace/IronMaiden/backend
node verify-database.js
```

You should see:
```
✅ ministers - OK
✅ speeches - OK
✅ topics - OK
✅ promises - OK
✅ tags - OK
✅ minister_tags - OK
✅ speech_topics - OK
✅ embeddings - OK

🎉 DATABASE SETUP COMPLETE!
```

## What Gets Created

### 8 Tables

1. **ministers** - Politicians and their basic info
2. **speeches** - Maiden speeches with full text
3. **topics** - Political topics discussed
4. **promises** - Commitments made in speeches
5. **tags** - Political position tags
6. **minister_tags** - Minister-to-tag relationships
7. **speech_topics** - Speech-to-topic relationships
8. **embeddings** - Vector embeddings for AI search

### 5 Indexes

- Fast lookups by name, tags, topics
- Efficient embedding searches

### 1 Function

- **match_embeddings()** - Semantic similarity search

## Troubleshooting

### Error: "extension vector does not exist"

**Solution:** The pgvector extension needs to be enabled. This should be done automatically by the SQL, but if it fails:

1. Go to Database > Extensions in Supabase dashboard
2. Search for "vector"
3. Enable it
4. Run the SQL again

### Error: "permission denied"

**Solution:** Make sure you're using the correct Supabase key:

1. Check your `.env` file
2. Verify `SUPABASE_KEY` is the "anon" or "service_role" key
3. Get it from: Settings > API in Supabase dashboard

### Tables Already Exist

If you see "already exists" errors, that's fine! The SQL uses `IF NOT EXISTS`, so it won't break anything.

## Alternative: Manual Table Creation

If the SQL Editor doesn't work, you can create tables through the Supabase UI:

1. Go to: Database > Tables
2. Click "Create a new table"
3. Create each table manually using the schema above

(Not recommended - SQL Editor is much faster!)

## After Setup

Once setup is complete, test the application:

```bash
# In one terminal - Backend
cd /home/remy/Workspace/IronMaiden/backend
npm run dev

# In another terminal - Frontend
cd /home/remy/Workspace/IronMaiden/frontend
npm run dev

# Visit http://localhost:5173
```

Try adding your first minister!

## Need Help?

- Supabase Docs: https://supabase.com/docs
- pgvector Docs: https://github.com/pgvector/pgvector
- Project README: /home/remy/Workspace/IronMaiden/README.md
