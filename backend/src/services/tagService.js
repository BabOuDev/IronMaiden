// Tag Service
// Business logic for tag management and auto-assignment

import * as db from './databaseService.js';
import openai from '../config/openai.js';

const GPT_MODEL = 'gpt-4o-mini';

/**
 * Get all tags
 */
export async function getAllTags() {
  try {
    const tags = await db.getAllTags();
    return tags;
  } catch (error) {
    throw new Error(`Failed to get tags: ${error.message}`);
  }
}

/**
 * Create a new tag
 */
export async function createTag(tagData) {
  try {
    if (!tagData.name || tagData.name.trim().length === 0) {
      throw new Error('Tag name is required');
    }

    const tag = await db.createTag({
      name: tagData.name.trim(),
      description: tagData.description?.trim() || null,
    });

    return tag;
  } catch (error) {
    throw new Error(`Failed to create tag: ${error.message}`);
  }
}

/**
 * Evaluate if a tag applies to a minister based on their speeches
 */
async function evaluateTagForMinister(minister, speeches, tagName, tagDescription) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  // Prepare context about the minister
  const speechTexts = speeches.map(s => s.summary || s.speech_text?.substring(0, 2000)).join('\n\n');

  const prompt = `You are evaluating whether a political tag applies to a minister based on their maiden speech(es).

Minister: ${minister.name}
Title: ${minister.title || 'Unknown'}
Country: ${minister.country || 'Unknown'}

Tag to evaluate: "${tagName}"
Tag description: "${tagDescription || 'No description provided'}"

Minister's speech content (summary):
${speechTexts}

Does this tag accurately describe this minister's political positions, ideology, or stances?

Respond in JSON format:
{
  "applies": true/false,
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation of why this tag does or doesn't apply"
}

Be objective and only assign tags where there's clear evidence in the speech content.`;

  try {
    const response = await openai.chat.completions.create({
      model: GPT_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are a political analyst evaluating tag assignments. Be objective and evidence-based.'
        },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const evaluation = JSON.parse(response.choices[0].message.content);
    return evaluation;
  } catch (error) {
    throw new Error(`Failed to evaluate tag: ${error.message}`);
  }
}

/**
 * Assign a tag to all ministers (with AI evaluation)
 */
export async function assignTagToAllMinisters(tagId) {
  try {
    // Get the tag
    const tag = await db.getTagById(tagId);
    if (!tag) {
      throw new Error('Tag not found');
    }

    // Get all ministers
    const { data: ministers } = await db.getAllMinisters({ limit: 1000 });

    const results = {
      assigned: [],
      skipped: [],
      errors: [],
    };

    for (const minister of ministers) {
      try {
        // Get minister's speeches
        const speeches = await db.getSpeechesByMinisterId(minister.id);

        if (!speeches || speeches.length === 0) {
          results.skipped.push({
            minister: minister.name,
            reason: 'No speeches found',
          });
          continue;
        }

        // Evaluate if tag applies
        const evaluation = await evaluateTagForMinister(
          minister,
          speeches,
          tag.name,
          tag.description
        );

        if (evaluation.applies && evaluation.confidence > 0.5) {
          // Assign tag
          await db.assignTagToMinister(minister.id, tagId, evaluation.confidence);

          results.assigned.push({
            minister: minister.name,
            confidence: evaluation.confidence,
            reasoning: evaluation.reasoning,
          });
        } else {
          results.skipped.push({
            minister: minister.name,
            reason: evaluation.reasoning,
            confidence: evaluation.confidence,
          });
        }
      } catch (error) {
        results.errors.push({
          minister: minister.name,
          error: error.message,
        });
      }
    }

    return {
      success: true,
      tag: tag.name,
      summary: {
        total: ministers.length,
        assigned: results.assigned.length,
        skipped: results.skipped.length,
        errors: results.errors.length,
      },
      details: results,
    };
  } catch (error) {
    throw new Error(`Failed to assign tag to all ministers: ${error.message}`);
  }
}

/**
 * Assign a tag to a specific minister
 */
export async function assignTagToMinister(ministerId, tagId, confidenceScore = 1.0) {
  try {
    // Validate confidence score
    if (confidenceScore < 0 || confidenceScore > 1) {
      throw new Error('Confidence score must be between 0 and 1');
    }

    await db.assignTagToMinister(ministerId, tagId, confidenceScore);

    return {
      success: true,
      message: 'Tag assigned successfully',
    };
  } catch (error) {
    throw new Error(`Failed to assign tag: ${error.message}`);
  }
}

/**
 * Remove a tag from a minister
 */
export async function removeTagFromMinister(ministerId, tagId) {
  try {
    await db.removeTagFromMinister(ministerId, tagId);

    return {
      success: true,
      message: 'Tag removed successfully',
    };
  } catch (error) {
    throw new Error(`Failed to remove tag: ${error.message}`);
  }
}

export default {
  getAllTags,
  createTag,
  assignTagToAllMinisters,
  assignTagToMinister,
  removeTagFromMinister,
};
