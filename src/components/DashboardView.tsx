import React, { useState, useMemo, useEffect } from 'react';
import {
  Send,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  FileSpreadsheet,
  Calendar,
  Building2,
  Brain,
  ChevronDown,
  ChevronUp,
  Filter,
  RotateCcw,
  Users,
  Layers,
  StickyNote,
} from 'lucide-react';
import {
  ALL_SERVICE_VERTICALS,
  DailyCadenceStats,
  OutreachStatus,
  Prospect,
  SentEmailLog,
  ServiceVertical,
  TeamUser,
} from '../types';
import { AppTab } from './Header';
import { ensureContacts } from '../utils/duplicateDetector';
import {
  normalizeSalesStage,
  shouldPauseFollowUps,
  hasInitialOutreachSent,
  isRepliedOrEngaged,
} from '../utils/statusHelper';

interface DashboardViewProps {
  prospects: Prospect[];
  emailLogs: SentEmailLog[];
  stats: DailyCadenceStats;
  currentUser?: TeamUser | null;
  teamUsers?: TeamUser[];
  onOpenStudy: (prospect: Prospect) => void;
  onOpenEmail: (prospect: Prospect) => void;
  onOpenProfile?: (prospect: Prospect) => void;
  onNavigateTab: (tab: AppTab) => void;
  onRunBatch: () => void;
  onOpenCsvImport: () => void;
  onClearAllData?: () => void;
  onUpdateLeadStatus?: (prospectId: string, newStatus: OutreachStatus) => void;
}

function getLocalCalendarDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toLocalCalendarDateKey(isoString?: string): string | null {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    const raw = isoString.split('T')[0];
    return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  }
  return getLocalCalendarDateKey(parsed);
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  prospects,
  emailLogs,
  stats,
  currentUser,
  teamUsers = [],
  onOpenStudy,
  onOpenEmail,
  onOpenProfile,
  onNavigateTab,
  onRunBatch,
  onOpenCsvImport,
}) => {
  const isAdmin = currentUser?.role === 'admin';
  const [showAllMetrics, setShowAllMetrics] = useState(false);

  // Admin-only filters for inspecting any team member's view & work and/or any specific sector
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [selectedSector, setSelectedSector] = useState<'all' | ServiceVertical>('all');

  const selectedUser = useMemo(
    () => (isAdmin && selectedUserId !== 'all' ? teamUsers.find((u) => u.id === selectedUserId) || null : null),
    [isAdmin, selectedUserId, teamUsers]
  );

  // Sectors available in the Admin sector dropdown (narrowed to selected user's sectors when a dedicated member is chosen)
  const selectableSectors: ServiceVertical[] = useMemo(() => {
    if (selectedUser && selectedUser.role !== 'admin') {
      return selectedUser.allowedSectors || [];
    }
    return ALL_SERVICE_VERTICALS;
  }, [selectedUser]);

  // Reset sector filter if switching to a user whose assigned sectors do not include the active sector
  useEffect(() => {
    if (selectedSector !== 'all' && !selectableSectors.includes(selectedSector)) {
      setSelectedSector('all');
    }
  }, [selectableSectors, selectedSector]);

  // If selected user is deleted, fall back to All Users
  useEffect(() => {
    if (selectedUserId !== 'all' && teamUsers.length > 0 && !teamUsers.some((u) => u.id === selectedUserId)) {
      setSelectedUserId('all');
    }
  }, [selectedUserId, teamUsers]);

  // Build prospect sector lookup so legacy logs without serviceVertical still filter accurately
  const prospectSectorById = useMemo(() => {
    const map = new Map<string, ServiceVertical>();
    for (const p of prospects) {
      map.set(p.id, p.serviceVertical);
    }
    return map;
  }, [prospects]);

  // Apply Admin User + Sector filters (non-Admins already receive strictly sector-isolated arrays from App.tsx)
  const filteredProspects = useMemo(() => {
    if (!isAdmin) return prospects;
    return prospects.filter((p) => {
      if (selectedUser && selectedUser.role !== 'admin') {
        if (!selectedUser.allowedSectors.includes(p.serviceVertical)) return false;
      }
      if (selectedSector !== 'all' && p.serviceVertical !== selectedSector) {
        return false;
      }
      return true;
    });
  }, [prospects, isAdmin, selectedUser, selectedSector]);

  const filteredEmailLogs = useMemo(() => {
    if (!isAdmin) return emailLogs;
    return emailLogs.filter((log) => {
      const logSector = log.serviceVertical || prospectSectorById.get(log.companyId);
      if (selectedUser) {
        const emailMatches =
          typeof log.sentByEmail === 'string' &&
          log.sentByEmail.toLowerCase() === selectedUser.email.toLowerCase();
        if (!emailMatches) return false;
        if (selectedUser.role !== 'admin' && logSector && !selectedUser.allowedSectors.includes(logSector)) {
          return false;
        }
      }
      if (selectedSector !== 'all' && logSector !== selectedSector) {
        return false;
      }
      return true;
    });
  }, [emailLogs, isAdmin, selectedUser, selectedSector, prospectSectorById]);

  const todayKey = getLocalCalendarDateKey();
  const todayLabel = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // 1. Total Companies & Contacts
  const totalCompanies = filteredProspects.length;
  const totalContacts = filteredProspects.reduce((acc, p) => {
    const contacts = ensureContacts(p);
    return acc + (contacts.length > 0 ? contacts.length : 1);
  }, 0);

  // 2. Research Pending & Progress
  const researchPendingCount = filteredProspects.filter((p) => {
    const stage = normalizeSalesStage(p.status);
    return stage === 'Research Pending' || stage === 'New Lead' || !p.studyNotes?.companyOverview;
  }).length;

  const researchCompletedCount = filteredProspects.filter((p) => {
    const stage = normalizeSalesStage(p.status);
    return stage === 'Research Completed' || !!p.studyNotes?.companyOverview;
  }).length;

  const researchProgressPercent =
    totalCompanies > 0 ? Math.round((researchCompletedCount / totalCompanies) * 100) : 0;

  // 3. Pending Review Emails (cumulative from past dates through today's calendar day)
  const pendingReviewProspects = useMemo(() => {
    return filteredProspects.filter((p) => {
      if (hasInitialOutreachSent(p) || shouldPauseFollowUps(p)) return false;
      const stage = normalizeSalesStage(p.status);
      const isPendingDraft =
        p.reviewStatus === 'pending_review' ||
        stage === 'Awaiting Approval' ||
        stage === 'Email Drafted' ||
        Boolean(p.personalizedEmail && p.reviewStatus !== 'approved' && p.reviewStatus !== 'dispatched');
      if (!isPendingDraft) return false;
      const createdKey = toLocalCalendarDateKey(p.createdAt);
      return !createdKey || createdKey <= todayKey;
    });
  }, [filteredProspects, todayKey]);

  const pendingReviewCount = pendingReviewProspects.length;
  const pendingFromPastDays = pendingReviewProspects.filter((p) => {
    const createdKey = toLocalCalendarDateKey(p.createdAt);
    return Boolean(createdKey && createdKey < todayKey);
  }).length;

  // 4. Emails Sent Today (strictly current local calendar day)
  const emailsSentTodayCount = useMemo(() => {
    return filteredEmailLogs.filter((log) => toLocalCalendarDateKey(log.sentAt) === todayKey).length;
  }, [filteredEmailLogs, todayKey]);

  const totalEmailsSentInScope = filteredEmailLogs.length;

  // 5. Meetings Booked & Engagement
  const initialEmailsSent = filteredProspects.filter((p) => hasInitialOutreachSent(p)).length;
  const repliesReceived = filteredProspects.filter((p) => isRepliedOrEngaged(p)).length;

  const meetingsBooked = filteredProspects.filter((p) => {
    const stage = normalizeSalesStage(p.status);
    return stage === 'Meeting Booked' || p.pipelineStage === 'meeting_booked';
  }).length;

  const followUpsDueCount = filteredProspects.reduce((acc, p) => {
    if (!p.followUps || !hasInitialOutreachSent(p) || shouldPauseFollowUps(p)) return acc;
    const due = p.followUps.filter((f) => {
      if (f.status === 'sent' || f.status === 'skipped' || f.status === 'paused') return false;
      return f.dueDate && f.dueDate <= todayKey;
    }).length;
    return acc + due;
  }, 0);

  const followUpsSentInScope = filteredEmailLogs.filter(
    (l) => l.step === 'Follow-up 1' || l.step === 'Follow-up 2' || l.step === 'Follow-up 3'
  ).length;

  const qualifiedOpportunities = filteredProspects.filter((p) => {
    const stage = normalizeSalesStage(p.status);
    return stage === 'Qualified Opportunity' || stage === 'Discussion Ongoing' || stage === 'Interested';
  }).length;

  const dealsWon = filteredProspects.filter((p) => {
    const stage = normalizeSalesStage(p.status);
    return stage === 'Won' || p.pipelineStage === 'won';
  }).length;

  const estimatedPipelineValue =
    meetingsBooked * 18000 + qualifiedOpportunities * 32000 + dealsWon * 48000;

  const replyRateInScope =
    initialEmailsSent > 0 ? Math.round((repliesReceived / initialEmailsSent) * 100) : 0;

  const hasActiveAdminFilter = isAdmin && (selectedUserId !== 'all' || selectedSector !== 'all');

  const pendingScopeLabel = isAdmin
    ? hasActiveAdminFilter
      ? `${pendingFromPastDays > 0 ? `${pendingFromPastDays} prior · ` : ''}through ${todayLabel}`
      : `All users & sectors · through ${todayLabel}`
    : `${pendingFromPastDays > 0 ? `${pendingFromPastDays} prior · ` : ''}assigned sectors · through ${todayLabel}`;

  return (
    <div className="space-y-6">
      {/* Overview Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Overview Dashboard
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 mt-1">
            {isAdmin ? (
              <>
                <span>Main Admin Console</span>
                <span aria-hidden="true">·</span>
                <span>
                  {selectedUser
                    ? `Viewing ${selectedUser.name}'s sectors & sent work`
                    : 'All team members'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedSector === 'all' ? 'All sectors' : selectedSector}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-600">{todayLabel}</span>
              </>
            ) : (
              <>
                <span>Dedicated Sector Workspace</span>
                <span aria-hidden="true">·</span>
                <span>{(currentUser?.allowedSectors || []).join(' / ') || 'Assigned sectors'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-600">{todayLabel}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Admin-Only User & Sector Filter Bar */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 shrink-0">
            <Filter className="w-4 h-4 text-blue-600" />
            <span>Admin View Filter</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-1 lg:justify-end">
            {/* Team Member Filter */}
            <div className="flex items-center gap-2 min-w-[220px] flex-1 sm:flex-initial">
              <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <label htmlFor="admin-user-filter" className="sr-only">
                Filter by Team Member
              </label>
              <select
                id="admin-user-filter"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full sm:w-56 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
              >
                <option value="all">All Users (Team-Wide)</option>
                {teamUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role === 'admin' ? 'Admin' : `${u.allowedSectors.length} sector${u.allowedSectors.length === 1 ? '' : 's'}`})
                  </option>
                ))}
              </select>
            </div>

            {/* Sector Filter */}
            <div className="flex items-center gap-2 min-w-[210px] flex-1 sm:flex-initial">
              <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <label htmlFor="admin-sector-filter" className="sr-only">
                Filter by Sector
              </label>
              <select
                id="admin-sector-filter"
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value as 'all' | ServiceVertical)}
                className="w-full sm:w-52 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
              >
                <option value="all">
                  {selectedUser && selectedUser.role !== 'admin'
                    ? `All Assigned Sectors (${selectableSectors.length})`
                    : 'All Sectors (8)'}
                </option>
                {selectableSectors.map((sector) => (
                  <option key={sector} value={sector}>
                    {sector}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveAdminFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedUserId('all');
                  setSelectedSector('all');
                }}
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset View</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* UNIFIED 5-CARD KPI ROW MATCHING MAIN MENU ORDER */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* 1. Total Companies -> Companies & Leads */}
        <div
          onClick={() => onNavigateTab('companies')}
          className="group relative bg-white rounded-2xl p-5 border border-slate-200/90 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)] hover:border-blue-400 cursor-pointer overflow-hidden card-3d-interactive active:animate-wobble-click flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-blue-600 transition-colors block">
                Total Companies
              </span>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight mt-2">
                {totalCompanies.toLocaleString()}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 shadow-2xs shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-slate-500 gap-1.5">
            <span className="font-semibold font-mono tabular-nums text-slate-700">{totalContacts}</span>
            <span className="truncate">position holders identified</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* 2. Research Pending -> AI Company Research */}
        <div
          onClick={() => onNavigateTab('research')}
          className="group relative bg-white rounded-2xl p-5 border border-amber-200/80 shadow-[0_4px_20px_-4px_rgba(245,158,11,0.08)] hover:border-amber-400 cursor-pointer overflow-hidden card-3d-interactive active:animate-wobble-click flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-amber-600 transition-colors block">
                Research Pending
              </span>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight mt-2">
                {researchPendingCount.toLocaleString()}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50/80 border border-amber-100 flex items-center justify-center text-amber-600 group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white transition-all duration-300 shadow-2xs shrink-0">
              <Brain className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(researchCompletedCount > 0 ? 10 : 0, Math.min(100, researchProgressPercent))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-mono tabular-nums">{researchCompletedCount} completed</span>
              <span className="font-semibold font-mono tabular-nums text-amber-600">{researchProgressPercent}%</span>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber-400 to-amber-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* 3. Pending Review Emails -> Review Emails (Past through Calendar Day) */}
        <div
          onClick={() => onNavigateTab('review')}
          className="group relative bg-white rounded-2xl p-5 border border-indigo-200/80 shadow-[0_4px_20px_-4px_rgba(99,102,241,0.08)] hover:border-indigo-400 cursor-pointer overflow-hidden card-3d-interactive active:animate-wobble-click flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-indigo-600 transition-colors block">
                Pending Review
              </span>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight mt-2">
                {pendingReviewCount.toLocaleString()}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-indigo-50/80 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300 shadow-2xs shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 text-[11px] text-slate-500 truncate" title={pendingScopeLabel}>
            {pendingScopeLabel}
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-indigo-500 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* 4. Emails Sent Today (Calendar Day) -> Email History */}
        <div
          onClick={() => onNavigateTab('history')}
          className="group relative bg-white rounded-2xl p-5 border border-emerald-200/80 shadow-[0_4px_20px_-4px_rgba(16,185,129,0.08)] hover:border-emerald-400 cursor-pointer overflow-hidden card-3d-interactive active:animate-wobble-click flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-emerald-600 transition-colors block">
                Emails Sent Today
              </span>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight mt-2">
                {emailsSentTodayCount.toLocaleString()}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50/80 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300 shadow-2xs shrink-0">
              <Send className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500 gap-1">
            <span className="truncate">{todayLabel}</span>
            <span className="font-semibold font-mono tabular-nums text-emerald-700 shrink-0">
              {totalEmailsSentInScope} total
            </span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* 5. Meetings Booked -> Sales Pipeline */}
        <div
          onClick={() => onNavigateTab('pipeline')}
          className="group relative bg-white rounded-2xl p-5 border border-purple-200/80 shadow-[0_4px_20px_-4px_rgba(168,85,247,0.08)] hover:border-purple-400 cursor-pointer overflow-hidden card-3d-interactive active:animate-wobble-click flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 group-hover:text-purple-600 transition-colors block">
                Meetings Booked
              </span>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight mt-2">
                {meetingsBooked.toLocaleString()}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-purple-50/80 border border-purple-100 flex items-center justify-center text-purple-600 group-hover:scale-110 group-hover:bg-purple-600 group-hover:text-white transition-all duration-300 shadow-2xs shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-slate-500 gap-1.5">
            <span className="font-semibold font-mono tabular-nums text-purple-600">{repliesReceived}</span>
            <span className="truncate">positive responses</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-purple-400 to-pink-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      {/* Expandable Detailed Platform Metrics Toggle */}
      <div className="flex items-center justify-between border-t border-slate-200/80 pt-4">
        <button
          type="button"
          onClick={() => setShowAllMetrics(!showAllMetrics)}
          className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900 bg-blue-50/80 hover:bg-blue-100 px-4 py-2 rounded-xl transition-all cursor-pointer border border-blue-200/60 shadow-2xs"
        >
          <span>{showAllMetrics ? 'Hide Detailed Platform Statistics' : 'View Detailed Platform Metrics'}</span>
          {showAllMetrics ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        <span className="text-xs text-slate-500 hidden sm:inline">
          UK Working-Day Cadence · Hourly Cap {stats.hourlySendingRate}/hr
        </span>
      </div>

      {/* Expanded Detailed Metrics Grid (Scoped to Active Admin Filter or User Sectors) */}
      {showAllMetrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 p-5 bg-slate-100/70 rounded-2xl border border-slate-200/80 animate-in fade-in duration-300">
          <div
            onClick={() => onNavigateTab('review')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-indigo-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Pending Review Backlog</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{pendingReviewCount}</div>
            <div className="text-2xs text-indigo-600 mt-1 font-medium">Past through {todayLabel}</div>
          </div>

          <div
            onClick={() => onNavigateTab('history')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-emerald-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Sent Today (Calendar Day)</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">{emailsSentTodayCount}</div>
            <div className="text-2xs text-slate-500 mt-1">{totalEmailsSentInScope} total logged in scope</div>
          </div>

          <div
            onClick={() => onNavigateTab('calendar')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-sky-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Follow-ups Due</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-sky-700 mt-1">{followUpsDueCount}</div>
            <div className="text-2xs text-slate-500 mt-1">Excludes UK bank holidays</div>
          </div>

          <div
            onClick={() => onNavigateTab('history')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-indigo-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Follow-ups Sent</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{followUpsSentInScope}</div>
            <div className="text-2xs text-slate-500 mt-1">Cadence steps 1, 2, 3</div>
          </div>

          <div
            onClick={() => onNavigateTab('pipeline')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-teal-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Responses Received</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-teal-700 mt-1">{repliesReceived}</div>
            <div className="text-2xs text-teal-600 mt-1 font-medium">{replyRateInScope}% reply rate</div>
          </div>

          <div
            onClick={() => onNavigateTab('pipeline')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-purple-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Pipeline Value</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-purple-700 mt-1">
              £{estimatedPipelineValue > 0 ? (estimatedPipelineValue / 1000).toFixed(0) + 'k' : '0'}
            </div>
            <div className="text-2xs text-slate-500 mt-1">Annualized contract value</div>
          </div>

          <div
            onClick={() => onNavigateTab('pipeline')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-blue-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Qualified Deals</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">{qualifiedOpportunities}</div>
            <div className="text-2xs text-slate-500 mt-1">Active sales discussions</div>
          </div>

          <div
            onClick={() => onNavigateTab('history')}
            className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs hover:border-emerald-300 cursor-pointer transition-all"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Initial Outreach Sent</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{initialEmailsSent}</div>
            <div className="text-2xs text-emerald-600 mt-1 font-medium">Companies contacted</div>
          </div>
        </div>
      )}

      {/* RECENT COMPANIES & OUTREACH LAUNCHPAD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recent Leads & Research Status */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Recent Companies &amp; Decision-Makers</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('companies')}
              className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              View All ({totalCompanies})
            </button>
          </div>

          {filteredProspects.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl">
              <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-700">
                {hasActiveAdminFilter
                  ? 'No companies match the active user or sector filter'
                  : 'No companies loaded yet'}
              </p>
              <p className="text-2xs text-slate-500 mt-1">
                {hasActiveAdminFilter
                  ? 'Adjust the Admin View Filter above or reset to inspect all sectors'
                  : 'Upload a CSV or Excel file to begin automated deep research'}
              </p>
              {hasActiveAdminFilter ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUserId('all');
                    setSelectedSector('all');
                  }}
                  className="mt-3 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Reset Admin Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenCsvImport}
                  className="mt-3 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  Upload Leads Now
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredProspects.slice(0, 6).map((prospect) => {
                const contacts = ensureContacts(prospect);
                const hasResearch = !!prospect.studyNotes?.companyOverview;
                return (
                  <div key={prospect.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        {prospect.siteId && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile && onOpenProfile(prospect)}
                            className="font-mono text-[11px] font-bold text-blue-700 hover:underline shrink-0 cursor-pointer tabular-nums"
                            title="Open Company Profile & Notes"
                          >
                            {prospect.siteId}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenProfile && onOpenProfile(prospect)}
                          className="font-bold text-slate-900 hover:text-blue-700 truncate cursor-pointer text-left"
                        >
                          {prospect.companyName}
                        </button>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-[11px] text-slate-500 truncate">{prospect.serviceVertical}</span>
                      </div>
                      <div className="text-2xs text-slate-500 truncate mt-0.5">
                        {contacts.length} Contact{contacts.length > 1 ? 's' : ''} · {prospect.location || 'UK'} · {normalizeSalesStage(prospect.status)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {onOpenProfile && (
                        <button
                          type="button"
                          onClick={() => onOpenProfile(prospect)}
                          className="px-2.5 py-1 text-2xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
                        >
                          <StickyNote className="w-3 h-3 text-amber-600" />
                          <span>Notes{(prospect.notes?.length || 0) > 0 ? ` (${prospect.notes?.length})` : ''}</span>
                        </button>
                      )}
                      {hasResearch ? (
                        <button
                          type="button"
                          onClick={() => onOpenStudy(prospect)}
                          className="px-2.5 py-1 text-2xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          View Research
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenStudy(prospect)}
                          className="px-2.5 py-1 text-2xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          Start Study
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenEmail(prospect)}
                        className="px-2.5 py-1 text-2xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        Email Draft
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 1 Col: Quick Launch Actions */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Outreach Launchpad</span>
          </h3>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onOpenCsvImport}
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Import Company Leads</div>
                  <div className="text-2xs text-slate-500">Excel / CSV with deduplication</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('review')}
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-left transition-all cursor-pointer flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Review Pending Emails</div>
                  <div className="text-2xs text-slate-500">{pendingReviewCount} drafts waiting through today</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={onRunBatch}
              className="w-full p-3 rounded-xl border border-blue-200 bg-blue-600 text-white hover:bg-blue-700 text-left transition-all cursor-pointer flex items-center justify-between shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Batch Dispatch Queue</div>
                  <div className="text-2xs text-blue-100">Send approved emails</div>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
