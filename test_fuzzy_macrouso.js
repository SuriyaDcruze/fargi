import { resolveMacrousoCode } from './shared/macrouso-codes.js';

const testCases = [
  // Exact matches (should work)
  '650-BOSCO',
  '780-TARE',
  
  // Flexible delimiters (NEW!)
  '650 BOSCO',
  '650BOSCO',
  '780 TARE',
  
  // Partial descriptions (NEW!)
  'COPERTURA VEGETALE',
  'COPERTURA',
  'BOSCO',
  
  // Typos/Fuzzy (NEW!)
  'copertura vegatale spontanea',  // vegatale instead of vegetale
  'coltivazioni arboree',           // partial of "COLTIVAZIONI ARBOREE SPECIALIZZATE"
  
  // Normal Italian names (should NOT match macrouso)
  'Frumento',
  'PRATO',
  'Mais'
];

console.log('🧪 FUZZY MACROUSO MATCHING TEST\n');
console.log('='.repeat(80));

for (const input of testCases) {
  const result = resolveMacrousoCode(input);
  
  console.log(`\nInput: "${input}"`);
  console.log(`  → Result: ${result === undefined ? 'undefined (not macrouso)' : (result === null ? 'null (excluded)' : result)}`);
}
