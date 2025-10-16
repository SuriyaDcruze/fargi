import bcrypt from 'bcrypt';
import { readFileSync, writeFileSync } from 'fs';
import { generateDigitalFingerprintId } from './server/digitalFingerprint';

// Italian Province to Region Mapping
const provinceToRegion: Record<string, string> = {
  // TERNI is special case - nazionale
  'TERNI': 'TERNI',
  
  // Abruzzo
  'CH': 'Abruzzo', 'PE': 'Abruzzo', 'AQ': 'Abruzzo', 'TE': 'Abruzzo',
  
  // Basilicata
  'MT': 'Basilicata', 'PZ': 'Basilicata',
  
  // Calabria  
  'KR': 'Calabria', 'RC': 'Calabria', 'CS': 'Calabria', 'CZ': 'Calabria', 'VV': 'Calabria',
  
  // Campania
  'AV': 'Campania', 'BN': 'Campania', 'CE': 'Campania', 'NA': 'Campania', 'SA': 'Campania',
  
  // Emilia-Romagna
  'BO': 'Emilia-Romagna', 'FC': 'Emilia-Romagna', 'FE': 'Emilia-Romagna', 
  'MO': 'Emilia-Romagna', 'PR': 'Emilia-Romagna', 'PC': 'Emilia-Romagna',
  'RA': 'Emilia-Romagna', 'RE': 'Emilia-Romagna', 'RN': 'Emilia-Romagna',
  
  // Friuli-Venezia Giulia
  'GO': 'Friuli-Venezia Giulia', 'PN': 'Friuli-Venezia Giulia', 
  'TS': 'Friuli-Venezia Giulia', 'UD': 'Friuli-Venezia Giulia',
  
  // Lazio
  'FR': 'Lazio', 'LT': 'Lazio', 'RI': 'Lazio', 'RM': 'Lazio', 'VT': 'Lazio',
  
  // Liguria
  'GE': 'Liguria', 'IM': 'Liguria', 'SP': 'Liguria', 'SV': 'Liguria',
  
  // Lombardia
  'BG': 'Lombardia', 'BS': 'Lombardia', 'CO': 'Lombardia', 'CR': 'Lombardia',
  'LC': 'Lombardia', 'LO': 'Lombardia', 'MN': 'Lombardia', 'MI': 'Lombardia',
  'MB': 'Lombardia', 'PV': 'Lombardia', 'SO': 'Lombardia', 'VA': 'Lombardia',
  
  // Marche
  'AN': 'Marche', 'AP': 'Marche', 'FM': 'Marche', 'MC': 'Marche', 'PU': 'Marche',
  
  // Molise
  'CB': 'Molise', 'IS': 'Molise',
  
  // Piemonte
  'AL': 'Piemonte', 'AT': 'Piemonte', 'BI': 'Piemonte', 'CN': 'Piemonte',
  'NO': 'Piemonte', 'TO': 'Piemonte', 'VB': 'Piemonte', 'VC': 'Piemonte',
  
  // Puglia
  'BA': 'Puglia', 'BT': 'Puglia', 'BR': 'Puglia', 'FG': 'Puglia', 'LE': 'Puglia', 'TA': 'Puglia',
  
  // Sardegna
  'CA': 'Sardegna', 'CI': 'Sardegna', 'NU': 'Sardegna', 'OR': 'Sardegna', 'SS': 'Sardegna', 'SU': 'Sardegna',
  
  // Sicilia
  'AG': 'Sicilia', 'CL': 'Sicilia', 'CT': 'Sicilia', 'EN': 'Sicilia',
  'ME': 'Sicilia', 'PA': 'Sicilia', 'RG': 'Sicilia', 'SR': 'Sicilia', 'TP': 'Sicilia',
  
  // Toscana
  'AR': 'Toscana', 'FI': 'Toscana', 'GR': 'Toscana', 'LI': 'Toscana',
  'LU': 'Toscana', 'MS': 'Toscana', 'PI': 'Toscana', 'PO': 'Toscana',
  'PT': 'Toscana', 'SI': 'Toscana',
  
  // Trentino-Alto Adige
  'BZ': 'Trentino-Alto Adige', 'TN': 'Trentino-Alto Adige',
  
  // Umbria
  'PG': 'Umbria', 'TR': 'Umbria',
  
  // Valle d\'Aosta
  'AO': 'Valle d\'Aosta',
  
  // Veneto
  'BL': 'Veneto', 'PD': 'Veneto', 'RO': 'Veneto', 'TV': 'Veneto',
  'VE': 'Veneto', 'VI': 'Veneto', 'VR': 'Veneto',
};

interface EmployeeData {
  numero: number;
  tipo: string;
  firstName: string;
  lastName: string;
  codiceFiscale: string;
  provincia: string;
  telefono: string;
  email: string;
  role: string;
  note?: string;
}

async function generateBulkSQL() {
  // Read employee data
  const employeesData: EmployeeData[] = JSON.parse(
    readFileSync('bulk_employee_data.json', 'utf-8')
  );

  const sqlStatements: string[] = [];
  const passwordList: string[] = [];
  
  // Header
  passwordList.push('Email,Temporary_Password,Name,Phone');
  
  console.log('🔐 Generating password hashes for 85 employees...\n');

  for (let i = 0; i < employeesData.length; i++) {
    const emp = employeesData[i];
    
    // Generate temporary password
    const tempPassword = `Fagri${String(i + 1).padStart(3, '0')}!`;
    
    // Hash password with bcrypt (salt rounds = 10)
    const passwordHash = await bcrypt.hash(tempPassword, 10);
    
    // Generate digital fingerprint ID
    const digitalFingerprintId = generateDigitalFingerprintId();
    
    // Map province to region
    const assignedRegion = provinceToRegion[emp.provincia] || emp.provincia;
    
    // Clean phone number and email
    const phoneNumber = emp.telefono.replace(/\s+/g, '');
    const email = emp.email.trim();
    
    // Build SQL INSERT statement
    const sql = `INSERT INTO users (
  email, 
  password_hash, 
  first_name, 
  last_name, 
  phone_number, 
  codice_fiscale, 
  assigned_region,
  role,
  digital_fingerprint_id,
  is_active,
  is_demo_account
) VALUES (
  '${email}',
  '${passwordHash}',
  '${emp.firstName.replace(/'/g, "''")}',
  '${emp.lastName.replace(/'/g, "''")}',
  '${phoneNumber}',
  '${emp.codiceFiscale}',
  '${assignedRegion}',
  '${emp.role}',
  '${digitalFingerprintId}',
  true,
  false
);`;

    sqlStatements.push(sql);
    
    // Add to password list
    passwordList.push(
      `${email},${tempPassword},"${emp.firstName} ${emp.lastName}",${phoneNumber}`
    );
    
    console.log(`✅ ${i + 1}/${employeesData.length}: ${email} → ${tempPassword}`);
  }

  // Write SQL file
  const sqlContent = `-- BULK EMPLOYEE ACCOUNT CREATION
-- Generated: ${new Date().toISOString()}
-- Total Accounts: ${employeesData.length}

BEGIN;

${sqlStatements.join('\n\n')}

COMMIT;
`;

  writeFileSync('bulk_employee_insert.sql', sqlContent);
  console.log('\n✅ SQL file generated: bulk_employee_insert.sql');

  // Write password list
  writeFileSync('employee_passwords.csv', passwordList.join('\n'));
  console.log('✅ Password list generated: employee_passwords.csv');
  
  console.log(`\n📊 SUMMARY:`);
  console.log(`   - Total accounts: ${employeesData.length}`);
  console.log(`   - Admin accounts: ${employeesData.filter(e => e.role === 'admin').length}`);
  console.log(`   - Team accounts: ${employeesData.filter(e => e.role === 'team').length}`);
  console.log(`\n🔐 Password format: Fagri001!, Fagri002!, etc.`);
}

generateBulkSQL().catch(console.error);
