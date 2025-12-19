# 🎯 Start Here - Iron Maiden Quick Start

## ✅ What's Already Done

Your `.env` files have been created with your credentials:
- ✅ OpenAI API Key configured
- ✅ Supabase URL and Key configured
- ✅ Backend running on port **8080**
- ✅ Frontend configured to connect to port **8080**

## 🔴 CRITICAL: One Step Remaining

**You must create the database tables in Supabase before the app can work.**

### How to Create Database Tables (5 minutes)

1. **Open Supabase SQL Editor**
   - Go to: https://app.supabase.com/project/gzlukorazmbkpflfkral
   - Click "SQL Editor" in the left sidebar

2. **Copy the SQL Schema**
   - Open `SETUP_COMPLETE.md` in this project
   - Copy the entire SQL schema (starts with `CREATE EXTENSION IF NOT EXISTS vector;`)

3. **Run the SQL**
   - Paste into Supabase SQL Editor
   - Click **"Run"** button
   - You should see: "Success. No rows returned"

4. **Verify**
   - Go to "Table Editor" in Supabase
   - You should see 8 new tables: ministers, speeches, topics, promises, tags, minister_tags, speech_topics, embeddings

5. **Test Connection**
   ```bash
   cd /home/remy/Workspace/IronMaiden/backend
   node test-db.js
   ```

   You should see: "✅ Database connection successful!"

## 🚀 Running the Application

### Option 1: Quick Start (Recommended)

```bash
# Terminal 1 - Backend (if not already running)
cd /home/remy/Workspace/IronMaiden/backend
npm run dev

# Terminal 2 - Frontend
cd /home/remy/Workspace/IronMaiden/frontend
npm run dev
```

### Option 2: Background Backend

```bash
# Start backend in background
cd /home/remy/Workspace/IronMaiden/backend
node src/server.js > /tmp/iron-maiden-server.log 2>&1 &

# Start frontend
cd /home/remy/Workspace/IronMaiden/frontend
npm run dev
```

## 🌐 Access the Application

After running the commands above:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8080
- **Health Check**: http://localhost:8080/health

## 📋 Quick Test

Once both servers are running:

1. Open http://localhost:5173 in your browser
2. You should see "Iron Maiden: Forging Political Accountability"
3. Test the API:
   ```bash
   curl http://localhost:8080/health
   # Should return: {"status":"ok","timestamp":"..."}
   ```

## 🔧 Troubleshooting

### Backend not responding?
```bash
# Check if it's running
curl http://localhost:8080/health

# View logs
tail -f /tmp/iron-maiden-server.log

# Restart
pkill -f "node src/server.js"
cd /home/remy/Workspace/IronMaiden/backend && npm run dev
```

### Frontend not loading?
```bash
cd /home/remy/Workspace/IronMaiden/frontend
npm run dev
```

### Database connection issues?
```bash
cd /home/remy/Workspace/IronMaiden/backend
node test-db.js
```

## 📚 Documentation Files

- **START_HERE.md** (this file) - Quick start guide
- **SETUP_COMPLETE.md** - Detailed setup information and database schema
- **PROJECT_STATUS.md** - Overall project progress and next steps
- **README.md** - Full project documentation

## ✨ What's Next?

Once the database is set up and both servers are running, you're ready to implement features!

**Suggested Implementation Order:**
1. **Database Service Layer** - Connect backend to Supabase tables
2. **Frontend UI Components** - Build the interface (Hero, Search, Forms)
3. **Minister Research Pipeline** - AI-powered speech analysis
4. **Search Functionality** - Tag, name, and semantic search
5. **Batch Processing** - Queue system for multiple ministers

## 🎯 Current Status

```
Phase 1: Project Setup        ✅ COMPLETE
Phase 2: Database Schema       🔴 NEEDS SETUP (5 minutes)
Phase 3: Core Backend          ⏳ READY TO IMPLEMENT
Phase 4: Frontend UI           ⏳ READY TO IMPLEMENT
Phase 5: AI Features           ⏳ READY TO IMPLEMENT
```

---

**First time setup?** → Create database tables in Supabase (see above)
**Already set up?** → Just run the application (see "Running the Application")

Need help? Check the detailed guides in SETUP_COMPLETE.md and README.md
