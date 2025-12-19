// Minister Controller
// Handles HTTP requests for minister-related operations

import * as ministerService from '../services/ministerService.js';
import * as assistantResearchService from '../services/assistantResearchService.js';

export const getAllMinisters = async (req, res, next) => {
  try {
    const options = {
      limit: parseInt(req.query.limit) || 100,
      offset: parseInt(req.query.offset) || 0,
      orderBy: req.query.orderBy || 'created_at',
      ascending: req.query.ascending === 'true',
    };

    const result = await ministerService.getAllMinisters(options);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getMinisterById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const minister = await ministerService.getMinisterById(id);

    res.json({
      success: true,
      minister,
    });
  } catch (error) {
    next(error);
  }
};

export const createMinister = async (req, res, next) => {
  try {
    const ministerData = req.body;

    // Validate required fields
    if (!ministerData.name) {
      return res.status(400).json({
        success: false,
        error: 'Minister name is required',
      });
    }

    const minister = await ministerService.createMinister(ministerData);

    res.status(201).json({
      success: true,
      minister,
      message: 'Minister created successfully',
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

export const researchMinisters = async (req, res, next) => {
  try {
    const { names, name, speechText, speechUrl } = req.body;

    // Handle single minister research
    if (name) {
      // Use assistant-based research if no speech text/URL provided
      let result;
      if (!speechText && !speechUrl) {
        console.log('Using Assistant-based research with Tavily search...');
        result = await assistantResearchService.researchMinisterWithAssistant(name);
      } else {
        console.log('Using traditional research with provided speech...');
        result = await ministerService.researchAndAddMinister(name, speechText, speechUrl);
      }

      return res.status(201).json({
        success: true,
        result,
        message: `Research completed for ${name}`,
      });
    }

    // Handle multiple ministers research
    if (names && Array.isArray(names)) {
      const results = [];
      const errors = [];

      for (const ministerName of names) {
        try {
          // Use assistant-based research for batch processing
          console.log(`\nProcessing: ${ministerName}`);
          const result = await assistantResearchService.researchMinisterWithAssistant(ministerName);
          results.push({ name: ministerName, ...result });
        } catch (error) {
          console.error(`Failed for ${ministerName}:`, error.message);
          errors.push({ name: ministerName, error: error.message });
        }
      }

      return res.status(201).json({
        success: true,
        summary: {
          total: names.length,
          successful: results.length,
          failed: errors.length,
        },
        results,
        errors,
      });
    }

    res.status(400).json({
      success: false,
      error: 'Either "name" (string) or "names" (array) is required',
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

export const deleteMinister = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await ministerService.deleteMinister(id);

    res.json({
      success: true,
      message: result.message,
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
