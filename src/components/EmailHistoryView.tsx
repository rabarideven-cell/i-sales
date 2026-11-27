import React, { useState } from 'react';
import { 
  History, 
  Mail, 
  Send, 
  CheckCircle2, 
  Search, 
  Filter, 
  Clock, 
  FileText, 
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  StickyNote
} from 'lucide-react';
import { Prospect, SentEmailLog } from '../types';
import { formatUkDate } from '../utils/workingDays';

interface EmailHistoryViewProps {
  logs: SentEmailLog[];
  prospects?: Prospect[];
  onOpenProfile?: (prospect: Prospect) => void;
}

export const EmailHistoryView: React.FC<EmailHistoryViewProps> = ({
  logs,
  prospects = [],
  onOpenProfile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [stepFilter, setStepFilter] = useState<string>('all');
  const [selectedLog, setSelectedLog] = useState<SentEmailLog | null>(null);

  const prospectById = new Map<string, Prospect>();
  for (const p of prospects) {
    prospectById.set(p.id, p);
  }

  const filteredLogs = logs.filter((l) => {
    if (stepFilter !== 'all' && l.step !== stepFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const linked = prospectById.get(l.companyId);
      const matchSiteId = (linked?.siteId || '').toLowerCase().includes(q);
      const matchComp = l.companyName.toLowerCase().includes(q);
      const matchContact = l.contactName.toLowerCase().includes(q);
      const matchEmail = l.contactEmail.toLowerCase().includes(q);
      const matchSub = l.subject.toLowerCase().includes(q);
      if (!matchSiteId && !matchComp && !matchContact && !matchEmail && !matchSub) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 rounded-2xl p-6 text-white shadow-sm border border-blue-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-800 text-2xs font-bold text-blue-200">
            <History className="w-3 h-3 text-blue-300" />
            <span>Section 8 & 9: Dispatched Email History</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Outreach Dispatch & Conversation Audit Log
          </h1>
          <p className="text-xs text-blue-100/90 leading-relaxed">
            Immutable log of all initial outreach emails and scheduled follow-ups sent through connected Google Workspace / Microsoft 365 mailboxes. Retains thread IDs and delivery confirmations.
          </p>
        </div>

        <div className="bg-blue-950/60 border border-blue-800/80 rounded-xl px-4 py-2.5 text-center shrink-0">
          <span className="text-3xs uppercase tracking-wider text-blue-300 font-bold block">Total Dispatches</span>
          <span className="text-2xl font-mono font-bold text-white">{logs.length}</span>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
          <button
            type="button"
            onClick={() => setStepFilter('all')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              stepFilter === 'all' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Dispatches ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setStepFilter('Initial')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              stepFilter === 'Initial' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Initial Emails (Day 0)
          </button>
          <button
            type="button"
            onClick={() => setStepFilter('Follow-up 1')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              stepFilter === 'Follow-up 1' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Follow-up 1
          </button>
          <button
            type="button"
            onClick={() => setStepFilter('Follow-up 2')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              stepFilter === 'Follow-up 2' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Follow-up 2
          </button>
          <button
            type="button"
            onClick={() => setStepFilter('Follow-up 3')}
            className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
              stepFilter === 'Follow-up 3' ? 'bg-white text-blue-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Follow-up 3
          </button>
        </div>

        <div className="relative min-w-[260px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Site ID, email, company, subject..."
            className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-3xs">
            <tr>
              <th className="py-3 px-3.5">Sent Timestamp</th>
              <th className="py-3 px-3">Recipient & Company</th>
              <th className="py-3 px-3">Cadence Step</th>
              <th className="py-3 px-3">Subject Line</th>
              <th className="py-3 px-3">Delivery Status</th>
              <th className="py-3 px-3">Provider ID</th>
              <th className="py-3 px-3 text-right">View</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500">
                  <Mail className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <span>No dispatched emails in history yet</span>
                  <p className="text-3xs text-slate-400 mt-1">
                    Emails will be logged here immediately after approval and dispatch
                  </p>
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const linkedProspect = prospectById.get(log.companyId);
                return (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3.5">
                    <div className="font-semibold text-slate-900">{formatUkDate(log.sentAt)}</div>
                    <div className="text-3xs font-mono text-slate-400">
                      {new Date(log.sentAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900">{log.contactName}</div>
                    <div className="text-3xs font-mono text-blue-600">{log.contactEmail}</div>
                    <div className="text-3xs text-slate-500 flex items-center gap-1.5">
                      {linkedProspect?.siteId && (
                        <button
                          type="button"
                          onClick={() => onOpenProfile && onOpenProfile(linkedProspect)}
                          className="font-mono font-bold text-blue-700 hover:underline cursor-pointer tabular-nums"
                        >
                          {linkedProspect.siteId}
                        </button>
                      )}
                      <span>{log.companyName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-3xs font-bold bg-blue-100 text-blue-800">
                      {log.step}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-medium text-slate-900 max-w-xs truncate">
                    {log.subject}
                  </td>
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 text-3xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>{log.status}</span>
                    </span>
                  </td>
                  <td className="py-3 px-3 text-3xs font-mono text-slate-400 truncate max-w-[120px]">
                    {log.providerMessageId || 'msg_oauth_live'}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {linkedProspect && onOpenProfile && (
                        <button
                          type="button"
                          onClick={() => onOpenProfile(linkedProspect)}
                          className="px-2 py-1 text-2xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <StickyNote className="w-3 h-3 text-amber-600" />
                          <span>Profile</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="px-2.5 py-1 text-2xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer"
                      >
                        Inspect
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

      {/* Inspect Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-2xs font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 uppercase tracking-wider">
                  {selectedLog.step} Outreach
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">{selectedLog.subject}</h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  To: {selectedLog.contactName} &lt;{selectedLog.contactEmail}&gt; ({selectedLog.companyName})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="py-4 overflow-y-auto flex-1 font-mono text-xs whitespace-pre-wrap bg-slate-50 p-4 rounded-lg border border-slate-200 text-slate-800 my-3">
              {selectedLog.body}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-2xs text-slate-500">
              <div>Sent via connected email account: {formatUkDate(selectedLog.sentAt)}</div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="px-4 py-1.5 bg-slate-900 text-white font-bold rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
