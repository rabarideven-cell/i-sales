import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Sparkles, 
  Mail, 
  Database, 
  Plus, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Send,
  FileSpreadsheet,
  Key,
  Globe,
  StickyNote
} from 'lucide-react';
import { Prospect, LeadSource, OutreachStatus } from '../types';
import { generateSampleCsv } from '../data/mockProspects';
import {
  CANONICAL_SALES_STAGES,
  normalizeSalesStage,
  hasInitialOutreachSent,
  getStageBadgeClass,
} from '../utils/statusHelper';

interface ProspectsViewProps {
  prospects: Prospect[];
  onOpenStudy: (prospect: Prospect) => void;
  onOpenEmail: (prospect: Prospect) => void;
  onSyncZohoSingle: (prospect: Prospect) => void;
  onBulkStudy: (selectedIds: string[]) => void;
  onBulkSyncZoho: (selectedIds: string[]) => void;
  onBulkQueue: (selectedIds: string[]) => void;
  onFetchNewLeads: (source: LeadSource, count: number) => void;
  onAddNewProspect: (newLead: Partial<Prospect>, initialNote?: string) => void;
  onOpenAddLead?: () => void;
  onOpenProfile?: (prospect: Prospect) => void;
  onOpenCsvImport: () => void;
  onOpenApiSettings: () => void;
  onOpenLiveLeadSearch?: () => void;
  onUpdateLeadStatus?: (prospectId: string, newStatus: OutreachStatus) => void;
}

export const ProspectsView: React.FC<ProspectsViewProps> = ({
  prospects,
  onOpenStudy,
  onOpenEmail,
  onSyncZohoSingle,
  onBulkStudy,
  onBulkSyncZoho,
  onBulkQueue,
  onOpenAddLead,
  onOpenProfile,
  onOpenCsvImport,
  onOpenApiSettings,
  onOpenLiveLeadSearch,
  onUpdateLeadStatus,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = prospects.filter((p) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = 
      !q ||
      (p.siteId && p.siteId.toLowerCase().includes(q)) ||
      p.companyName.toLowerCase().includes(q) ||
      p.contactName.toLowerCase().includes(q) ||
      p.contactTitle.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      (p.targetIndustry && p.targetIndustry.toLowerCase().includes(q)) ||
      (p.targetJobTitle && p.targetJobTitle.toLowerCase().includes(q)) ||
      p.sicCode.toLowerCase().includes(q);

    const matchesSource = sourceFilter === 'all' || p.source === sourceFilter;
    const matchesStatus = statusFilter === 'all' || normalizeSalesStage(p.status) === statusFilter;
    const matchesSector = sectorFilter === 'all' || p.serviceVertical === sectorFilter;
    const matchesIndustry = industryFilter === 'all' || p.targetIndustry === industryFilter;
    const matchesCountry = countryFilter === 'all' || p.country === countryFilter || (countryFilter === 'United Kingdom' && p.location.includes('UK')) || (countryFilter === 'United States' && (p.location.includes('USA') || p.location.includes('United States')));

    return matchesSearch && matchesSource && matchesStatus && matchesSector && matchesIndustry && matchesCountry;
  });

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filtered.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => 
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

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

  return (
    <div className="space-y-6">
      
      {/* Executive Themed Header & Ingestion Toolbar */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-[0_12px_36px_-6px_rgba(15,23,42,0.45)] border border-blue-500/25">
        <div className="absolute -right-8 -top-8 w-64 h-64 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-500/25 text-blue-300 border border-blue-400/30 flex items-center gap-1.5">
                <Building2 className="w-3 h-3 text-blue-300" />
                <span>UK Accounts Directory</span>
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-blue-200 font-semibold font-mono">
                {prospects.length} Total Verified Records
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Companies & Leads
            </h1>
            <p className="text-xs text-blue-200/80 mt-1 max-w-xl">
              Import CSV records, query Apollo.io & UK Companies House APIs, or manually register target accounts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onOpenCsvImport}
              className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-blue-500/25 btn-3d active:animate-wobble-click cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-200" />
              <span>Import Leads from CSV</span>
            </button>
            <button
              onClick={handleDownloadSample}
              className="px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 btn-3d active:animate-wobble-click cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Template</span>
            </button>
            {onOpenLiveLeadSearch && (
              <button
                onClick={onOpenLiveLeadSearch}
                className="px-3.5 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 rounded-xl text-xs font-extrabold flex items-center gap-1.5 btn-3d active:animate-wobble-click cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-300" />
                <span>Live API Search</span>
              </button>
            )}
            <button
              onClick={onOpenApiSettings}
              className="px-3.5 py-2.5 bg-blue-900/40 hover:bg-blue-900/60 border border-blue-500/30 text-blue-300 rounded-xl text-xs font-bold flex items-center gap-1.5 btn-3d active:animate-wobble-click cursor-pointer"
            >
              <Key className="w-3.5 h-3.5 text-blue-400" />
              <span>Connect APIs</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAddLead && onOpenAddLead()}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/40 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 btn-3d active:animate-wobble-click cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lead Manually</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Controls Row */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Site ID (e.g. DFM-1001), company, contact, city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:bg-white transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              <span className="font-semibold text-slate-700">Industry:</span>
              <select
                value={industryFilter}
                onChange={(e) => setIndustryFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer"
              >
                <option value="all">All 7 Target Sectors</option>
                <option value="Facilities Services / Facilities Management">Facilities Services / FM</option>
                <option value="Real Estate">Real Estate</option>
                <option value="Construction">Construction</option>
                <option value="Property Management">Property Management</option>
                <option value="Environmental Services">Environmental Services</option>
                <option value="Security Services">Security Services</option>
                <option value="Cleaning Services">Cleaning Services</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
              <span className="font-semibold text-slate-700">Market:</span>
              <select
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer"
              >
                <option value="all">All Locations (UK & US)</option>
                <option value="United Kingdom">🇬🇧 UK (Primary)</option>
                <option value="United States">🇺🇸 US (Secondary)</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
              <span className="font-semibold text-slate-700">Source:</span>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer"
              >
                <option value="all">All Sources ({prospects.length})</option>
                <option value="CSV Import">CSV Import</option>
                <option value="Companies House">Companies House UK</option>
                <option value="Apollo.io">Apollo.io</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Manual">Manual Entry</option>
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
              <span className="font-semibold text-slate-700">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer"
              >
                <option value="all">All Stages</option>
                {CANONICAL_SALES_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
              <span className="font-semibold text-slate-700">Sector:</span>
              <select
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-800 focus:outline-hidden cursor-pointer"
              >
                <option value="all">All Sectors</option>
                <option value="Digitized FM">Digitized FM</option>
                <option value="Property & Real Estate">Property & Real Estate</option>
                <option value="Healthcare & Clinical">Healthcare & Clinical</option>
                <option value="Industrial & Manufacturing">Industrial & Manufacturing</option>
                <option value="IT Services">IT Services</option>
                <option value="Offshore Work">Offshore Work</option>
                <option value="Healthcare Recruitment">Healthcare Recruitment</option>
                <option value="Hospitality Recruitment">Hospitality Recruitment</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (when rows are selected) */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-900 text-white rounded-xl px-5 py-3 shadow-md flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="font-mono bg-blue-800 px-2 py-0.5 rounded text-blue-200">
              {selectedIds.length}
            </span>
            <span>prospects selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onBulkStudy(selectedIds)}
              className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-600 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-200" />
              <span>Study with Gemini AI</span>
            </button>
            <button
              onClick={() => onBulkQueue(selectedIds)}
              className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-600 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-blue-200" />
              <span>Add to Review Queue</span>
            </button>
            <button
              onClick={() => onBulkSyncZoho(selectedIds)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Sync to Zoho CRM</span>
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="px-2.5 py-1.5 text-blue-200 hover:text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-blue-600 focus:ring-0"
                  />
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">Site ID</th>
                <th className="py-3.5 px-4">Company & Location</th>
                <th className="py-3.5 px-4">Decision Maker / Title</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Estate & Footprint</th>
                <th className="py-3.5 px-4">AI Prospect Study</th>
                <th className="py-3.5 px-4">Outreach Status</th>
                <th className="py-3.5 px-4">Zoho CRM</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((prospect) => {
                const isSelected = selectedIds.includes(prospect.id);
                const notesCount = prospect.notes?.length || 0;
                return (
                  <tr 
                    key={prospect.id}
                    className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-blue-50/40' : ''}`}
                  >
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(prospect.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-0"
                      />
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenProfile && onOpenProfile(prospect)}
                        title="Open Company Profile & Notes (Internal Site ID — not sent in emails)"
                        className="font-mono text-[11px] font-extrabold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md cursor-pointer tabular-nums"
                      >
                        {prospect.siteId || '—'}
                      </button>
                    </td>

                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenProfile && onOpenProfile(prospect)}
                        className="font-semibold text-slate-900 hover:text-blue-700 text-left transition-colors cursor-pointer"
                      >
                        {prospect.companyName}
                      </button>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{prospect.location}</span>
                        {prospect.headcount && (
                          <span className="text-3xs px-1.5 py-0.2 bg-slate-100 text-slate-700 rounded font-bold">
                            {prospect.headcount} staff
                          </span>
                        )}
                      </div>
                      {prospect.targetIndustry && (
                        <div className="mt-1">
                          <span className="text-3xs px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-full font-bold">
                            {prospect.targetIndustry}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-900">{prospect.contactName}</span>
                        {prospect.contacts && prospect.contacts.length > 1 && (
                          <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded-md font-bold text-3xs">
                            {prospect.contacts.length} Contacts
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-700 font-medium">{prospect.contactTitle}</div>
                      <div className="text-[11px] text-blue-700 font-mono mt-0.5">
                        {prospect.email}
                      </div>
                      {prospect.contacts && prospect.contacts.length > 1 && (
                        <div className="text-3xs text-purple-700 font-semibold mt-1 flex items-center gap-1">
                          <span>• Also:</span>
                          <span className="truncate max-w-[160px]">
                            {prospect.contacts.filter((c) => !c.isPrimary).map((c) => c.name).join(', ')}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {prospect.source}
                      </span>
                      {prospect.country && (
                        <div className="text-3xs text-slate-500 mt-1 font-semibold">
                          {prospect.country === 'United Kingdom' ? '🇬🇧 UK' : '🇺🇸 US'}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800">{prospect.facilityType}</div>
                      {prospect.serviceOfferingsPitch && prospect.serviceOfferingsPitch.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {prospect.serviceOfferingsPitch.map((srv) => (
                            <span key={srv} className="text-3xs px-1.5 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-100 rounded">
                              {srv}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {prospect.isDeepResearching ? (
                        <div className="flex items-center gap-1.5 text-2xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-1 rounded-full animate-pulse">
                          <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                          <span>Deep Researching...</span>
                        </div>
                      ) : prospect.studyNotes ? (
                        <button
                          onClick={() => onOpenStudy(prospect)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-100 hover:bg-emerald-100 transition-colors"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Studied ({prospect.studyNotes.confidenceScore || 90}%)</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => onOpenStudy(prospect)}
                          className="flex items-center gap-1 text-[11px] font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded hover:bg-blue-100 transition-colors"
                        >
                          <Sparkles className="w-3 h-3 text-blue-600" />
                          <span>Study with AI</span>
                        </button>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={normalizeSalesStage(prospect.status)}
                        onChange={(e) => onUpdateLeadStatus && onUpdateLeadStatus(prospect.id, e.target.value as OutreachStatus)}
                        className={`text-2xs font-extrabold px-2 py-1 rounded-lg border cursor-pointer focus:outline-hidden transition-all shadow-2xs ${getStageBadgeClass(prospect.status)}`}
                      >
                        {CANONICAL_SALES_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {prospect.zohoSynced ? (
                        <div className="flex items-center gap-1 text-emerald-700 text-[11px] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span className="font-mono">{prospect.zohoLeadId}</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => onSyncZohoSingle(prospect)}
                          className="text-[11px] text-blue-600 hover:text-blue-800 font-medium"
                        >
                          + Push to Zoho
                        </button>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {onOpenProfile && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile(prospect)}
                            title="Open Company Profile & Notes Audit Trail"
                            className="px-2 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                            <span>Notes{notesCount > 0 ? ` (${notesCount})` : ''}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenEmail(prospect)}
                          title="View / Edit Personalized Email"
                          className="p-1.5 text-blue-700 hover:bg-blue-50 rounded transition-colors cursor-pointer"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenStudy(prospect)}
                          title="View AI Prospect Dossier"
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="py-14 text-center text-slate-500 space-y-3">
            <Building2 className="w-10 h-10 mx-auto text-slate-300" />
            <div className="text-base font-semibold text-slate-800">
              No Leads in Directory
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add a lead manually, import a CSV with your target prospect list, or download a ready-to-use CSV template.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {onOpenAddLead && (
                <button
                  type="button"
                  onClick={onOpenAddLead}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Lead Manually</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCsvImport}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import CSV File</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Sample CSV</span>
              </button>
            </div>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="py-3 px-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {filtered.length} of {prospects.length} total real leads</span>
            <div className="flex items-center gap-4">
              <span>Quota Goal: 200 emails / day</span>
              <span className="font-mono text-slate-700 font-semibold">{filtered.filter((p) => hasInitialOutreachSent(p)).length} Contacted</span>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
