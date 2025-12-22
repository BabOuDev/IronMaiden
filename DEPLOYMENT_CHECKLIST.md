# Deployment Checklist

Quick reference for deploying Iron Maiden to production.

## Pre-Deployment

- [ ] All code committed and pushed to GitHub
- [ ] Environment variables documented and ready
- [ ] Supabase database set up and accessible
- [ ] OpenAI API key obtained and tested
- [ ] Netlify frontend already deployed

## Railway Backend Deployment

### 1. Initial Setup
- [ ] Railway account created
- [ ] New project created from GitHub repo
- [ ] Root directory set to `backend`
- [ ] Service name updated (optional)

### 2. Environment Variables
Set in Railway Variables tab:

- [ ] `NODE_ENV=production`
- [ ] `PORT=3000`
- [ ] `FRONTEND_URL=https://your-app.netlify.app`
- [ ] `SUPABASE_URL=...`
- [ ] `SUPABASE_KEY=...`
- [ ] `OPENAI_API_KEY=...`
- [ ] `BRAVE_SEARCH_API_KEY=...` (optional)

### 3. Deploy & Verify
- [ ] Deployment completed successfully
- [ ] Domain generated (e.g., `https://xyz.up.railway.app`)
- [ ] Health check works: `https://your-backend.up.railway.app/health`
- [ ] No errors in Railway logs

## Netlify Frontend Configuration

### 1. Update Environment Variable
In Netlify dashboard:

- [ ] Go to **Site settings** → **Environment variables**
- [ ] Update `VITE_API_URL` to Railway URL: `https://your-backend.up.railway.app/api`
- [ ] Save changes

### 2. Redeploy
- [ ] Trigger new deployment (or let it auto-deploy)
- [ ] Deployment successful
- [ ] Site accessible

## Final Cross-Service Configuration

### 1. Update Railway Backend
- [ ] Set `FRONTEND_URL` to exact Netlify URL (no trailing slash)
- [ ] Railway auto-redeploys with new variable

### 2. Test Integration
- [ ] Open your Netlify site
- [ ] Open browser DevTools (F12) → Network tab
- [ ] Try searching for a minister by name
- [ ] API requests show 200 OK status
- [ ] No CORS errors in console
- [ ] Results display correctly

## Post-Deployment Testing

### Backend Health
- [ ] Health endpoint: `GET /health` returns OK
- [ ] API endpoints responding correctly
- [ ] Worker process running (check logs)
- [ ] Database queries working

### Frontend Functionality
- [ ] Search by name works
- [ ] Search by tags works
- [ ] Natural language search works
- [ ] Minister details load correctly
- [ ] No console errors

### Integration Tests
- [ ] Create a new minister (if applicable)
- [ ] Search returns correct results
- [ ] Tag assignment works
- [ ] Job processing works (check Railway logs)

## Monitoring Setup

- [ ] Railway alerts configured (optional)
- [ ] Supabase monitoring enabled
- [ ] OpenAI usage tracking enabled

## URLs to Save

```
Frontend (Netlify):    https://your-app.netlify.app
Backend (Railway):     https://your-backend.up.railway.app
Backend API:           https://your-backend.up.railway.app/api
Health Check:          https://your-backend.up.railway.app/health

Supabase Dashboard:    https://supabase.com/dashboard
Railway Dashboard:     https://railway.app/dashboard
Netlify Dashboard:     https://app.netlify.com
```

## Rollback Plan

If something goes wrong:

### Railway
- Click **Deployments** in Railway dashboard
- Select previous working deployment
- Click **Redeploy**

### Netlify
- Go to **Deploys** in Netlify dashboard
- Find last working deploy
- Click **Publish deploy**

## Need Help?

See detailed guides:
- `RAILWAY_DEPLOYMENT.md` - Full Railway setup guide
- `backend/ENVIRONMENT_VARIABLES.md` - Environment variables reference

---

**Last Updated**: Check this list after each deployment and update as needed.
