import XLSX from 'xlsx';
import { readFileSync } from 'fs';

const files = [
  'attached_assets/brogliaccio chiarelli a (1) (5)_1760203772438.xls',
  'attached_assets/parcelle_Carbon_Farming___Terreni_Salerano_Canavese_1760203772439.xlsx',
  'attached_assets/parcelle_Carbon_Farming___Terreni_Supino_1760203772439.xlsx',
  'attached_assets/parcelle_Love_and_Trees_1760203772439.xlsx'
];

for (const file of files) {
  try {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`📊 ${file.split('/').pop()}`);
    console.log('='.repeat(70));
    
    const buffer = readFileSync(file);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: false });
    
    // Show first 3 rows to find headers
    console.log(`\n📋 First 3 rows:`);
    for (let i = 0; i < Math.min(3, data.length); i++) {
      const row = data[i];
      console.log(`\nRow ${i}:`);
      row.forEach((cell, idx) => {
        if (cell) console.log(`  [${idx}] = "${cell}"`);
      });
    }
    
  } catch (err) {
    console.error(`❌ Error:`, err.message);
  }
}
