import { mapItalianNameToEufdCrop } from './shared/EUFD-FINAL-OKT-2025.js';

const testInputs = [
  '650-BOSCO',
  '780-TARE',
  '037-COPERTURA VEGETALE SPONTANEA',
  '651-COLTIVAZIONI ARBOREE SPECIALIZZATE',
  '666-SEMINATIVO',
  'Frumento',  // Normal Italian name
  'PRATO'      // Normal Italian name uppercase
];

console.log('🧪 FULL CROP MAPPING TEST (with Macrouso integration)\n');
console.log('='.repeat(80));

for (const input of testInputs) {
  const result = mapItalianNameToEufdCrop(input);
  
  console.log(`\nInput: "${input}"`);
  console.log(`  → EUFD Key: ${result.eufdCropKey || 'null'}`);
  console.log(`  → Confidence: ${result.confidence}`);
  console.log(`  → Italian Name: ${result.italianName || 'N/A'}`);
}
