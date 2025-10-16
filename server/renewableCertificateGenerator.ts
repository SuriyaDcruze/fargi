import { transformModernAssetsForCertificates } from './assetAdapters';

// Helper function to format plant type display
function formatPlantType(plantType: string): string {
  const PLANT_TYPE_LABELS: { [key: string]: string } = {
    'eolico': 'Eolico',
    'solare_fotovoltaico': 'Fotovoltaico',
    'idroelettrico': 'Idroelettrico',
    'biomasse': 'Biomasse',
    'geotermico': 'Geotermico',
    'marino': 'Energia Marina',
    'idrogeno': 'Idrogeno'
  };
  
  return PLANT_TYPE_LABELS[plantType] || plantType.replace('_', ' ');
}

export function generateRenewableEnergyCertificateHTML(
  project: any,
  company: any,
  companyAssets: any[] = [],
  isDraft: boolean = false
): string {
  // Use certificate issued date (from payment confirmation) or fallback to current date
  const certificateDate = project.certificateIssuedAt ? new Date(project.certificateIssuedAt) : new Date();
  const dateString = certificateDate.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  
  // Generate signature IDs based on certificate date and random string
  const dateCode = `${certificateDate.getFullYear()}-${String(certificateDate.getMonth() + 1).padStart(2, '0')}-${String(certificateDate.getDate()).padStart(2, '0')}`;
  const randomCode1 = Math.random().toString(36).substr(2, 8).toUpperCase();
  const randomCode2 = Math.random().toString(36).substr(2, 8).toUpperCase();
  
  const marcoLoiSignature = `FAGRI-ML-${dateCode}${randomCode1}`;
  const stellaLaPortaSignature = `FAGRI-SLP-${dateCode}${randomCode2}`;

  // Process company assets - use adapter if assets are modern format
  let processedAssets = companyAssets;
  
  // Auto-detect modern vs legacy format and adapt if needed
  if (companyAssets.length > 0 && companyAssets[0].type && !companyAssets[0].assetType) {
    console.log('🔄 Converting modern assets to legacy format for certificate generation');
    processedAssets = transformModernAssetsForCertificates(companyAssets);
  }
  
  const terreni = processedAssets.filter(asset => asset.assetType === 'terreni');
  const fabbricati = processedAssets.filter(asset => asset.assetType === 'fabbricati');
  const veicoli = processedAssets.filter(asset => asset.assetType === 'veicoli');

  const generateAssetsList = (assets: any[], type: string) => {
    if (!assets || assets.length === 0) return `<p style="color: #6b7280; font-style: italic;">Nessun ${type} registrato</p>`;
    
    return assets.map((asset, index) => {
      const data = asset.assetData || {};
      if (type === 'terreno') {
        return `<div style="margin: 8px 0; padding: 12px; background: #f9fafb; border-radius: 6px; border-left: 3px solid #10b981;">
          <strong>Terreno ${index + 1}:</strong> ${data.comune || 'N/A'}, ${data.provincia || 'N/A'} 
          ${data.foglio ? `(F.${data.foglio}` : ''}${data.particella ? ` P.${data.particella})` : ')'}
          ${data.superficieCondotta ? `<br><small>Superficie: ${data.superficieCondotta} ha</small>` : ''}
        </div>`;
      } else if (type === 'fabbricato') {
        return `<div style="margin: 8px 0; padding: 12px; background: #f9fafb; border-radius: 6px; border-left: 3px solid #3b82f6;">
          <strong>Fabbricato ${index + 1}:</strong> ${data.comune || 'N/A'}, ${data.provincia || 'N/A'}
          ${data.superficie ? `<br><small>Superficie: ${data.superficie} mq</small>` : ''}
          ${data.tipoEdificio ? `<br><small>Tipo: ${data.tipoEdificio}</small>` : ''}
        </div>`;
      } else if (type === 'veicolo') {
        return `<div style="margin: 8px 0; padding: 12px; background: #f9fafb; border-radius: 6px; border-left: 3px solid #f59e0b;">
          <strong>Veicolo ${index + 1}:</strong> ${data.marca || 'N/A'} ${data.modello || 'N/A'}
          ${data.targa ? `<br><small>Targa: ${data.targa}</small>` : ''}
          ${data.alimentazione ? ` • ${data.alimentazione}` : ''}
        </div>`;
      }
      return '';
    }).join('');
  };

  return `
    <!DOCTYPE html>
    <html lang="it">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Certificato di Conformità EUFD2025-001 - Sustainable Energy Solutions</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          background: white;
          color: #1a1a1a;
          line-height: 1.6;
        }
        
        .container {
          max-width: 900px;
          margin: 0 auto;
          background: white;
          position: relative;
        }
        
        ${isDraft ? `
        /* Draft Watermark */
        .watermark {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-45deg);
          font-size: 100px;
          font-weight: 300;
          color: rgba(156, 163, 175, 0.1);
          letter-spacing: 0.2em;
          font-family: 'Georgia', serif;
          z-index: 1;
          pointer-events: none;
        }
        
        .draft-badge {
          position: absolute;
          top: 20px;
          right: 20px;
          background: #f3f4f6;
          color: #6b7280;
          padding: 8px 16px;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 500;
          border: 1px solid #e5e7eb;
          z-index: 2;
        }
        ` : ''}
        
        /* Header */
        .header {
          padding: 40px;
          border-bottom: 2px solid #e5e7eb;
          background: linear-gradient(to right, #f0fdf4, #ecfdf5);
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .logo-section {
          display: flex;
          align-items: center;
          gap: 20px;
        }
        
        .cert-info {
          text-align: right;
        }
        
        .cert-number {
          font-size: 14px;
          color: #6b7280;
          margin-bottom: 4px;
        }
        
        .cert-date {
          font-size: 12px;
          color: #9ca3af;
        }
        
        /* Title Section */
        .title-section {
          padding: 40px;
          text-align: center;
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
        }
        
        .title-section h1 {
          font-size: 28px;
          font-weight: 700;
          color: #047857;
          margin-bottom: 8px;
        }
        
        .title-section h2 {
          font-size: 24px;
          font-weight: 600;
          color: #065f46;
        }
        
        /* Content */
        .content {
          padding: 40px;
        }
        
        .premises {
          margin-bottom: 30px;
          font-size: 14px;
          line-height: 1.8;
          color: #374151;
        }
        
        .premises p {
          margin-bottom: 12px;
        }
        
        /* Certification Box */
        .certification-box {
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
          border: 2px solid #10b981;
          border-radius: 12px;
          padding: 30px;
          margin: 40px 0;
        }
        
        .certification-title {
          font-size: 24px;
          font-weight: 700;
          color: #047857;
          text-align: center;
          margin-bottom: 20px;
        }
        
        .certification-content {
          font-size: 16px;
          color: #065f46;
          line-height: 1.8;
          padding: 20px;
          background: white;
          border-radius: 8px;
          border-left: 4px solid #10b981;
        }
        
        .certification-content strong {
          color: #047857;
          font-weight: 600;
        }
        
        /* Signatures Section - Professional Design like Blockchain KYC */
        .signatures-section {
          margin-top: 60px;
          padding: 40px;
          background: #f8fafc;
          border-top: 2px solid #e5e7eb;
        }
        
        .signatures-title {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 30px;
          font-size: 20px;
          font-weight: 700;
          color: #111827;
        }
        
        .signatures-icon {
          width: 24px;
          height: 24px;
          color: #6366f1;
        }
        
        .signatures-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 30px;
        }
        
        /* Signature Card - Beautiful Design */
        .signature-card {
          border-radius: 12px;
          padding: 24px;
          position: relative;
          overflow: hidden;
        }
        
        /* Marco Loi Card - Green Theme */
        .signature-card.marco {
          background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
          border: 1px solid #86efac;
        }
        
        /* Stella La Porta Card - Blue Theme */
        .signature-card.stella {
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
          border: 1px solid #93c5fd;
        }
        
        .signature-header {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          margin-bottom: 20px;
        }
        
        /* Avatar */
        .signature-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 18px;
          color: white;
          flex-shrink: 0;
        }
        
        .signature-avatar.marco {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }
        
        .signature-avatar.stella {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
        }
        
        .signature-info {
          flex: 1;
        }
        
        .signature-name {
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 4px;
        }
        
        .signature-name.marco {
          color: #065f46;
        }
        
        .signature-name.stella {
          color: #1e40af;
        }
        
        .signature-role {
          font-size: 14px;
          margin-bottom: 12px;
        }
        
        .signature-role.marco {
          color: #047857;
        }
        
        .signature-role.stella {
          color: #2563eb;
        }
        
        .signature-details {
          font-size: 12px;
          space-y: 8px;
        }
        
        .signature-details.marco {
          color: #059669;
        }
        
        .signature-details.stella {
          color: #3b82f6;
        }
        
        .signature-detail {
          margin-bottom: 6px;
        }
        
        .signature-hash {
          font-family: 'Courier New', monospace;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 11px;
          margin-top: 8px;
          display: inline-block;
        }
        
        .signature-hash.marco {
          background: #d1fae5;
          color: #065f46;
        }
        
        .signature-hash.stella {
          background: #dbeafe;
          color: #1e40af;
        }
        
        /* Footer */
        .footer {
          padding: 30px 40px;
          background: #f9fafb;
          border-top: 1px solid #e5e7eb;
          text-align: center;
        }
        
        .footer-text {
          font-size: 12px;
          color: #6b7280;
          line-height: 1.6;
        }
        
        .footer-company {
          font-weight: 600;
          color: #111827;
          margin-top: 10px;
        }
        
        .footer-certification {
          color: #3b82f6;
          font-weight: 500;
          margin-top: 5px;
        }
        
        /* Print Styles */
        @media print {
          body {
            background: white;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          
          .container {
            box-shadow: none;
          }
          
          .signatures-section {
            page-break-inside: avoid;
          }
          
          .watermark {
            opacity: 0.05;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        ${isDraft ? '<div class="watermark">BOZZA</div><div class="draft-badge">Entwurf - Zahlung ausstehend</div>' : ''}
        
        <!-- Header -->
        <div class="header">
          <div class="header-content">
            <div class="logo-section">
              <img src="/attached_assets/FAGRI (1)_1756238126716.png" alt="FAGRI DIGITAL" style="height: 60px; width: auto;" />
            </div>
            <div class="cert-info">
              <div class="cert-number">Certificate No. RE-2025-4T8NMGUX</div>
              <div class="cert-date">${dateString}</div>
            </div>
          </div>
        </div>
        
        <!-- Title -->
        <div class="title-section">
          <h1>Certificato di Conformità</h1>
          <h2>EUFD2025-001 - Sustainable Energy Solutions</h2>
        </div>
        
        <!-- Content -->
        <div class="content">
          <div class="premises">
            <p><strong>Company:</strong> ${company?.companyName || 'My Art Factory'}</p>
            <p><strong>VAT Number:</strong> ${company?.vatNumber || '69319898641'}</p>
            <p><strong>Legal Representative:</strong> ${company?.representativeFirstName} ${company?.representativeLastName}</p>
            <p><strong>Project Location:</strong> ${company?.municipality}, ${company?.province}</p>
            <p><strong>Project Duration:</strong> ${project?.projectDurationYears || 9} years</p>
            
            <p style="margin-top: 20px;">Given the EU Directive N°2024/3012 on renewable energy systems;</p>
            <p>Given the EUFD2025-001 Standard of FAGRI DIGITAL for certification of sustainable energy projects;</p>
            <p>Given the technical documentation submitted for the renewable energy project;</p>
            <p>Given the certification request submitted by ${company?.representativeFirstName} ${company?.representativeLastName} tax code ${company?.representativeFiscalCode} as legal representative of the company ${company?.companyName} with VAT number ${company?.vatNumber}, submitted via digital platform on ${dateString} with project identification code No. RE-2025-4T8NMGUX;</p>
            <p>Given the technical validation of the project and compliance with environmental sustainability parameters;</p>
          </div>
          
          <!-- Certification Box -->
          <div class="certification-box">
            <div class="certification-title">IT IS CERTIFIED</div>
            <div class="certification-content">
              That the <strong>renewable energy</strong> project with identification code No. <strong>RE-2025-4T8NMGUX</strong>, type <strong>${formatPlantType(project?.plantType || 'solare fotovoltaico')}</strong> of <strong>${project?.plantPowerKw || 1467} kW</strong>, for a duration of <strong>${project?.projectDurationYears || 9} years</strong>, is compliant with the <strong>EUFD2025-001 standard</strong> of FAGRI DIGITAL and meets all technical and regulatory requirements for sustainable energy production.
            </div>
          </div>
          
          <!-- Company Assets Section -->
          <div style="margin: 40px 0; padding: 30px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h3 style="color: #111827; font-size: 20px; font-weight: 600; margin-bottom: 20px; display: flex; align-items: center; gap: 8px;">
              <svg style="width: 24px; height: 24px; color: #059669;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              Beni Aziendali Registrati
            </h3>
            
            <div style="display: grid; grid-template-columns: 1fr; gap: 20px;">
              <div>
                <h4 style="color: #047857; font-weight: 600; margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
                  <span style="width: 8px; height: 8px; background: #10b981; border-radius: 50%; display: inline-block;"></span>
                  Terreni (${terreni.length})
                </h4>
                ${generateAssetsList(terreni, 'terreno')}
              </div>
              
              <div>
                <h4 style="color: #1d4ed8; font-weight: 600; margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
                  <span style="width: 8px; height: 8px; background: #3b82f6; border-radius: 50%; display: inline-block;"></span>
                  Fabbricati (${fabbricati.length})
                </h4>
                ${generateAssetsList(fabbricati, 'fabbricato')}
              </div>
              
              <div>
                <h4 style="color: #d97706; font-weight: 600; margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
                  <span style="width: 8px; height: 8px; background: #f59e0b; border-radius: 50%; display: inline-block;"></span>
                  Veicoli (${veicoli.length})
                </h4>
                ${generateAssetsList(veicoli, 'veicolo')}
              </div>
            </div>
            
            <div style="margin-top: 20px; padding: 16px; background: white; border-radius: 8px; border: 1px dashed #d1d5db;">
              <p style="font-size: 14px; color: #6b7280; text-align: center; margin: 0;">
                <strong>Totale Beni Aziendali:</strong> ${companyAssets.length} asset registrati
                ${companyAssets.length > 0 ? ' • Stato: <span style="color: #059669; font-weight: 600;">IMMUTABILE post-certificazione</span>' : ''}
              </p>
            </div>
          </div>
          
          <p style="text-align: center; margin-top: 30px; font-size: 14px; color: #6b7280;">
            Rome, ${dateString}
          </p>
        </div>
        
        <!-- Authorized Digital Signatures - Beautiful Design -->
        <div class="signatures-section">
          <h3 class="signatures-title">
            <svg class="signatures-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            Authorized Digital Signatures
          </h3>
          
          <div class="signatures-grid">
            <!-- Marco Loi Signature Card -->
            <div class="signature-card marco">
              <div class="signature-header">
                <div class="signature-avatar marco">ML</div>
                <div class="signature-info">
                  <div class="signature-name marco">Marco Loi</div>
                  <div class="signature-role marco">Chief Operating Officer (COO)</div>
                  <div class="signature-details marco">
                    <div class="signature-detail">Signed: ${dateString}</div>
                    <div class="signature-hash marco">Hash ID: ML-918187</div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Stella La Porta Signature Card -->
            <div class="signature-card stella">
              <div class="signature-header">
                <div class="signature-avatar stella">SLP</div>
                <div class="signature-info">
                  <div class="signature-name stella">Stella La Porta</div>
                  <div class="signature-role stella">Head of Fagri Digital Administration</div>
                  <div class="signature-details stella">
                    <div class="signature-detail">Signed: ${dateString}</div>
                    <div class="signature-hash stella">Hash ID: SLP-918187</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Footer -->
        <div class="footer">
          <div class="footer-text">
            <div class="footer-company">FAGRI DIGITAL SRL</div>
            <div>Via Isonzo n. 38 - 00198 Roma</div>
            <div>E-mail: administration@fagri.digital | PEC: fagridigital@legalmail.it</div>
            <div class="footer-certification">Certification EUFD2025-001 - Sustainable Energy Solutions</div>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}