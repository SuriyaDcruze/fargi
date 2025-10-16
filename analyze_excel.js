import { readFileSync } from 'fs';
import { parseExcelFile } from './server/excelParser.js';

const files = [
  'attached_assets/brogliaccio chiarelli a (1) (5)_1760203772438.xls',
  'attached_assets/parcelle_Carbon_Farming___Terreni_Salerano_Canavese_1760203772439.xlsx',
  'attached_assets/parcelle_Carbon_Farming___Terreni_Supino_1760203772439.xlsx',
  'attached_assets/parcelle_Love_and_Trees_1760203772439.xlsx'
];

for (const file of files) {
  try {
    console.log(`\n========================================`);
    console.log(`📊 ANALYZING: ${file.split('/').pop()}`);
    console.log(`========================================`);
    
    const buffer = readFileSync(file);
    const result = await parseExcelFile(buffer);
    
    console.log(`✅ Success: ${result.success}`);
    console.log(`📈 Total Rows: ${result.metadata.totalRows}`);
    console.log(`✅ Parcels Parsed: ${result.parcels.length}`);
    
    // Extract unique crop names
    const cropNames = new Set();
    const unmatched = new Set();
    
    result.parcels.forEach(p => {
      if (p.originalCropName) {
        cropNames.add(p.originalCropName);
        if (!p.isMatched) {
          unmatched.add(p.originalCropName);
        }
      }
    });
    
    console.log(`\n🌾 UNIQUE CROPS FOUND: ${cropNames.size}`);
    console.log([...cropNames].slice(0, 20).join(', '));
    
    console.log(`\n❌ UNMATCHED CROPS: ${unmatched.size}`);
    if (unmatched.size > 0) {
      console.log([...unmatched].join('\n'));
    }
    
    if (result.errors.length > 0) {
      console.log(`\n⚠️ ERRORS: ${result.errors.length}`);
      console.log(result.errors.slice(0, 5).join('\n'));
    }
    
  } catch (err) {
    console.error(`❌ ERROR parsing ${file}:`, err.message);
  }
}
