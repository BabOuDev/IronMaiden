# Environment Variables Reference

This document lists all environment variables needed for the Iron Maiden backend.

## Production Deployment (Railway)

Copy these to your Railway dashboard under **Variables**:

```bash
# Server Configuration
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://your-app.netlify.app

# Supabase Database
SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OpenAI API
OPENAI_API_KEY=sk-proj-...

# Web Search API (Optional - choose one)
BRAVE_SEARCH_API_KEY=BSA...          # Option 1: Brave Search
# SERPER_API_KEY=...                 # Option 2: Serper
```

## Local Development

Create a `.env` file in the `backend/` directory:

```bash
# Server Configuration
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Supabase Database
SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OpenAI API
OPENAI_API_KEY=sk-proj-...

# Web Search API (Optional - choose one)
BRAVE_SEARCH_API_KEY=BSA...
# SERPER_API_KEY=...
```

## Variable Descriptions

| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | Yes | Environment mode: `development` or `production` |
| `PORT` | No | Server port (default: 3000) |
| `FRONTEND_URL` | Yes | Your frontend URL for CORS configuration |
| `SUPABASE_URL` | Yes | Supabase project URL |
| `SUPABASE_KEY` | Yes | Supabase anon/public API key |
| `OPENAI_API_KEY` | Yes | OpenAI API key for AI features |
| `BRAVE_SEARCH_API_KEY` | No | Brave Search API key (alternative to Serper) |
| `SERPER_API_KEY` | No | Serper API key (alternative to Brave) |

## Getting API Keys

### Supabase
1. Go to [supabase.com](https://supabase.com)
2. Create a project or select existing one
3. Go to **Settings** → **API**
4. Copy **Project URL** and **anon public** key

### OpenAI
1. Go to [platform.openai.com](https://platform.openai.com)
2. Navigate to **API Keys**
3. Create a new secret key
4. Copy and save it (you won't see it again)

### Brave Search (Optional)
1. Go to [brave.com/search/api](https://brave.com/search/api)
2. Sign up for API access
3. Get your API key from the dashboard

### Serper (Optional)
1. Go to [serper.dev](https://serper.dev)
2. Sign up for an account
3. Get your API key from the dashboard

## Security Notes

- **Never commit `.env` files** to version control
- **Rotate keys regularly**, especially if exposed
- **Use different keys** for development and production
- **Set minimal permissions** for API keys when possible
- Railway variables are **encrypted** and secure

## Validation

To verify your environment variables are set correctly:

```bash
# Local development
cd backend
npm run dev

# Should see:
# 🚀 Iron Maiden API server running on port 3000
# 📍 Health check: http://localhost:3000/health

# Production (Railway)
# Visit: https://your-backend.up.railway.app/health
# Should return: {"status":"ok","timestamp":"..."}
```
