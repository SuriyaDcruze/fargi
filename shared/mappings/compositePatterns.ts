/**
 * Composite pattern matching for formats like "650-BOSCO" or "410 VITE"
 */

export interface CompositePattern {
  pattern: RegExp;
  extractor: (match: RegExpMatchArray) => { code?: string; text?: string };
}

export const COMPOSITE_PATTERNS: CompositePattern[] = [
  // Pattern: "650-BOSCO" or "650 - BOSCO"
  {
    pattern: /^(\d{1,5})\s*-\s*([a-zA-ZÀ-ÿ\s]+)$/i,
    extractor: (match) => ({ code: match[1], text: match[2].trim() }),
  },
  
  // Pattern: "650 BOSCO" (space-separated)
  {
    pattern: /^(\d{1,5})\s+([a-zA-ZÀ-ÿ\s]+)$/i,
    extractor: (match) => ({ code: match[1], text: match[2].trim() }),
  },
  
  // Pattern: "VITE 410" (reversed)
  {
    pattern: /^([a-zA-ZÀ-ÿ\s]+)\s+(\d{1,5})$/i,
    extractor: (match) => ({ text: match[1].trim(), code: match[2] }),
  },
  
  // Pattern: "VITE-410" (reversed with dash)
  {
    pattern: /^([a-zA-ZÀ-ÿ\s]+)\s*-\s*(\d{1,5})$/i,
    extractor: (match) => ({ text: match[1].trim(), code: match[2] }),
  },
];
