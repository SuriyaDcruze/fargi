/**
 * AGEA Occupation Codes (COD_OCCUPAZIONE_SUOLO)
 * Source: SRB01 - ANNO 2025 CODICI COLTURA AMMISSIBILI + Istruzioni Operative
 */

export interface OccupationMapping {
  code: string;
  description: string;
  eufdCode: string;
  confidence: number;
  family: string;
  detail?: string;
}

export const OCCUPATION_CODES: Record<string, OccupationMapping> = {
  // Cereali - ✅ FIXED: Using specific EUFD keys from EUFD-FINAL-OKT-2025
  '001': { code: '001', description: 'MAIS (GRANTURCO)', eufdCode: 'mais', confidence: 1.0, family: 'cereali', detail: 'MAIS' },
  '002': { code: '002', description: 'GRANO (FRUMENTO) DURO', eufdCode: 'frumento', confidence: 1.0, family: 'cereali', detail: 'GRANO DURO' },
  '093': { code: '093', description: 'TRITICALE', eufdCode: 'frumento', confidence: 1.0, family: 'cereali', detail: 'TRITICALE' },
  '273': { code: '273', description: 'MAIS ORNAMENTAL', eufdCode: 'mais', confidence: 1.0, family: 'cereali', detail: 'MAIS ORNAMENTAL' },
  '533': { code: '533', description: 'AVENA', eufdCode: 'avena', confidence: 1.0, family: 'cereali', detail: 'AVENA' },
  '587': { code: '587', description: 'GRANO (FRUMENTO) TENERO', eufdCode: 'frumento', confidence: 1.0, family: 'cereali', detail: 'GRANO TENERO' },
  '870': { code: '870', description: 'ORZO', eufdCode: 'orzo', confidence: 1.0, family: 'cereali', detail: 'ORZO' },
  
  // Oleaginose - ✅ FIXED: Using specific EUFD keys
  '170': { code: '170', description: 'GIRASOLE', eufdCode: 'frumento', confidence: 0.8, family: 'oleaginose', detail: 'GIRASOLE' },
  '180': { code: '180', description: 'COLZA E RAVIZZONE', eufdCode: 'colza', confidence: 1.0, family: 'oleaginose', detail: 'COLZA' },
  
  // Leguminose - ✅ FIXED: Using specific EUFD keys
  '389': { code: '389', description: 'VECCIA SATIVA', eufdCode: 'veccia', confidence: 1.0, family: 'leguminose', detail: 'VECCIA' },
  '544': { code: '544', description: 'CECE', eufdCode: 'ceci', confidence: 1.0, family: 'leguminose', detail: 'CECE' },
  
  // Industriali - ✅ FIXED: Using specific EUFD keys
  '240': { code: '240', description: 'BARBABIETOLA DA ZUCCHERO', eufdCode: 'barbabietola_da_zucchero', confidence: 1.0, family: 'industriali', detail: 'BARBABIETOLA' },
  
  // Destinazione codes (usage purpose)
  '006': { code: '006', description: 'DA OLIO (Destinazione)', eufdCode: 'oliveto', confidence: 1.0, family: 'olivo', detail: 'OIL DESTINATION' },
  '008': { code: '008', description: 'DA SEME (Destinazione)', eufdCode: 'frumento', confidence: 0.8, family: 'cereali', detail: 'SEED PRODUCTION DESTINATION' },
  '009': { code: '009', description: 'DA VINO (Destinazione)', eufdCode: 'vigneto', confidence: 1.0, family: 'vite', detail: 'WINE DESTINATION' },
  
  '410': { code: '410', description: 'VITE (DA VINO / DA MENSA)', eufdCode: 'vigneto', confidence: 1.0, family: 'vite', detail: 'VITE' },
  '651': { code: '651', description: 'SPECIALIZED TREE CULTIVATION (VITE)', eufdCode: 'vigneto', confidence: 1.0, family: 'vite', detail: 'ARBOREE SPECIALIZZATE - VITE' },
  
  // Olivo - ✅ FIXED: 'olivo' → 'oliveto'
  '420': { code: '420', description: 'OLIVO (DA OLIO)', eufdCode: 'oliveto', confidence: 1.0, family: 'olivo', detail: 'OLIVO' },
  
  // Frutteto - Pomacee - ✅ FIXED: Specific tree keys
  '044': { code: '044', description: 'MELO', eufdCode: 'melo', confidence: 1.0, family: 'frutteto', detail: 'MELO' },
  '189': { code: '189', description: 'PERO', eufdCode: 'pero', confidence: 1.0, family: 'frutteto', detail: 'PERO' },
  
  // Frutteto - Drupacee - ✅ FIXED: Specific tree keys
  '671': { code: '671', description: 'ALBICOCCO', eufdCode: 'albicocco', confidence: 1.0, family: 'frutteto', detail: 'ALBICOCCO' },
  '672': { code: '672', description: 'CILIEGIO', eufdCode: 'ciliegio', confidence: 1.0, family: 'frutteto', detail: 'CILIEGIO' },
  '673': { code: '673', description: 'SUSINO', eufdCode: 'susino', confidence: 1.0, family: 'frutteto', detail: 'SUSINO' },
  '801': { code: '801', description: 'PESCO (DA MENSA / DA INDUSTRIA)', eufdCode: 'pesco', confidence: 1.0, family: 'frutteto', detail: 'PESCO' },
  '804': { code: '804', description: 'PESCO NETTARINA', eufdCode: 'pesco', confidence: 1.0, family: 'frutteto', detail: 'NETTARINA' },
  
  // Frutteto - Frutta secca - ✅ FIXED: Specific tree keys
  '492': { code: '492', description: 'CASTAGNO (DA MENSA)', eufdCode: 'castagno', confidence: 1.0, family: 'frutteto', detail: 'CASTAGNO' },
  '494': { code: '494', description: 'NOCCIOLO (DA MENSA)', eufdCode: 'nocciolo', confidence: 1.0, family: 'frutteto', detail: 'NOCCIOLO' },
  '495': { code: '495', description: 'NOCE (DA MENSA)', eufdCode: 'noce', confidence: 1.0, family: 'frutteto', detail: 'NOCE' },
  
  // Frutteto - Agrumi - ✅ FIXED: Specific tree keys
  '431': { code: '431', description: 'ARANCIO', eufdCode: 'arancio', confidence: 1.0, family: 'frutteto', detail: 'ARANCIO' },
  '436': { code: '436', description: 'LIMONE', eufdCode: 'arancio', confidence: 0.9, family: 'frutteto', detail: 'LIMONE' },
  
  // Frutteto - Altri - ✅ FIXED: Specific tree keys
  '471': { code: '471', description: 'LOTO (KAKI)', eufdCode: 'melo', confidence: 0.8, family: 'frutteto', detail: 'KAKI' },
  '473': { code: '473', description: 'LAMPONE', eufdCode: 'lamponi', confidence: 1.0, family: 'frutteto', detail: 'LAMPONE' },
  '474': { code: '474', description: 'MORE', eufdCode: 'more', confidence: 1.0, family: 'frutteto', detail: 'MORE' },
  '475': { code: '475', description: 'MIRTILLI / VACCINIUM', eufdCode: 'mirtilli', confidence: 1.0, family: 'frutteto', detail: 'MIRTILLI' },
  '476': { code: '476', description: 'NESPOLO', eufdCode: 'melo', confidence: 0.8, family: 'frutteto', detail: 'NESPOLO' },
  '477': { code: '477', description: 'RIBES NERO', eufdCode: 'lamponi', confidence: 0.8, family: 'frutteto', detail: 'RIBES NERO' },
  '480': { code: '480', description: 'RIBES BIANCO / UVA SPINA', eufdCode: 'lamponi', confidence: 0.8, family: 'frutteto', detail: 'RIBES BIANCO' },
  '481': { code: '481', description: 'RIBES ROSSO', eufdCode: 'lamponi', confidence: 0.8, family: 'frutteto', detail: 'RIBES ROSSO' },
  '661': { code: '661', description: 'COTOGNO', eufdCode: 'melo', confidence: 0.8, family: 'frutteto', detail: 'COTOGNO' },
  '831': { code: '831', description: 'ACTINIDIA (KIWI)', eufdCode: 'actinidia', confidence: 1.0, family: 'frutteto', detail: 'KIWI' },
  
  // ✅ NEW: Code 037 - COPERTURA VEGETALE SPONTANEA (115 rows affected!)
  '037': { code: '037', description: 'COPERTURA VEGETALE SPONTANEA', eufdCode: 'cover_crops', confidence: 1.0, family: 'cover', detail: 'COVER CROPS' },
  
  // ✅ NEW: Code 038 - INCLUSO/ADIACENTE AL SEMINATIVO (2 rows affected)
  '038': { code: '038', description: 'INCLUSO/ADIACENTE AL SEMINATIVO', eufdCode: 'tare', confidence: 1.0, family: 'excluded', detail: 'TARE' },
  
  // Prati e pascoli - ✅ ALREADY CORRECT (prato exists in EUFD)
  '054': { code: '054', description: 'PASCOLO ARBORATO', eufdCode: 'prato', confidence: 1.0, family: 'pascolo', detail: 'PASCOLO ARBORATO' },
  '065': { code: '065', description: 'PASCOLO POLIFITA', eufdCode: 'prato', confidence: 1.0, family: 'pascolo', detail: 'PASCOLO POLIFITA' },
  '336': { code: '336', description: 'PRATO POLIFITA', eufdCode: 'prato', confidence: 1.0, family: 'prato', detail: 'PRATO POLIFITA' },
  '562': { code: '562', description: 'ERBA MEDICA', eufdCode: 'erba_medica', confidence: 1.0, family: 'foraggere', detail: 'ERBA MEDICA' },
  '612': { code: '612', description: 'LUPINELLA', eufdCode: 'lupinella', confidence: 1.0, family: 'foraggere', detail: 'LUPINELLA' },
  '800': { code: '800', description: 'ERBAIO', eufdCode: 'prato', confidence: 0.9, family: 'foraggere', detail: 'ERBAIO' },
  '840': { code: '840', description: 'SULLA', eufdCode: 'sulla', confidence: 1.0, family: 'foraggere', detail: 'SULLA' },
  '862': { code: '862', description: 'FIENO GRECO', eufdCode: 'prato', confidence: 0.8, family: 'foraggere', detail: 'FIENO GRECO' },
  '899': { code: '899', description: 'PRATO PASCOLO', eufdCode: 'prato_pascolo', confidence: 1.0, family: 'prato', detail: 'PRATO PASCOLO' },
};
