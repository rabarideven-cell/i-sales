import React, { useState, useMemo } from 'react';
import { 
  Clock, 
  Search, 
  Sparkles, 
  Send, 
  CheckCircle2, 
  Calendar, 
  AlertCircle, 
  Filter, 
  ArrowRight, 
  RefreshCw, 
  FileText, 
  Building2, 
  Mail, 
  User, 
  ChevronDown, 
  CheckSquare, 
  Square,
  ShieldCheck,
  TrendingUp,
  SlidersHorizontal,
  Flame,
  HelpCircle,
  Users,
  PauseCircle,
  StickyNote
} from 'lucide-react';
import { Prospect, FollowUpStep, OutreachStatus, SchedulerSettings } from '../types';
import { ensureContacts } from '../utils/duplicateDetector';
import { addWorkingDays, formatUkDate } from '../utils/workingDays';
import { stripInternalFieldsForEmail } from '../utils/siteId';
import {
  CANONICAL_SALES_STAGES,
  normalizeSalesStage,
  shouldPauseFollowUps,
  hasInitialOutreachSent,
} from '../utils/statusHelper';

function getLocalCalendarDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface FollowUpsViewProps {
  prospects: Prospect[];
  schedulerSettings?: SchedulerSettings;
  suppressionList?: { email: string; reason: string; date: string }[];
  onUpdateLeadStatus: (prospectId: string, newStatus: OutreachStatus) => void;
  onUpdateFollowUp: (prospectId: string, stepIndex: number, updatedStep: Partial<FollowUpStep>) => void;
  onSendFollowUp: (prospect: Prospect, stepIndex: number) => Promise<boolean>;
  onBulkSendFollowUps: (items: { prospectId: string; stepIndex: number }[]) => Promise<void>;
  onNavigateReview: () => void;
  onOpenProfile?: (prospect: Prospect) => void;
}

export const FollowUpsView: React.FC<FollowUpsViewProps> = ({
  prospects,
  schedulerSettings,
  suppressionList = [],
  onUpdateLeadStatus,
  onUpdateFollowUp,
  onSendFollowUp,
  onBulkSendFollowUps,
  onNavigateReview,
  onOpenProfile,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dayFilter, setDayFilter] = useState<'due_today' | 'all' | 'day3' | 'day7' | 'day12'>('due_today');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'reviewed' | 'sent' | 'paused'>('all');
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]); // `${prospectId}-${stepIndex}`
  const [rewritingKey, setRewritingKey] = useState<string | null>(null);
  const [sendingKey, setSendingKey] = useState<string | null>(null);
  const [bulkSending, setBulkSending] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');

  // Extract all follow-up steps across all prospects using UK working-day math & company-wide pause rules
  const allFollowUps = useMemo(() => {
    const list: {
      key: string;
      prospect: Prospect;
      step: FollowUpStep;
      stepIndex: number;
      isDueToday: boolean;
      isPaused: boolean;
      formattedDueDate: string;
      targetRecipients: ReturnType<typeof ensureContacts>;
    }[] = [];

    const todayStr = getLocalCalendarDateKey();
    const excludeBankHolidays = schedulerSettings?.excludeBankHolidays ?? true;
    const suppressedEmails = new Set(suppressionList.map((s) => s.email.toLowerCase().trim()));

    prospects.forEach((prospect) => {
      if (!prospect.followUps || prospect.followUps.length === 0) return;

      const isStep1Sent = hasInitialOutreachSent(prospect);
      const companyPaused = shouldPauseFollowUps(prospect);
      const baseDateStr = (prospect.lastContactedAt || prospect.createdAt || new Date().toISOString()).split('T')[0];

      const allContacts = ensureContacts(prospect);
      const activeRecipients = allContacts.filter(
        (c) => c.selectedForOutreach !== false && !suppressedEmails.has((c.email || '').toLowerCase().trim())
      );

      prospect.followUps.forEach((step, stepIndex) => {
        const dueDateStr = step.dueDate
          ? step.dueDate.split('T')[0]
          : addWorkingDays(baseDateStr, step.dayDelay || (stepIndex === 0 ? 3 : stepIndex === 1 ? 6 : 9), excludeBankHolidays);

        const isPaused = (companyPaused || step.status === 'paused') && step.status !== 'sent';
        const isDueToday = isStep1Sent && !isPaused && dueDateStr <= todayStr && step.status !== 'sent' && activeRecipients.length > 0;

        const formattedDueDate = isPaused
          ? 'Paused (Reply / Closed / DNC)'
          : isStep1Sent
          ? formatUkDate(dueDateStr)
          : `+${step.dayDelay} working days after Step 1`;

        list.push({
          key: `${prospect.id}-${stepIndex}`,
          prospect,
          step,
          stepIndex,
          isDueToday,
          isPaused,
          formattedDueDate,
          targetRecipients: activeRecipients,
        });
      });
    });

    return list;
  }, [prospects, schedulerSettings, suppressionList]);

  // Filtered follow-ups
  const filteredFollowUps = useMemo(() => {
    return allFollowUps.filter((item) => {
      const stepNum = item.step.step || item.stepIndex + 1;
      // Step filter (works even when custom working-day delays are configured in Settings)
      if (dayFilter === 'day3' && stepNum !== 1) return false;
      if (dayFilter === 'day7' && stepNum !== 2) return false;
      if (dayFilter === 'day12' && stepNum !== 3) return false;
      if (dayFilter === 'due_today' && !item.isDueToday) return false;

      // Status filter
      if (statusFilter === 'paused' && !item.isPaused) return false;
      if (statusFilter !== 'all' && statusFilter !== 'paused') {
        if (item.isPaused && statusFilter !== 'sent') return false;
        if (item.step.status !== statusFilter) return false;
      }

      // Search term (includes internal Unique Site ID)
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesSiteId = (item.prospect.siteId || '').toLowerCase().includes(query);
        const matchesCompany = item.prospect.companyName.toLowerCase().includes(query);
        const matchesContact =
          item.prospect.contactName.toLowerCase().includes(query) ||
          item.targetRecipients.some((c) => c.name.toLowerCase().includes(query) || c.email.toLowerCase().includes(query));
        const matchesLocation = item.prospect.location?.toLowerCase().includes(query);
        const matchesRegion = item.prospect.region?.toLowerCase().includes(query);
        const matchesSubject = item.step.subject.toLowerCase().includes(query);
        const matchesBody = item.step.body.toLowerCase().includes(query);
        const matchesStrategy = item.step.openStrategy?.toLowerCase().includes(query);
        if (!matchesSiteId && !matchesCompany && !matchesContact && !matchesLocation && !matchesRegion && !matchesSubject && !matchesBody && !matchesStrategy) {
          return false;
        }
      }

      return true;
    });
  }, [allFollowUps, dayFilter, statusFilter, searchTerm]);

  // Counts
  const totalCount = allFollowUps.length;
  const day3Count = allFollowUps.filter((f) => (f.step.step || f.stepIndex + 1) === 1).length;
  const day7Count = allFollowUps.filter((f) => (f.step.step || f.stepIndex + 1) === 2).length;
  const day12Count = allFollowUps.filter((f) => (f.step.step || f.stepIndex + 1) === 3).length;
  const dueTodayCount = allFollowUps.filter((f) => f.isDueToday).length;
  const pendingReviewCount = allFollowUps.filter((f) => !f.isPaused && (f.step.status === 'pending' || !f.step.reviewed)).length;

  // Toggle selection
  const handleToggleSelect = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSelectAllFiltered = () => {
    if (selectedKeys.length === filteredFollowUps.length) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(filteredFollowUps.map((f) => f.key));
    }
  };

  // AI Rewrite Follow-Up Hook
  const handleAiRewrite = async (prospect: Prospect, stepIndex: number, hookStyle: string) => {
    const key = `${prospect.id}-${stepIndex}`;
    setRewritingKey(key);
    try {
      const res = await fetch('/api/emails/rewrite-followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospect: stripInternalFieldsForEmail(prospect),
          stepNumber: stepIndex + 1,
          hookStyle,
        }),
      });

      const data = await res.json();
      if (data.success && data.followUp) {
        onUpdateFollowUp(prospect.id, stepIndex, {
          subject: data.followUp.subject,
          body: data.followUp.body,
          openStrategy: data.followUp.openStrategy,
          reviewed: false, // reset review flag so sales rep inspects
          status: 'pending',
        });
      }
    } catch (err) {
      console.error('Error rewriting follow-up:', err);
    } finally {
      setRewritingKey(null);
    }
  };

  // Single Send
  const handleSendSingle = async (prospect: Prospect, stepIndex: number) => {
    const key = `${prospect.id}-${stepIndex}`;
    setSendingKey(key);
    try {
      await onSendFollowUp(prospect, stepIndex);
    } finally {
      setSendingKey(null);
    }
  };

  const parseFollowUpKey = (key: string) => {
    const lastDash = key.lastIndexOf('-');
    return {
      prospectId: lastDash !== -1 ? key.slice(0, lastDash) : key,
      stepIndex: lastDash !== -1 ? parseInt(key.slice(lastDash + 1), 10) : 0,
    };
  };

  // Bulk Send Selected
  const handleBulkSend = async () => {
    if (selectedKeys.length === 0) return;
    setBulkSending(true);
    const items = selectedKeys.map(parseFollowUpKey);

    try {
      await onBulkSendFollowUps(items);
      setSelectedKeys([]);
    } finally {
      setBulkSending(false);
    }
  };

  // Bulk Approve Selected
  const handleBulkApprove = () => {
    selectedKeys.forEach((key) => {
      const { prospectId, stepIndex } = parseFollowUpKey(key);
      onUpdateFollowUp(prospectId, stepIndex, {
        reviewed: true,
        status: 'reviewed',
      });
    });
    setSelectedKeys([]);
  };

  // Inline Edit
  const startEditing = (key: string, step: FollowUpStep) => {
    setEditingKey(key);
    setEditSubject(step.subject);
    setEditBody(step.body);
  };

  const saveInlineEdit = (prospectId: string, stepIndex: number) => {
    onUpdateFollowUp(prospectId, stepIndex, {
      subject: editSubject,
      body: editBody,
      reviewed: true,
      status: 'reviewed',
    });
    setEditingKey(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Executive Themed Follow-ups Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white rounded-3xl p-6 sm:p-7 shadow-[0_12px_36px_-6px_rgba(13,148,136,0.35)] border border-teal-500/25">
        <div className="absolute -right-8 -top-8 w-64 h-64 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-teal-500/25 text-teal-300 border border-teal-400/30 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal-300" />
                <span>Working-Day Cadence Automation</span>
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-teal-200 font-semibold font-mono">
                {totalCount} Active Automated Steps
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Follow-up Calendar
            </h1>
            <p className="text-xs text-teal-200/80 mt-1 max-w-xl">
              UK business hours automated sequence (Day +3, Day +7, Day +12). Pauses automatically upon lead reply.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-teal-950/80 border border-teal-500/40 px-4 py-2 rounded-2xl text-center shadow-inner">
              <span className="text-sm font-black font-mono text-teal-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>{dueTodayCount} Due Today</span>
              </span>
            </div>
            {selectedKeys.length > 0 && (
              <button
                type="button"
                onClick={handleBulkSend}
                disabled={bulkSending}
                className="px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-teal-500/25 btn-3d active:animate-wobble-click transition-all flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send Selected ({selectedKeys.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Control Bar: Search + Day-Wise Tabs + Status Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        
        {/* Day-Wise Tabs: Due Today FIRST, then All Follow-Ups, then Day +3 / +7 / +12 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Day-Wise Cadence:</span>
            </span>

            <button
              type="button"
              onClick={() => setDayFilter('due_today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                dayFilter === 'due_today'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
              }`}
            >
              <Flame className={`w-3.5 h-3.5 ${dayFilter === 'due_today' ? 'text-amber-200' : 'text-rose-500'}`} />
              <span>Due Today as per Calendar</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-3xs font-mono font-extrabold tabular-nums ${
                  dayFilter === 'due_today' ? 'bg-white/25 text-white' : 'bg-rose-600 text-white'
                }`}
              >
                {dueTodayCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDayFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                dayFilter === 'all'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Follow-Ups ({totalCount})
            </button>

            <button
              type="button"
              onClick={() => setDayFilter('day3')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                dayFilter === 'day3'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-sky-50 text-sky-800 hover:bg-sky-100 border border-sky-200'
              }`}
            >
              <span>Day +3 Benchmark</span>
              <span className="px-1.5 py-0.2 rounded-full text-3xs font-mono bg-white/20 font-extrabold tabular-nums">{day3Count}</span>
            </button>

            <button
              type="button"
              onClick={() => setDayFilter('day7')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                dayFilter === 'day7'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200'
              }`}
            >
              <span>Day +7 Bottleneck</span>
              <span className="px-1.5 py-0.2 rounded-full text-3xs font-mono bg-white/20 font-extrabold tabular-nums">{day7Count}</span>
            </button>

            <button
              type="button"
              onClick={() => setDayFilter('day12')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                dayFilter === 'day12'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-purple-50 text-purple-800 hover:bg-purple-100 border border-purple-200'
              }`}
            >
              <span>Day +12 Breakup</span>
              <span className="px-1.5 py-0.2 rounded-full text-3xs font-mono bg-white/20 font-extrabold tabular-nums">{day12Count}</span>
            </button>
          </div>

          {/* Quick Navigation to First Emails Review */}
          <button
            type="button"
            onClick={onNavigateReview}
            className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 underline cursor-pointer whitespace-nowrap"
          >
            <span>Review First Cold Emails →</span>
          </button>
        </div>

        {/* Search & Bulk Action Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Site ID (e.g. DFM-1001), company, contact, subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:bg-white transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span className="font-semibold text-slate-600">Review Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-transparent font-bold text-slate-800 focus:outline-hidden cursor-pointer"
              >
                <option value="all">All Follow-ups</option>
                <option value="pending">Waiting for Manual Review</option>
                <option value="reviewed">Approved & Ready to Send</option>
                <option value="paused">Paused (Replied / Closed / DNC)</option>
                <option value="sent">Dispatched / Sent</option>
              </select>
            </div>

            {/* Bulk Selection Actions */}
            {selectedKeys.length > 0 && (
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg p-1 animate-in fade-in">
                <span className="text-2xs font-bold text-blue-900 px-2 font-mono">
                  {selectedKeys.length} selected
                </span>
                <button
                  onClick={handleBulkApprove}
                  className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 rounded text-xs font-bold transition-colors cursor-pointer shadow-2xs flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                  <span>Bulk Approve</span>
                </button>
                <button
                  onClick={handleBulkSend}
                  disabled={bulkSending}
                  className="px-3 py-1 bg-blue-700 hover:bg-blue-800 text-white rounded text-xs font-bold transition-colors cursor-pointer shadow-2xs flex items-center gap-1 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5 text-blue-200" />
                  <span>{bulkSending ? 'Sending...' : 'Bulk Send Selected'}</span>
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Select All Checkbox bar */}
        {filteredFollowUps.length > 0 && (
          <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
            <button
              onClick={handleSelectAllFiltered}
              className="flex items-center gap-1.5 font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
            >
              {selectedKeys.length === filteredFollowUps.length && filteredFollowUps.length > 0 ? (
                <CheckSquare className="w-4 h-4 text-blue-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>Select All Displayed ({filteredFollowUps.length} follow-up emails)</span>
            </button>

            <span className="text-2xs text-slate-400 font-mono">
              Universal Sales Engine • Live Calendar Automation
            </span>
          </div>
        )}

      </div>

      {/* Follow-Ups List Cards */}
      <div className="space-y-4">
        {filteredFollowUps.map((item) => {
          const isSelected = selectedKeys.includes(item.key);
          const isRewriting = rewritingKey === item.key;
          const isSending = sendingKey === item.key;
          const isEditing = editingKey === item.key;
          const isApproved = item.step.status === 'reviewed' || item.step.reviewed;
          const isSent = item.step.status === 'sent';

          return (
            <div
              key={item.key}
              className={`bg-white border-2 rounded-2xl p-5 shadow-xs transition-all ${
                isSelected
                  ? 'border-blue-500 bg-blue-50/20'
                  : item.isDueToday
                  ? 'border-amber-300 hover:border-amber-400 bg-amber-50/10'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                
                {/* Left: Lead Header + Step Badge */}
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleSelect(item.key)}
                    className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-2xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        item.step.dayDelay === 3
                          ? 'bg-sky-100 text-sky-800 border border-sky-300'
                          : item.step.dayDelay === 7
                          ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                          : 'bg-purple-100 text-purple-800 border border-purple-300'
                      }`}>
                        Follow-Up {item.step.step} • Day +{item.step.dayDelay}
                      </span>

                      {item.isDueToday && (
                        <span className="text-2xs font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500 text-white animate-pulse">
                          🔥 Due Today
                        </span>
                      )}

                      <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Calendar: {item.formattedDueDate}</span>
                      </span>

                      {isSent ? (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Dispatched</span>
                        </span>
                      ) : item.isPaused ? (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700 border border-slate-300 flex items-center gap-1">
                          <PauseCircle className="w-3 h-3 text-slate-600" />
                          <span>Auto-Paused ({normalizeSalesStage(item.prospect.status)})</span>
                        </span>
                      ) : isApproved ? (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-300 flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-blue-600" />
                          <span>Approved by Sales</span>
                        </span>
                      ) : (
                        <span className="text-2xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 text-amber-600" />
                          <span>Waiting for Manual Review</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 flex-wrap">
                      <Building2 className="w-4 h-4 text-slate-500" />
                      {item.prospect.siteId && (
                        <button
                          type="button"
                          onClick={() => onOpenProfile && onOpenProfile(item.prospect)}
                          className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md cursor-pointer tabular-nums"
                          title="Open Company Profile & Notes (Internal Site ID — not sent in emails)"
                        >
                          {item.prospect.siteId}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenProfile && onOpenProfile(item.prospect)}
                        className="hover:text-blue-700 transition-colors cursor-pointer text-left"
                      >
                        {item.prospect.companyName}
                      </button>
                      <span className="text-xs font-normal text-slate-500">· {item.prospect.location}</span>
                    </h3>

                    <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.prospect.contactName}</span>
                      </span>
                      <span>({item.prospect.contactTitle})</span>
                      <span className="text-slate-400">|</span>
                      <span className="font-mono text-blue-700">{item.prospect.email}</span>
                      {item.targetRecipients.length > 1 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-3xs font-bold">
                          <Users className="w-3 h-3 text-blue-600" />
                          <span>
                            All {item.targetRecipients.length} Selected Personnel ({item.targetRecipients.map((r) => r.name.split(' ')[0]).join(', ')})
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Profile/Notes + Unified Canonical Lead Status Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 self-start lg:self-auto shrink-0">
                  {onOpenProfile && (
                    <button
                      type="button"
                      onClick={() => onOpenProfile(item.prospect)}
                      className="px-2.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                      <span>
                        Profile &amp; Notes
                        {(item.prospect.notes?.length || 0) > 0 ? ` (${item.prospect.notes?.length})` : ''}
                      </span>
                    </button>
                  )}
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
                    <span className="text-3xs font-extrabold uppercase text-slate-500">Sales Stage:</span>
                    <select
                      value={normalizeSalesStage(item.prospect.status)}
                      onChange={(e) => onUpdateLeadStatus(item.prospect.id, e.target.value as OutreachStatus)}
                      className="bg-transparent text-xs font-bold text-slate-800 focus:outline-hidden cursor-pointer"
                    >
                      {CANONICAL_SALES_STAGES.map((stage) => (
                        <option key={stage} value={stage}>
                          {stage}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

              </div>

              {/* Psychological Open Hook Strategy Badge */}
              <div className="my-3 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-bold text-slate-700">Open Strategy:</span>
                  <span className="text-slate-600 italic font-medium">
                    {item.step.openStrategy || (item.step.dayDelay === 3 ? 'Curiosity gap & regional benchmark' : item.step.dayDelay === 7 ? 'Operational bottleneck & contractor audit hook' : 'Executive breakup loss aversion')}
                  </span>
                </div>

                {/* AI Regeneration Hooks buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleAiRewrite(item.prospect, item.stepIndex, 'curiosity')}
                    disabled={isRewriting || isSent}
                    className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-3xs font-bold text-slate-700 transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    title="Regenerate with Curiosity Gap Hook"
                  >
                    <RefreshCw className={`w-3 h-3 text-blue-600 ${isRewriting ? 'animate-spin' : ''}`} />
                    <span>AI Rewrite Hook</span>
                  </button>
                  <button
                    onClick={() => handleAiRewrite(item.prospect, item.stepIndex, 'regional_benchmark')}
                    disabled={isRewriting || isSent}
                    className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-3xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                    title="Regenerate with Regional Benchmark"
                  >
                    Regional Hook
                  </button>
                  <button
                    onClick={() => handleAiRewrite(item.prospect, item.stepIndex, 'executive_breakup')}
                    disabled={isRewriting || isSent}
                    className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-3xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                    title="Regenerate with Breakup Hook"
                  >
                    Breakup Hook
                  </button>
                </div>
              </div>

              {/* Email Content: Subject & Body */}
              <div className="space-y-3 pt-1">
                {isEditing ? (
                  <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-blue-200">
                    <div>
                      <label className="text-3xs font-extrabold uppercase text-slate-500 block mb-1">Subject Line</label>
                      <input
                        type="text"
                        value={editSubject}
                        onChange={(e) => setEditSubject(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-blue-600"
                      />
                    </div>
                    <div>
                      <label className="text-3xs font-extrabold uppercase text-slate-500 block mb-1">Follow-Up Email Body</label>
                      <textarea
                        rows={4}
                        value={editBody}
                        onChange={(e) => setEditBody(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-800 focus:outline-blue-600"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        onClick={() => setEditingKey(null)}
                        className="px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => saveInlineEdit(item.prospect.id, item.stepIndex)}
                        className="px-3 py-1 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer"
                      >
                        Save Edits & Approve
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50/70 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-3xs font-extrabold uppercase text-slate-400">Subject:</span>
                        <span className="font-extrabold text-slate-900">{item.step.subject}</span>
                      </div>
                      {!isSent && (
                        <button
                          onClick={() => startEditing(item.key, item.step)}
                          className="text-2xs font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          Edit Text
                        </button>
                      )}
                    </div>

                    <div className="whitespace-pre-wrap text-slate-700 font-sans leading-relaxed text-xs border-t border-slate-200/60 pt-2">
                      {item.step.body}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons for this Follow-Up */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-2xs text-slate-500">
                  <span>Trigger Condition:</span>
                  <span className="font-semibold text-slate-700">{item.step.triggerCondition}</span>
                </div>

                <div className="flex items-center gap-2.5">
                  {!isSent && !item.isPaused && (
                    <>
                      <button
                        onClick={() =>
                          onUpdateFollowUp(item.prospect.id, item.stepIndex, {
                            reviewed: !isApproved,
                            status: isApproved ? 'pending' : 'reviewed',
                          })
                        }
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors border flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                          isApproved
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                        <span>{isApproved ? 'Mark Needs Review' : 'Approve Follow-Up'}</span>
                      </button>

                      <button
                        onClick={() => handleSendSingle(item.prospect, item.stepIndex)}
                        disabled={isSending || item.targetRecipients.length === 0}
                        className="px-4 py-1.5 text-xs font-extrabold bg-blue-700 hover:bg-blue-800 text-white rounded-lg shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5 text-blue-200" />
                        <span>
                          {isSending
                            ? 'Sending...'
                            : item.targetRecipients.length > 1
                            ? `Send Now to All ${item.targetRecipients.length} Personnel`
                            : 'Send Now (Manual)'}
                        </span>
                      </button>
                    </>
                  )}

                  {!isSent && item.isPaused && (
                    <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                      <PauseCircle className="w-4 h-4 text-slate-500" />
                      <span>Follow-up paused for company ({normalizeSalesStage(item.prospect.status)})</span>
                    </span>
                  )}

                  {isSent && (
                    <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Sent on {item.step.sentDate || item.formattedDueDate}</span>
                    </span>
                  )}
                </div>
              </div>

            </div>
          );
        })}

        {filteredFollowUps.length === 0 && (
          <div className="py-16 text-center text-slate-500 bg-white border border-slate-200 rounded-2xl space-y-3">
            <Clock className="w-12 h-12 mx-auto text-slate-300" />
            <h3 className="text-base font-bold text-slate-800">
              {dayFilter === 'due_today' && !searchTerm && totalCount > 0
                ? 'No Follow-Ups Due Today'
                : 'No Follow-Ups Found'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchTerm
                ? 'No follow-up emails match your current search query or day filters.'
                : dayFilter === 'due_today' && totalCount > 0
                ? `You are all caught up for today's calendar date. You still have ${totalCount} scheduled follow-up step${totalCount === 1 ? '' : 's'} upcoming.`
                : 'Follow-ups are automatically generated when cold outreach leads are researched and drafted.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              {dayFilter === 'due_today' && totalCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDayFilter('all');
                    setStatusFilter('all');
                  }}
                  className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer"
                >
                  View All Follow-Ups ({totalCount})
                </button>
              )}
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setDayFilter('all');
                    setStatusFilter('all');
                  }}
                  className="px-4 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
