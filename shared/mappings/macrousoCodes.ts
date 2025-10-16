/**
 * Official SIAN Macrouso codes (hierarchical land-use classification)
 * Source: "Technische Spezifikation und konsolidierte Liste der landwirtschaftlichen Bodennutzungscodes für Italien"
 */

export interface MacrousoMapping {
  code: string;
  description: string;
  eufdCode: string;
  confidence: number;
  allowedOccupationFamilies?: string[]; // For validation
}

export const MACROUSO_CODES: Record<string, MacrousoMapping> = {
  '040': {
    code: '040',
    description: 'Superfici seminabili (Ackerflächen)',
    eufdCode: 'frumento', // ✅ FIXED: Default cereal for generic arable land
    confidence: 1.0,
    allowedOccupationFamilies: ['cereali', 'erbacee', 'oleaginose', 'leguminose'],
  },
  '060': {
    code: '060',
    description: 'Colture pluriennali (Mehrjährige Kulturen)',
    eufdCode: 'melo', // ✅ FIXED: Default tree crop (was 'frutteto')
    confidence: 0.8,
    allowedOccupationFamilies: ['vite', 'olivo', 'frutteto', 'agrumi'],
  },
  '070': {
    code: '070',
    description: 'Risaia (Reisfeld)',
    eufdCode: 'riso', // ✅ FIXED: Specific rice key
    confidence: 1.0,
    allowedOccupationFamilies: ['riso'],
  },
  '080': {
    code: '080',
    description: 'Prati e pascoli (Wiesen und Weiden)',
    eufdCode: 'prato', // ✅ ALREADY CORRECT
    confidence: 1.0,
    allowedOccupationFamilies: ['prato', 'pascolo', 'foraggere'],
  },
  '650': {
    code: '650',
    description: 'Boschi (Wälder)',
    eufdCode: 'boschi', // ✅ ALREADY CORRECT
    confidence: 1.0,
    allowedOccupationFamilies: ['bosco', 'forestale'],
  },
  '660': {
    code: '660',
    description: 'Manufatti (Gebäude/Bauwerke)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '666': {
    code: '666',
    description: 'Seminativo da fotointerpretazione',
    eufdCode: 'frumento', // ✅ FIXED: Default cereal
    confidence: 0.9,
    allowedOccupationFamilies: ['cereali', 'erbacee'],
  },
  '690': {
    code: '690',
    description: 'Acque (Gewässer)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '770': {
    code: '770',
    description: 'USO NON AGRICOLO - AREE NON COLTIVABILI (Nicht kultivierbare Flächen)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '780': {
    code: '780',
    description: 'Elementi caratteristici del paesaggio',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '840': {
    code: '840',
    description: 'Uso non agricolo - Tare ed incolti',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '880': {
    code: '880',
    description: 'Uso non agricolo - Fabbricati',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '10001': {
    code: '10001',
    description: 'Equini (Pferdeartige)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '10002': {
    code: '10002',
    description: 'Bovini/bufalini (Rinder/Büffel)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '10003': {
    code: '10003',
    description: 'Ovini (Schafe)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '10004': {
    code: '10004',
    description: 'Caprini (Ziegen)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '10005': {
    code: '10005',
    description: 'Suini (Schweine)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
  '10006': {
    code: '10006',
    description: 'Avicoli (Geflügel)',
    eufdCode: 'excluded',
    confidence: 1.0,
  },
};
