import { mapItalianNameToEufdCrop } from './shared/EUFD-FINAL-OKT-2025.js';

const realWorldCases = [
  // Real SIAN/AGEA codes from production Excel files
  '650-BOSCO',
  '780-TARE',
  '037-COPERTURA VEGETALE SPONTANEA',
  '651-COLTIVAZIONI ARBOREE SPECIALIZZATE',
  '666-SEMINATIVO',
  
  // Variations/Typos that farmers might enter
  '650 bosco',              // lowercase + space
  '650BOSCO',               // no delimiter
  'COPERTURA VEGETALE',     // partial
  'copertura vegatale',     // typo
  'coltivazioni arboree',   // partial
  
  // Normal Italian crop names (should still work!)
  'Frumento',
  'MAIS',
  'prato',
  'Boschi'
];

console.log('🧪 COMPLETE PIPELINE TEST (Macrouso + Italian Names)\n');
console.log('='.repeat(80));

for (const input of realWorldCases) {
  const result = mapItalianNameToEufdCrop(input);
  
  const status = result.eufdCropKey 
    ? '✅' 
    : (result.eufdCropKey === null ? '🚫' : '❌');
  
  console.log(`\n${status} "${input}"`);
  console.log(`   → EUFD Key: ${result.eufdCropKey || 'null'}`);
  console.log(`   → Confidence: ${result.confidence}`);
  if (result.italianName) {
    console.log(`   → Italian Name: ${result.italianName}`);
  }
}
