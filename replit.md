# Overview

This project is a CO2 certification and company management platform for Fagri Digital. It manages CO2 projects, company registrations, digital contracts, and blockchain-verified documentation to track CO2 emissions and ensure compliance, leveraging blockchain for immutable record-keeping.

**Core Capabilities:**
- CO2 Project Management (application to certification).
- Digital Contract System with blockchain verification.
- Company Asset Management (terreni, fabbricati, veicoli).
- KYC Certification (EUFD2025-001 standard).
- Mitigation Assessment for compliance.
- Document Management with digital verification.
- Blockchain Integration (G8Chain) for immutable records.

# User Preferences

Preferred communication style: Simple, everyday language in Italian or English (platform supports these languages only).
CRITICAL USER FEEDBACK: Fix one issue at a time, verify changes work before claiming success, never make false statements about functionality.

## MANDATORY AGENT PROTOCOL (NON-NEGOTIABLE)
**CRITICAL RULE: NEVER ACT WITHOUT VERIFICATION - This protocol is BINDING for ALL agents**
**CRITICAL RULE: NEVER LIE OR DECEIVE - Always tell the truth about system status and functionality**
**CRITICAL RULE: USER MAKES ALL DECISIONS - Agent only executes after explicit user approval**
**CRITICAL RULE: NO AUTONOMOUS ACTIONS - Agent must NOT take actions without explicit user permission**
**CRITICAL RULE: NO SUBAGENT DELEGATION - No subagent tasks without explicit user approval**

### 🚨 BEFORE ANY DATABASE/USER CHANGES:
1. **ALWAYS verify current user session FIRST:**
   ```sql
   SELECT id, email, role FROM users WHERE email = '[current_session_email]';
   ```
2. **ALWAYS check who owns what data:**
   ```sql
   SELECT created_by, company_name FROM companies WHERE [relevant_condition];
   ```
3. **NEVER assume user IDs - ALWAYS verify from session/database**
4. **ASK USER FOR CONFIRMATION before any data ownership changes**

### 🎯 SYSTEMATIC TROUBLESHOOTING MANDATORY:
- Step 1: Analyze user's screenshot/description
- Step 2: Check API logs for actual user session
- Step 3: Verify database state matches expectations
- Step 4: DISCUSS with user before making changes
- Step 5: Make targeted fix, not blind changes

### 🛡️ COMMUNICATION FIRST PRINCIPLE:
- "I see you're experiencing [X]. Let me check who you're logged in as..."
- "Before I make changes, can you confirm you're logged in as [email]?"
- "I found the issue: [specific problem]. Should I fix it by [specific action]?"
- NEVER proceed with user/data changes without explicit user confirmation

**Violation of this protocol causes system corruption and user frustration. This is MANDATORY.**
Platform deployment: Will be deployed on own servers (not Replit hosting).
Branding requirements: No Replit references in UI - use generic authentication terms.
Target audience: Internal Fagri Digital employee platform only.
Design preference: Clean, serious, professional design only. No gamification features, no excessive icons, no emojis in production interface. Must maintain UBS banking-level professionalism. Regional Overview uses professional abbreviations (CF: for Carbon Farming, RE: for Renewable Energy) instead of emojis. Color scheme preserved for "good feeling" (emerald, blue, amber, orange, purple).
Performance Solution: Use `window.history.pushState` with `PopStateEvent` for instant client-side navigation.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite.
- **UI Library**: Shadcn/ui components with Radix UI primitives and Tailwind CSS.
- **Routing**: Wouter for client-side routing, enhanced with `window.history.pushState` for instant client-side navigation.
- **State Management**: TanStack Query (React Query) for server state.
- **Forms**: React Hook Form with Zod validation.
- **Internationalization**: Custom hook-based language switching (Italian and English).
- **UI/UX Decisions**: Professional banking-inspired aesthetic with white backgrounds, subtle borders (emerald, blue, indigo, orange, purple), shadow effects, two-row layouts, and gradient input fields. Minimal use of G8Chain branding. Certificates designed with a professional blue color scheme, premium MIT-level visual experience, and print optimization using CSS Print Media Queries.

## Backend Architecture
- **Runtime**: Node.js with Express.js server.
- **Language**: TypeScript with ES modules.
- **Database ORM**: Drizzle ORM for type-safe database operations.
- **API Design**: RESTful API endpoints with authentication middleware.
- **File Structure**: Monorepo structure with shared schema between client and server.

## Authentication System
- **Provider**: Email-based role detection with localStorage session management.
- **Authorization**: 4-tier role-based access control (Admin, Team, Certification, Project accounts).
- **Strategy**: Single login with automatic dashboard routing based on user role.
- **Digital Fingerprint**: Auto-generated format `FAGRI-DF-YYYY-MM-XXXXXXXX` for document signing and activity tracking. Database field: `alphag8IdKey` (legacy naming, refers to Digital Fingerprint).

## Database Schema
- **Core Entities**: Users, Companies, Company Assets, Projects, Project Activities, Employee Invitations, Sessions.
- **Company Asset Management**: Dynamic management of assets (terreni, fabbricati, veicoli), becoming read-only after blockchain report generation.
  - **Asset Lock Security**: Three-layer enforcement prevents modifications after blockchain certification:
    1. **UI Layer**: Warning banner + disabled add/remove buttons + hidden save buttons
    2. **Props Layer**: `assetsLocked` boolean passed from CompanyDetails to AssetsManagementForm
    3. **API Layer**: Server-side 423 Locked status with security logging on all asset mutation endpoints

## File Upload Integration
- **Primary Storage**: Google Cloud Storage.
- **Upload Interface**: Uppy.js components.

## Blockchain Report System
- **Standards**: ISO 14064-1:2018 and UNI EN ISO 14001:2015 compliant with 12-month validity.
- **Traceability**: Fagri employee's digital fingerprint for audit trail.
- **Documentation**: Comprehensive asset documentation.
- **Legal Framework**: Compliance with Italian regulations (D.Lgs. 152/2006, GDPR, Codice Civile Art. 2427-bis).

## Feature Specifications
- **EUFD2025-001 CO2 CALCULATION ENGINE**: Implements precise CO2 calculation with fixed 0.53 kg CO₂/kWh multiplier, Prospetto D.1 energy production values, 2% safety factor, and 5% Fondo di Garanzia deduction.
- **PDF Generation**: Uses native browser print functionality with CSS Print Media Queries for high-quality, single-page A4 PDF output.
- **MULTI-LAYER CROP RECOGNITION SYSTEM**: Production-ready Excel import system for Carbon Farming projects with intelligent crop mapping:
  - **6-Strategy Recognition Pipeline**: Exact text matching → Macrouso code lookup → Occupation code lookup → Composite pattern analysis → Fuzzy matching (Levenshtein distance) → Unrecognized fallback.
  - **Confidence Scoring (0.0-1.0)**: Exact matches = 1.0, fuzzy matches = 0.9, composite patterns = reduced by 0.1-0.15, disambiguation = capped at 0.95/0.90/0.85.
  - **Exclusion Detection**: Automatically identifies non-agricultural land (tare, acqua, fabbricati, strade) with exclusion reasons, separate from unrecognized crops.
  - **Arboree Specializzate Disambiguation**: Analyzes secondary columns (Qualità/Varietà/Destinazione) to differentiate between Uliveto, Vigneto, Frutteto with confidence capping.
  - **Manual Confirmation Workflow**: Low-confidence matches (<70%) require user verification via "Confirm" button, which upgrades confidence to 1.0 with "manual_confirmed" strategy.
  - **Recognition Diagnostics**: Each row stores confidence score, strategy used, detail message, exclusion reason, normalized value, and disambiguation flag for full transparency and audit trail.
  - **UI Transparency**: Color-coded RecognitionBadge component shows confidence levels (green ≥90%, blue 70-89%, yellow <70%, gray excluded) with tooltips revealing strategy details.
  - **Database Schema**: Extended carbonFarmingImportRows table with 6 new diagnostic fields (confidenceScore, recognitionStrategy, recognitionDetail, exclusionReason, normalizedCropValue, requiresDisambiguation).
  - **Mapping Sources**: Comprehensive Italian agricultural terminology coverage via shared/mappings/ (textSynonyms.ts, macrousoCodes.ts, occupationCodes.ts, compositePatterns.ts, exclusionReasons.ts).
  - **Excel Download Fix (Oct 2025)**: Changed from `window.open()` to `window.location.href` to preserve session cookies and prevent 401 auth errors when downloading original Excel files.

# External Dependencies

- **Database**: PostgreSQL with Neon serverless driver.
- **Authentication**: Replit OIDC service.
- **Cloud Storage**: Google Cloud Storage.
- **Session Store**: PostgreSQL-backed session storage using connect-pg-simple.
- **UI Components**: Radix UI primitives.