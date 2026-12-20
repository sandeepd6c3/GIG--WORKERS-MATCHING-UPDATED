import Worker from '../models/Worker.js';
import Category from '../models/Category.js';
import {publicWorker} from '../utils/publicWorker.js';

/**
 * Normalizes string for keyword matching
 */
const cleanText = (str = '') => String(str || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();

/**
 * Calculates matching score between customer request and a worker profile
 * 
 * Weights:
 * - Skill/Service match: 35%
 * - Location match: 20%
 * - Availability match: 15%
 * - Rating match: 10%
 * - Experience match: 10%
 * - Budget/Price compatibility: 10%
 */
export const calculateMatchScore = (worker, requirements) => {
  const {
    service = '',
    description = '',
    location = '',
    date,
    budget,
    experienceRequired
  } = requirements;

  // 1. Skill & Service Match (35%)
  const queryTokens = new Set([
    ...cleanText(service).split(/\s+/).filter(Boolean),
    ...cleanText(description).split(/\s+/).filter(Boolean)
  ]);

  const workerSearchCorpus = cleanText(
    `${worker.title || ''} ${worker.categoryName || ''} ${(worker.skills || []).join(' ')} ${worker.bio || ''}`
  );

  let skillPoints = 0;
  if (queryTokens.size > 0) {
    let matchedTokens = 0;
    queryTokens.forEach(token => {
      if (token.length > 2 && workerSearchCorpus.includes(token)) {
        matchedTokens++;
      }
    });

    // Exact title or category match grants bonus/max points
    const cleanCategory = cleanText(worker.categoryName);
    const cleanTitle = cleanText(worker.title);
    const cleanService = cleanText(service);

    if (cleanService && (cleanCategory.includes(cleanService) || cleanTitle.includes(cleanService) || (cleanCategory && cleanService.includes(cleanCategory)))) {
      skillPoints = 100;
    } else {
      const matchRatio = matchedTokens / queryTokens.size;
      skillPoints = Math.min(100, Math.round(matchRatio * 100));
    }
  } else {
    skillPoints = 80;
  }

  // 2. Location Match (20%)
  let locationPoints = 50; // Default baseline if unspecified
  if (location && location.trim()) {
    const targetLoc = cleanText(location);
    const workerLoc = cleanText(worker.location || '');
    if (workerLoc && (workerLoc.includes(targetLoc) || targetLoc.includes(workerLoc))) {
      locationPoints = 100;
    } else {
      // Partial word overlap
      const locWords = targetLoc.split(/\s+/).filter(Boolean);
      const hasOverlap = locWords.some(w => workerLoc.includes(w));
      locationPoints = hasOverlap ? 80 : 30;
    }
  } else {
    locationPoints = 100;
  }

  // 3. Availability Match (15%)
  let availabilityPoints = 0;
  if (worker.isAvailable) {
    availabilityPoints = 100;
  } else {
    availabilityPoints = 20;
  }

  // 4. Rating & Reviews Match (10%)
  // Rating 5.0 -> 100, 4.0 -> 80, etc.
  const rawRating = Number(worker.averageRating) || 0;
  const ratingPoints = Math.min(100, Math.round((rawRating / 5.0) * 100));

  // 5. Experience Match (10%)
  const workerExp = Number(worker.experienceYears) || 0;
  let experiencePoints = 80;
  if (experienceRequired) {
    const reqExp = Number(experienceRequired);
    if (workerExp >= reqExp) {
      experiencePoints = 100;
    } else {
      experiencePoints = Math.max(20, Math.round((workerExp / reqExp) * 100));
    }
  } else {
    // Standard scaling based on experience tiers (up to 10 years = 100%)
    experiencePoints = Math.min(100, Math.round(Math.max(0, (workerExp / 10) * 100)));
  }

  // 6. Budget / Price Compatibility (10%)
  let pricePoints = 85;
  const workerRate = Number(worker.hourlyRate) || 0;
  if (budget && Number(budget) > 0) {
    const targetBudget = Number(budget);
    if (workerRate <= targetBudget) {
      pricePoints = 100;
    } else {
      // Penalty proportional to budget exceeded
      const ratio = targetBudget / workerRate;
      pricePoints = Math.max(10, Math.round(ratio * 100));
    }
  } else {
    pricePoints = 85;
  }

  // Final Weighted Calculation
  const totalScore = Math.round(
    (skillPoints * 0.35) +
    (locationPoints * 0.20) +
    (availabilityPoints * 0.15) +
    (ratingPoints * 0.10) +
    (experiencePoints * 0.10) +
    (pricePoints * 0.10)
  );

  return {
    matchScore: Math.min(100, Math.max(0, totalScore)),
    breakdown: {
      skill: skillPoints,
      location: locationPoints,
      availability: availabilityPoints,
      rating: ratingPoints,
      experience: experiencePoints,
      price: pricePoints
    }
  };
};

/**
 * Finds and ranks verified workers matching customer request
 */
export const rankMatchingWorkers = async (requirements = {}) => {
  const filter = {isVerified:true,isAvailable:true};
  if (requirements.category) {
    const category = await Category.findOne({slug:requirements.category}).select('name').lean();
    if (!category) return [];
    filter.categoryName = category.name;
  }
  if (requirements.location?.trim()) {
    // Existing worker profiles store a service city/area, not geographic coordinates.
    // Require a complete literal city/area phrase, never a substring or regex supplied by a user.
    const city = requirements.location.split(',')[0].trim();
    if (!city) return [];
    const escaped = city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.location = {$regex: '(^|[\\s,;/()-])'+escaped+'($|[\\s,;/()-])', $options:'i'};
  }
  const eligibleWorkers = (await Worker.find(filter).populate({path:'userId',select:'name avatar',match:{isActive:true}}).limit(500)).filter(w=>w.userId);
  const ranked = eligibleWorkers.map(worker => {
    const { matchScore, breakdown } = calculateMatchScore(worker, requirements);
    return {
      worker:publicWorker(worker),
      matchScore,
      breakdown
    };
  });

  // Sort descending by match score
  ranked.sort((a, b) => b.matchScore - a.matchScore || String(a.worker._id).localeCompare(String(b.worker._id)));

  return ranked.filter(m=>m.breakdown.skill>0).slice(0,50);
};

export const findMatchingWorkers = async (requirements) => {
  return await rankMatchingWorkers(requirements);
};

export default {
  calculateMatchScore,
  rankMatchingWorkers,
  findMatchingWorkers
};
