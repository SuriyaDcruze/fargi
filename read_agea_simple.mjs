import XLSX from 'xlsx';

const workbook = XLSX.readFile('attached_assets/Versione Matrice 30.05.2025_2025 4.0__1760354396709.xlsx');
const sheet = workbook.Sheets['1-CatalogoAGEA Occupazioni'];
const data = XLSX.utils.sheet_to_json(sheet, { defval: '' });

console.log(`Total rows: ${data.length}`);
console.log('\nColumns:', Object.keys(data[10] || data[0] || {}));
console.log('\nSample rows (10-20):');
for (let i = 10; i < Math.min(20, data.length); i++) {
  const row = data[i];
  // Print all non-empty values
  const values = Object.entries(row)
    .filter(([k,v]) => v && String(v).trim())
    .slice(0, 5);
  console.log(`Row ${i}:`, values);
}
