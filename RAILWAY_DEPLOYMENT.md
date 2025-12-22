# Railway Backend Deployment Guide

This guide will help you deploy the Iron Maiden backend to Railway.

## Prerequisites

- Railway account (sign up at [railway.app](https://railway.app))
- GitHub repository (push your code if not already done)
- Environment variables ready (see below)

## Step 1: Create a New Railway Project

1. Go to [railway.app](https://railway.app) and log in
2. Click **"New Project"**
3. Select **"Deploy from GitHub repo"**
4. Choose your `IronMaiden` repository
5. Railway will detect it's a Node.js project automatically

## Step 2: Configure Root Directory

Since your backend is in a subdirectory:

1. In Railway dashboard, go to your service **Settings**
2. Find **"Root Directory"** setting
3. Set it to: `backend`
4. Click **"Save"**

## Step 3: Set Environment Variables

In Railway dashboard, go to **Variables** tab and add:

### Required Variables:

```bash
# Server
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://your-app.netlify.app

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key
```

### Optional (Web Search - choose one):

```bash
# Option 1: Brave Search
BRAVE_SEARCH_API_KEY=your-brave-search-api-key

# Option 2: Serper API
SERPER_API_KEY=your-serper-api-key
```

## Step 4: Deploy

1. Railway will automatically deploy when you push to your main branch
2. You can also manually trigger deployment from the Railway dashboard
3. Wait for the build to complete (usually 2-3 minutes)

## Step 5: Get Your Backend URL

1. In Railway dashboard, go to your service **Settings**
2. Under **"Networking"**, click **"Generate Domain"**
3. Railway will provide a URL like: `https://your-backend.up.railway.app`
4. Copy this URL - you'll need it for Netlify frontend configuration

## Step 6: Update Netlify Frontend

In your Netlify dashboard:

1. Go to **Site settings** → **Environment variables**
2. Update or add: `VITE_API_URL=https://your-backend.up.railway.app/api`
3. Trigger a new deploy of your frontend

## Step 7: Update Backend CORS

1. In Railway dashboard, go to **Variables**
2. Update `FRONTEND_URL` to your Netlify URL: `https://your-app.netlify.app`
3. Railway will automatically redeploy

## Monitoring and Logs

- **View Logs**: Click on your service in Railway dashboard → **Deployments** → Select deployment → **View Logs**
- **Health Check**: Visit `https://your-backend.up.railway.app/health` to verify it's running
- **Metrics**: Railway provides CPU, Memory, and Network metrics in the dashboard

## Troubleshooting

### Build Fails

- Check that `backend/package.json` has correct `start` script: `"start": "node src/server.js"`
- Verify all dependencies are in `dependencies`, not `devDependencies`

### App Crashes After Deploy

- Check logs in Railway dashboard
- Verify all environment variables are set correctly
- Ensure Supabase credentials are valid

### CORS Errors

- Verify `FRONTEND_URL` in Railway matches your Netlify domain exactly (no trailing slash)
- Make sure your Netlify site is deployed and accessible

### Database Connection Issues

- Verify `SUPABASE_URL` and `SUPABASE_KEY` are correct
- Check if your Supabase project is active and accessible

## Automatic Deployments

Railway automatically deploys when you push to your repository's main branch:

```bash
git add .
git commit -m "Update backend"
git push origin main
```

Railway will detect the changes and deploy automatically.

## Cost Considerations

Railway offers:
- **Hobby Plan**: $5/month with $5 credit included
- **Usage-based pricing** after free credit
- The backend should cost approximately $2-5/month for moderate usage

Monitor your usage in the Railway dashboard under **"Usage"**.

## Custom Domain (Optional)

To use a custom domain:

1. In Railway dashboard → **Settings** → **Networking**
2. Click **"Custom Domain"**
3. Enter your domain (e.g., `api.yourdomain.com`)
4. Add the CNAME record to your DNS provider as shown
5. Update `FRONTEND_URL` in Netlify to match

## Summary Checklist

- [ ] Railway project created and connected to GitHub
- [ ] Root directory set to `backend`
- [ ] All environment variables configured
- [ ] Backend deployed successfully
- [ ] Domain generated and copied
- [ ] Netlify `VITE_API_URL` updated with Railway URL
- [ ] Backend `FRONTEND_URL` updated with Netlify URL
- [ ] Health check endpoint working
- [ ] Frontend can communicate with backend

## Need Help?

- Railway Documentation: https://docs.railway.app
- Railway Community: https://discord.gg/railway
- Check logs in Railway dashboard for detailed error messages
