import { resolveMacrousoCode, getMacrousoMappingInfo } from './shared/macrouso-codes.js';

const testCodes = [
  '650-BOSCO',
  'BOSCO',
  '650',
  '780-TARE',
  'TARE',
  '037-COPERTURA VEGETALE SPONTANEA',
  '651-COLTIVAZIONI ARBOREE SPECIALIZZATE',
  '666-SEMINATIVO',
  '660-MANUFATTI',
  '044-MISTO'
];

console.log('🧪 MACROUSO CODE RESOLUTION TEST\n');
console.log('='.repeat(70));

for (const code of testCodes) {
  const eufdKey = resolveMacrousoCode(code);
  const info = getMacrousoMappingInfo(code);
  
  console.log(`\nInput: "${code}"`);
  console.log(`  → EUFD Key: ${eufdKey || 'null (excluded)'}`);
  console.log(`  → Confidence: ${info?.confidence || 'N/A'}`);
  console.log(`  → Notes: ${info?.notes || 'N/A'}`);
}
