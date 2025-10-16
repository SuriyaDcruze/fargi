import XLSX from 'xlsx';
import fs from 'fs';

// Read the AGEA Excel file
const workbook = XLSX.readFile('attached_assets/Versione Matrice 30.05.2025_2025 4.0__1760354396709.xlsx');

console.log('📊 AVAILABLE SHEETS:');
console.log(workbook.SheetNames);

// Look for the catalog sheet
const catalogSheet = workbook.SheetNames.find(name => name.includes('CatalogoAGEA Occupazioni'));
if (!catalogSheet) {
  console.log('❌ Catalog sheet not found!');
  console.log('Using first sheet:', workbook.SheetNames[0]);
}

const targetSheet = catalogSheet || workbook.SheetNames[0];
console.log(`\n📋 Reading sheet: ${targetSheet}`);

const sheet = workbook.Sheets[targetSheet];
const data = XLSX.utils.sheet_to_json(sheet);

console.log(`Total rows: ${data.length}`);

if (data.length > 0) {
  console.log('\n📋 Columns:');
  console.log(Object.keys(data[0]));
  
  console.log('\n🔍 First 5 rows:');
  data.slice(0, 5).forEach((row, i) => {
    console.log(`\nRow ${i+1}:`, JSON.stringify(row, null, 2));
  });
}

// Try to find crop names in various columns
const possibleCropColumns = ['Descrizione', 'Qualità', 'Qualita', 'DESCRIZIONE', 'QUALITA', 'Nome', 'Coltura'];
const foundColumn = possibleCropColumns.find(col => data[0] && data[0][col]);

if (foundColumn) {
  const crops = data
    .map(row => row[foundColumn])
    .filter(val => val && String(val).trim().length > 0)
    .map(val => String(val).toLowerCase().trim());
  
  const uniqueCrops = [...new Set(crops)].sort();
  
  console.log(`\n🌾 Found ${uniqueCrops.length} unique values in column "${foundColumn}"`);
  console.log('First 50:');
  console.log(uniqueCrops.slice(0, 50).join('\n'));
  
  fs.writeFileSync('agea_crops.json', JSON.stringify(uniqueCrops, null, 2));
  console.log('\n✅ Saved to agea_crops.json');
} else {
  console.log('\n❌ Could not find crop column');
  console.log('Available columns:', Object.keys(data[0] || {}));
}

// Save full data for manual inspection
fs.writeFileSync('agea_full.json', JSON.stringify(data.slice(0, 100), null, 2));
console.log('✅ Saved first 100 rows to agea_full.json');
