import React, { useState } from 'react';
import { 
  Database, 
  CheckCircle2, 
  RotateCcw, 
  ArrowRight, 
  ExternalLink, 
  ShieldCheck, 
  Layers, 
  RefreshCw,
  Search,
  Filter,
  Sliders,
  Check
} from 'lucide-react';
import { Prospect } from '../types';

interface ZohoCrmViewProps {
  prospects: Prospect[];
  onSyncAllZoho: () => void;
  onSyncSingleZoho: (prospect: Prospect) => void;
}

export const ZohoCrmView: React.FC<ZohoCrmViewProps> = ({
  prospects,
  onSyncAllZoho,
  onSyncSingleZoho,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [simulatedReplyId, setSimulatedReplyId] = useState<string | null>(null);

  const syncedProspects = prospects.filter((p) => p.zohoSynced);
  const unsyncedProspects = prospects.filter((p) => !p.zohoSynced);

  const filtered = syncedProspects.filter((p) => 
    p.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.zohoLeadId && p.zohoLeadId.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSyncAll = async () => {
    setIsSyncing(true);
    try {
      await onSyncAllZoho();
    } finally {
      setIsSyncing(false);
    }
  };

  const fieldMappings = [
    { sourceField: 'Company Name', zohoField: 'Company', module: 'Leads', type: 'Standard' },
    { sourceField: 'Contact Name', zohoField: 'Full Name', module: 'Leads & Contacts', type: 'Standard' },
    { sourceField: 'Contact Title', zohoField: 'Designation / Title', module: 'Leads', type: 'Standard' },
    { sourceField: 'Work Email', zohoField: 'Email', module: 'Leads', type: 'Standard' },
    { sourceField: 'Phone Number', zohoField: 'Phone', module: 'Leads', type: 'Standard' },
    { sourceField: 'Lead Source', zohoField: 'Lead Source (Companies House/Apollo/LinkedIn)', module: 'Leads', type: 'Picklist' },
    { sourceField: 'Facility Sq Ft', zohoField: 'CF_Facility_SqFt', module: 'Leads (Custom)', type: 'Number' },
    { sourceField: 'DigizieFM Fit Score', zohoField: 'CF_DigizieFM_Fit_Score', module: 'Leads (Custom)', type: 'Percent' },
    { sourceField: 'Statutory Exposure', zohoField: 'CF_Compliance_Frameworks', module: 'Leads (Custom)', type: 'Text' },
    { sourceField: 'Outreach Stage', zohoField: 'Stage (Deal Pipeline)', module: 'Deals / Potentials', type: 'Standard' },
  ];

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Zoho CRM Connection & Hub */}
      <div className="bg-teal-50/60 border-2 border-teal-300 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-teal-200">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-800 uppercase tracking-wider">
              <Database className="w-3.5 h-3.5 text-teal-600" />
              <span>Step 4: Zoho CRM Enterprise Synchronization</span>
              <span>·</span>
              <span className="text-teal-950 font-mono font-bold px-2 py-0.5 bg-teal-200 rounded-full">{syncedProspects.length} Synced</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Zoho CRM Bi-Directional Leads & Deals Synchronization
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every prospect downloaded from Companies House, Apollo.io, or LinkedIn is mapped directly into Zoho CRM. When Gemini AI studies a lead, fit scores and facility square footage populate custom fields; every email sent logs an activity event and updates the Deal Stage.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {unsyncedProspects.length > 0 ? (
              <button
                onClick={handleSyncAll}
                disabled={isSyncing}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Sync {unsyncedProspects.length} Unsynced Leads Now</span>
              </button>
            ) : (
              <div className="px-4 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>All {prospects.length} Leads Synchronized</span>
              </div>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-slate-500 font-medium">Zoho Leads Synced</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {syncedProspects.length}
              </span>
              <span className="text-slate-500">/ {prospects.length} total leads</span>
            </div>
            <div className="text-[11px] text-emerald-700 mt-2 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Auto-sync enabled for new ingests
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-slate-500 font-medium">Active DFM Deals Pipeline</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {syncedProspects.filter(p => p.status.includes('Sent') || p.status.includes('Replied')).length}
              </span>
              <span className="text-slate-500">deals in outreach</span>
            </div>
            <div className="text-[11px] text-blue-700 mt-2 font-medium">
              Stages: Outreach → Follow-up 1/2/3 → Demo Booked
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-slate-500 font-medium">Zoho CRM Organization</div>
            <div className="mt-1 font-semibold text-slate-900 text-sm">
              iPath Infotech (Zoho API v2)
            </div>
            <div className="text-[11px] text-slate-500 mt-2">
              Sync Mode: <span className="font-mono text-slate-700">Leads & Deals Auto-Creation</span>
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Grid: Field Mapping & Live Synced Records */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Field Mapping Schema */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm font-bold text-slate-900">Zoho CRM Field Mappings</h2>
            </div>
            <span className="text-[11px] font-mono text-emerald-700 font-semibold">10 Mapped</span>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Data acquired from Companies House filings and Gemini prospect research is dynamically normalized into standard and custom Zoho CRM properties.
          </p>

          <div className="space-y-2 text-xs">
            {fieldMappings.map((mapping, idx) => (
              <div 
                key={idx}
                className="p-2.5 bg-slate-50 border border-slate-200/70 rounded-lg flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-slate-800">{mapping.sourceField}</div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Module: {mapping.module}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-blue-800 font-medium">{mapping.zohoField}</div>
                  <div className="text-[10px] text-slate-400">{mapping.type}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 2 Columns: Synced Leads Directory */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Synchronized Zoho Leads & Deals ({syncedProspects.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Verified records active inside Zoho CRM with linked Deal Stages and lead scores.
                </p>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search synced leads..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 mt-2 text-xs">
              {filtered.map((prospect) => (
                <div key={prospect.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{prospect.companyName}</span>
                      <span className="font-mono text-[11px] text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-100">
                        {prospect.zohoLeadId}
                      </span>
                    </div>
                    <div className="text-slate-600">
                      {prospect.contactName} · {prospect.contactTitle}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                      <span>Source: {prospect.source}</span>
                      <span>·</span>
                      <span>Estate: {prospect.estimatedSqFt}</span>
                      {prospect.studyNotes && (
                        <>
                          <span>·</span>
                          <span className="text-blue-700 font-semibold font-mono">
                            Fit: {prospect.studyNotes.confidenceScore}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] font-semibold text-slate-800">
                        Deal: {prospect.zohoDealStage || 'Qualification'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Status: {prospect.status}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {filtered.length === 0 && (
                <div className="py-8 text-center text-slate-500">
                  No synced leads match your filter.
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Bi-directional webhook sync listening for Zoho CRM status changes</span>
            <span className="text-emerald-700 font-medium flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Webhook: Active (ipathinfotech.com/api/zoho)
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};
