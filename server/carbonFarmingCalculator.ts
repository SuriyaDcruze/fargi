import { CarbonFarmingParcel } from '../shared/schema';
import { 
  getCropByKey, 
  getCO2BaseRate, 
  getCO2RateAndUnit, 
  calculateCO2Absorption,
  DEFAULT_CROP_CATALOG 
} from '../shared/EUFD-FINAL-OKT-2025';

// =============================================================================
// SINGLE SOURCE OF TRUTH: All CO₂ rates now come from shared/cropCatalog.ts
// =============================================================================

// Helper function to determine calculation type from crop data
function getCalculationType(cropKey: string): 'per_hectare' | 'per_tree' {
  const crop = getCropByKey(cropKey);
  // ✅ FIX: Catalog uses 'plant' not 'per_plant'!
  return crop?.unit === 'plant' ? 'per_tree' : 'per_hectare';
}

interface CO2CalculationResult {
  co2Base: number;
  co2AfterBuffer: number;
  co2Certifiable: number;
  calculationType: 'per_hectare' | 'per_tree';
  formula: string;
  details: {
    rate: number;
    unit: string;
    quantity: number;
    bufferDeduction: number;
    guaranteeFundDeduction: number;
  };
}

export class CarbonFarmingCalculator {
  /**
   * Calculate CO2 absorption for a parcel according to EUFD2025-001
   * NOW USING SINGLE SOURCE OF TRUTH: shared/cropCatalog.ts
   */
  calculateParcelCO2(parcel: {
    cropType: string;
    cropCategory: string;
    surfaceHa?: number | string | null;
    treeCount?: number | null;
    plantCount?: number | null;
  }): CO2CalculationResult | null {
    const crop = getCropByKey(parcel.cropType);
    
    if (!crop) {
      console.warn(`❌ No crop found for: ${parcel.cropType}. Available crops: ${DEFAULT_CROP_CATALOG.crops.length} total including noce, castagno`);
      return null;
    }

    const calculationType = getCalculationType(parcel.cropType);
    let co2Base = 0;
    let quantity = 0;
    let unit = '';
    let formula = '';

    if (calculationType === 'per_tree') {
      // Per-plant calculation (noce, castagno, etc.)
      const plants = parcel.treeCount || parcel.plantCount || 0;
      quantity = plants;
      unit = 'plants';
      
      // ✅ FIXED: No kg→tonnes conversion needed - shared catalog already in tonnes
      co2Base = plants * crop.baseRateTons;
      formula = `${plants} plants × ${crop.baseRateTons} t/plant`;
      console.log(`🌱 PER-PLANT CALC: ${parcel.cropType} - ${plants} plants × ${crop.baseRateTons}t = ${co2Base}t CO₂`);
    } else {
      // Per hectare calculation
      const hectares = typeof parcel.surfaceHa === 'string' 
        ? parseFloat(parcel.surfaceHa) 
        : (parcel.surfaceHa || 0);
      
      quantity = hectares;
      unit = 'ha';
      
      co2Base = hectares * crop.baseRateTons;
      formula = `${hectares.toFixed(4)} ha × ${crop.baseRateTons} t/ha`;
      console.log(`🌾 PER-HECTARE CALC: ${parcel.cropType} - ${hectares}ha × ${crop.baseRateTons}t/ha = ${co2Base}t CO₂`);
    }

    // Apply EUFD2025-001 deductions
    const bufferDeduction = co2Base * 0.02; // 2% safety buffer
    const co2AfterBuffer = co2Base - bufferDeduction;
    
    const guaranteeFundDeduction = co2AfterBuffer * 0.05; // 5% guarantee fund
    const co2Certifiable = co2AfterBuffer - guaranteeFundDeduction;

    return {
      co2Base: Math.round(co2Base * 10000) / 10000, // 4 decimal places
      co2AfterBuffer: Math.round(co2AfterBuffer * 10000) / 10000,
      co2Certifiable: Math.round(co2Certifiable * 10000) / 10000,
      calculationType,
      formula,
      details: {
        rate: crop.baseRateTons,
        unit,
        quantity,
        bufferDeduction: Math.round(bufferDeduction * 10000) / 10000,
        guaranteeFundDeduction: Math.round(guaranteeFundDeduction * 10000) / 10000
      }
    };
  }

  /**
   * Calculate total CO2 for a project (sum of all parcels)
   */
  calculateProjectTotalCO2(parcels: Array<{
    co2Base?: number | string | null;
    co2AfterBuffer?: number | string | null;
    co2Certifiable?: number | string | null;
  }>): {
    totalCo2Base: number;
    totalCo2AfterBuffer: number;
    totalCo2Certifiable: number;
    parcelCount: number;
  } {
    let totalCo2Base = 0;
    let totalCo2AfterBuffer = 0;
    let totalCo2Certifiable = 0;
    let parcelCount = 0;

    for (const parcel of parcels) {
      if (parcel.co2Base) {
        const base = typeof parcel.co2Base === 'string' 
          ? parseFloat(parcel.co2Base) 
          : parcel.co2Base;
        totalCo2Base += base;
        parcelCount++;
      }
      
      if (parcel.co2AfterBuffer) {
        const afterBuffer = typeof parcel.co2AfterBuffer === 'string'
          ? parseFloat(parcel.co2AfterBuffer)
          : parcel.co2AfterBuffer;
        totalCo2AfterBuffer += afterBuffer;
      }
      
      if (parcel.co2Certifiable) {
        const certifiable = typeof parcel.co2Certifiable === 'string'
          ? parseFloat(parcel.co2Certifiable)
          : parcel.co2Certifiable;
        totalCo2Certifiable += certifiable;
      }
    }

    return {
      totalCo2Base: Math.round(totalCo2Base * 100) / 100, // 2 decimal places for totals
      totalCo2AfterBuffer: Math.round(totalCo2AfterBuffer * 100) / 100,
      totalCo2Certifiable: Math.round(totalCo2Certifiable * 100) / 100,
      parcelCount
    };
  }

  /**
   * Update parcel with calculated CO2 values
   */
  enrichParcelWithCO2(parcel: any): any {
    const calculation = this.calculateParcelCO2(parcel);
    
    if (!calculation) {
      return parcel;
    }

    return {
      ...parcel,
      calculationType: calculation.calculationType,
      co2Base: calculation.co2Base.toString(),
      co2AfterBuffer: calculation.co2AfterBuffer.toString(),
      co2Certifiable: calculation.co2Certifiable.toString(),
      co2AbsorptionRate: calculation.details.rate.toString(),
      annualCO2Absorption: calculation.co2Certifiable // Use certifiable as the final annual value
    };
  }

  /**
   * Get CO2 rate information for a crop type
   * NOW USING SINGLE SOURCE OF TRUTH: shared/cropCatalog.ts
   */
  getCO2RateInfo(cropType: string, cropCategory: string): {
    rate: number;
    unit: string;
    calculationType: 'per_hectare' | 'per_tree';
  } | null {
    const rateInfo = getCO2RateAndUnit(cropType);
    
    if (!rateInfo) {
      console.warn(`❌ No CO₂ rate info found for crop: ${cropType}`);
      return null;
    }

    const calculationType = getCalculationType(cropType);
    const unit = calculationType === 'per_tree' ? 'tonnes/plant/year' : 'tonnes/ha/year';

    return {
      rate: rateInfo.rate,
      unit,
      calculationType
    };
  }

  /**
   * Validate if manual tree count is needed
   * NOW USES ACTUAL CROP DATA FROM CATALOG
   */
  needsTreeCount(cropType: string): boolean {
    const crop = getCropByKey(cropType);
    // ✅ FIX: Catalog uses 'plant' not 'per_plant'!
    return crop?.unit === 'plant' || false;
  }
  
  /**
   * COMPATIBILITY: Legacy getCO2BaseRate function
   * Routes existing server calls to shared catalog
   */
  getCO2BaseRate(cropType: string): number {
    return getCO2BaseRate(cropType);
  }
}

// Export singleton instance
export const carbonFarmingCalculator = new CarbonFarmingCalculator();