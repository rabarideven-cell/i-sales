import React, { useState } from 'react';
import { 
  Building2, 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Clock, 
  MessageSquare, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Search, 
  Filter, 
  ChevronRight, 
  Plus, 
  ExternalLink, 
  Send, 
  Columns3, 
  List, 
  FileText, 
  ArrowUpRight,
  TrendingUp,
  Tag,
  X,
  Award,
  Check,
  ShieldCheck,
  Users,
  StickyNote
} from 'lucide-react';
import { 
  Prospect, 
  SalesRep, 
  PipelineStage, 
  ServiceVertical, 
  ConversationMessage, 
  ReviewStatus 
} from '../types';
import { normalizeSalesStage } from '../utils/statusHelper';

interface PipelineViewProps {
  prospects: Prospect[];
  salesTeam?: SalesRep[];
  activeRep?: SalesRep;
  onUpdateStage: (prospectId: string, stage: PipelineStage) => void;
  onAddNote: (prospectId: string, noteText: string, repName: string) => void;
  onAssignRep: (prospectId: string, repId: string) => void;
  onChangeVertical: (prospectId: string, vertical: ServiceVertical) => void;
  onOpenEmail: (prospect: Prospect) => void;
  onOpenStudy: (prospect: Prospect) => void;
  onOpenProfile?: (prospect: Prospect) => void;
  onNavigateReview: () => void;
}

// 6 Streamlined Executive Stages Fitting In-Frame
export type ExecutivePipelineColumnId = 
  | 'new_leads'
  | 'in_outreach'
  | 'replied'
  | 'meeting_booked'
  | 'qualified'
  | 'closed';

export type SpecPipelineColumnId = ExecutivePipelineColumnId;

const STAGES_CONFIG: { 
  id: ExecutivePipelineColumnId; 
  label: string; 
  headerBg: string; 
  badgeColor: string; 
  borderColor: string;
  dotColor: string;
  iconText: string;
}[] = [
  { 
    id: 'new_leads', 
    label: '1. New Leads', 
    headerBg: 'bg-slate-100 text-slate-800', 
    badgeColor: 'bg-slate-200 text-slate-800', 
    borderColor: 'border-slate-300',
    dotColor: 'bg-slate-500',
    iconText: '📥'
  },
  { 
    id: 'in_outreach', 
    label: '2. In Outreach', 
    headerBg: 'bg-blue-50 text-blue-900', 
    badgeColor: 'bg-blue-100 text-blue-800', 
    borderColor: 'border-blue-300',
    dotColor: 'bg-blue-600',
    iconText: '✉️'
  },
  { 
    id: 'replied', 
    label: '3. Replied / Engaged', 
    headerBg: 'bg-teal-50 text-teal-900', 
    badgeColor: 'bg-teal-100 text-teal-800', 
    borderColor: 'border-teal-300',
    dotColor: 'bg-teal-600',
    iconText: '💬'
  },
  { 
    id: 'meeting_booked', 
    label: '4. Meeting Booked 🏆', 
    headerBg: 'bg-purple-50 text-purple-950', 
    badgeColor: 'bg-purple-200 text-purple-900', 
    borderColor: 'border-purple-300',
    dotColor: 'bg-purple-600',
    iconText: '📅'
  },
  { 
    id: 'qualified', 
    label: '5. Qualified Deal', 
    headerBg: 'bg-amber-50 text-amber-950', 
    badgeColor: 'bg-amber-200 text-amber-900', 
    borderColor: 'border-amber-300',
    dotColor: 'bg-amber-600',
    iconText: '🎯'
  },
  { 
    id: 'closed', 
    label: '6. Closed (Won / Lost)', 
    headerBg: 'bg-emerald-50 text-emerald-950', 
    badgeColor: 'bg-emerald-200 text-emerald-900', 
    borderColor: 'border-emerald-300',
    dotColor: 'bg-emerald-600',
    iconText: '⚖️'
  },
];

export function getProspectColumnId(p: Prospect): ExecutivePipelineColumnId {
  const canonical = normalizeSalesStage(p.status);
  const stage = (p.pipelineStage || '').toLowerCase();

  if (
    canonical === 'Won' ||
    canonical === 'Lost' ||
    canonical === 'Not Interested' ||
    canonical === 'Do Not Contact' ||
    stage === 'won' ||
    stage === 'lost'
  ) {
    return 'closed';
  }
  if (canonical === 'Meeting Booked' || stage === 'meeting_booked') {
    return 'meeting_booked';
  }
  if (
    canonical === 'Qualified Opportunity' ||
    canonical === 'Discussion Ongoing' ||
    canonical === 'Interested'
  ) {
    return 'qualified';
  }
  if (canonical === 'Replied' || p.engagement?.replied) {
    return 'replied';
  }
  if (
    canonical === 'Initial Email Sent' ||
    canonical === 'First Follow-up Sent' ||
    canonical === 'Second Follow-up Sent' ||
    canonical === 'Third Follow-up Sent' ||
    stage.startsWith('step') ||
    stage.startsWith('followup') ||
    !!p.lastContactedAt
  ) {
    return 'in_outreach';
  }
  return 'new_leads';
}

export const PipelineView: React.FC<PipelineViewProps> = ({
  prospects,
  salesTeam,
  activeRep,
  onUpdateStage,
  onAddNote,
  onAssignRep,
  onChangeVertical,
  onOpenEmail,
  onOpenStudy,
  onOpenProfile,
  onNavigateReview,
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [verticalFilter, setVerticalFilter] = useState<string>('all');
  const [selectedProspectId, setSelectedProspectId] = useState<string | null>(null);

  const [newNoteText, setNewNoteText] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  // Detail Drill-down Modal State
  const [drillDownState, setDrillDownState] = useState<{
    title: string;
    stageId?: ExecutivePipelineColumnId | PipelineStage | 'all' | 'active_sequences' | string;
    color: string;
  } | null>(null);

  const filtered = prospects.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      !q ||
      (p.siteId && p.siteId.toLowerCase().includes(q)) ||
      p.companyName.toLowerCase().includes(q) ||
      p.contactName.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.location && p.location.toLowerCase().includes(q));
    const matchesVertical = verticalFilter === 'all' || p.serviceVertical === verticalFilter;
    return matchesSearch && matchesVertical;
  });

  const selectedProspect = prospects.find((p) => p.id === selectedProspectId);

  const totalMeetings = prospects.filter((p) => p.pipelineStage === 'meeting_booked' || p.status === 'Meeting Booked').length;
  const totalInReview = prospects.filter((p) => p.pipelineStage === 'pending_review' || p.reviewStatus === 'pending_review').length;
  const totalInOutreach = prospects.filter((p) => getProspectColumnId(p) === 'in_outreach').length;
  const totalReplied = prospects.filter((p) => getProspectColumnId(p) === 'replied').length;

  // Prospects for the active drill down modal
  const drillDownProspects = drillDownState ? prospects.filter((p) => {
    if (drillDownState.stageId === 'all') return true;
    if (drillDownState.stageId === 'active_sequences') {
      return getProspectColumnId(p) === 'in_outreach';
    }
    return p.pipelineStage === drillDownState.stageId || getProspectColumnId(p) === drillDownState.stageId;
  }) : [];

  const handleOpenDrillDown = (title: string, stageId: ExecutivePipelineColumnId | PipelineStage | 'all' | 'active_sequences' | string, color: string) => {
    setDrillDownState({ title, stageId, color });
  };

  const handleAddNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim() || !selectedProspectId) return;
    setIsSubmittingNote(true);
    onAddNote(selectedProspectId, newNoteText.trim(), 'Sales Director');
    setNewNoteText('');
    setIsSubmittingNote(false);
  };

  return (
    <div className="space-y-6">
      
      {/* Executive Themed Pipeline Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white rounded-3xl p-6 sm:p-7 shadow-[0_12px_36px_-6px_rgba(15,23,42,0.45)] border border-blue-500/25">
        <div className="absolute -right-8 -top-8 w-64 h-64 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-blue-500/25 text-blue-300 border border-blue-400/30 flex items-center gap-1.5">
                <Columns3 className="w-3 h-3 text-blue-300" />
                <span>6 Executive Pipeline Stages</span>
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-blue-200 font-semibold font-mono">
                {prospects.length} Total Pipeline Accounts
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Sales Pipeline
            </h1>
            <p className="text-xs text-blue-200/80 mt-1">
              Streamlined revenue workflow from initial outreach to deal closure.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {totalInReview > 0 && (
              <button
                type="button"
                onClick={onNavigateReview}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-extrabold shadow-md btn-3d active:animate-wobble-click flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{totalInReview} Needs Review</span>
              </button>
            )}

            {/* View Mode Toggle with 3D Pills */}
            <div className="flex items-center bg-slate-800/90 p-1 rounded-xl border border-slate-700 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-blue-600 text-white shadow-md animate-wobble-click' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>Kanban</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-blue-600 text-white shadow-md animate-wobble-click' : 'text-slate-400 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Summary Stage Cards with 3D Hover & Click Wobble */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 mt-5 border-t border-slate-700/60">
          <button
            type="button"
            onClick={() => handleOpenDrillDown('All Leads in Pipeline', 'all', 'border-slate-300 bg-slate-50')}
            className="p-3.5 bg-slate-800/60 hover:bg-slate-800/90 rounded-2xl border border-slate-700 hover:border-blue-400 text-left transition-all cursor-pointer card-3d-interactive active:animate-wobble-click"
          >
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Leads</span>
            <span className="text-xl font-extrabold text-white font-mono">{prospects.length}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenDrillDown('Active Outreach', 'in_outreach', 'border-blue-300 bg-blue-50')}
            className="p-3.5 bg-slate-800/60 hover:bg-slate-800/90 rounded-2xl border border-blue-500/30 hover:border-blue-400 text-left transition-all cursor-pointer card-3d-interactive active:animate-wobble-click"
          >
            <span className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block">In Outreach</span>
            <span className="text-xl font-extrabold text-white font-mono">{totalInOutreach}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenDrillDown('Replied Leads', 'replied', 'border-teal-300 bg-teal-50')}
            className="p-3.5 bg-slate-800/60 hover:bg-slate-800/90 rounded-2xl border border-teal-500/30 hover:border-teal-400 text-left transition-all cursor-pointer card-3d-interactive active:animate-wobble-click"
          >
            <span className="text-[10px] font-bold text-teal-300 uppercase tracking-wider block">Replied / Engaged</span>
            <span className="text-xl font-extrabold text-white font-mono">{totalReplied}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenDrillDown('Meetings Booked', 'meeting_booked', 'border-purple-300 bg-purple-50')}
            className="p-3.5 bg-slate-800/60 hover:bg-slate-800/90 rounded-2xl border border-purple-500/30 hover:border-purple-400 text-left transition-all cursor-pointer card-3d-interactive active:animate-wobble-click"
          >
            <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider block">Meetings Booked 🏆</span>
            <span className="text-xl font-extrabold text-white font-mono">{totalMeetings}</span>
          </button>
        </div>

        {/* Clean Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 mt-3 border-t border-slate-100">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Filter by Site ID, company, contact..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all text-slate-900"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <select
              value={verticalFilter}
              onChange={(e) => setVerticalFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-bold focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Departments</option>
              <option value="Digitized FM">Digitized FM</option>
              <option value="IT Services">IT Services</option>
              <option value="Hospitality Recruitment">Hospitality Recruitment</option>
              <option value="Healthcare Recruitment">Healthcare Recruitment</option>
              <option value="Property & Real Estate">Property & Real Estate</option>
            </select>

            {(verticalFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setVerticalFilter('all');
                  setSearchQuery('');
                }}
                className="text-2xs text-slate-500 hover:text-slate-800 underline font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 6-COLUMN IN-FRAME KANBAN BOARD */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-start">
          {STAGES_CONFIG.map((col) => {
            const colProspects = filtered.filter((p) => getProspectColumnId(p) === col.id);
            return (
              <div
                key={col.id}
                className={`flex flex-col bg-slate-100/70 border ${col.borderColor} rounded-2xl shadow-2xs overflow-hidden max-h-[calc(100vh-290px)] min-h-[300px]`}
              >
                {/* Column Header */}
                <div className={`p-3 border-b ${col.borderColor} ${col.headerBg} flex items-center justify-between`}>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs">{col.iconText}</span>
                    <span className="font-bold text-xs truncate">{col.label}</span>
                  </div>
                  <span className={`text-2xs font-mono font-bold px-2 py-0.5 rounded-full ${col.badgeColor}`}>
                    {colProspects.length}
                  </span>
                </div>

                {/* Column Cards Container */}
                <div className="p-2.5 overflow-y-auto space-y-2.5 flex-1 scrollbar-thin">
                  {colProspects.map((prospect) => (
                    <div
                      key={prospect.id}
                      onClick={() => setSelectedProspectId(prospect.id)}
                      className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer group card-3d-interactive active:animate-wobble-click ${
                        selectedProspectId === prospect.id
                          ? 'bg-blue-50/50 border-blue-500 ring-2 ring-blue-400/40 shadow-lg -translate-y-1'
                          : 'bg-white border-slate-200/90 hover:border-blue-400 shadow-2xs hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          {prospect.siteId && (
                            <span className="font-mono text-[10px] font-bold text-blue-700 block tabular-nums">
                              {prospect.siteId}
                            </span>
                          )}
                          <h4 className="font-bold text-xs text-slate-900 group-hover:text-blue-700 leading-snug truncate">
                            {prospect.companyName}
                          </h4>
                        </div>
                        {onOpenProfile && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenProfile(prospect);
                            }}
                            title="Open Company Profile & Notes"
                            className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors cursor-pointer shrink-0"
                          >
                            <StickyNote className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="text-2xs text-slate-600 mt-1 truncate">
                        {prospect.contactName} · {prospect.contactTitle || 'Lead'}
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-3xs">
                        <span className="px-1.5 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-700 truncate max-w-[110px]">
                          {prospect.location || 'UK'}
                        </span>

                        <span className="font-mono text-slate-400 font-semibold">
                          {prospect.serviceVertical.replace(' Recruitment', '')}
                        </span>
                      </div>
                    </div>
                  ))}

                  {colProspects.length === 0 && (
                    <div className="py-8 text-center text-slate-400 text-2xs font-medium">
                      Empty
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-3xs">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const stageColId = getProspectColumnId(p);
                  const stageObj = STAGES_CONFIG.find((s) => s.id === stageColId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {p.siteId && (
                            <button
                              type="button"
                              onClick={() => onOpenProfile && onOpenProfile(p)}
                              className="font-mono text-[11px] font-bold text-blue-700 hover:underline cursor-pointer tabular-nums"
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
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.contactName} ({p.contactTitle})</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-2xs font-bold ${stageObj?.badgeColor || 'bg-slate-100 text-slate-700'}`}>
                          {stageObj?.label || p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{p.serviceVertical}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {onOpenProfile && (
                            <button
                              type="button"
                              onClick={() => onOpenProfile(p)}
                              className="px-2.5 py-1 text-2xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer inline-flex items-center gap-1"
                            >
                              <StickyNote className="w-3 h-3 text-amber-600" />
                              <span>Profile &amp; Notes</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedProspectId(p.id)}
                            className="px-2.5 py-1 text-2xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                          >
                            Stage
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Prospect Detail Drawer / Modal */}
      {selectedProspect && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedProspect.companyName}</h3>
                <p className="text-xs text-slate-500">
                  {selectedProspect.contactName} · {selectedProspect.contactTitle} ({selectedProspect.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProspectId(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Update Pipeline Stage:</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {STAGES_CONFIG.map((stage) => {
                    const isCurrent = getProspectColumnId(selectedProspect) === stage.id;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => {
                          onUpdateStage(selectedProspect.id, stage.id as unknown as PipelineStage);
                          setSelectedProspectId(null);
                        }}
                        className={`p-2 rounded-xl text-left font-bold text-2xs transition-all cursor-pointer border ${
                          isCurrent 
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {stage.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProspectId(null);
                    onOpenStudy(selectedProspect);
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all cursor-pointer shadow-2xs hover:shadow-xs hover:-translate-y-0.5"
                >
                  View Deep Research
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProspectId(null);
                    onOpenEmail(selectedProspect);
                  }}
                  className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all cursor-pointer shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:scale-98"
                >
                  Open Email Studio
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Drill-down Modal */}
      {drillDownState && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">{drillDownState.title} ({drillDownProspects.length})</h3>
              <button
                type="button"
                onClick={() => setDrillDownState(null)}
                className="text-slate-400 hover:text-slate-600 text-xl leading-none p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 flex-1 my-3 pr-1">
              {drillDownProspects.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-900 block">{p.companyName}</span>
                    <span className="text-2xs text-slate-500">{p.contactName} · {p.contactTitle} ({p.email})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDrillDownState(null);
                      setSelectedProspectId(p.id);
                    }}
                    className="px-2.5 py-1 text-2xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                  >
                    Manage Lead
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setDrillDownState(null)}
                className="px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
