# 🌾 FEHLENDE AGEA-SYNONYME - Vorschlag für textSynonyms.ts

## PRIORITÄT 1: Häufige AGEA-Kulturen (FEHLEN komplett)

### Getreide & Cereali
```typescript
'grano_duro': { eufdCode: 'frumento', confidence: 1.0, detail: 'Hard wheat' },
'grano_tenero': { eufdCode: 'frumento', confidence: 1.0, detail: 'Soft wheat' },
'triticale': { eufdCode: 'frumento', confidence: 0.9, detail: 'Wheat-rye hybrid' },
```

### Foraggere (Futterpflanzen) - KRITISCH FEHLT!
```typescript
'foraggere': { eufdCode: 'erba_medica', confidence: 0.8, detail: 'Fodder crops' },
'sulla': { eufdCode: 'erba_medica', confidence: 0.9, detail: 'Sulla fodder' },
'lupinella': { eufdCode: 'trifoglio', confidence: 0.9, detail: 'Sainfoin fodder' },
'loietto': { eufdCode: 'prato', confidence: 0.9, detail: 'Ryegrass' },
'festuca': { eufdCode: 'prato', confidence: 0.9, detail: 'Fescue grass' },
'loglio': { eufdCode: 'prato', confidence: 0.9, detail: 'Darnel grass' },
```

### Orticole industriali - AGEA-spezifisch
```typescript
'bietola': { eufdCode: 'barbabietola_da_zucchero', confidence: 0.95, detail: 'Beet' },
'bietola_da_costa': { eufdCode: 'spinacio', confidence: 0.9, detail: 'Chard' },
'bietola_da_foraggio': { eufdCode: 'barbabietola_da_zucchero', confidence: 0.9, detail: 'Fodder beet' },
'radicchio': { eufdCode: 'insalata', confidence: 0.95, detail: 'Radicchio' },
'indivia': { eufdCode: 'insalata', confidence: 0.95, detail: 'Endive' },
'scarola': { eufdCode: 'insalata', confidence: 0.95, detail: 'Escarole' },
'valeriana': { eufdCode: 'insalata', confidence: 0.95, detail: 'Corn salad' },
'rucola': { eufdCode: 'insalata', confidence: 0.95, detail: 'Arugula' },
```

### Frutta specializzata
```typescript
'fico': { eufdCode: 'melo', confidence: 0.8, detail: 'Fig tree - mapped to apple' },
'gelso': { eufdCode: 'melo', confidence: 0.8, detail: 'Mulberry - mapped to apple' },
'nespolo': { eufdCode: 'melo', confidence: 0.9, detail: 'Medlar tree' },
'azzeruolo': { eufdCode: 'melo', confidence: 0.8, detail: 'Azarole - mapped to apple' },
'corniolo': { eufdCode: 'melo', confidence: 0.8, detail: 'Cornelian cherry' },
'sorbo': { eufdCode: 'melo', confidence: 0.8, detail: 'Service tree' },
'cotogno': { eufdCode: 'melo', confidence: 0.9, detail: 'Quince tree' },
```

### Frutta secca (Nuts)
```typescript
'frutta_secca': { eufdCode: 'nocciolo', confidence: 0.8, detail: 'Generic nuts' },
'noci': { eufdCode: 'noce', confidence: 1.0, detail: 'Walnuts' },
'nocciole': { eufdCode: 'nocciolo', confidence: 1.0, detail: 'Hazelnuts' },
'mandorle': { eufdCode: 'mandorlo', confidence: 1.0, detail: 'Almonds' },
'pistacchi': { eufdCode: 'pistacchio', confidence: 1.0, detail: 'Pistachios' },
'arachidi': { eufdCode: 'nocciolo', confidence: 0.8, detail: 'Peanuts mapped to hazelnuts' },
```

## PRIORITÄT 2: AGEA-spezifische Terminologie

### Erbacee (Krautgewächse)
```typescript
'erbacee': { eufdCode: 'frumento', confidence: 0.7, detail: 'Herbaceous crops - default wheat' },
'erbacee_da_seme': { eufdCode: 'colza', confidence: 0.8, detail: 'Seed herbaceous' },
'erbacee_proteiche': { eufdCode: 'fagiolo', confidence: 0.9, detail: 'Protein herbaceous' },
```

### Set-aside & Riposo
```typescript
'set_aside': { eufdCode: 'prato', confidence: 0.7, detail: 'Fallow land' },
'riposo': { eufdCode: 'prato', confidence: 0.7, detail: 'Resting land' },
'maggese': { eufdCode: 'prato', confidence: 0.7, detail: 'Fallow' },
```

### Colture energetiche (Energie-Pflanzen)
```typescript
'colture_energetiche': { eufdCode: 'colza', confidence: 0.8, detail: 'Energy crops' },
'miscanto': { eufdCode: 'bambu', confidence: 0.9, detail: 'Miscanthus energy crop' },
'panico': { eufdCode: 'sorgo', confidence: 0.9, detail: 'Switchgrass' },
'cardo': { eufdCode: 'colza', confidence: 0.8, detail: 'Cardoon' },
```

## PRIORITÄT 3: Regionale Varianten (Dialekte)

### Süditalienische Varianten
```typescript
'grano_saraceno': { eufdCode: 'frumento', confidence: 0.8, detail: 'Buckwheat' },
'cima_di_rapa': { eufdCode: 'cima_di_rapa', confidence: 1.0, detail: 'Turnip greens' },
'broccolo_romanesco': { eufdCode: 'cavolo', confidence: 0.95, detail: 'Romanesco broccoli' },
'cavolo_nero': { eufdCode: 'cavolo', confidence: 1.0, detail: 'Black cabbage' },
'cavolo_verza': { eufdCode: 'cavolo', confidence: 1.0, detail: 'Savoy cabbage' },
```

### Norditalienische Varianten  
```typescript
'granoturco': { eufdCode: 'mais', confidence: 1.0, detail: 'Corn (Northern Italy)' },
'melica': { eufdCode: 'mais', confidence: 1.0, detail: 'Corn (Veneto dialect)' },
'formentone': { eufdCode: 'mais', confidence: 1.0, detail: 'Corn (Lombardy dialect)' },
```

## IMPLEMENTIERUNGS-EMPFEHLUNG

**Sofort hinzufügen (kritisch für AGEA):**
1. Foraggere-Gruppe (fehlt komplett!)
2. Grano duro/tenero (sehr häufig)
3. Frutta secca mit Pluralformen
4. Orticole wie Radicchio, Rucola

**Später erweitern:**
- Energie-Pflanzen (weniger häufig)
- Dialekt-Varianten (für spezielle Regionen)

---

**WICHTIG:** Alle vorgeschlagenen `eufdCode` existieren bereits in `EUFD-FINAL-OKT-2025.ts`!
