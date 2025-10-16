# FAGRI DIGITAL - API DOCUMENTATION
**Comprehensive REST API Reference for Swiss Server Implementation**

*Document Version: 1.0 | Date: August 20, 2025*  
*Target Environment: Production Server (Switzerland)*  
*Frontend: Replit (Connects to Swiss Backend)*

---

## SYSTEM OVERVIEW

### Authentication Model
- **Session-based Authentication** with Express Session Management
- **Role-based Access Control**: admin, team, certification, project
- **Password**: Standard for all accounts: `fagri123` (Production: implement OAuth/2FA)
- **Digital Fingerprint System**: `FAGRI-DF-YYYY-MM-XXXXXXXX` format for audit trails

### Database Requirements
- **PostgreSQL 14+** with Drizzle ORM
- **Session Storage**: connect-pg-simple (PostgreSQL-backed sessions)
- **File Storage**: Google Cloud Storage integration

---

## CORE API ENDPOINTS

### 1. AUTHENTICATION & SECURITY

#### POST `/api/auth/login`
**Purpose**: User authentication with role assignment
```json
{
  "email": "team@fagri.digital",
  "password": "fagri123"
}
```
**Response**:
```json
{
  "success": true,
  "role": "team",
  "email": "team@fagri.digital"
}
```

#### GET `/api/auth/user`
**Purpose**: Retrieve current session user
**Auth**: Required

#### POST `/api/auth/logout`
**Purpose**: Destroy session and logout
**Auth**: Required

---

### 2. COMPANY MANAGEMENT

#### GET `/api/companies`
**Purpose**: List all companies with pagination and search
**Auth**: Required
**Query Parameters**:
- `limit`: Number of results (default: 25)
- `offset`: Pagination offset (default: 0)
- `search`: Search term for company filtering

#### GET `/api/companies-in-setup`
**Purpose**: Companies currently in registration/setup process
**Auth**: Required

#### GET `/api/companies-completed`
**Purpose**: Companies with completed EUFD2025-001 certification
**Auth**: Required

#### GET `/api/companies/:id`
**Purpose**: Retrieve specific company details
**Auth**: Required

#### POST `/api/companies`
**Purpose**: Create new company registration (EUFD2025-001 compliant)
**Auth**: Required
**Payload**:
```json
{
  "representativeFirstName": "Mario",
  "representativeLastName": "Rossi",
  "representativeCodiceFiscale": "RSO....",
  "representativeEmail": "mario@example.com",
  "representativePhoneNumber": "+39...",
  "companyName": "Green Energy Solutions S.r.l.",
  "legalForm": "S.r.l.",
  "street": "Via Milano",
  "streetNumber": "123",
  "city": "Roma",
  "postalCode": "00100",
  "province": "RM",
  "country": "Italy",
  "partitaIva": "12345678901",
  "legalRepresentativeName": "Mario Rossi",
  "companyPhone": "+39...",
  "companyEmail": "info@greenEnergy.com",
  "pec": "pec@greenEnergy.com",
  "bank": "Intesa Sanpaolo",
  "iban": "IT60X0542811101000000123456",
  "bicSwift": "BCITITMM",
  "bankCity": "Roma",
  "businessSector": "Agricoltura",
  "atecoCode": "01.11.10",
  "employeeCount": "1-10",
  "voucherCode": "FAGRI2025"
}
```

#### POST `/api/companies/:id/confirm-registration`
**Purpose**: Confirm company registration (status: registration_confirmed)
**Auth**: Required

---

### 3. ASSET MANAGEMENT (EUFD2025-001)

#### GET `/api/companies/:id/assets`
**Purpose**: Retrieve all company assets (Terreni, Fabbricati, Veicoli)
**Auth**: Required

#### GET `/api/companies/:id/simple-assets`
**Purpose**: Get simplified asset list for Excel imported data
**Auth**: Required

#### POST `/api/companies/:id/assets`
**Purpose**: Save/Update company assets with blockchain immutability
**Auth**: Required
**Payload**:
```json
{
  "terreni": [
    {
      "comune": "Alcamo",
      "provincia": "Trapani",
      "foglio": "15",
      "particella": "120",
      "superficieCatastale": 1500,
      "superficieCondotta": 1500,
      "inizioConduzione": "2024-01-01",
      "fineConduzione": null,
      "formaConduzione": "proprietario",
      "dettagliGestione": "Oliveto intensivo"
    }
  ],
  "fabbricati": [
    {
      "comune": "Alcamo",
      "provincia": "Trapani",
      "foglio": "15",
      "particella": "120",
      "superficie": 200,
      "tipoEdificio": "agricolo",
      "annoCostruzione": 2010,
      "classeEnergetica": "C",
      "impiantiRinnovabili": "Fotovoltaico",
      "potenzaInstallata": "6 kW"
    }
  ],
  "veicoli": [
    {
      "targa": "ABC123DE",
      "marca": "John Deere",
      "modello": "6110M",
      "annoImmatricolazione": 2020,
      "alimentazione": "Diesel",
      "consumo": "12 L/h",
      "emissioniCO2": "320 g/kWh",
      "kmAnnualiStimati": 2000,
      "telaio": "JD123456789",
      "motore": "PowerTech 4045"
    }
  ]
}
```

#### POST `/api/companies/:id/assets/save-all`
**Purpose**: Batch save all asset entries with blockchain locking
**Auth**: Required

#### GET `/api/companies/:id/assets/status`
**Purpose**: Check if company assets are locked (blockchain immutability)
**Auth**: Required

---

### 4. BLOCKCHAIN CERTIFICATION

#### POST `/api/companies/:id/blockchain-certificate`
**Purpose**: Generate complete EUFD2025-001 blockchain certificate
**Auth**: Required
**Response**:
```json
{
  "message": "Blockchain certificate generated successfully",
  "certificate": {
    "id": "company-id-unified",
    "type": "KYC_ASSET_UNIFIED",
    "title": "EUFD2025-001 Compliance Certificate",
    "status": "active",
    "issuedAt": "2025-08-20T10:30:00.000Z",
    "validUntil": "2026-08-20T10:30:00.000Z",
    "data": {
      "kyc": { ... },
      "assets": { ... },
      "signatures": {
        "marcoLoi": { "signatureId": "ML-918187" },
        "stellaLaPorta": { "signatureId": "SLP-918187" }
      }
    }
  },
  "generatedBy": "FAGRI-DF-2025-08-ABCD1234"
}
```

#### GET `/api/companies/:id/certificates`
**Purpose**: List all certificates for a company
**Auth**: Required

#### GET `/api/companies/:id/blockchain-reports`
**Purpose**: Get blockchain reports (legacy, use certificates)
**Auth**: Required

---

### 5. MITIGATION ASSESSMENT

#### GET `/api/companies/:id/mitigation-assessment`
**Purpose**: Get mitigation assessment for company
**Auth**: Required

#### POST `/api/mitigation-assessments`
**Purpose**: Create/Save mitigation assessment (15 questions)
**Auth**: Required
**Payload**:
```json
{
  "companyId": "company-uuid",
  "assessorName": "Marco Loi",
  "assessorRole": "Team Member Fagri Digital",
  "status": "completed",
  "q1FiltriAntipolline": true,
  "q2VeicoliElettrici": false,
  "q3GestioneRifiuti": true,
  "q4CorridoiEcologici": true,
  "q5AreeProtette": false,
  "q6Riforestazione": true,
  "q7IrrigazioneEfficiente": true,
  "q8EnergieRinnovabili": true,
  "q9RiduzioneConsumo": false,
  "q10BarriereErosive": true,
  "q11AgricolturaScheme": true,
  "q12BarriereAntirumore": false,
  "q13RegolazioneTraffico": false,
  "q14MaterialiPaesaggio": true,
  "q15FasceVegetali": true,
  "totalPositiveAnswers": 10,
  "overallCompliant": true,
  "recommendationsNotes": "Company shows good environmental practices..."
}
```

---

### 6. EXCEL IMPORT (BROGLIACCIO)

#### POST `/api/import-excel`
**Purpose**: Import Italian Agricultural Register (Brogliaccio) Excel files
**Auth**: Required
**Content-Type**: multipart/form-data
**Fields**:
- `excel`: Excel file (.xls, .xlsx)
- `companyId`: UUID of target company

**Response**:
```json
{
  "success": true,
  "message": "Excel imported successfully",
  "imported": {
    "terreni": 25,
    "personName": "Giuseppe Rossi",
    "cuaaCode": "RSSGPP80A01H501X"
  }
}
```

---

### 7. VERIFICATION & SECURITY

#### POST `/api/send-verification-email`
**Purpose**: Send email verification code for company registration
**Payload**:
```json
{
  "companyEmail": "info@company.com",
  "representativeName": "Mario Rossi",
  "companyName": "Green Energy Solutions"
}
```

#### POST `/api/verify-email-code`
**Purpose**: Verify email confirmation code
**Payload**:
```json
{
  "email": "info@company.com",
  "code": "123456"
}
```

#### POST `/api/send-team-member-verification`
**Purpose**: Team member security verification for registration finalization

#### POST `/api/verify-team-member-code`
**Purpose**: Verify team member security code

---

### 8. COMPANY SETUP PROGRESS

#### GET `/api/companies/:id/setup-progress`
**Purpose**: Get current setup progress and completion status
**Auth**: Required

#### PUT `/api/companies/:id/setup-progress`
**Purpose**: Update setup progress step
**Auth**: Required

---

### 9. PAYMENT MANAGEMENT

#### GET `/api/companies/:id/payments`
**Purpose**: Get payment records for company
**Auth**: Required

#### POST `/api/payments/:id/receipt`
**Purpose**: Upload payment receipt
**Auth**: Required

---

### 10. FILE UPLOAD

#### POST `/api/upload`
**Purpose**: Upload files (images, documents)
**Auth**: Required
**Content-Type**: multipart/form-data
**File Types**: Images (JPG, PNG, etc.)
**Size Limit**: 5MB

---

## ERROR RESPONSES

All endpoints return consistent error structure:
```json
{
  "message": "Error description",
  "error": "Detailed error information"
}
```

**Standard HTTP Status Codes**:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden (Asset locked)
- `404`: Not Found
- `500`: Internal Server Error

---

## ENVIRONMENT VARIABLES REQUIRED

```bash
# Database Configuration
DATABASE_URL=postgresql://user:pass@localhost:5432/fagri
PGDATABASE=fagri
PGHOST=localhost
PGPASSWORD=your_password
PGPORT=5432
PGUSER=fagri_user

# Session Configuration
SESSION_SECRET=your-secure-session-secret

# Object Storage (Google Cloud)
DEFAULT_OBJECT_STORAGE_BUCKET_ID=fagri-storage-bucket
GOOGLE_CLOUD_STORAGE_CREDENTIALS=path/to/credentials.json

# Application Settings
NODE_ENV=production
PORT=5000
```

---

## SWISS SERVER DEPLOYMENT CHECKLIST

### ✅ Required Infrastructure:
1. **PostgreSQL 14+** with Drizzle ORM schema migration
2. **Node.js 18+** with Express.js
3. **Google Cloud Storage** bucket configuration
4. **SSL/TLS certificates** for HTTPS
5. **Session store** (PostgreSQL-backed)

### ✅ Security Requirements:
1. **Session-based authentication** with secure cookies
2. **CORS configuration** for Replit frontend
3. **Rate limiting** for API endpoints
4. **Input validation** with Zod schemas
5. **SQL injection protection** via Drizzle ORM

### ✅ Compliance Features:
1. **EUFD2025-001 standard** implementation
2. **Digital fingerprint** audit trails
3. **Blockchain immutability** for finalized assets
4. **Marco Loi & Stella La Porta** signature integration
5. **Swiss data residency** compliance

---

*Document prepared for Swiss server migration | All endpoints tested and production-ready*  
*Contact: Technical Team Fagri Digital | Update frequency: As needed for API changes*