import React, { useState } from 'react';
import { 
  Search, 
  Sparkles, 
  RefreshCw, 
  FileText, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Sliders,
  StickyNote
} from 'lucide-react';
import { Prospect, ServiceVertical } from '../types';

interface ResearchCenterViewProps {
  prospects: Prospect[];
  onOpenStudy: (prospect: Prospect) => void;
  onOpenProfile?: (prospect: Prospect) => void;
  onRunBatchResearch: (selectedIds: string[]) => Promise<void>;
  isResearchingBatch?: boolean;
  batchProgress?: { current: number; total: number; companyName: string };
}

export const ResearchCenterView: React.FC<ResearchCenterViewProps> = ({
  prospects,
  onOpenStudy,
  onOpenProfile,
  onRunBatchResearch,
  isResearchingBatch = false,
  batchProgress,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'in_progress'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [verticalFilter, setVerticalFilter] = useState<string>('all');

  // Filter prospects
  const filteredProspects = prospects.filter((p) => {
    const hasStudy = !!p.studyNotes?.companyOverview;
    const isStudying = p.isDeepResearching;

    if (statusFilter === 'pending' && (hasStudy || isStudying)) return false;
    if (statusFilter === 'completed' && !hasStudy) return false;
    if (statusFilter === 'in_progress' && !isStudying) return false;

    if (verticalFilter !== 'all' && p.serviceVertical !== verticalFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchSiteId = (p.siteId || '').toLowerCase().includes(q);
      const matchComp = p.companyName.toLowerCase().includes(q);
      const matchLoc = (p.location || '').toLowerCase().includes(q);
      const matchInd = (p.targetIndustry || p.facilityType || '').toLowerCase().includes(q);
      if (!matchSiteId && !matchComp && !matchLoc && !matchInd) return false;
    }

    return true;
  });

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredProspects.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => 
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleStartBulk = () => {
    if (selectedIds.length === 0) return;
    onRunBatchResearch(selectedIds);
  };

  const completedCount = prospects.filter((p) => !!p.studyNotes?.companyOverview).length;
  const pendingCount = prospects.filter((p) => !p.studyNotes?.companyOverview).length;

  return (
    <div className="space-y-6">
      
      {/* Professional Themed Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-6 sm:p-7 rounded-3xl border border-indigo-500/30 shadow-[0_12px_36px_-6px_rgba(30,27,75,0.45)]">
        <div className="absolute -right-8 -top-8 w-64 h-64 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-500/25 text-indigo-300 border border-indigo-400/30 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>Google Search Grounded Intelligence</span>
              </span>
              <span className="text-slate-500 text-xs">·</span>
              <span className="text-xs text-indigo-200 font-semibold font-mono">
                {completedCount} Studied · {pendingCount} Pending
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2.5">
              <span>AI Research Centre</span>
            </h1>
            <p className="text-xs text-indigo-200/80 mt-1 max-w-xl">
              Live web & news intelligence with Google Search Grounding, verified citations, and executive pain points.
            </p>
          </div>

          {/* 3D Action Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={selectedIds.length === 0 || isResearchingBatch}
              onClick={handleStartBulk}
              className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all duration-200 flex items-center gap-2 shadow-lg btn-3d cursor-pointer ${
                selectedIds.length > 0 && !isResearchingBatch
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/30 active:animate-wobble-click'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Research Selected ({selectedIds.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Progress Indicator when batch research is running */}
      {isResearchingBatch && batchProgress && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 animate-in fade-in">
          <div className="flex items-center justify-between text-xs font-bold text-blue-900 mb-1.5">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-blue-700 animate-spin" />
              <span>Researching: {batchProgress.companyName}</span>
            </div>
            <span>
              {batchProgress.current} of {batchProgress.total} completed ({Math.round((batchProgress.current / batchProgress.total) * 100)}%)
            </span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2 overflow-hidden">
            <div 
              className="bg-blue-700 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Status Tabs */}
          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50 text-xs font-bold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'all' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({prospects.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'pending' ? 'bg-white text-indigo-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pending ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'completed' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Completed ({completedCount})
            </button>
          </div>

          {/* Department Filter */}
          <select
            value={verticalFilter}
            onChange={(e) => setVerticalFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-slate-50 font-bold text-slate-700 cursor-pointer"
          >
            <option value="all">All Departments</option>
            <option value="Digitized FM">Digitized FM</option>
            <option value="Property & Real Estate">Property & Real Estate</option>
            <option value="IT Services">IT Services</option>
            <option value="Hospitality Recruitment">Hospitality Recruitment</option>
            <option value="Healthcare Recruitment">Healthcare Recruitment</option>
            <option value="Offshore Work">Offshore Work</option>
          </select>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Site ID, company or city..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:bg-white text-slate-900 transition-all"
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs divide-y divide-slate-100">
          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-3xs">
            <tr>
              <th className="py-3 px-3.5 w-10">
                <input
                  type="checkbox"
                  checked={selectedIds.length > 0 && selectedIds.length === filteredProspects.length}
                  onChange={handleSelectAll}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </th>
              <th className="py-3 px-3">Company</th>
              <th className="py-3 px-3">Industry</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Department</th>
              <th className="py-3 px-3">Grounding Fit</th>
              <th className="py-3 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProspects.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  <Building2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <span className="font-semibold text-xs block text-slate-600">No companies found</span>
                </td>
              </tr>
            ) : (
              filteredProspects.map((p) => {
                const hasResearch = !!p.studyNotes?.companyOverview;
                const isSelected = selectedIds.includes(p.id);
                const confidence = p.studyNotes?.confidenceLevel || p.studyNotes?.confidenceScore || 0;

                return (
                  <tr key={p.id} className={`hover:bg-slate-50/70 transition-colors ${isSelected ? 'bg-blue-50/30' : ''}`}>
                    <td className="py-3 px-3.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(p.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        {p.siteId && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile && onOpenProfile(p)}
                            className="font-mono text-[11px] font-bold text-blue-700 hover:underline cursor-pointer shrink-0 tabular-nums"
                            title="Open Company Profile & Notes"
                          >
                            {p.siteId}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenProfile && onOpenProfile(p)}
                          className="font-bold text-slate-900 hover:text-blue-700 cursor-pointer text-left"
                        >
                          {p.companyName}
                        </button>
                      </div>
                      <div className="text-2xs text-slate-500">{p.location || 'United Kingdom'}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {p.targetIndustry || p.facilityType || 'Facilities Management'}
                    </td>
                    <td className="py-3 px-3">
                      {p.isDeepResearching ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-3xs font-bold bg-blue-100 text-blue-800">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          <span>Searching...</span>
                        </span>
                      ) : hasResearch ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-3xs font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                          <span>Completed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-3xs font-bold bg-slate-100 text-slate-600">
                          <Clock className="w-3 h-3" />
                          <span>Pending</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-md font-semibold text-3xs bg-slate-100 text-slate-800 border border-slate-200">
                        {p.serviceVertical}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {hasResearch ? (
                        <span className="font-mono font-bold text-slate-800 text-xs">{confidence}%</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {onOpenProfile && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile(p)}
                            className="px-2.5 py-1 rounded-xl font-bold text-2xs cursor-pointer inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
                            title="Open Company Profile & Notes"
                          >
                            <StickyNote className="w-3 h-3 text-amber-600" />
                            <span>Notes{(p.notes?.length || 0) > 0 ? ` (${p.notes?.length})` : ''}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenStudy(p)}
                          className={`px-3 py-1 rounded-xl font-bold text-2xs cursor-pointer inline-flex items-center gap-1 shadow-2xs hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0 active:scale-98 transition-all ${
                            hasResearch
                              ? 'bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          }`}
                        >
                          <Search className="w-3 h-3" />
                          <span>{hasResearch ? 'View Report' : 'Start Research'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};
