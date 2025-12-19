// Assistant Research Service
// Uses OpenAI Assistant with Tavily search for minister research

import { openai } from '../config/openai.js';
import { tavily } from '@tavily/core';
import * as db from './databaseService.js';
import * as embeddingService from './embeddingService.js';

const ASSISTANT_ID = process.env.OPENAI_ASSISTANT_ID;
const TAVILY_API_KEY = process.env.TAVILY_API_KEY;

// Initialize Tavily client
const tavilyClient = tavily({ apiKey: TAVILY_API_KEY });

/**
 * Perform online search using Tavily
 */
async function performOnlineSearch(query, searchDepth = 'advanced') {
  try {
    console.log(`🔍 Tavily search: "${query}"`);

    const response = await tavilyClient.search(query, {
      searchDepth: searchDepth,
      maxResults: 5,
      includeRawContent: false,
    });

    console.log(`✅ Found ${response.results?.length || 0} results`);

    return {
      query: query,
      results: response.results || [],
      answer: response.answer || null,
    };
  } catch (error) {
    console.error('Tavily search error:', error.message);
    return {
      query: query,
      results: [],
      error: error.message,
    };
  }
}

/**
 * Run the OpenAI Assistant with function calling support
 */
async function runAssistantWithTools(ministerName) {
  if (!openai) {
    throw new Error('OpenAI client not configured');
  }

  if (!ASSISTANT_ID) {
    throw new Error('OPENAI_ASSISTANT_ID not configured in environment');
  }

  try {
    // Step 1: Create a thread
    console.log('📝 Creating assistant thread...');
    console.log('OpenAI client:', openai ? 'initialized' : 'NOT initialized');
    console.log('Assistant ID:', ASSISTANT_ID);

    const thread = await openai.beta.threads.create();
    console.log('Thread object received:', JSON.stringify(thread, null, 2));

    if (!thread || !thread.id) {
      throw new Error('Failed to create thread - no thread ID returned');
    }

    console.log(`✅ Thread created: ${thread.id}`);

    // Step 2: Add a message to the thread
    console.log('💬 Adding message to thread...');
    const message = await openai.beta.threads.messages.create(thread.id, {
      role: 'user',
      content: `Research the politician "${ministerName}" and find their maiden speech. Provide comprehensive information in the required JSON format.`,
    });

    console.log(`✅ Message added: ${message.id}`);

    // Step 3: Run the assistant
    console.log('🤖 Running assistant...');
    let run = await openai.beta.threads.runs.create(thread.id, {
      assistant_id: ASSISTANT_ID,
    });

    console.log('Run object received:', JSON.stringify(run, null, 2));

    if (!run || !run.id) {
      throw new Error('Failed to create run - no run ID returned');
    }

    console.log(`✅ Run created: ${run.id}`);
    console.log(`   Thread ID: ${run.thread_id}`);

    // Step 4: Poll for completion and handle tool calls
    let attempts = 0;
    const maxAttempts = 180; // 180 * 2 seconds = 6 minutes max (allows for queuing + processing)

    while (attempts < maxAttempts) {
      // Wait before checking status
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Retrieve the run status
      const threadId = thread.id;
      const runId = run.id;
      console.log(`Retrieving run status: threadId=${threadId}, runId=${runId}`);

      // Correct API: first param is runId, second is object with thread_id
      run = await openai.beta.threads.runs.retrieve(runId, { thread_id: threadId });

      console.log(`⏳ Run status: ${run.status}`);

      if (run.status === 'completed') {
        break;
      } else if (run.status === 'requires_action') {
        // Handle tool calls
        const toolCalls = run.required_action.submit_tool_outputs.tool_calls;
        const toolOutputs = [];

        for (const toolCall of toolCalls) {
          console.log(`🔧 Tool call: ${toolCall.function.name}`);

          if (toolCall.function.name === 'online_search') {
            const args = JSON.parse(toolCall.function.arguments);
            const searchQuery = args.query || args.search_query || '';

            // Perform Tavily search
            const searchResults = await performOnlineSearch(searchQuery);

            toolOutputs.push({
              tool_call_id: toolCall.id,
              output: JSON.stringify(searchResults),
            });
          }
        }

        // Submit tool outputs
        console.log('📤 Submitting tool outputs...');
        const currentThreadId = thread.id;
        const currentRunId = run.id;
        console.log(`Submitting with threadId=${currentThreadId}, runId=${currentRunId}`);

        // Correct API: first param is runId, second is object with thread_id and tool_outputs
        run = await openai.beta.threads.runs.submitToolOutputs(currentRunId, {
          thread_id: currentThreadId,
          tool_outputs: toolOutputs,
        });
      } else if (run.status === 'failed' || run.status === 'cancelled' || run.status === 'expired') {
        throw new Error(`Assistant run ${run.status}: ${run.last_error?.message || 'Unknown error'}`);
      }

      attempts++;
    }

    if (run.status !== 'completed') {
      throw new Error('Assistant run timed out');
    }

    // Step 5: Retrieve the assistant's messages
    console.log('📥 Retrieving assistant response...');
    const messages = await openai.beta.threads.messages.list(thread.id);

    // Get the last assistant message
    const assistantMessages = messages.data.filter(m => m.role === 'assistant');
    if (assistantMessages.length === 0) {
      throw new Error('No response from assistant');
    }

    const lastMessage = assistantMessages[0];
    const messageContent = lastMessage.content[0];

    if (messageContent.type !== 'text') {
      throw new Error('Unexpected message type from assistant');
    }

    const responseText = messageContent.text.value;

    // Parse JSON from response (handle markdown code blocks)
    let jsonData;
    try {
      // Try to extract JSON from markdown code block
      const jsonMatch = responseText.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
      if (jsonMatch) {
        jsonData = JSON.parse(jsonMatch[1]);
      } else {
        // Try to parse the entire response as JSON
        jsonData = JSON.parse(responseText);
      }
    } catch (parseError) {
      console.error('Failed to parse JSON from assistant response:', responseText.substring(0, 500));
      throw new Error('Assistant did not return valid JSON: ' + parseError.message);
    }

    return jsonData;
  } catch (error) {
    console.error('Assistant error:', error.message);
    throw error;
  }
}

/**
 * Research a minister using the OpenAI Assistant
 */
export async function researchMinisterWithAssistant(ministerName) {
  console.log(`\n🎯 Starting assistant-based research for: ${ministerName}`);

  try {
    // Step 1: Use assistant to research and get structured data
    console.log('Step 1: Running OpenAI Assistant with Tavily search...');
    const assistantData = await runAssistantWithTools(ministerName);

    // Validate the response structure
    if (!assistantData.politician || !assistantData.maiden_speech) {
      throw new Error('Invalid response structure from assistant');
    }

    // Extract data from assistant response
    const politician = assistantData.politician;
    const maidenSpeech = assistantData.maiden_speech;
    const info = assistantData.info || {};
    const sources = assistantData.sources || [];

    console.log('✅ Assistant research complete');
    console.log(`   Name: ${politician.name}`);
    console.log(`   Country: ${politician.country}`);
    console.log(`   Party: ${politician.party}`);
    console.log(`   Electorate: ${politician.electorate}`);
    console.log(`   Chamber: ${politician.chamber}`);
    console.log(`   Speech date: ${maidenSpeech.date}`);
    console.log(`   Speech length: ${maidenSpeech.full_text?.length || 0} characters`);
    console.log(`   Commitments found: ${info.commitments?.length || 0}`);
    console.log(`   Topics found: ${info.topics?.length || 0}`);
    console.log(`   Positions found: ${info.positions?.length || 0}`);
    console.log(`   Sources: ${sources.length}`);

    if (sources.length > 0) {
      console.log('   Source details:');
      sources.forEach((s, i) => {
        console.log(`     ${i + 1}. ${s.type}: ${s.name}`);
        console.log(`        URL: ${s.url}`);
      });
    }

    // Check if we have the actual speech text
    if (!maidenSpeech.full_text || maidenSpeech.full_text.trim().length < 100) {
      throw new Error(
        `Could not find full maiden speech text for ${ministerName}. ` +
        (assistantData.confidence_notes || 'Please provide the speech text manually.')
      );
    }

    // Step 2: Check for existing minister or create new one
    console.log('Step 2: Checking for existing minister...');
    const finalMinisterName = politician.name || ministerName;

    // Check if minister already exists
    const { data: existingMinisters } = await db.getAllMinisters({ limit: 1000 });
    const existingMinister = existingMinisters.find(m =>
      m.name.toLowerCase().trim() === finalMinisterName.toLowerCase().trim()
    );

    let minister;
    if (existingMinister) {
      console.log(`   ℹ️  Minister "${finalMinisterName}" already exists (ID: ${existingMinister.id})`);
      console.log('   Updating existing minister data...');
      minister = existingMinister;

      // Optionally update the minister's information
      // await db.updateMinister(minister.id, ministerData);
    } else {
      console.log('   Creating new minister...');
      const ministerData = {
        name: finalMinisterName,
        country: politician.country,
        title: `${politician.party ? politician.party + ' - ' : ''}${politician.chamber || 'Parliament'}${politician.electorate ? ' (' + politician.electorate + ')' : ''}`,
        mandate_dates: null,
      };
      console.log('   Minister data:', JSON.stringify(ministerData, null, 2));
      minister = await db.createMinister(ministerData);
      console.log(`   ✅ Minister created with ID: ${minister.id}`);
    }

    // Step 3: Create speech record
    console.log('Step 3: Storing speech...');
    const speechData = {
      minister_id: minister.id,
      speech_text: maidenSpeech.full_text.substring(0, 100) + '...', // Log first 100 chars
      speech_date: maidenSpeech.date || null,
      source_urls: sources.map(s => s.url).filter(Boolean),
      summary: info.summary?.substring(0, 100) + '...' || null,
    };
    console.log('   Speech length:', maidenSpeech.full_text.length, 'characters');
    console.log('   Speech date:', maidenSpeech.date);
    console.log('   Source URLs:', sources.length);
    const speech = await db.createSpeech({
      minister_id: minister.id,
      speech_text: maidenSpeech.full_text,
      speech_date: maidenSpeech.date || null,
      source_urls: sources.map(s => s.url).filter(Boolean),
      summary: info.summary || null,
    });
    console.log(`   ✅ Speech created with ID: ${speech.id}`);

    // Step 4: Store promises/commitments
    console.log('Step 4: Storing commitments...');
    console.log(`   Total commitments to process: ${info.commitments?.length || 0}`);
    const promises = [];
    if (info.commitments && Array.isArray(info.commitments)) {
      for (let i = 0; i < info.commitments.length; i++) {
        const commitment = info.commitments[i];
        const promiseText = typeof commitment === 'string' ? commitment : commitment.text || commitment.promise || commitment.commitment;

        // Skip if promise text is undefined or empty
        if (!promiseText || typeof promiseText !== 'string' || promiseText.trim().length === 0) {
          console.log(`   ⚠️  Skipping commitment ${i + 1}: invalid or empty`);
          console.log('      Data:', JSON.stringify(commitment));
          continue;
        }

        console.log(`   ✅ Storing commitment ${i + 1}: "${promiseText.substring(0, 60)}..."`);
        const promise = await db.createPromise({
          speech_id: speech.id,
          promise_text: promiseText,
          status: 'pending',
        });
        promises.push(promise);
      }
    }
    console.log(`   Total commitments stored: ${promises.length}`);

    // Step 5: Store topics and positions
    console.log('Step 5: Storing topics...');
    console.log(`   Total topics to process: ${info.topics?.length || 0}`);
    const topics = [];
    if (info.topics && Array.isArray(info.topics)) {
      for (let i = 0; i < info.topics.length; i++) {
        const topicData = info.topics[i];
        const topicName = typeof topicData === 'string' ? topicData : topicData.name || topicData.topic;

        // Skip if topic name is undefined or empty
        if (!topicName || typeof topicName !== 'string' || topicName.trim().length === 0) {
          console.log(`   ⚠️  Skipping topic ${i + 1}: invalid or empty`);
          continue;
        }

        const position = topicData.position || 'mentioned';
        const confidence = topicData.confidence || 0.7;

        console.log(`   ✅ Storing topic ${i + 1}: "${topicName}" (${position}, confidence: ${confidence})`);
        const topic = await db.createTopic(topicName);
        await db.linkSpeechToTopic(speech.id, topic.id, position, confidence);
        topics.push(topic);
      }
    }
    console.log(`   Total topics stored: ${topics.length}`);

    // Step 6: Create and assign tags based on positions
    console.log('Step 6: Creating and assigning tags...');
    console.log(`   Total positions to process: ${info.positions?.length || 0}`);
    const tags = [];
    if (info.positions && Array.isArray(info.positions)) {
      for (let i = 0; i < info.positions.length; i++) {
        const positionData = info.positions[i];
        const tagName = typeof positionData === 'string' ? positionData : positionData.tag || positionData.position;

        // Skip if tagName is undefined or empty
        if (!tagName || typeof tagName !== 'string' || tagName.trim().length === 0) {
          console.log(`   ⚠️  Skipping tag ${i + 1}: invalid or empty`);
          continue;
        }

        const confidence = positionData.confidence || 0.7;
        const description = positionData.description || positionData.reasoning || '';

        try {
          console.log(`   ✅ Creating tag ${i + 1}: "${tagName}" (confidence: ${confidence})`);
          const tag = await db.createTag({
            name: tagName,
            description: description,
          });
          await db.assignTagToMinister(minister.id, tag.id, confidence);
          tags.push(tag);
        } catch (error) {
          // Tag might already exist, try to assign it
          console.log(`   ℹ️  Tag "${tagName}" already exists, assigning to minister...`);
          const existingTags = await db.getAllTags();
          const existingTag = existingTags.find(t => t.name.toLowerCase() === tagName.toLowerCase());
          if (existingTag) {
            await db.assignTagToMinister(minister.id, existingTag.id, confidence);
            tags.push(existingTag);
          }
        }
      }
    }
    console.log(`   Total tags assigned: ${tags.length}`);

    // Step 7: Generate embeddings
    console.log('Step 7: Generating embeddings...');
    try {
      await embeddingService.generateMinisterEmbeddings(minister.id);
    } catch (error) {
      console.error('Failed to generate embeddings:', error.message);
      // Don't fail the entire research if embeddings fail
    }

    console.log(`✅ Research complete for ${politician.name}`);

    return {
      success: true,
      minister,
      speech,
      promises,
      topics,
      tags,
      analysis: {
        summary: info.summary,
        topics: info.topics,
        commitments: info.commitments,
        positions: info.positions,
      },
      sources,
      confidence_notes: assistantData.confidence_notes,
    };
  } catch (error) {
    console.error(`❌ Research failed for ${ministerName}:`, error.message);
    throw error;
  }
}

/**
 * Research multiple ministers (for batch processing)
 */
export async function researchMultipleMinistersWithAssistant(ministerNames) {
  const results = [];
  const errors = [];

  for (const name of ministerNames) {
    try {
      const result = await researchMinisterWithAssistant(name);
      results.push({ name, ...result });
    } catch (error) {
      errors.push({ name, error: error.message });
    }
  }

  return { results, errors };
}

export default {
  researchMinisterWithAssistant,
  researchMultipleMinistersWithAssistant,
  performOnlineSearch,
};
