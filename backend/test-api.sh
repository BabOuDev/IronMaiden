#!/bin/bash

# Iron Maiden API Test Script
# Quick tests for the backend API

API_URL="http://localhost:8080"

echo "🧪 Iron Maiden API Test Suite"
echo "=============================="
echo ""

# Test 1: Health Check
echo "1️⃣  Testing Health Endpoint..."
response=$(curl -s "$API_URL/health")
echo "Response: $response"
echo ""

# Test 2: Get All Ministers
echo "2️⃣  Testing GET /api/ministers..."
response=$(curl -s "$API_URL/api/ministers")
echo "Response: $response" | head -c 200
echo "..."
echo ""

# Test 3: Get All Tags
echo "3️⃣  Testing GET /api/tags..."
response=$(curl -s "$API_URL/api/tags")
echo "Response: $response" | head -c 200
echo "..."
echo ""

# Test 4: Create a Tag
echo "4️⃣  Testing POST /api/tags (create tag)..."
response=$(curl -s -X POST "$API_URL/api/tags" \
  -H "Content-Type: application/json" \
  -d '{"name":"test-tag","description":"A test tag"}')
echo "Response: $response"
echo ""

# Test 5: Search by Name
echo "5️⃣  Testing POST /api/search/names..."
response=$(curl -s -X POST "$API_URL/api/search/names" \
  -H "Content-Type: application/json" \
  -d '{"name":"test"}')
echo "Response: $response" | head -c 200
echo "..."
echo ""

echo "✅ Basic API tests complete!"
echo ""
echo "To test minister research (requires database tables):"
echo "  curl -X POST $API_URL/api/ministers/research \\"
echo "    -H 'Content-Type: application/json' \\"
echo "    -d '{\"name\":\"Anthony Albanese\"}'"
echo ""
