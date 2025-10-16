import type { Express } from "express";
import { italianMunicipalitiesData } from "./italianMunicipalitiesData";
import type { ItalianMunicipality } from "@shared/schema";
import { googleGeocodingService } from "./googleGeocodingService";
import { ImprovedPostalCodeService } from "./improvedPostalCodeService";

// Municipality search endpoints for PLZ-based auto-fill and smart search
export function setupMunicipalityRoutes(app: Express) {
  
  // Search by postal code - Primary method for auto-fill
  app.get("/api/municipalities/by-postal-code/:postalCode", async (req, res) => {
    try {
      const { postalCode } = req.params;
      
      if (!postalCode || postalCode.length !== 5) {
        return res.status(400).json({
          error: "Postal code must be exactly 5 digits",
          example: "00100"
        });
      }

      // 🌍 GOOGLE GEOCODING API FIRST - For ALL Italian postal codes
      const googleResults = await googleGeocodingService.getMunicipalitiesByPostalCode(postalCode);
      
      if (googleResults.length > 0) {
        console.log(`🌍 GOOGLE SUCCESS: Found ${googleResults.length} municipalities for PLZ ${postalCode}`);
        console.log(`📍 GPS: ${googleResults[0].municipality}, ${googleResults[0].province} (${googleResults[0].latitude}, ${googleResults[0].longitude})`);
        return res.json({
          postalCode,
          municipalities: googleResults,
          count: googleResults.length,
          source: "google_geocoding"
        });
      }

      // Fallback to Enterprise API only if Google fails  
      const { EnterprisePostalCodeService } = await import('./enterprisePostalCodeService');
      const enterpriseService = new EnterprisePostalCodeService();
      const realResults = await enterpriseService.getMunicipalitiesByPostalCode(postalCode);
      
      if (realResults.length > 0) {
        console.log(`🏢 ENTERPRISE FALLBACK: Found ${realResults.length} municipalities for PLZ ${postalCode}`);
        return res.json({
          postalCode,
          municipalities: realResults,
          count: realResults.length,
          source: "enterprise_fallback"
        });
      }

      // Final fallback to ISTAT data
      const municipalities = italianMunicipalitiesData.filter(
        m => m.postalCode === postalCode
      );

      if (municipalities.length === 0) {
        // Try IMPROVED postal code service with smart correction as final fallback
        const improvedService = new ImprovedPostalCodeService();
        const improvedResults = await improvedService.getMunicipalitiesByPostalCode(postalCode);
        
        if (improvedResults.length > 0) {
          console.log(`✅ Found ${improvedResults.length} municipalities via improved service for PLZ ${postalCode}`);
          return res.json({
            postalCode,
            municipalities: improvedResults,
            count: improvedResults.length,
            source: "improved_external_api"
          });
        }
        
        // Final fallback - return error
        return res.status(404).json({
          error: "No municipalities found for this postal code",
          postalCode
        });
      }

      // Sort by population descending (largest city first)
      const sortedResults = municipalities.sort((a, b) => (b.population || 0) - (a.population || 0));

      res.json({
        postalCode,
        municipalities: sortedResults,
        count: sortedResults.length,
        source: "istat_fallback"
      });
    } catch (error) {
      console.error("Error searching municipalities by postal code:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Search by municipality name - Fallback method for manual search
  app.get("/api/municipalities/search", async (req, res) => {
    try {
      const { q: query, limit = 10 } = req.query;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({
          error: "Query parameter 'q' is required",
          example: "/api/municipalities/search?q=roma"
        });
      }

      const searchTerm = query.toLowerCase().trim();
      
      if (searchTerm.length < 2) {
        return res.status(400).json({
          error: "Search term must be at least 2 characters",
          provided: searchTerm.length
        });
      }

      // Fuzzy search algorithm
      const results = italianMunicipalitiesData
        .filter(municipality => {
          const municipalityLower = municipality.municipality.toLowerCase();
          
          // Exact match gets priority
          if (municipalityLower === searchTerm) return true;
          
          // Starts with search term
          if (municipalityLower.startsWith(searchTerm)) return true;
          
          // Contains search term
          if (municipalityLower.includes(searchTerm)) return true;
          
          return false;
        })
        .sort((a, b) => {
          const aLower = a.municipality.toLowerCase();
          const bLower = b.municipality.toLowerCase();
          
          // Exact match first
          if (aLower === searchTerm && bLower !== searchTerm) return -1;
          if (bLower === searchTerm && aLower !== searchTerm) return 1;
          
          // Starts with search term next
          const aStartsWith = aLower.startsWith(searchTerm);
          const bStartsWith = bLower.startsWith(searchTerm);
          if (aStartsWith && !bStartsWith) return -1;
          if (bStartsWith && !aStartsWith) return 1;
          
          // Then by population (descending)
          return (b.population || 0) - (a.population || 0);
        })
        .slice(0, parseInt(limit.toString()));

      res.json({
        query: query,
        municipalities: results,
        count: results.length,
        totalMatches: italianMunicipalitiesData.filter(m => 
          m.municipality.toLowerCase().includes(searchTerm)
        ).length
      });
    } catch (error) {
      console.error("Error searching municipalities:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get all regions - For potential regional filtering
  app.get("/api/municipalities/regions", async (req, res) => {
    try {
      const regions = Array.from(new Set(
        italianMunicipalitiesData.map(m => m.region)
      )).sort();

      res.json({
        regions,
        count: regions.length
      });
    } catch (error) {
      console.error("Error fetching regions:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Get all provinces - For potential provincial filtering
  app.get("/api/municipalities/provinces", async (req, res) => {
    try {
      const provinces = Array.from(new Set(
        italianMunicipalitiesData.map(m => ({ code: m.province, region: m.region }))
          .map(p => JSON.stringify(p))
      ))
        .map(p => JSON.parse(p))
        .sort((a, b) => a.code.localeCompare(b.code));

      res.json({
        provinces,
        count: provinces.length
      });
    } catch (error) {
      console.error("Error fetching provinces:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // NEW: Search municipality by cadastral code - AUTO-FILL FEATURE
  app.get("/api/municipalities/by-cadastral/:cadastralCode", async (req, res) => {
    try {
      const { cadastralCode } = req.params;
      
      if (!cadastralCode || cadastralCode.length !== 4) {
        return res.status(400).json({ 
          error: "Cadastral code must be exactly 4 characters",
          example: "H501"
        });
      }

      const upperCadastralCode = cadastralCode.toUpperCase();

      // Find municipality by cadastral code
      const municipality = italianMunicipalitiesData.find(
        (m) => m.cadastralCode === upperCadastralCode
      );

      if (!municipality) {
        return res.status(404).json({ 
          error: "Municipality not found for cadastral code",
          cadastralCode: upperCadastralCode
        });
      }

      res.json(municipality);
    } catch (error) {
      console.error("Error searching municipality by cadastral code:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Health check endpoint
  app.get("/api/municipalities/health", async (req, res) => {
    res.json({
      status: "healthy",
      totalMunicipalities: italianMunicipalitiesData.length,
      availableEndpoints: [
        "GET /api/municipalities/by-postal-code/:postalCode",
        "GET /api/municipalities/search?q=searchTerm&limit=10",
        "GET /api/municipalities/by-cadastral/:cadastralCode",
        "GET /api/municipalities/regions",
        "GET /api/municipalities/provinces",
        "GET /api/municipalities/health"
      ]
    });
  });
}