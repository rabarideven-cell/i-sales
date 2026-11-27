import React, { useState } from 'react';
import { 
  Activity, 
  Mail, 
  Calendar, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  UserX, 
  Sparkles, 
  Search,
  Filter,
  ExternalLink,
  ChevronRight,
  StickyNote
} from 'lucide-react';
import { Prospect, PositionHolder, CompanySalesStage } from '../types';
import { ensureContacts } from '../utils/duplicateDetector';
import { formatUkDate } from '../utils/workingDays';
import {
  CANONICAL_SALES_STAGES,
  normalizeSalesStage,
  shouldPauseFollowUps,
  hasInitialOutreachSent,
  isRepliedOrEngaged,
  getStageBadgeClass,
} from '../utils/statusHelper';

interface LeadsEngagementViewProps {
  prospects: Prospect[];
  onUpdateLeadStatus: (prospectId: string, newStatus: CompanySalesStage) => void;
  onAddToSuppression: (email: string, reason?: string) => void;
  onOpenEmail: (prospect: Prospect) => void;
  onOpenProfile?: (prospect: Prospect) => void;
}

export const LeadsEngagementView: React.FC<LeadsEngagementViewProps> = ({
  prospects,
  onUpdateLeadStatus,
  onAddToSuppression,
  onOpenEmail,
  onOpenProfile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterEngagement, setFilterEngagement] = useState<'all' | 'replied' | 'sent' | 'pending' | 'dnc'>('all');

  // Flatten all contacts from companies
  const flattenedContacts: {
    company: Prospect;
    contact: PositionHolder;
  }[] = [];

  prospects.forEach((p) => {
    const contacts = ensureContacts(p);
    contacts.forEach((c) => {
      flattenedContacts.push({
        company: p,
        contact: c,
      });
    });
  });

  const filtered = flattenedContacts.filter(({ company, contact }) => {
    const stage = normalizeSalesStage(company.status);
    const isSent = hasInitialOutreachSent(company) || Boolean(contact.lastContactedAt);
    const isReplied = isRepliedOrEngaged(company);
    const isDnc = stage === 'Do Not Contact' || company.gdpr?.suppressionStatus === 'do_not_contact';

    if (filterEngagement === 'replied' && !isReplied) return false;
    if (filterEngagement === 'sent' && !isSent) return false;
    if (filterEngagement === 'pending' && isSent) return false;
    if (filterEngagement === 'dnc' && !isDnc) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchSiteId = (company.siteId || '').toLowerCase().includes(q);
      const matchComp = company.companyName.toLowerCase().includes(q);
      const matchName = contact.name.toLowerCase().includes(q);
      const matchEmail = contact.email.toLowerCase().includes(q);
      const matchTitle = contact.title.toLowerCase().includes(q);
      if (!matchSiteId && !matchComp && !matchName && !matchEmail && !matchTitle) return false;
    }

    return true;
  });

  const repliedTotal = flattenedContacts.filter(({ company }) => isRepliedOrEngaged(company)).length;

  const sentTotal = flattenedContacts.filter(({ company, contact }) =>
    hasInitialOutreachSent(company) || Boolean(contact.lastContactedAt)
  ).length;

  return (
    <div className="space-y-5">
      
      {/* Top Header */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 rounded-2xl p-6 text-white shadow-sm border border-blue-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-800 text-2xs font-bold text-blue-200">
            <Activity className="w-3 h-3 text-emerald-400" />
            <span>Section 8 & 18: Leads & Engagement Tracking</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Lead Engagement & PECR Compliance Registry
          </h1>
          <p className="text-xs text-blue-100/90 leading-relaxed">
            Consolidated timeline of initial emails, working-day follow-ups, and inbound replies across every individual decision-maker. Tracks UK GDPR legitimate interest basis and suppression lists.
          </p>
        </div>

        {/* Quick Counts */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-blue-950/60 border border-blue-800/80 rounded-xl px-4 py-2.5 text-center">
            <span className="text-3xs uppercase tracking-wider text-blue-300 font-bold block">Sent Contacts</span>
            <span className="text-xl font-mono font-bold text-white">{sentTotal}</span>
          </div>
          <div className="bg-blue-950/60 border border-blue-800/80 rounded-xl px-4 py-2.5 text-center">
            <span className="text-3xs uppercase tracking-wider text-emerald-300 font-bold block">Inbound Replies</span>
            <span className="text-xl font-mono font-bold text-emerald-400">{repliedTotal}</span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
          <button
            type="button"
            onClick={() => setFilterEngagement('all')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              filterEngagement === 'all' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Contacts ({flattenedContacts.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterEngagement('sent')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              filterEngagement === 'sent' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sent Outreach ({sentTotal})
          </button>
          <button
            type="button"
            onClick={() => setFilterEngagement('replied')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              filterEngagement === 'replied' ? 'bg-white text-emerald-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Replied ({repliedTotal})
          </button>
          <button
            type="button"
            onClick={() => setFilterEngagement('dnc')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              filterEngagement === 'dnc' ? 'bg-white text-rose-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Do Not Contact
          </button>
        </div>

        {/* Search */}
        <div className="relative min-w-[260px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Site ID, contact, company, or email..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Engagement Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-3xs">
            <tr>
              <th className="py-3 px-3.5">Decision-Maker</th>
              <th className="py-3 px-3">Company & Department</th>
              <th className="py-3 px-3">Sales Stage</th>
              <th className="py-3 px-3">Initial Outreach</th>
              <th className="py-3 px-3">Next Working-Day Action</th>
              <th className="py-3 px-3">UK GDPR / PECR Status</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500">
                  <Activity className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <span>No contact records found</span>
                </td>
              </tr>
            ) : (
              filtered.map(({ company, contact }) => {
                const canonicalStage = normalizeSalesStage(company.status);
                const isSent = hasInitialOutreachSent(company) || Boolean(contact.lastContactedAt);
                const isReplied = isRepliedOrEngaged(company);
                const isDnc = canonicalStage === 'Do Not Contact' || company.gdpr?.suppressionStatus === 'do_not_contact';
                const isPaused = shouldPauseFollowUps(company);
                const nextPendingFollowUp = company.followUps?.find((f) => f.status !== 'sent' && f.status !== 'skipped');

                return (
                  <tr key={`${company.id}-${contact.id}`} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Decision Maker */}
                    <td className="py-3 px-3.5">
                      <div className="font-bold text-slate-900">{contact.name}</div>
                      <div className="text-3xs text-slate-500">{contact.title}</div>
                      <div className="text-3xs font-mono text-blue-600">{contact.email}</div>
                    </td>

                    {/* Company */}
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        {company.siteId && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile && onOpenProfile(company)}
                            className="font-mono text-[10px] font-bold text-blue-700 hover:underline cursor-pointer shrink-0 tabular-nums"
                            title="Open Company Profile & Notes"
                          >
                            {company.siteId}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenProfile && onOpenProfile(company)}
                          className="font-bold text-slate-900 hover:text-blue-700 cursor-pointer text-left"
                        >
                          {company.companyName}
                        </button>
                      </div>
                      <div className="text-3xs text-slate-500">{company.serviceVertical}</div>
                    </td>

                    {/* Unified Canonical Sales Stage */}
                    <td className="py-3 px-3">
                      <select
                        value={canonicalStage}
                        onChange={(e) => onUpdateLeadStatus(company.id, e.target.value as CompanySalesStage)}
                        className={`px-2 py-1 rounded-md text-3xs font-bold border cursor-pointer focus:ring-1 focus:ring-blue-600 ${getStageBadgeClass(canonicalStage)}`}
                      >
                        {CANONICAL_SALES_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Initial Outreach */}
                    <td className="py-3 px-3">
                      {isSent ? (
                        <div className="text-3xs">
                          <span className="font-bold text-slate-900 block">
                            {formatUkDate(contact.lastContactedAt || company.lastContactedAt || '')}
                          </span>
                          <span className="text-emerald-700 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Dispatched
                          </span>
                        </div>
                      ) : (
                        <span className="text-3xs text-slate-400">Not Dispatched</span>
                      )}
                    </td>

                    {/* Next Action */}
                    <td className="py-3 px-3">
                      {isDnc ? (
                        <span className="px-2 py-0.5 rounded-full text-3xs font-bold bg-rose-100 text-rose-800">
                          Sequences Blocked (DNC)
                        </span>
                      ) : isReplied ? (
                        <span className="px-2 py-0.5 rounded-full text-3xs font-bold bg-emerald-100 text-emerald-800">
                          Paused on Inbound Reply
                        </span>
                      ) : isPaused ? (
                        <span className="px-2 py-0.5 rounded-full text-3xs font-bold bg-slate-200 text-slate-700">
                          Paused ({canonicalStage})
                        </span>
                      ) : isSent && nextPendingFollowUp ? (
                        <div className="text-3xs">
                          <span className="font-semibold text-slate-800 block">
                            Follow-up {nextPendingFollowUp.step}
                          </span>
                          <span className="text-slate-500 font-mono">
                            {formatUkDate(nextPendingFollowUp.dueDate || '')}
                          </span>
                        </div>
                      ) : isSent && company.followUps && company.followUps.length > 0 ? (
                        <span className="text-3xs font-semibold text-emerald-700">Sequence Complete</span>
                      ) : (
                        <span className="text-3xs text-slate-400">—</span>
                      )}
                    </td>

                    {/* UK GDPR / PECR */}
                    <td className="py-3 px-3">
                      <div className="text-3xs space-y-0.5">
                        <span className="inline-flex items-center gap-1 font-bold text-blue-900">
                          <ShieldCheck className="w-3 h-3 text-blue-700" />
                          <span>PECR Reg 22 (Corporate)</span>
                        </span>
                        <div className="text-slate-500 text-[10px]">
                          Lawful Basis: Legitimate Interest
                        </div>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {onOpenProfile && (
                          <button
                            type="button"
                            onClick={() => onOpenProfile(company)}
                            className="px-2 py-1 text-2xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1"
                            title="Open Company Profile & Notes"
                          >
                            <StickyNote className="w-3 h-3 text-amber-600" />
                            <span>Notes{(company.notes?.length || 0) > 0 ? ` (${company.notes?.length})` : ''}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenEmail(company)}
                          className="px-2.5 py-1 text-2xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
                        >
                          View Email
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onAddToSuppression(contact.email, 'Requested opt-out');
                            onUpdateLeadStatus(company.id, 'Do Not Contact');
                          }}
                          className="px-2 py-1 text-2xs font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-md transition-colors cursor-pointer"
                          title="Immediately add to suppression list and stop sequences"
                        >
                          Opt-Out / DNC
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
