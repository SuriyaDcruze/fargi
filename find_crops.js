import XLSX from 'xlsx';
import { readFileSync } from 'fs';

const file = 'attached_assets/brogliaccio chiarelli a (1) (5)_1760203772438.xls';

const buffer = readFileSync(file);
const workbook = XLSX.read(buffer, { type: 'buffer' });
const sheet = workbook.Sheets[workbook.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: false });

console.log(`📊 Total rows: ${data.length}\n`);

// Find header row (look for "Qualita")
let headerRow = -1;
for (let i = 0; i < Math.min(20, data.length); i++) {
  const row = data[i];
  const hasQualita = row.some(cell => cell && cell.toString().toLowerCase().includes('qualit'));
  if (hasQualita) {
    headerRow = i;
    console.log(`✅ Found header row at index ${i}:`);
    row.forEach((cell, idx) => {
      if (cell) console.log(`  [${idx}] "${cell}"`);
    });
    break;
  }
}

if (headerRow === -1) {
  console.log('❌ No header row found');
  process.exit(1);
}

// Find Qualita and Macrouso column indices
const headers = data[headerRow];
const qualitaIdx = headers.findIndex(h => h && h.toString().match(/qualit/i));
const macrousoIdx = headers.findIndex(h => h && h.toString().match(/macrouso/i));

console.log(`\n📍 Column indices: QUALITA=[${qualitaIdx}], MACROUSO=[${macrousoIdx}]\n`);

// Extract unique values
const crops = new Map(); // crop name -> count

for (let i = headerRow + 1; i < data.length; i++) {
  const row = data[i];
  const qualita = row[qualitaIdx]?.toString().trim() || '';
  const macrouso = row[macrousoIdx]?.toString().trim() || '';
  const crop = qualita || macrouso;
  
  if (crop) {
    crops.set(crop, (crops.get(crop) || 0) + 1);
  }
}

console.log(`🌾 UNIQUE CROPS FOUND: ${crops.size}\n`);

// Sort by frequency
const sorted = [...crops.entries()].sort((a, b) => b[1] - a[1]);

sorted.forEach(([crop, count]) => {
  console.log(`  ${count.toString().padStart(4)}x  "${crop}"`);
});

// Show sample data rows
console.log(`\n📋 SAMPLE DATA (first 10 data rows):`);
for (let i = headerRow + 1; i < Math.min(headerRow + 11, data.length); i++) {
  const row = data[i];
  const qualita = row[qualitaIdx] || '';
  const macrouso = row[macrousoIdx] || '';
  const comune = row[0] || '';
  const foglio = row[3] || '';
  const particella = row[4] || '';
  console.log(`Row ${i}: ${comune} F${foglio}/P${particella} → Q:"${qualita}" M:"${macrouso}"`);
}
