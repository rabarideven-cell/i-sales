import React, { useState, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  Upload, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle,
  Check,
  Tag,
  Building2,
  Mail,
  ChevronDown,
  ChevronUp,
  Users,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Prospect, ServiceVertical } from '../types';
import { generateSampleCsv } from '../data/mockProspects';
import { findMatchingProspect, mergeLeadIntoCompanyProfile } from '../utils/duplicateDetector';
import { isCorporateEntityName, extractNameFromEmailAddress } from '../utils/nameHelper';
import * as XLSX from 'xlsx';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportLeads: (leads: Prospect[]) => void;
  existingProspects?: Prospect[];
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onImportLeads,
  existingProspects = [],
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [targetSector, setTargetSector] = useState<ServiceVertical>('Digitized FM');
  const [showMergedDetails, setShowMergedDetails] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const handleDownloadSample = () => {
    const csvContent = generateSampleCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'DFM_Prospects_Sample_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const processFile = (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);

    const isExcelBinary = selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls');

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        let rows: any[] = [];
        let rawHeaders: string[] = [];

        if (isExcelBinary) {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.SheetNames[0];
          const sheet = workbook.Sheets[firstSheet];
          const json: any[] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

          if (!json || json.length < 2) {
            setError('Excel sheet must contain a header row and at least one data row');
            return;
          }

          rawHeaders = (json[0] as any[]).map((h) => String(h || '').trim());
          setHeaders(rawHeaders);

          for (let i = 1; i < json.length; i++) {
            const cells = json[i] as any[];
            if (cells && cells.length > 0 && cells.some((c) => c !== undefined && String(c).trim().length > 0)) {
              const rowObj: any = {};
              rawHeaders.forEach((h, idx) => {
                rowObj[h] = cells[idx] !== undefined ? String(cells[idx]).trim() : '';
              });
              rows.push(rowObj);
            }
          }
        } else {
          const text = event.target?.result as string;
          if (!text) {
            setError('File is empty');
            return;
          }

          const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
          if (lines.length < 2) {
            setError('CSV must contain a header row and at least one data row');
            return;
          }

          const parseLine = (line: string): string[] => {
            const result: string[] = [];
            let current = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
              const char = line[i];
              if (char === '"') {
                // Handle RFC 4180 escaped double quote "" inside quoted fields
                if (inQuotes && line[i + 1] === '"') {
                  current += '"';
                  i++;
                } else {
                  inQuotes = !inQuotes;
                }
              } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
              } else {
                current += char;
              }
            }
            result.push(current.trim());
            return result;
          };

          rawHeaders = parseLine(lines[0]);
          setHeaders(rawHeaders);

          for (let i = 1; i < lines.length; i++) {
            const cells = parseLine(lines[i]);
            if (cells.length > 0 && cells.some((c) => c.length > 0)) {
              const rowObj: any = {};
              rawHeaders.forEach((h, idx) => {
                rowObj[h] = cells[idx] || '';
              });
              rows.push(rowObj);
            }
          }
        }

        setParsedRows(rows);
      } catch (err: any) {
        setError('Failed to parse spreadsheet: ' + err.message);
      }
    };

    if (isExcelBinary) {
      reader.readAsArrayBuffer(selectedFile);
    } else {
      reader.readAsText(selectedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) processFile(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) processFile(droppedFile);
  };

  // Helper to extract value from row based on candidates
  const getValue = (row: any, candidates: string[]) => {
    for (const key of Object.keys(row)) {
      const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const cand of candidates) {
        if (lowerKey.includes(cand)) {
          return row[key];
        }
      }
    }
    return '';
  };

  // Helper to extract company value
  const getCompanyValue = (row: any): string => {
    for (const key of Object.keys(row)) {
      const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (
        lowerKey.includes('company') ||
        lowerKey.includes('firm') ||
        lowerKey.includes('organization') ||
        lowerKey.includes('account') ||
        lowerKey.includes('client') ||
        lowerKey.includes('businessname')
      ) {
        const val = String(row[key] || '').trim();
        if (val) return val;
      }
    }
    return '';
  };

  // Helper to extract human contact person value (strictly excluding company columns)
  const getContactPersonValue = (row: any, foundCompany?: string): string => {
    // 1. Check for separate first name & last name columns
    let first = '';
    let last = '';
    for (const key of Object.keys(row)) {
      const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (/^(firstname|first_name|fname|givenname)$/.test(lowerKey)) {
        first = String(row[key] || '').trim();
      } else if (/^(lastname|last_name|lname|surname|familyname)$/.test(lowerKey)) {
        last = String(row[key] || '').trim();
      }
    }
    if (first && last) return `${first} ${last}`.trim();
    if (first) return first;

    // 2. Check for explicit contact person columns (strictly skipping keys with company/firm/account/org)
    for (const key of Object.keys(row)) {
      const lowerKey = key.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (
        lowerKey.includes('company') ||
        lowerKey.includes('firm') ||
        lowerKey.includes('account') ||
        lowerKey.includes('org') ||
        lowerKey.includes('business')
      ) {
        continue;
      }

      if (
        lowerKey.includes('contactname') ||
        lowerKey.includes('contactperson') ||
        lowerKey.includes('fullname') ||
        lowerKey.includes('personname') ||
        lowerKey.includes('leadname') ||
        lowerKey.includes('decisionmaker') ||
        lowerKey.includes('contact') ||
        lowerKey.includes('person') ||
        lowerKey.includes('lead') ||
        lowerKey.includes('individual') ||
        lowerKey === 'name'
      ) {
        const val = String(row[key] || '').trim();
        if (val) {
          // Reject if equal to company name or is corporate suffix
          if (foundCompany && val.toLowerCase() === foundCompany.toLowerCase()) continue;
          if (isCorporateEntityName(val)) continue;
          return val;
        }
      }
    }
    return '';
  };

  // Process rows: Identify brand new companies vs position holders merged under existing company profiles
  const { allLeads, newCompanyLeads, mergedPositionHolders } = useMemo(() => {
    if (parsedRows.length === 0) {
      return { allLeads: [], newCompanyLeads: [], mergedPositionHolders: [] };
    }

    const leads: Prospect[] = [];
    const newCompanies: Prospect[] = [];
    const merged: Array<{ lead: Prospect; matchedCompany: string; reason: string }> = [];

    // Track companies processed so far (both existing database and new companies created in this batch)
    const runningPool: Prospect[] = [...existingProspects];

    parsedRows.forEach((row, idx) => {
      const company = getCompanyValue(row) || getValue(row, ['company', 'firm', 'organization', 'account']) || `Prospect Company ${idx + 1}`;
      let contact = getContactPersonValue(row, company);
      const email = getValue(row, ['email', 'mail']) || `contact@${company.toLowerCase().replace(/[^a-z0-9]/g, '')}.co.uk`;
      const title = getValue(row, ['title', 'designation', 'role', 'position']) || 'Operations Director';
      const phone = getValue(row, ['phone', 'tel', 'mobile']) || '+44 20 7946 0000';
      const location = getValue(row, ['location', 'city', 'address', 'region']) || 'UK';
      const sqft = getValue(row, ['sqft', 'square', 'size', 'estate', 'area']) || '200,000 sq ft';
      const facility = getValue(row, ['facility', 'site', 'type', 'building']) || 'Commercial & Manufacturing Estate';
      const sic = getValue(row, ['sic', 'code', 'industry']) || '81100 - Combined facilities support activities';
      const reg = getValue(row, ['number', 'reg', 'companynumber']) || `${10000000 + idx}`;

      // Fallback contact person if not found in CSV columns
      if (!contact || contact.toLowerCase() === company.toLowerCase() || isCorporateEntityName(contact)) {
        const emailName = extractNameFromEmailAddress(email);
        contact = emailName || 'Operations Lead';
      }

      const prospectItem: Prospect = {
        id: `pr-import-${Date.now()}-${idx}`,
        companyName: company,
        contactName: contact,
        contactTitle: title,
        email: email,
        phone: phone,
        linkedinUrl: 'https://linkedin.com',
        companyNumber: reg,
        sicCode: sic,
        location: location,
        region: location,
        headcount: 250,
        annualRevenue: '£25.0M',
        facilityType: facility,
        estimatedSqFt: sqft,
        source: 'CSV Import',
        status: 'New Lead',
        assignedRepId: 'universal',
        serviceVertical: targetSector,
        reviewStatus: 'pending_review',
        pipelineStage: 'lead_ingested',
        conversations: [],
        zohoSynced: false,
        createdAt: new Date().toISOString(),
      };

      // Double-check existing company name, exact email, or similar corporate email domain
      const match = findMatchingProspect(prospectItem, runningPool);

      if (match) {
        const poolIdx = runningPool.findIndex((p) => p.id === match.match.id);
        if (poolIdx >= 0) {
          runningPool[poolIdx] = mergeLeadIntoCompanyProfile(runningPool[poolIdx], prospectItem).merged;
        }
        merged.push({
          lead: prospectItem,
          matchedCompany: match.match.companyName,
          reason: match.matchReason,
        });
      } else {
        newCompanies.push(prospectItem);
        runningPool.push(prospectItem);
      }

      leads.push(prospectItem);
    });

    return {
      allLeads: leads,
      newCompanyLeads: newCompanies,
      mergedPositionHolders: merged,
    };
  }, [parsedRows, existingProspects, targetSector]);

  const handleConfirmImport = () => {
    if (allLeads.length === 0) return;
    onImportLeads(allLeads);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider">
              <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
              <span>Real Lead Ingestion & De-Duplication</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              Import Leads (CSV / Excel .xlsx)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Upload spreadsheets with company, contact name, email, and region. System automatically verifies duplicates and launches background deep research.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl leading-none p-1 cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Target Business Sector Selection */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-extrabold text-slate-900 flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-blue-600" />
                <span>Select Target Sector / Service Offering for this Batch:</span>
              </label>
              <span className="text-3xs text-slate-500 font-medium">Emails will tailor directly to this vertical</span>
            </div>
            <select
              value={targetSector}
              onChange={(e) => setTargetSector(e.target.value as ServiceVertical)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden cursor-pointer"
            >
              <option value="Digitized FM">Digitized FM (Smart Facilities Management, PPM & Reactive Helpdesk)</option>
              <option value="Property & Real Estate">Property & Real Estate (Commercial Estates, Tenant Helpdesk & PPM)</option>
              <option value="Healthcare & Clinical">Healthcare & Clinical (Hospitals, Clinics, CQC Compliance & Plant Helpdesk)</option>
              <option value="Industrial & Manufacturing">Industrial & Manufacturing (Factories, Heavy Plant Maintenance & Spare Parts)</option>
              <option value="IT Services">IT Services (Custom Software, Cloud Architecture, DevOps & CAFM)</option>
              <option value="Offshore Work">Offshore Work (Dedicated Back-Office Ops Pods & Administration)</option>
              <option value="Healthcare Recruitment">Healthcare Recruitment (Clinical Staffing & DBS Coordination)</option>
            </select>
          </div>

          {/* Download Sample CTA */}
          <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-lg flex items-center justify-between">
            <div>
              <div className="font-semibold text-blue-950">Need a pre-formatted template?</div>
              <div className="text-[11px] text-blue-700">
                Headers supported: Company, Contact/Name, Email, Job Title, Location, Sq Ft.
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="px-3 py-1.5 bg-white border border-blue-200 hover:bg-blue-50 text-blue-800 rounded font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV Template</span>
            </button>
          </div>

          {/* Upload Dropzone */}
          <div 
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors ${
              isDragging ? 'border-blue-600 bg-blue-50/80' : 'border-slate-300 hover:border-blue-500 bg-slate-50/50'
            }`}
          >
            <Upload className={`w-7 h-7 mx-auto mb-1.5 ${isDragging ? 'text-blue-600' : 'text-slate-400'}`} />
            <div className="font-semibold text-slate-800">
              {file ? file.name : isDragging ? 'Drop spreadsheet here to parse' : 'Select or drag your CSV or Excel (.xlsx) file here'}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Automated column header mapping for Apollo, LinkedIn, or CRM exports
            </p>
            <label className="mt-3 inline-block px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md font-semibold cursor-pointer shadow-xs text-xs">
              <span>Browse Spreadsheet File</span>
              <input
                type="file"
                accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Parsed & Duplicate Summary */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* New Company Profiles */}
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-3xs font-extrabold uppercase tracking-wider text-emerald-800">New Company Profiles</span>
                    <div className="text-xl font-extrabold text-emerald-950 font-mono mt-0.5">
                      {newCompanyLeads.length}
                    </div>
                    <div className="text-3xs text-emerald-700 font-medium">Distinct organizations to research</div>
                  </div>
                  <Building2 className="w-6 h-6 text-emerald-600" />
                </div>

                {/* Position Holders Merged Under Company Profile */}
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="text-3xs font-extrabold uppercase tracking-wider text-blue-800">Position Holders Merged</span>
                    <div className="text-xl font-extrabold text-blue-950 font-mono mt-0.5">
                      {mergedPositionHolders.length}
                    </div>
                    <div className="text-3xs text-blue-700 font-medium">Kept under single company profile</div>
                  </div>
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>

              {/* Merged Position Holders Notice */}
              {mergedPositionHolders.length > 0 && (
                <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-xl text-blue-950 space-y-2">
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5 text-xs">
                      <Layers className="w-4 h-4 text-blue-700" />
                      <span>{mergedPositionHolders.length} leads automatically merged under existing company profiles</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMergedDetails(!showMergedDetails)}
                      className="text-xs text-blue-800 hover:text-blue-950 underline flex items-center gap-1 cursor-pointer font-semibold"
                    >
                      <span>{showMergedDetails ? 'Hide details' : 'Inspect merged contacts'}</span>
                      {showMergedDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-blue-800 leading-relaxed">
                    Detected same corporate email ending (e.g. @bellrock.co.uk) or matching company name. These individuals will be kept together under one company profile, and emails will be personalized and sent to each individual with their own name!
                  </p>

                  {showMergedDetails && (
                    <div className="mt-2 max-h-40 overflow-y-auto space-y-1.5 pt-1.5 border-t border-blue-200 text-[11px]">
                      {mergedPositionHolders.map((item, i) => (
                        <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between bg-white px-3 py-2 rounded-lg border border-blue-100 gap-1">
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <div>
                              <strong className="text-slate-900">{item.lead.contactName}</strong>
                              <span className="text-slate-500"> ({item.lead.contactTitle})</span>
                              <div className="font-mono text-3xs text-blue-700">{item.lead.email}</div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-3xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200">
                              → Merged under: {item.matchedCompany}
                            </span>
                            <div className="text-3xs text-slate-500 mt-0.5">{item.reason}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Lead Preview Table */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>Spreadsheet Leads Preview ({allLeads.length} total across {newCompanyLeads.length} companies)</span>
                  <span className="text-[11px] text-slate-500">Sector: {targetSector}</span>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-48 text-[11px]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-semibold sticky top-0">
                      <tr>
                        <th className="py-2 px-3 border-b border-slate-200">Company</th>
                        <th className="py-2 px-3 border-b border-slate-200">Contact Person</th>
                        <th className="py-2 px-3 border-b border-slate-200">Email</th>
                        <th className="py-2 px-3 border-b border-slate-200">Job Title</th>
                        <th className="py-2 px-3 border-b border-slate-200">Profile Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      {allLeads.slice(0, 8).map((lead, i) => {
                        const mergedInfo = mergedPositionHolders.find(m => m.lead.id === lead.id);
                        return (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-bold text-slate-900 truncate max-w-[150px]">
                              {lead.companyName}
                            </td>
                            <td className="py-2 px-3 text-blue-700 font-semibold">
                              {lead.contactName}
                            </td>
                            <td className="py-2 px-3 truncate max-w-[150px] font-mono text-3xs">
                              {lead.email}
                            </td>
                            <td className="py-2 px-3 truncate max-w-[140px]">
                              {lead.contactTitle}
                            </td>
                            <td className="py-2 px-3">
                              {mergedInfo ? (
                                <span className="px-2 py-0.5 rounded-full text-3xs font-bold bg-blue-100 text-blue-900">
                                  Merged under {mergedInfo.matchedCompany}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-3xs font-bold bg-emerald-100 text-emerald-900">
                                  New Company
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="text-xs text-slate-500 font-medium">
            {allLeads.length > 0 ? (
              <span>
                Ready: <strong>{allLeads.length}</strong> total leads (<strong>{newCompanyLeads.length}</strong> new companies, <strong>{mergedPositionHolders.length}</strong> merged position holders)
              </span>
            ) : (
              <span>Upload spreadsheet to begin</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={allLeads.length === 0}
              className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-semibold cursor-pointer disabled:opacity-50 shadow-xs flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Import & Merge {allLeads.length} Leads</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
