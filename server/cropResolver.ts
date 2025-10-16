/**
 * Multi-Layer Crop Recognition Resolver
 * 
 * ARCHITECTURE:
 * This resolver implements a deterministic pipeline to map Excel input data
 * to EUFD2025-001 crop codes with confidence scoring and transparent exclusion tracking.
 * 
 * PIPELINE ORDER (highest to lowest priority):
 * 1. Normalization - Clean and prepare input
 * 2. Exact Text Match - Direct synonym lookup
 * 3. Macrouso Code Match - Hierarchical land-use codes
 * 4. Occupation Code Match - Specific culture codes
 * 5. Composite Pattern Match - "650-BOSCO" style inputs
 * 6. EUFD Direct Match - Direct lookup in EUFD catalog by key
 * 7. Fuzzy Text Match - Levenshtein distance matching
 * 8. Unrecognized - No match found
 * 
 * EXTENSIBILITY:
 * - New mapping sources can be added without breaking existing logic
 * - Each strategy is independent and testable
 * - Confidence scoring allows for manual review thresholds
 */

import Levenshtein from 'levenshtein';
import { TEXT_SYNONYMS, EXCLUSION_KEYWORDS } from '../shared/mappings/textSynonyms.js';
import { MACROUSO_CODES } from '../shared/mappings/macrousoCodes.js';
import { OCCUPATION_CODES } from '../shared/mappings/occupationCodes.js';
import { COMPOSITE_PATTERNS } from '../shared/mappings/compositePatterns.js';
import { EUFD_CROP_BY_KEY, isValidEufdCrop } from '../shared/EUFD-FINAL-OKT-2025.js';

/**
 * Multi-Column Crop Recognition
 * Analyzes ALL crop-related columns and selects the best match
 */
export interface MultiColumnAnalysisResult {
  selectedValue: string;
  selectedSource: string;
  result: CropResolutionResult;
  allCandidates: Array<{ source: string; value: string; result: CropResolutionResult }>;
}

export function analyzeMultipleColumns(
  qualita?: string,
  destinazione?: string,
  varieta?: string,
  macrouso?: string
): MultiColumnAnalysisResult {
  const candidates: Array<{ value: string; result: CropResolutionResult; source: string }> = [];
  
  if (qualita) {
    const result = resolveCrop(qualita);
    candidates.push({ value: qualita, result, source: 'qualita' });
  }
  if (destinazione && destinazione !== qualita) {
    const result = resolveCrop(destinazione);
    candidates.push({ value: destinazione, result, source: 'destinazione' });
  }
  if (varieta && varieta !== qualita && varieta !== destinazione) {
    const result = resolveCrop(varieta);
    candidates.push({ value: varieta, result, source: 'varieta' });
  }
  if (macrouso && macrouso !== qualita) {
    const result = resolveCrop(macrouso);
    candidates.push({ value: macrouso, result, source: 'macrouso' });
  }
  
  // Strategy priority for sorting
  // ✅ FIX #1: Occupation codes have HIGHEST priority (most specific)
  const strategyPriority: Record<string, number> = {
    'occupation_code': 100,  // Most specific (e.g., 420 = OLIVO)
    'exact_text': 90,        // Direct text match (e.g., "olivo")
    'macrouso_code': 80,     // Less specific (e.g., 210 = vigneto)
    'composite': 70,         // Composite patterns
    'fuzzy_match': 60,       // Fuzzy matching
    'disambiguation': 50,    // Disambiguation
    'unrecognized': 0,
  };
  
  // Select best candidate
  const bestCandidate = candidates
    .filter(c => c.result.eufdCode !== 'excluded') // Keep valid matches, exclude 'excluded'
    .sort((a, b) => {
      // First: prefer matched over unrecognized
      const aMatched = a.result.eufdCode !== 'unrecognized';
      const bMatched = b.result.eufdCode !== 'unrecognized';
      if (aMatched !== bMatched) return bMatched ? 1 : -1;
      
      // Second: higher confidence wins
      if (a.result.confidence !== b.result.confidence) {
        return b.result.confidence - a.result.confidence;
      }
      
      // Third: strategy priority
      const aPriority = strategyPriority[a.result.strategy] || 0;
      const bPriority = strategyPriority[b.result.strategy] || 0;
      return bPriority - aPriority;
    })[0];
  
  // Fallback to first candidate if no best found
  const selected = bestCandidate || candidates[0] || {
    value: qualita || '',
    result: resolveCrop(qualita || ''),
    source: 'fallback'
  };
  
  return {
    selectedValue: selected.value,
    selectedSource: selected.source,
    result: selected.result,
    allCandidates: candidates
  };
}

export interface CropResolutionResult {
  eufdCode: string;
  confidence: number;
  strategy: 'exact_text' | 'macrouso_code' | 'occupation_code' | 'composite' | 'fuzzy_match' | 
            'secondary_column_qualita' | 'secondary_column_varieta' | 'secondary_column_destinazione' | 
            'manual_override' | 'unrecognized';
  originalValue: string;
  normalizedValue: string;
  detail?: string;
  exclusionReason?: string;
  requiresDisambiguation?: boolean;
  secondaryColumnHint?: string;
}

/**
 * Normalize input string for matching
 */
function normalize(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .replace(/[_-]/g, ' '); // Convert underscores/hyphens to spaces
}

/**
 * ✅ VALIDATION LAYER: Ensures all EUFD codes are valid
 * 
 * This is the CRITICAL safety net that fixes legacy data and prevents future errors.
 * If a mapping returns an invalid EUFD code, this auto-corrects it to a valid fallback.
 * 
 * FALLBACK STRATEGY:
 * - Invalid cereals → 'frumento' (most common cereal)
 * - Invalid trees → 'melo' (most common tree)
 * - Invalid foraggere → 'prato' (most common grass)
 * - Unknown → 'frumento' (safe default)
 */
function validateAndFixEufdCode(result: CropResolutionResult): CropResolutionResult {
  // Skip validation for special codes
  if (result.eufdCode === 'excluded' || result.eufdCode === 'unrecognized') {
    return result;
  }

  // Check if EUFD code is valid
  if (isValidEufdCrop(result.eufdCode)) {
    return result; // ✅ Valid code, return as-is
  }

  // ❌ Invalid code detected - apply fallback logic
  console.warn(`⚠️ INVALID EUFD CODE DETECTED: '${result.eufdCode}' from strategy '${result.strategy}'`);
  console.warn(`   Original value: '${result.originalValue}' → Normalized: '${result.normalizedValue}'`);
  
  let fallbackCode = 'frumento'; // Default safe fallback
  let fallbackReason = 'Invalid EUFD code detected';

  // Intelligent fallback based on the invalid code name
  const invalidCode = result.eufdCode.toLowerCase();
  
  if (invalidCode.includes('seminativ') || invalidCode.includes('cereal') || invalidCode.includes('annuali')) {
    fallbackCode = 'frumento';
    fallbackReason = 'Invalid cereal code → defaulted to frumento';
  } else if (invalidCode.includes('vite') || invalidCode.includes('vin')) {
    fallbackCode = 'vigneto';
    fallbackReason = 'Invalid vite code → corrected to vigneto';
  } else if (invalidCode.includes('oliv')) {
    fallbackCode = 'oliveto';
    fallbackReason = 'Invalid olivo code → corrected to oliveto';
  } else if (invalidCode.includes('frutt') || invalidCode.includes('tree') || invalidCode.includes('arboree')) {
    fallbackCode = 'melo';
    fallbackReason = 'Invalid tree code → defaulted to melo';
  } else if (invalidCode.includes('prat') || invalidCode.includes('pasc') || invalidCode.includes('foraggere')) {
    fallbackCode = 'prato';
    fallbackReason = 'Invalid grass code → defaulted to prato';
  }

  console.warn(`   ✅ AUTO-FIXED: '${result.eufdCode}' → '${fallbackCode}' (${fallbackReason})`);

  return {
    ...result,
    eufdCode: fallbackCode,
    confidence: Math.min(result.confidence - 0.2, result.confidence * 0.8), // Reduce confidence, never increase
    detail: `${result.detail || ''} | ${fallbackReason}`.trim(),
  };
}

/**
 * Check if input should be excluded (non-agricultural)
 */
function checkExclusion(normalized: string): { isExcluded: boolean; reason?: string } {
  for (const [keyword, reason] of Object.entries(EXCLUSION_KEYWORDS)) {
    if (normalized.includes(keyword)) {
      return { isExcluded: true, reason };
    }
  }
  return { isExcluded: false };
}

/**
 * Strategy 1: Exact text match (including exclusions)
 */
function tryExactTextMatch(normalized: string, originalInput: string): CropResolutionResult | null {
  // Check exclusions first
  const exclusion = checkExclusion(normalized);
  if (exclusion.isExcluded) {
    return {
      eufdCode: 'excluded',
      confidence: 1.0,
      strategy: 'exact_text',
      originalValue: originalInput,
      normalizedValue: normalized,
      exclusionReason: exclusion.reason,
    };
  }

  // Check text synonyms
  const match = TEXT_SYNONYMS[normalized];
  if (match) {
    return {
      eufdCode: match.eufdCode,
      confidence: match.confidence,
      strategy: 'exact_text',
      originalValue: originalInput,
      normalizedValue: normalized,
      detail: match.detail,
      requiresDisambiguation: match.detail === 'REQUIRES_DISAMBIGUATION',
      secondaryColumnHint: match.detail === 'REQUIRES_DISAMBIGUATION' ? 'Check Qualità/Varietà columns' : undefined,
    };
  }

  return null;
}

/**
 * Strategy 2: Macrouso code match
 */
function tryMacrousoCodeMatch(input: string): CropResolutionResult | null {
  const trimmed = input.trim();
  
  // Extract numeric code from patterns like "666-SEMINATIVO" or just "666"
  const codeMatch = trimmed.match(/^(\d{3})/);
  if (!codeMatch) return null;
  
  const code = codeMatch[1];
  const match = MACROUSO_CODES[code];
  
  if (match) {
    const result: CropResolutionResult = {
      eufdCode: match.eufdCode,
      confidence: match.confidence,
      strategy: 'macrouso_code',
      originalValue: input,
      normalizedValue: code,
      detail: match.description,
    };

    if (match.eufdCode === 'excluded') {
      result.exclusionReason = match.description;
    }

    return result;
  }

  return null;
}

/**
 * Strategy 3: Occupation code match
 */
function tryOccupationCodeMatch(input: string): CropResolutionResult | null {
  const trimmed = input.trim();
  
  // Extract numeric code from patterns like "006-DA OLIO" or just "006"
  const codeMatch = trimmed.match(/^(\d{3})/);
  if (!codeMatch) return null;
  
  const code = codeMatch[1];
  const match = OCCUPATION_CODES[code];
  
  if (match) {
    return {
      eufdCode: match.eufdCode,
      confidence: match.confidence,
      strategy: 'occupation_code',
      originalValue: input,
      normalizedValue: code,
      detail: match.description,
    };
  }

  return null;
}

/**
 * Strategy 4: Composite pattern match ("650-BOSCO" style)
 */
function tryCompositeMatch(input: string): CropResolutionResult | null {
  for (const { pattern, extractor } of COMPOSITE_PATTERNS) {
    const match = input.match(pattern);
    if (match) {
      const { code, text } = extractor(match);
      
      // Try code first
      if (code) {
        const macrousoResult = tryMacrousoCodeMatch(code);
        if (macrousoResult) {
          return {
            ...macrousoResult,
            strategy: 'composite',
            confidence: Math.max(0, macrousoResult.confidence - 0.1), // Lower confidence for composite
            originalValue: input,
          };
        }

        const occupationResult = tryOccupationCodeMatch(code);
        if (occupationResult) {
          // ✅ FIX #1: NO penalty for occupation codes - they are highly specific!
          // "420-OLIVO" should have same confidence as "420" alone
          return {
            ...occupationResult,
            strategy: 'occupation_code', // Keep original strategy (highest priority!)
            confidence: occupationResult.confidence, // NO penalty
            originalValue: input,
          };
        }
      }
      
      // Try text if code didn't match
      if (text) {
        const normalized = normalize(text);
        const textResult = tryExactTextMatch(normalized, input);
        if (textResult) {
          return {
            ...textResult,
            strategy: 'composite',
            confidence: Math.max(0, textResult.confidence - 0.15), // Lower confidence for composite text
            originalValue: input,
          };
        }
      }
    }
  }

  return null;
}

/**
 * Strategy 5: EUFD Direct Match (direct lookup in EUFD catalog by key)
 */
function tryEufdDirectMatch(normalized: string, originalInput: string): CropResolutionResult | null {
  // Check if normalized input matches any EUFD crop key directly
  const eufdCrop = EUFD_CROP_BY_KEY.get(normalized);
  
  if (eufdCrop) {
    return {
      eufdCode: eufdCrop.key,
      confidence: 0.95, // High confidence for direct EUFD match
      strategy: 'exact_text', // Use exact_text strategy since it's a direct match
      originalValue: originalInput,
      normalizedValue: normalized,
      detail: `Direct EUFD match: ${eufdCrop.italianName}`,
    };
  }

  return null;
}

/**
 * Strategy 6: Fuzzy text match (Levenshtein distance)
 */
function tryFuzzyMatch(normalized: string, originalInput: string, threshold: number = 0.5): CropResolutionResult | null {
  let bestMatch: { key: string; distance: number; confidence: number; similarity: number } | null = null;

  // Try against text synonyms
  for (const [key, value] of Object.entries(TEXT_SYNONYMS)) {
    const lev = new Levenshtein(normalized, key);
    const maxLen = Math.max(normalized.length, key.length);
    const similarity = 1 - (lev.distance / maxLen);

    if (similarity >= threshold && (!bestMatch || lev.distance < bestMatch.distance)) {
      bestMatch = { key, distance: lev.distance, confidence: similarity * value.confidence, similarity };
    }
  }

  if (bestMatch) {
    const match = TEXT_SYNONYMS[bestMatch.key];
    return {
      eufdCode: match.eufdCode,
      confidence: Math.min(0.9, bestMatch.confidence), // Cap fuzzy matches at 0.9
      strategy: 'fuzzy_match',
      originalValue: originalInput,
      normalizedValue: bestMatch.key,
      detail: `${match.detail || ''} (similarity: ${(bestMatch.similarity * 100).toFixed(0)}%, distance: ${bestMatch.distance})`.trim(),
      requiresDisambiguation: match.detail === 'REQUIRES_DISAMBIGUATION',
    };
  }

  return null;
}

/**
 * Main resolver function - runs through all strategies
 * ✅ NOW WITH VALIDATION LAYER - All results are validated for EUFD compliance
 */
export function resolveCrop(input: string): CropResolutionResult {
  if (!input || typeof input !== 'string') {
    return {
      eufdCode: 'unrecognized',
      confidence: 0,
      strategy: 'unrecognized',
      originalValue: String(input || ''),
      normalizedValue: '',
    };
  }

  const normalized = normalize(input);

  // Strategy 1: Exact text match (highest priority)
  const exactMatch = tryExactTextMatch(normalized, input);
  if (exactMatch) return validateAndFixEufdCode(exactMatch); // ✅ VALIDATED

  // Strategy 2: Macrouso code match
  const macrousoMatch = tryMacrousoCodeMatch(input);
  if (macrousoMatch) return validateAndFixEufdCode(macrousoMatch); // ✅ VALIDATED

  // Strategy 3: Occupation code match
  const occupationMatch = tryOccupationCodeMatch(input);
  if (occupationMatch) return validateAndFixEufdCode(occupationMatch); // ✅ VALIDATED

  // Strategy 4: Composite pattern match
  const compositeMatch = tryCompositeMatch(input);
  if (compositeMatch) return validateAndFixEufdCode(compositeMatch); // ✅ VALIDATED

  // Strategy 5: EUFD Direct Match (check if it's a valid EUFD crop key)
  const eufdMatch = tryEufdDirectMatch(normalized, input);
  if (eufdMatch) return validateAndFixEufdCode(eufdMatch); // ✅ VALIDATED

  // Strategy 6: Fuzzy match (last resort before unrecognized)
  const fuzzyMatch = tryFuzzyMatch(normalized, input);
  if (fuzzyMatch) return validateAndFixEufdCode(fuzzyMatch); // ✅ VALIDATED

  // No match found
  return {
    eufdCode: 'unrecognized',
    confidence: 0,
    strategy: 'unrecognized',
    originalValue: input,
    normalizedValue: normalized,
  };
}

/**
 * Batch resolver for multiple inputs
 */
export function resolveCropBatch(inputs: string[]): CropResolutionResult[] {
  return inputs.map(resolveCrop);
}

/**
 * Disambiguate "arboree_specializzate" using secondary column data
 * ✅ NOW WITH VALIDATION LAYER
 */
export function disambiguateArboree(
  primaryResult: CropResolutionResult,
  secondaryData?: { qualita?: string; varieta?: string; destinazione?: string }
): CropResolutionResult {
  if (!primaryResult.requiresDisambiguation || !secondaryData) {
    return validateAndFixEufdCode(primaryResult); // ✅ VALIDATED
  }

  const combined = `${secondaryData.qualita || ''} ${secondaryData.varieta || ''} ${secondaryData.destinazione || ''}`.toLowerCase();

  // Check for vite keywords → CORRECTED: Use 'vigneto' (actual EUFD key)
  if (combined.includes('uva') || combined.includes('vino') || combined.includes('vite')) {
    return validateAndFixEufdCode({
      ...primaryResult,
      eufdCode: 'vigneto',
      confidence: 0.9,
      detail: 'Disambiguated from arboree_specializzate via secondary columns',
      requiresDisambiguation: false,
    }); // ✅ VALIDATED
  }

  // Check for olivo keywords → CORRECTED: Use 'oliveto' (actual EUFD key)
  if (combined.includes('olio') || combined.includes('oliv')) {
    return validateAndFixEufdCode({
      ...primaryResult,
      eufdCode: 'oliveto',
      confidence: 0.9,
      detail: 'Disambiguated from arboree_specializzate via secondary columns',
      requiresDisambiguation: false,
    }); // ✅ VALIDATED
  }

  // Default to melo (apple tree) → CORRECTED: Use actual EUFD key
  return validateAndFixEufdCode({
    ...primaryResult,
    eufdCode: 'melo',
    confidence: 0.7,
    detail: 'Defaulted to apple tree - manual review recommended',
    requiresDisambiguation: true,
  }); // ✅ VALIDATED
}
