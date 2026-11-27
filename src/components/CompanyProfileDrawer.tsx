import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Building2,
  Copy,
  Check,
  Lock,
  MapPin,
  Users,
  Sparkles,
  Mail,
  StickyNote,
  Clock,
  UserCheck,
  Send,
  Briefcase,
  Globe,
  History,
} from 'lucide-react';
import {
  CompanyNote,
  NoteCategory,
  OutreachStatus,
  Prospect,
  TeamUser,
} from '../types';
import { ensureContacts } from '../utils/duplicateDetector';
import {
  CANONICAL_SALES_STAGES,
  getStageBadgeClass,
  normalizeSalesStage,
} from '../utils/statusHelper';

interface CompanyProfileDrawerProps {
  prospect: Prospect | null;
  currentUser: TeamUser;
  onClose: () => void;
  onAddNote: (prospectId: string, body: string, category: NoteCategory) => void;
  onUpdateLeadStatus: (prospectId: string, newStatus: OutreachStatus) => void;
  onOpenStudy: (prospect: Prospect) => void;
  onOpenEmail: (prospect: Prospect) => void;
}

const NOTE_CATEGORIES: NoteCategory[] = ['General', 'Call Summary', 'Meeting', 'Follow-up'];

function formatAuditTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const datePart = date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

export const CompanyProfileDrawer: React.FC<CompanyProfileDrawerProps> = ({
  prospect,
  currentUser,
  onClose,
  onAddNote,
  onUpdateLeadStatus,
  onOpenStudy,
  onOpenEmail,
}) => {
  const [noteBody, setNoteBody] = useState('');
  const [noteCategory, setNoteCategory] = useState<NoteCategory>('General');
  const [trailTab, setTrailTab] = useState<'notes' | 'all'>('notes');
  const [copiedId, setCopiedId] = useState(false);

  // Close drawer on Escape key
  useEffect(() => {
    if (!prospect) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prospect, onClose]);

  const contacts = useMemo(() => (prospect ? ensureContacts(prospect) : []), [prospect]);

  // Build unified chronological notes audit trail (newest first)
  const auditedNotes = useMemo(() => {
    if (!prospect) return [];
    const byId = new Map<string, CompanyNote>();

    // 1. Primary structured notes array
    for (const n of prospect.notes || []) {
      byId.set(n.id, n);
    }

    // 2. Include any legacy internal_note entries from conversations not already present
    for (const msg of prospect.conversations || []) {
      if (msg.type !== 'internal_note') continue;
      if (byId.has(msg.id)) continue;
      const alreadyMatched = Array.from(byId.values()).some(
        (existing) =>
          existing.body === msg.body &&
          Math.abs(new Date(existing.createdAt).getTime() - new Date(msg.timestamp).getTime()) < 2000
      );
      if (alreadyMatched) continue;
      byId.set(msg.id, {
        id: msg.id,
        body: msg.body,
        category: msg.noteCategory || 'General',
        createdAt: msg.timestamp,
        authorName: msg.repName || (msg.sender === 'system' ? 'System Audit' : 'Sales Team'),
        authorEmail: msg.authorEmail || '',
        authorRole: msg.authorRole || 'member',
      });
    }

    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [prospect]);

  // Combined activity timeline (Notes + Stage changes + Dispatched emails)
  const allActivity = useMemo(() => {
    if (!prospect) return [];
    type ActivityEntry = {
      id: string;
      kind: 'note' | 'stage' | 'email';
      label: string;
      body: string;
      createdAt: string;
      authorName: string;
      authorEmail?: string;
      authorRole?: string;
    };

    const entries: ActivityEntry[] = auditedNotes.map((n) => ({
      id: `note-${n.id}`,
      kind: 'note',
      label: n.category,
      body: n.body,
      createdAt: n.createdAt,
      authorName: n.authorName,
      authorEmail: n.authorEmail,
      authorRole: n.authorRole === 'admin' ? 'Admin' : 'Sales Member',
    }));

    for (const msg of prospect.conversations || []) {
      if (msg.type === 'internal_note') continue;
      const isStage = msg.type === 'stage_change';
      entries.push({
        id: `conv-${msg.id}`,
        kind: isStage ? 'stage' : 'email',
        label: isStage
          ? 'Stage Update'
          : msg.type === 'email_step1'
          ? 'Initial Email'
          : msg.type.replace('followup', 'Follow-up '),
        body: msg.subject ? `${msg.subject}\n${msg.body}` : msg.body,
        createdAt: msg.timestamp,
        authorName: msg.repName || 'Sales Team',
        authorEmail: msg.authorEmail,
      });
    }

    return entries.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [prospect, auditedNotes]);

  if (!prospect) return null;

  const handleCopySiteId = () => {
    if (!prospect.siteId) return;
    navigator.clipboard?.writeText(prospect.siteId).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteBody.trim();
    if (!trimmed) return;
    onAddNote(prospect.id, trimmed, noteCategory);
    setNoteBody('');
  };

  const canonicalStage = normalizeSalesStage(prospect.status);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex justify-end"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
        aria-label="Company Profile and Notes Audit Trail"
      >
        {/* Top Profile Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/80 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {/* Internal-Only Unique Site ID Row */}
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                {prospect.siteId && (
                  <button
                    type="button"
                    onClick={handleCopySiteId}
                    title="Copy Unique Site ID"
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-0.5 rounded-lg transition-colors cursor-pointer tabular-nums"
                  >
                    <span>{prospect.siteId}</span>
                    {copiedId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3 text-blue-600" />
                    )}
                  </button>
                )}
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Internal Reference Only · Not sent in emails</span>
                </span>
              </div>

              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight truncate">
                {prospect.companyName}
              </h2>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                <span className="font-semibold text-slate-700">{prospect.serviceVertical}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {prospect.location || 'United Kingdom'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{prospect.headcount || 85} staff</span>
                <span aria-hidden="true">·</span>
                <span>{prospect.source}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Company Profile"
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Stage Selector + Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200/80">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Stage
              </span>
              <select
                value={canonicalStage}
                onChange={(e) => onUpdateLeadStatus(prospect.id, e.target.value as OutreachStatus)}
                className={`text-xs font-bold px-2.5 py-1 rounded-lg border cursor-pointer focus:outline-hidden ${getStageBadgeClass(
                  canonicalStage
                )}`}
              >
                {CANONICAL_SALES_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenStudy(prospect)}
                className="px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Research</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenEmail(prospect)}
                className="px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Draft</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Company Details & Decision-Makers Summary */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <span>Company Contacts ({contacts.length})</span>
              </h3>
              {prospect.targetIndustry && (
                <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                  <Briefcase className="w-3 h-3 text-slate-400" />
                  <span>{prospect.targetIndustry}</span>
                </span>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 bg-slate-50/40">
              {contacts.map((c) => (
                <div key={c.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900 truncate">{c.name}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-600 truncate">{c.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5 font-mono">
                      <span className="text-blue-700 truncate">{c.email}</span>
                      {c.phone && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span>{c.phone}</span>
                        </>
                      )}
                    </div>
                  </div>
                  {c.isPrimary && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
                      Primary
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Secondary profile metadata */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50/70 border border-slate-200/80 rounded-xl p-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Facility / Estate
                </span>
                <span className="font-semibold text-slate-800 block mt-0.5 truncate">
                  {prospect.facilityType || 'Commercial Estate'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Created On
                </span>
                <span className="font-mono tabular-nums text-slate-700 block mt-0.5">
                  {formatAuditTimestamp(prospect.createdAt)}
                </span>
              </div>
              {prospect.companyNumber && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Company Reg No.
                  </span>
                  <span className="font-mono tabular-nums text-slate-700 block mt-0.5">
                    {prospect.companyNumber}
                  </span>
                </div>
              )}
              {prospect.country && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Market
                  </span>
                  <span className="font-semibold text-slate-700 inline-flex items-center gap-1 mt-0.5">
                    <Globe className="w-3 h-3 text-slate-400" />
                    {prospect.country}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Add Internal Note Form */}
          <section className="space-y-3 pt-1 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                <span>Add Internal Note</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                Audited under <strong className="text-slate-700">{currentUser.name}</strong>
              </span>
            </div>

            <form onSubmit={handleNoteSubmit} className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {NOTE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNoteCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      noteCategory === cat
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write a call summary, qualification update, or internal follow-up reminder..."
                className="w-full px-3.5 py-2.5 text-xs text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 resize-none placeholder:text-slate-400"
              />

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>Internal team note · Never included in outbound emails</span>
                </span>
                <button
                  type="submit"
                  disabled={!noteBody.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Save Note</span>
                </button>
              </div>
            </form>
          </section>

          {/* Chronological Notes & Audit Trail */}
          <section className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-blue-600" />
                <span>Notes &amp; Audit Trail</span>
              </h3>

              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setTrailTab('notes')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    trailTab === 'notes'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Notes ({auditedNotes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTrailTab('all')}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    trailTab === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  All Activity ({allActivity.length})
                </button>
              </div>
            </div>

            {trailTab === 'notes' ? (
              auditedNotes.length === 0 ? (
                <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                  <StickyNote className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">No internal notes recorded yet</p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Add your first note above. Every note permanently records who wrote it and the exact date &amp; time.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {auditedNotes.map((note) => (
                    <article
                      key={note.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-extrabold uppercase tracking-wider text-blue-700">
                          {note.category}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-500">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{formatAuditTimestamp(note.createdAt)}</span>
                        </span>
                      </div>

                      <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                        {note.body}
                      </p>

                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Added by</span>
                        <span className="font-bold text-slate-800">{note.authorName}</span>
                        {note.authorEmail && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-slate-600">{note.authorEmail}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-600">
                          {note.authorRole === 'admin' ? 'Admin' : 'Sales Member'}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : allActivity.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                <Building2 className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700">No activity recorded yet</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {allActivity.map((item) => (
                  <article
                    key={item.id}
                    className={`rounded-xl border p-3.5 space-y-1.5 ${
                      item.kind === 'note'
                        ? 'border-blue-200/80 bg-blue-50/20'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`font-extrabold uppercase tracking-wider ${
                          item.kind === 'note'
                            ? 'text-blue-700'
                            : item.kind === 'stage'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {item.label}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {formatAuditTimestamp(item.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed line-clamp-5">
                      {item.body}
                    </p>

                    <div className="pt-1.5 border-t border-slate-200/60 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">{item.authorName}</span>
                      {item.authorEmail && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{item.authorEmail}</span>
                        </>
                      )}
                      {item.authorRole && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.authorRole}</span>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
};
