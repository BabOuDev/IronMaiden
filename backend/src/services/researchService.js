// Research Service
// Handles web search, scraping, and LLM analysis for minister research

import openai from '../config/openai.js';
import axios from 'axios';
import * as cheerio from 'cheerio';
import * as db from './databaseService.js';
import * as embeddingService from './embeddingService.js';

const GPT_MODEL = 'gpt-4o-mini';

/**
 * Use GPT to find likely URLs for maiden speeches
 */
async function findMaidenSpeechUrls(ministerName, country, title) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  const prompt = `You are a research assistant helping to find maiden speeches of ministers/politicians.

Minister: ${ministerName}
Country: ${country || 'Unknown'}
Title: ${title || 'Unknown'}

Your task: Provide a list of likely URLs where this minister's maiden speech might be found, and suggest search queries.

Based on the country and parliamentary system, suggest:
1. Official parliament website URLs (e.g., hansard.parliament.uk, congress.gov, etc.)
2. News articles or political archives
3. University/research archives
4. The minister's official website or social media

Provide your response in JSON format:
{
  "likely_urls": [
    {
      "url": "Full URL to try",
      "source_type": "parliament/news/archive/official",
      "probability": 0.0-1.0,
      "reasoning": "Why this URL might have the speech"
    }
  ],
  "search_queries": [
    "Search query 1",
    "Search query 2",
    "Search query 3"
  ],
  "alternative_approach": "If URLs fail, what alternative information could help find the speech"
}

Be creative and provide real, likely URLs based on standard parliamentary websites for that country.`;

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        { role: 'system', content: 'You are a research assistant specializing in finding political speeches and parliamentary records.' },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Failed to find URLs with GPT:', error.message);
    return { likely_urls: [], search_queries: [], alternative_approach: '' };
  }
}

/**
 * Verify if fetched content contains a maiden speech
 */
async function verifySpeechContent(pageText, ministerName, country) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  const prompt = `You are analyzing a webpage to determine if it contains a maiden speech.

Minister: ${ministerName}
Country: ${country || 'Unknown'}

Page content (first 5000 chars):
${pageText.substring(0, 5000)}

Does this page contain the maiden speech for this minister?

Respond in JSON format:
{
  "is_maiden_speech": true/false,
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation of your decision",
  "extracted_speech": "If this is a maiden speech, extract just the speech text (not navigation, headers, etc). Otherwise null.",
  "speech_date": "If mentioned, provide date as YYYY-MM-DD, otherwise null"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        { role: 'system', content: 'You are a content verification assistant. Accurately determine if content contains political maiden speeches.' },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Failed to verify speech content:', error.message);
    return { is_maiden_speech: false, confidence: 0, reasoning: 'Verification failed', extracted_speech: null };
  }
}

/**
 * Try to extract maiden speech text from GPT's knowledge
 */
async function extractSpeechFromKnowledge(ministerName, country, title) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  const prompt = `You are a political research assistant with knowledge of maiden speeches.

Minister: ${ministerName}
Country: ${country || 'Unknown'}
Title: ${title || 'Unknown'}

Do you have information about this minister's maiden speech in your training data?

If YES: Provide the speech text, date, and any source information you know.
If NO: Provide a brief explanation of what you know about this minister and suggest how to find the speech.

Respond in JSON format:
{
  "has_speech": true/false,
  "speech_text": "Full or partial speech text if available, otherwise null",
  "speech_date": "YYYY-MM-DD if known, otherwise null",
  "source_info": "Where this information came from",
  "confidence": 0.0-1.0,
  "alternative_info": "If no speech, provide biographical/political information about the minister that could help",
  "search_suggestions": "Specific suggestions on where to find the actual speech"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        { role: 'system', content: 'You are a knowledgeable political historian. Be honest about what you know and don\'t know.' },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 4000,
    });

    return JSON.parse(response.choices[0].message.content);
  } catch (error) {
    console.error('Failed to extract speech from knowledge:', error.message);
    return { has_speech: false, speech_text: null, alternative_info: '', search_suggestions: '' };
  }
}

/**
 * Extract information from a URL (web scraping)
 */
async function fetchPageContent(url) {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; IronMaiden/1.0; +http://iron-maiden.app)',
      },
    });

    const $ = cheerio.load(response.data);

    // Remove script and style elements
    $('script, style, nav, header, footer').remove();

    // Extract text content
    const text = $('body').text().replace(/\s+/g, ' ').trim();

    return {
      url,
      text: text.substring(0, 50000), // Limit size
      title: $('title').text(),
      success: true,
    };
  } catch (error) {
    console.error(`Failed to fetch ${url}:`, error.message);
    return {
      url,
      text: '',
      error: error.message,
      success: false,
    };
  }
}

/**
 * Use GPT to extract basic minister information
 */
async function extractBasicInfo(ministerName, searchContext = '') {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  const prompt = `You are a political research assistant. Extract information about this minister:

Minister Name: ${ministerName}

${searchContext ? `Context from web search:\n${searchContext}\n` : ''}

Please provide the following information in JSON format:
{
  "name": "Full official name",
  "country": "Country",
  "title": "Official title (e.g., Minister of Health)",
  "party": "Political party",
  "mandate_dates": [{"start": "YYYY-MM", "end": "YYYY-MM or null if current"}],
  "maiden_speech_date": "YYYY-MM-DD or null if unknown",
  "maiden_speech_url": "URL to maiden speech or null",
  "confidence": 0.0-1.0 score of how confident you are in this information
}

If you don't have reliable information, set fields to null and lower the confidence score.`;

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        { role: 'system', content: 'You are a helpful political research assistant. Always respond with valid JSON.' },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    const result = JSON.parse(response.choices[0].message.content);
    return result;
  } catch (error) {
    throw new Error(`Failed to extract basic info: ${error.message}`);
  }
}

/**
 * Analyze a maiden speech using GPT
 */
export async function analyzeSpeech(speechText, ministerName) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  if (!speechText || speechText.trim().length < 50) {
    throw new Error('Speech text is too short or empty');
  }

  const prompt = `Analyze this maiden speech by ${ministerName}:

SPEECH TEXT:
${speechText.substring(0, 15000)}

Please provide a comprehensive analysis in JSON format:
{
  "summary": "A 2-3 paragraph summary of the speech",
  "topics": [
    {
      "name": "Topic name (e.g., Healthcare, Education)",
      "position": "for/against/neutral/mentioned",
      "confidence": 0.0-1.0,
      "key_quote": "Relevant quote from speech"
    }
  ],
  "promises": [
    {
      "promise": "Clear statement of what was promised",
      "category": "Category (e.g., policy, reform, commitment)",
      "specificity": "vague/moderate/specific"
    }
  ],
  "tags": [
    {
      "tag": "Tag name (e.g., pro-environment, left-wing, pro-business)",
      "confidence": 0.0-1.0,
      "reasoning": "Brief explanation"
    }
  ],
  "overall_ideology": "Brief description of political ideology shown",
  "key_priorities": ["Priority 1", "Priority 2", "Priority 3"],
  "tone": "professional/passionate/confrontational/conciliatory/etc"
}

Be thorough and extract as much useful information as possible for accountability tracking.`;

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are an expert political analyst specializing in maiden speeches. Provide detailed, objective analysis in JSON format.'
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 4000,
    });

    const analysis = JSON.parse(response.choices[0].message.content);
    return analysis;
  } catch (error) {
    throw new Error(`Failed to analyze speech: ${error.message}`);
  }
}

/**
 * Research a minister and store all data
 */
export async function researchMinister(ministerName, speechText = null, speechUrl = null) {
  console.log(`Starting research for: ${ministerName}`);

  try {
    // Step 1: Extract basic information
    console.log('Step 1: Extracting basic information...');
    const basicInfo = await extractBasicInfo(ministerName);

    // Step 2: Get speech text (multiple approaches)
    let finalSpeechText = speechText;
    let finalSpeechUrl = speechUrl;
    let finalSpeechDate = basicInfo.maiden_speech_date;

    if (!finalSpeechText) {
      console.log('Step 2a: Attempting to retrieve speech from GPT knowledge base...');

      // First, try to get speech from GPT's training data
      const knowledgeResult = await extractSpeechFromKnowledge(
        ministerName,
        basicInfo.country,
        basicInfo.title
      );

      if (knowledgeResult.has_speech && knowledgeResult.speech_text && knowledgeResult.speech_text.length > 200) {
        console.log('✅ Found speech in GPT knowledge base');
        finalSpeechText = knowledgeResult.speech_text;
        finalSpeechDate = knowledgeResult.speech_date || finalSpeechDate;
        finalSpeechUrl = knowledgeResult.source_info;
      } else {
        console.log('Step 2b: Speech not in knowledge base, attempting URL retrieval...');

        // Try URL from basic info
        if (basicInfo.maiden_speech_url) {
          console.log(`Trying URL from basic info: ${basicInfo.maiden_speech_url}`);
          const pageContent = await fetchPageContent(basicInfo.maiden_speech_url);
          if (pageContent.success && pageContent.text.length > 200) {
            finalSpeechText = pageContent.text;
            finalSpeechUrl = basicInfo.maiden_speech_url;
          }
        }

        // If still no speech, use GPT to find likely URLs
        if (!finalSpeechText) {
          console.log('Step 2c: Using GPT to find likely URLs...');
          const urlSuggestions = await findMaidenSpeechUrls(
            ministerName,
            basicInfo.country,
            basicInfo.title
          );

          // Try each suggested URL
          for (const urlInfo of urlSuggestions.likely_urls || []) {
            if (finalSpeechText) break;

            console.log(`Trying suggested URL: ${urlInfo.url} (${urlInfo.source_type}, probability: ${urlInfo.probability})`);
            const pageContent = await fetchPageContent(urlInfo.url);

            if (pageContent.success && pageContent.text.length > 200) {
              // Ask GPT to verify if this page actually contains the maiden speech
              const verification = await verifySpeechContent(
                pageContent.text,
                ministerName,
                basicInfo.country
              );

              if (verification.is_maiden_speech && verification.confidence > 0.6) {
                console.log('✅ Found and verified maiden speech');
                finalSpeechText = verification.extracted_speech || pageContent.text;
                finalSpeechUrl = urlInfo.url;
                finalSpeechDate = verification.speech_date || finalSpeechDate;
                break;
              }
            }
          }
        }
      }
    }

    if (!finalSpeechText || finalSpeechText.trim().length < 100) {
      const suggestions = await findMaidenSpeechUrls(ministerName, basicInfo.country, basicInfo.title);
      const searchQueries = suggestions.search_queries?.join(', ') || `"${ministerName}" maiden speech`;

      throw new Error(
        `Could not automatically find maiden speech for ${ministerName}. ` +
        `Try searching: ${searchQueries}. ` +
        `Then provide the speech text or URL manually when adding this minister.`
      );
    }

    // Step 3: Analyze speech
    console.log('Step 3: Analyzing speech with GPT...');
    const analysis = await analyzeSpeech(finalSpeechText, ministerName);

    // Step 4: Create minister in database
    console.log('Step 4: Storing minister data...');
    const minister = await db.createMinister({
      name: basicInfo.name || ministerName,
      country: basicInfo.country,
      title: basicInfo.title,
      mandate_dates: basicInfo.mandate_dates || null,
    });

    // Step 5: Create speech record
    console.log('Step 5: Storing speech...');
    const speech = await db.createSpeech({
      minister_id: minister.id,
      speech_text: finalSpeechText,
      speech_date: finalSpeechDate,
      source_urls: finalSpeechUrl ? [finalSpeechUrl] : null,
      summary: analysis.summary,
    });

    // Step 6: Store promises
    console.log('Step 6: Storing promises...');
    const promises = [];
    if (analysis.promises && analysis.promises.length > 0) {
      for (const promiseData of analysis.promises) {
        const promise = await db.createPromise({
          speech_id: speech.id,
          promise_text: promiseData.promise,
          status: 'pending',
        });
        promises.push(promise);
      }
    }

    // Step 7: Store topics and positions
    console.log('Step 7: Storing topics...');
    const topics = [];
    if (analysis.topics && analysis.topics.length > 0) {
      for (const topicData of analysis.topics) {
        const topic = await db.createTopic(topicData.name);
        await db.linkSpeechToTopic(
          speech.id,
          topic.id,
          topicData.position,
          topicData.confidence
        );
        topics.push(topic);
      }
    }

    // Step 8: Create and assign tags
    console.log('Step 8: Creating and assigning tags...');
    const tags = [];
    if (analysis.tags && analysis.tags.length > 0) {
      for (const tagData of analysis.tags) {
        try {
          const tag = await db.createTag({
            name: tagData.tag,
            description: tagData.reasoning,
          });
          await db.assignTagToMinister(minister.id, tag.id, tagData.confidence);
          tags.push(tag);
        } catch (error) {
          // Tag might already exist, try to assign it
          const existingTags = await db.getAllTags();
          const existingTag = existingTags.find(t => t.name.toLowerCase() === tagData.tag.toLowerCase());
          if (existingTag) {
            await db.assignTagToMinister(minister.id, existingTag.id, tagData.confidence);
            tags.push(existingTag);
          }
        }
      }
    }

    // Step 9: Generate embeddings
    console.log('Step 9: Generating embeddings...');
    try {
      await embeddingService.generateMinisterEmbeddings(minister.id);
    } catch (error) {
      console.error('Failed to generate embeddings:', error.message);
      // Don't fail the entire research if embeddings fail
    }

    console.log(`✅ Research complete for ${ministerName}`);

    return {
      success: true,
      minister,
      speech,
      promises,
      topics,
      tags,
      analysis: {
        summary: analysis.summary,
        ideology: analysis.overall_ideology,
        priorities: analysis.key_priorities,
        tone: analysis.tone,
      },
    };
  } catch (error) {
    console.error(`❌ Research failed for ${ministerName}:`, error.message);
    throw error;
  }
}

/**
 * Research multiple ministers (for batch processing)
 */
export async function researchMultipleMinisters(ministerNames) {
  const results = [];
  const errors = [];

  for (const name of ministerNames) {
    try {
      const result = await researchMinister(name);
      results.push({ name, ...result });
    } catch (error) {
      errors.push({ name, error: error.message });
    }
  }

  return { results, errors };
}

/**
 * Validate and sanitize minister name
 */
export function validateMinisterName(name) {
  if (!name || typeof name !== 'string') {
    throw new Error('Minister name is required and must be a string');
  }

  const trimmed = name.trim();

  if (trimmed.length < 2) {
    throw new Error('Minister name is too short');
  }

  if (trimmed.length > 200) {
    throw new Error('Minister name is too long');
  }

  // Check if name already exists
  // This will be done in the controller layer

  return trimmed;
}

export default {
  researchMinister,
  researchMultipleMinisters,
  analyzeSpeech,
  extractBasicInfo,
  validateMinisterName,
};
