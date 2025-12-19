#!/bin/bash

# Iron Maiden Database Setup Script
# Automatically executes SQL in Supabase

echo "🗄️  Iron Maiden Database Setup"
echo "================================"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found"
    exit 1
fi

# Load environment variables
export $(cat .env | grep -v '^#' | xargs)

# Check required variables
if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_KEY" ]; then
    echo "❌ Error: SUPABASE_URL or SUPABASE_KEY not set in .env"
    exit 1
fi

echo "📋 Reading SQL schema..."
SQL_FILE="database-schema.sql"

if [ ! -f "$SQL_FILE" ]; then
    echo "❌ Error: $SQL_FILE not found"
    exit 1
fi

echo "🔗 Connecting to Supabase..."
echo "   URL: $SUPABASE_URL"
echo ""

# Extract project reference from URL
PROJECT_REF=$(echo $SUPABASE_URL | sed 's/https:\/\///' | sed 's/.supabase.co//')

echo "📤 Executing SQL..."
echo ""

# Try to execute SQL using Supabase REST API
# Note: This requires the SQL to be executed through the Supabase dashboard
# or using the Management API with a service role key

echo "⚠️  Note: Due to Supabase security restrictions, SQL must be executed manually."
echo ""
echo "📋 Please follow these steps:"
echo ""
echo "1. Open Supabase SQL Editor:"
echo "   https://app.supabase.com/project/$PROJECT_REF/sql"
echo ""
echo "2. Create a new query"
echo ""
echo "3. Copy and paste the contents of:"
echo "   $(pwd)/database-schema.sql"
echo ""
echo "4. Click 'Run' button"
echo ""
echo "5. Then run verification:"
echo "   node verify-database.js"
echo ""

# Open browser to Supabase SQL Editor (if possible)
if command -v xdg-open > /dev/null; then
    echo "🌐 Opening Supabase SQL Editor in browser..."
    xdg-open "https://app.supabase.com/project/$PROJECT_REF/sql" 2>/dev/null || true
elif command -v open > /dev/null; then
    echo "🌐 Opening Supabase SQL Editor in browser..."
    open "https://app.supabase.com/project/$PROJECT_REF/sql" 2>/dev/null || true
fi

echo ""
echo "📄 SQL file contents to copy:"
echo "================================"
cat "$SQL_FILE"
echo "================================"
echo ""
