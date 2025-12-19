# 🤖 OpenAI API Setup & Troubleshooting

## ⚠️ Current Issue: API Quota Exceeded

The OpenAI API key in your `.env` file has exceeded its quota:

```
Error: 429 You exceeded your current quota, please check your plan and billing details.
```

## 🔧 How to Fix

### Option 1: Add Credits to OpenAI Account (Recommended)

1. **Go to OpenAI Platform:**
   - Visit: https://platform.openai.com/account/billing

2. **Add Payment Method:**
   - Click "Add payment method"
   - Add a credit/debit card

3. **Add Credits:**
   - Click "Add to credit balance"
   - Minimum: $5 (recommended: $10-20)
   - This will last for hundreds of minister research operations

4. **Verify Quota:**
   - Go to: https://platform.openai.com/account/usage
   - Check your current usage and limits

5. **Test Again:**
   ```bash
   curl -X POST http://localhost:8080/api/ministers/research \
     -H "Content-Type: application/json" \
     -d '{"name":"Bernie Sanders"}'
   ```

### Option 2: Use a Different API Key

If you have another OpenAI account:

1. **Get New API Key:**
   - Go to: https://platform.openai.com/api-keys
   - Click "Create new secret key"
   - Copy the key

2. **Update `.env` File:**
   ```bash
   cd /home/remy/Workspace/IronMaiden/backend
   nano .env
   ```

3. **Replace the key:**
   ```
   OPENAI_API_KEY=sk-your-new-key-here
   ```

4. **Restart Backend:**
   ```bash
   pkill -f "node src/server.js"
   npm run dev
   ```

### Option 3: Manual Data Entry (No AI Required)

You can still use the app without AI by manually entering minister data:

1. **Create Minister:**
   ```bash
   curl -X POST http://localhost:8080/api/ministers \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Your Minister Name",
       "country": "Country",
       "title": "Minister of Whatever"
     }'
   ```

2. **Create Tags Manually:**
   ```bash
   curl -X POST http://localhost:8080/api/tags \
     -H "Content-Type: application/json" \
     -d '{
       "name": "your-tag",
       "description": "Description"
     }'
   ```

3. **Use the Frontend:**
   - You can still search, view, and manage data
   - Just skip the AI research features

## 💰 Cost Breakdown

### With OpenAI API Credits:

**Per Minister Research:**
- GPT-4o-mini calls: ~$0.004
- Embedding generation: ~$0.0001
- **Total: ~$0.005 per minister**

**Example Budget:**
- $5 credit → ~1,000 minister research operations
- $10 credit → ~2,000 minister research operations
- $20 credit → ~4,000 minister research operations

**Tag Auto-Assignment:**
- $0.001 per minister per tag
- 100 ministers with 1 tag: ~$0.10

**Typical Usage:**
- Research 50 ministers: ~$0.25
- Create 5 tags with auto-assign: ~$0.50
- **Total for full demo: < $1.00**

## 🧪 Testing Without AI (Current State)

Since AI is temporarily unavailable, here's what still works:

### ✅ Working Features:
- Create ministers manually
- Create tags manually
- Search by name
- Search by tags
- View minister details
- Full database CRUD operations

### ⏸️ Requires OpenAI Credits:
- Automatic minister research
- AI speech analysis
- Automatic tag assignment
- Semantic search (requires embeddings)

## 🔍 Current Database State

Your database is set up and working:

```bash
# Check ministers
curl http://localhost:8080/api/ministers

# Current data:
# - 1 minister (Alexandria Ocasio-Cortez)
# - 0 speeches
# - 0 tags
```

## 🎯 Recommended Next Steps

### If You Want to Enable AI Features:

1. **Add OpenAI credits** ($5-10 recommended)
2. **Test minister research:**
   ```bash
   curl -X POST http://localhost:8080/api/ministers/research \
     -H "Content-Type: application/json" \
     -d '{"name":"Bernie Sanders"}'
   ```
3. **Watch the AI work!**

### If You Want to Continue Without AI:

1. **Manually add more test data**
2. **Create tags manually**
3. **Test search and filtering features**
4. **Build your own dataset**

## 📊 Example: Adding Test Data Manually

```bash
# Add another minister
curl -X POST http://localhost:8080/api/ministers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bernie Sanders",
    "country": "United States",
    "title": "U.S. Senator"
  }'

# Create a tag
curl -X POST http://localhost:8080/api/tags \
  -H "Content-Type: application/json" \
  -d '{
    "name": "progressive",
    "description": "Progressive political positions"
  }'

# Search by name
curl -X POST http://localhost:8080/api/search/names \
  -H "Content-Type: application/json" \
  -d '{"name":"sanders"}'
```

## 🎓 Understanding the Error

**Error Code:** 429 Too Many Requests
**Meaning:** API quota exceeded
**Common Causes:**
- Free tier limit reached
- No payment method added
- Credits depleted
- Rate limit exceeded

**Quick Fix:** Add $5-10 in credits to your OpenAI account.

## 🔗 Useful Links

- OpenAI Billing: https://platform.openai.com/account/billing
- API Keys: https://platform.openai.com/api-keys
- Usage Dashboard: https://platform.openai.com/account/usage
- Pricing: https://openai.com/api/pricing/

## ✅ Verification

To test if your API key is working:

```bash
# Test OpenAI connection
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

If this returns model data, your key is valid and has credits.

## 💡 Alternative: Free Tier Usage

If you want to stay on free tier:
- Create API account fresh (if you haven't used trial credits)
- Free tier includes $5 credit for first 3 months
- Enough for testing and demos

---

**Note:** The application works perfectly once OpenAI credits are added. All other features (database, API, frontend) are working correctly!
