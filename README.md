# Iron Maiden: Forging Political Accountability

A web application for tracking and analyzing ministers' maiden speeches to extract their political positions, promises, and topics for accountability purposes.

## Features

- **Research & Analysis**: Automatically research ministers' maiden speeches using AI
- **Smart Tagging**: Auto-generate and manually create tags for political positions
- **Advanced Search**: Search by tags, names, or semantic queries
- **Batch Processing**: Add and process multiple ministers simultaneously
- **Promise Tracking**: Extract and track promises made in maiden speeches

## Tech Stack

### Frontend
- Vue 3 (Options API)
- Vite
- TailwindCSS
- Axios

### Backend
- Node.js + Express
- Supabase (PostgreSQL + pgvector)
- OpenAI API (GPT-4o-mini & embeddings)
- BullMQ + Redis (job queue)
- Cheerio (web scraping)

## Project Structure

```
iron-maiden/
├── frontend/                 # Vue 3 frontend application
│   ├── src/
│   │   ├── components/      # Vue components
│   │   ├── views/           # Page views
│   │   ├── services/        # API service layer
│   │   ├── composables/     # Vue composables
│   │   └── App.vue
│   └── package.json
│
├── backend/                 # Node.js backend API
│   ├── src/
│   │   ├── routes/         # API route definitions
│   │   ├── controllers/    # Request handlers
│   │   ├── services/       # Business logic
│   │   ├── jobs/           # Background job processors
│   │   ├── utils/          # Utility functions
│   │   ├── config/         # Configuration files
│   │   └── server.js       # Express server
│   └── package.json
│
└── README.md
```

## Prerequisites

Before you begin, ensure you have the following installed:
- Node.js (v18 or higher)
- npm or yarn
- Redis (for job queue)
- A Supabase account (free tier works)
- OpenAI API key

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### 2. Set Up Supabase Database

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the schema creation script (see Database Schema section below)
3. Enable the pgvector extension:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
4. Get your Supabase URL and anon key from Project Settings > API

### 3. Configure Environment Variables

**Backend (.env)**

```bash
cd backend
cp .env.example .env
```

Edit `.env` and fill in your credentials:

```env
PORT=3000
NODE_ENV=development

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

OPENAI_API_KEY=sk-your-openai-api-key

REDIS_URL=redis://localhost:6379

BRAVE_SEARCH_API_KEY=your-brave-search-api-key
```

**Frontend (.env)**

```bash
cd ../frontend
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

### 4. Start Redis

```bash
# macOS (with Homebrew)
brew services start redis

# Linux
sudo systemctl start redis

# Or use Docker
docker run -d -p 6379:6379 redis:latest
```

### 5. Run the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- API Health Check: http://localhost:3000/health

## Database Schema

Run this SQL in your Supabase SQL Editor:

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Ministers/Politicians
CREATE TABLE ministers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  country TEXT,
  title TEXT,
  mandate_dates JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Maiden Speeches
CREATE TABLE speeches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  minister_id UUID REFERENCES ministers(id) ON DELETE CASCADE,
  speech_text TEXT NOT NULL,
  speech_date DATE,
  source_urls JSONB,
  summary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Topics
CREATE TABLE topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Promises
CREATE TABLE promises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  speech_id UUID REFERENCES speeches(id) ON DELETE CASCADE,
  promise_text TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Tags
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Minister-Tag relationships
CREATE TABLE minister_tags (
  minister_id UUID REFERENCES ministers(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  confidence_score FLOAT,
  PRIMARY KEY (minister_id, tag_id)
);

-- Speech-Topic relationships
CREATE TABLE speech_topics (
  speech_id UUID REFERENCES speeches(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
  position TEXT,
  confidence_score FLOAT,
  PRIMARY KEY (speech_id, topic_id)
);

-- Embeddings for semantic search
CREATE TABLE embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL,
  content_id UUID NOT NULL,
  embedding VECTOR(1536),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_embeddings_content ON embeddings(content_type, content_id);
CREATE INDEX idx_minister_tags ON minister_tags(tag_id);
CREATE INDEX idx_speech_topics ON speech_topics(topic_id);
```

## API Endpoints

### Ministers
- `GET /api/ministers` - List all ministers
- `GET /api/ministers/:id` - Get minister details
- `POST /api/ministers` - Create minister manually
- `POST /api/ministers/research` - Start research job
- `DELETE /api/ministers/:id` - Delete minister

### Tags
- `GET /api/tags` - List all tags
- `POST /api/tags` - Create new tag
- `POST /api/tags/:id/assign` - Assign tag to all ministers

### Search
- `POST /api/search/tags` - Search by tags
- `POST /api/search/names` - Search by name
- `POST /api/search/semantic` - Semantic search

### Jobs
- `GET /api/jobs/:jobId` - Get job status

## Development Workflow

### Phase 1: Project Setup ✅
- [x] Initialize Vue 3 + Vite with TailwindCSS
- [x] Set up backend with Express
- [x] Configure database schema
- [x] Set up environment variables

### Phase 2: Core Backend (Next Steps)
- [ ] Implement database service layer
- [ ] Set up OpenAI integration
- [ ] Build research pipeline
- [ ] Configure BullMQ job queue

### Phase 3: Frontend Components
- [ ] Build Hero section
- [ ] Create Search components
- [ ] Add Person form
- [ ] Add Tag form
- [ ] Results display

### Phase 4: Research & Analysis
- [ ] Web scraping implementation
- [ ] Speech analysis with GPT
- [ ] Embedding generation
- [ ] Auto-tagging system

### Phase 5: Search & Discovery
- [ ] Tag-based search
- [ ] Name autocomplete
- [ ] Semantic search with vectors

### Phase 6: Polish & Deploy
- [ ] Error handling
- [ ] Loading states
- [ ] Testing
- [ ] Deployment

## Contributing

This project is in active development. See the Development Workflow section for current progress.

## License

ISC
