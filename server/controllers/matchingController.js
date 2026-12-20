import { rankMatchingWorkers } from '../services/matchingService.js';

/**
 * @route POST /api/v1/matching/workers
 * @desc Get AI-ranked matched workers based on customer requirements
 * @access Public / Protected
 */
export const matchWorkers = async (req, res, next) => {
  try {
    const { service, description, location, category, date, budget, experienceRequired } = req.body || {};

    if ([service,description,location,category].some(v=>v!==undefined&&(typeof v!=='string'||v.length>500)) || [budget,experienceRequired].some(v=>v!==undefined&&(!Number.isFinite(v)||v<0))) return res.status(400).json({message:'Invalid matching requirements'});
    if (!service?.trim() && !description?.trim() && !location?.trim() && !category?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Provide a service, category or city for matching'
      });
    }

    const matches = await rankMatchingWorkers({
      service,
      description,
      location,
      category,
      date,
      budget,
      experienceRequired
    });

    return res.status(200).json({
      success: true,
      count: matches.length,
      matches
    });
  } catch (error) {
    next(error);
  }
};
