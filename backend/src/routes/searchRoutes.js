import express from 'express';
import * as searchController from '../controllers/searchController.js';

const router = express.Router();

// POST /api/search/tags - Search ministers by tags
router.post('/tags', searchController.searchByTags);

// POST /api/search/names - Search ministers by name
router.post('/names', searchController.searchByName);

// POST /api/search/semantic - Semantic search using LLM
router.post('/semantic', searchController.semanticSearch);

// POST /api/search/natural-language - Convert natural language query to tag-based search
router.post('/natural-language', searchController.naturalLanguageToTags);

export default router;
