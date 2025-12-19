// Auto-Tag Service
// Automatically assigns tags to ministers based on their speeches and data using AI

import { openai } from '../config/openai.js';
import * as db from './databaseService.js';

/**
 * Analyze a minister and determine if a tag should be assigned
 */
async function analyzeMinisterForTag(minister, tag) {
  try {
    // Gather minister context
    const context = {
      name: minister.name,
      country: minister.country,
      title: minister.title,
      speeches: minister.speeches || [],
      topics: [],
      existingTags: minister.tags?.map(t => t.tags?.name || t.name) || [],
    };

    // Extract topics from speeches
    if (minister.speeches) {
      for (const speech of minister.speeches) {
        if (speech.topics) {
          context.topics.push(...speech.topics.map(t => ({
            name: t.topics?.name,
            position: t.position,
          })));
        }
      }
    }

    // Build prompt for AI
    const prompt = `You are analyzing whether a political tag should be assigned to a politician.

Tag to evaluate: "${tag.name}"
${tag.description ? `Tag description: "${tag.description}"` : ''}

Politician information:
- Name: ${context.name}
- Country: ${context.country || 'Unknown'}
- Position: ${context.title || 'Unknown'}
- Existing tags: ${context.existingTags.length > 0 ? context.existingTags.join(', ') : 'None'}

Topics discussed in speeches:
${context.topics.length > 0 ? context.topics.map(t => `- ${t.name} (${t.position})`).join('\n') : 'No topics available'}

Speech summaries:
${context.speeches.length > 0 ? context.speeches.map((s, i) => `Speech ${i + 1}: ${s.summary || 'No summary'}`).join('\n\n') : 'No speeches available'}

Based on this information, should the tag "${tag.name}" be assigned to ${context.name}?

Respond in JSON format:
{
  "shouldAssign": true or false,
  "confidence": 0.0 to 1.0,
  "reasoning": "Brief explanation (2-3 sentences)"
}

Consider:
1. The politician's stated positions and voting patterns
2. The topics they discuss and their stance on those topics
3. Their existing tags and how this new tag relates to them
4. The general political ideology reflected in their speeches

Be conservative - only assign if there's clear evidence.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a political analyst specialized in categorizing politicians based on their speeches and positions. Respond only with valid JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const analysis = JSON.parse(response.choices[0].message.content);

    return {
      ministerId: minister.id,
      ministerName: minister.name,
      shouldAssign: analysis.shouldAssign,
      confidence: analysis.confidence,
      reasoning: analysis.reasoning,
    };
  } catch (error) {
    console.error(`Error analyzing minister ${minister.name}:`, error.message);
    return {
      ministerId: minister.id,
      ministerName: minister.name,
      shouldAssign: false,
      confidence: 0,
      reasoning: `Analysis failed: ${error.message}`,
      error: true,
    };
  }
}

/**
 * Auto-assign a tag to all relevant ministers
 */
export async function autoAssignTagToMinisters(tagId, progressCallback) {
  try {
    // Get the tag
    const tag = await db.getTagById(tagId);
    console.log(`\n🏷️  Auto-assigning tag: "${tag.name}"`);
    if (tag.description) {
      console.log(`   Description: ${tag.description}`);
    }

    // Get all ministers with their speeches and topics
    const { data: allMinisters } = await db.getAllMinisters({ limit: 1000 });
    console.log(`   Analyzing ${allMinisters.length} ministers...`);

    const results = {
      analyzed: 0,
      assigned: 0,
      skipped: 0,
      failed: 0,
      assignments: [],
    };

    // Analyze each minister
    for (let i = 0; i < allMinisters.length; i++) {
      const minister = allMinisters[i];

      // Report progress
      if (progressCallback) {
        const progress = Math.floor(((i + 1) / allMinisters.length) * 100);
        await progressCallback({
          progress,
          message: `Analyzing ${minister.name}...`,
          current: i + 1,
          total: allMinisters.length,
        });
      }

      // Fetch full minister details including speeches
      let fullMinister;
      try {
        fullMinister = await db.getMinisterById(minister.id);
      } catch (error) {
        console.error(`   ❌ Failed to fetch minister ${minister.name}:`, error.message);
        results.failed++;
        continue;
      }

      // Skip if minister has no speeches
      if (!fullMinister.speeches || fullMinister.speeches.length === 0) {
        console.log(`   ⊘ Skipping ${minister.name} (no speeches)`);
        results.skipped++;
        continue;
      }

      // Check if tag is already assigned
      const existingTags = fullMinister.tags || [];
      const hasTag = existingTags.some(t => t.tag_id === tagId);

      if (hasTag) {
        console.log(`   ⊘ Skipping ${minister.name} (already tagged)`);
        results.skipped++;
        continue;
      }

      // Analyze minister for this tag
      console.log(`   🔍 Analyzing ${minister.name}...`);
      const analysis = await analyzeMinisterForTag(fullMinister, tag);
      results.analyzed++;

      if (analysis.error) {
        results.failed++;
        continue;
      }

      // Assign tag if AI recommends it
      if (analysis.shouldAssign && analysis.confidence >= 0.5) {
        try {
          await db.assignTagToMinister(minister.id, tagId, analysis.confidence);
          console.log(`   ✅ Assigned to ${minister.name} (confidence: ${(analysis.confidence * 100).toFixed(0)}%)`);
          console.log(`      Reasoning: ${analysis.reasoning}`);

          results.assigned++;
          results.assignments.push({
            minister: minister.name,
            confidence: analysis.confidence,
            reasoning: analysis.reasoning,
          });
        } catch (error) {
          console.error(`   ❌ Failed to assign tag to ${minister.name}:`, error.message);
          results.failed++;
        }
      } else {
        console.log(`   ⊘ Not assigned to ${minister.name} (confidence: ${(analysis.confidence * 100).toFixed(0)}%)`);
        console.log(`      Reasoning: ${analysis.reasoning}`);
      }

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log(`\n✅ Auto-tagging complete for "${tag.name}"`);
    console.log(`   Analyzed: ${results.analyzed}`);
    console.log(`   Assigned: ${results.assigned}`);
    console.log(`   Skipped: ${results.skipped}`);
    console.log(`   Failed: ${results.failed}`);

    return results;
  } catch (error) {
    console.error('Auto-tagging error:', error);
    throw error;
  }
}

/**
 * Auto-assign all relevant tags to a specific minister
 */
export async function autoAssignTagsToPerson(ministerId, progressCallback) {
  try {
    // Get the minister with full details
    const minister = await db.getMinisterById(ministerId);
    console.log(`\n👤 Auto-tagging minister: ${minister.name}`);

    // Skip if minister has no speeches
    if (!minister.speeches || minister.speeches.length === 0) {
      console.log(`   ⊘ No speeches available for ${minister.name}`);
      return {
        analyzed: 0,
        assigned: 0,
        skipped: 0,
        failed: 0,
        assignments: [],
      };
    }

    // Get all tags
    const allTags = await db.getAllTags();
    console.log(`   Analyzing ${allTags.length} tags...`);

    const results = {
      analyzed: 0,
      assigned: 0,
      skipped: 0,
      failed: 0,
      assignments: [],
    };

    // Get existing tags for this minister
    const existingTagIds = new Set(minister.tags?.map(t => t.tag_id) || []);

    // Analyze each tag
    for (let i = 0; i < allTags.length; i++) {
      const tag = allTags[i];

      // Report progress
      if (progressCallback) {
        const progress = Math.floor(((i + 1) / allTags.length) * 100);
        await progressCallback({
          progress,
          message: `Analyzing tag: ${tag.name}...`,
          current: i + 1,
          total: allTags.length,
        });
      }

      // Skip if tag is already assigned
      if (existingTagIds.has(tag.id)) {
        console.log(`   ⊘ Skipping "${tag.name}" (already assigned)`);
        results.skipped++;
        continue;
      }

      // Analyze minister for this tag
      console.log(`   🔍 Analyzing tag: ${tag.name}...`);
      const analysis = await analyzeMinisterForTag(minister, tag);
      results.analyzed++;

      if (analysis.error) {
        results.failed++;
        continue;
      }

      // Assign tag if AI recommends it
      if (analysis.shouldAssign && analysis.confidence >= 0.5) {
        try {
          await db.assignTagToMinister(minister.id, tag.id, analysis.confidence);
          console.log(`   ✅ Assigned "${tag.name}" (confidence: ${(analysis.confidence * 100).toFixed(0)}%)`);
          console.log(`      Reasoning: ${analysis.reasoning}`);

          results.assigned++;
          results.assignments.push({
            tag: tag.name,
            confidence: analysis.confidence,
            reasoning: analysis.reasoning,
          });
        } catch (error) {
          console.error(`   ❌ Failed to assign tag "${tag.name}":`, error.message);
          results.failed++;
        }
      } else {
        console.log(`   ⊘ Not assigned "${tag.name}" (confidence: ${(analysis.confidence * 100).toFixed(0)}%)`);
        console.log(`      Reasoning: ${analysis.reasoning}`);
      }

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log(`\n✅ Auto-tagging complete for ${minister.name}`);
    console.log(`   Analyzed: ${results.analyzed}`);
    console.log(`   Assigned: ${results.assigned}`);
    console.log(`   Skipped: ${results.skipped}`);
    console.log(`   Failed: ${results.failed}`);

    return results;
  } catch (error) {
    console.error('Auto-tagging person error:', error);
    throw error;
  }
}

export default {
  autoAssignTagToMinisters,
  autoAssignTagsToPerson,
};
