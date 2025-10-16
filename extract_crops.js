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
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📊 ${file.split('/').pop()}`);
    console.log('='.repeat(60));
    
    const buffer = readFileSync(file);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });
    
    // Find QUALITA and MACROUSO columns
    const headers = data[0];
    const qualitaIdx = headers.findIndex(h => h && h.toString().toLowerCase().includes('qualit'));
    const macrousoIdx = headers.findIndex(h => h && h.toString().toLowerCase().includes('macrouso'));
    
    console.log(`📋 Headers found: QUALITA at [${qualitaIdx}], MACROUSO at [${macrousoIdx}]`);
    
    // Extract unique values
    const qualitaSet = new Set();
    const macrousoSet = new Set();
    
    for (let i = 1; i < data.length && i < 100; i++) {
      const row = data[i];
      if (qualitaIdx >= 0 && row[qualitaIdx]) {
        qualitaSet.add(row[qualitaIdx].toString().trim());
      }
      if (macrousoIdx >= 0 && row[macrousoIdx]) {
        macrousoSet.add(row[macrousoIdx].toString().trim());
      }
    }
    
    console.log(`\n🌾 QUALITA values (first 100 rows):`);
    [...qualitaSet].slice(0, 30).forEach(v => console.log(`  - "${v}"`));
    
    console.log(`\n🌱 MACROUSO values (first 100 rows):`);
    [...macrousoSet].slice(0, 30).forEach(v => console.log(`  - "${v}"`));
    
  } catch (err) {
    console.error(`❌ Error:`, err.message);
  }
}
