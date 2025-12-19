// Tag Controller
// Handles HTTP requests for tag-related operations

import * as tagService from '../services/tagService.js';
import * as db from '../services/databaseService.js';

export const getAllTags = async (req, res, next) => {
  try {
    const tags = await tagService.getAllTags();

    res.json({
      success: true,
      count: tags.length,
      tags,
    });
  } catch (error) {
    next(error);
  }
};

// Validation helper function
const validateTagName = (name) => {
  const trimmedName = name.trim();

  // Check for quotes
  if (trimmedName.includes('"') || trimmedName.includes("'") || trimmedName.includes('"') || trimmedName.includes('"')) {
    return 'Tags cannot contain quotes';
  }

  // Check for sentence punctuation
  if (trimmedName.includes('.') || trimmedName.includes(',') || trimmedName.includes('!') || trimmedName.includes('?') || trimmedName.includes(';')) {
    return 'Tags cannot contain sentence punctuation (.,!?;)';
  }

  // Check length - max 50 characters
  if (trimmedName.length > 50) {
    return 'Tag must be 50 characters or less';
  }

  // Check word count - max 5 words
  const wordCount = trimmedName.split(/\s+/).filter(word => word.length > 0).length;
  if (wordCount > 5) {
    return 'Tag must be 5 words or less (ideally 1-3 keywords)';
  }

  return null; // Valid
};

export const createTag = async (req, res, next) => {
  try {
    const { name, description, sessionId } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Tag name is required',
      });
    }

    // Validate tag name format
    const validationError = validateTagName(name);
    if (validationError) {
      return res.status(400).json({
        success: false,
        error: validationError,
      });
    }

    // Create the tag
    const tag = await tagService.createTag({ name, description });

    // Create an auto-tagging job to assign this tag to relevant ministers
    const job = await db.createResearchJob({
      session_id: sessionId || null,
      type: 'TAG_ASSIGNMENT',
      data: {
        tagId: tag.id,
        tagName: tag.name,
        tagDescription: tag.description,
      },
    });

    console.log(`✅ Created tag "${name}" and queued auto-tagging job ${job.id}`);

    res.status(201).json({
      success: true,
      tag,
      job: {
        id: job.id,
        status: job.status,
      },
      message: `Tag "${name}" created! AI is analyzing all ministers to assign this tag automatically. Check the task monitor for progress.`,
    });
  } catch (error) {
    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        error: error.message,
      });
    }
    next(error);
  }
};

export const assignTagToAll = async (req, res, next) => {
  try {
    const { id } = req.params;

    // This can take a while, so we might want to make it async with job queue
    const result = await tagService.assignTagToAllMinisters(id);

    res.json({
      success: true,
      ...result,
      message: `Tag assignment complete: ${result.summary.assigned} ministers tagged`,
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: error.message,
      });
    }
    next(error);
  }
};
