import { MACROUSO_CODE_MAPPINGS } from './shared/macrouso-codes.js';

function calculateSimilarity(str1, str2) {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  if (s1 === s2) return 1.0;
  
  if (s1.includes(s2) || s2.includes(s1)) {
    const shorter = s1.length < s2.length ? s1 : s2;
    const longer = s1.length >= s2.length ? s1 : s2;
    return shorter.length / longer.length;
  }
  
  const words1 = new Set(s1.split(/\s+/));
  const words2 = new Set(s2.split(/\s+/));
  const intersection = new Set([...words1].filter(w => words2.has(w)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

const testInputs = [
  'copertura vegatale spontanea',
  'coltivazioni arboree',
  'COPERTURA',
  'BOSCO'
];

console.log('🔍 SIMILARITY SCORE DEBUG\n');
console.log('='.repeat(80));

for (const input of testInputs) {
  console.log(`\n📝 Input: "${input}"`);
  console.log('-'.repeat(80));
  
  const scores = MACROUSO_CODE_MAPPINGS.map(m => ({
    desc: m.description,
    key: m.eufdCropKey,
    score: calculateSimilarity(input, m.description)
  })).sort((a, b) => b.score - a.score).slice(0, 3);
  
  for (const s of scores) {
    console.log(`  ${s.score.toFixed(2)} - "${s.desc}" → ${s.key}`);
  }
}
