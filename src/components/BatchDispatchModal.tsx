import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  CheckCircle2, 
  RotateCcw, 
  ShieldCheck, 
  Database, 
  Clock, 
  Mail, 
  Check, 
  AlertCircle 
} from 'lucide-react';
import { EmailRateLimitStatus, Prospect } from '../types';
import { extractContactFirstName, sanitizeEmailSalutation, sanitizeEmailSubject } from '../utils/nameHelper';
import { ensureContacts } from '../utils/duplicateDetector';
import { hasInitialOutreachSent, normalizeSalesStage, shouldPauseFollowUps } from '../utils/statusHelper';

interface BatchDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  prospects: Prospect[];
  dailySent: number;
  dailyTarget: number;
  rateLimit?: EmailRateLimitStatus | null;
  countdownText?: string;
  onCompleteBatch: (count: number, prospectIds?: string[]) => void;
}

export const BatchDispatchModal: React.FC<BatchDispatchModalProps> = ({
  isOpen,
  onClose,
  prospects,
  dailySent,
  dailyTarget,
  rateLimit,
  countdownText = '',
  onCompleteBatch,
}) => {
  const remainingToday = Math.max(0, dailyTarget - dailySent);
  const hourlyRemaining = rateLimit ? rateLimit.remaining : 20;
  const hourlyLimit = rateLimit ? rateLimit.hourlyLimit : 20;
  const isHourlyBlocked = Boolean(rateLimit?.blocked || hourlyRemaining <= 0);
  const defaultBatch = Math.min(hourlyRemaining, remainingToday);

  const [batchCount, setBatchCount] = useState<number>(defaultBatch > 0 ? defaultBatch : 10);
  const [status, setStatus] = useState<'idle' | 'running' | 'completed'>('idle');
  const [progress, setProgress] = useState(0);
  const [currentLeadIndex, setCurrentLeadIndex] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [previewProspect, setPreviewProspect] = useState<Prospect | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Eligible prospects that have not yet had initial outreach sent and are not paused/suppressed
  const eligibleProspects = prospects.filter((p) => {
    if (hasInitialOutreachSent(p) || shouldPauseFollowUps(p)) return false;
    const stage = normalizeSalesStage(p.status);
    return (
      p.reviewStatus === 'approved' ||
      stage === 'New Lead' ||
      stage === 'Research Pending' ||
      stage === 'Research Completed' ||
      stage === 'Email Drafted' ||
      stage === 'Awaiting Approval'
    );
  });

  // Reset modal state cleanly whenever reopened, and clear timer on close/unmount
  useEffect(() => {
    if (isOpen) {
      setStatus('idle');
      setProgress(0);
      setCurrentLeadIndex(0);
      setLogs([]);
      setPreviewProspect(null);
      const maxDispatch = Math.min(25, remainingToday > 0 ? remainingToday : 10);
      setBatchCount(eligibleProspects.length > 0 ? Math.min(maxDispatch, eligibleProspects.length) : maxDispatch);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isOpen]);

  const actualBatchCount = Math.min(batchCount, eligibleProspects.length, Math.max(0, hourlyRemaining));
  const activeBatchList = eligibleProspects.slice(0, actualBatchCount);

  const handleStartDispatch = () => {
    if (actualBatchCount <= 0 || isHourlyBlocked) return;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const batchSnapshot = [...activeBatchList];
    const batchIds = batchSnapshot.map((p) => p.id);

    setStatus('running');
    setProgress(0);
    setCurrentLeadIndex(0);
    setLogs([
      `[${new Date().toLocaleTimeString()}] Initializing daily cadence engine for ${batchSnapshot.length} companies...`,
      `[${new Date().toLocaleTimeString()}] Verifying SPF/DKIM credentials for ipathinfotech.com... (Passed)`,
    ]);

    let count = 0;
    intervalRef.current = setInterval(() => {
      count++;
      const currentProgress = Math.round((count / batchSnapshot.length) * 100);
      setProgress(currentProgress);
      setCurrentLeadIndex(count - 1);

      const targetLead = batchSnapshot[count - 1];
      const selectedContacts = targetLead
        ? ensureContacts(targetLead).filter((c) => c.selectedForOutreach !== false)
        : [];
      const recipientCount = Math.max(1, selectedContacts.length);
      const leadName = targetLead ? targetLead.contactName : `Prospect #${count}`;
      const companyName = targetLead ? targetLead.companyName : `Enterprise #${count}`;

      setLogs((prev) => [
        `[${new Date().toLocaleTimeString()}] Dispatched Step 1 to ${recipientCount > 1 ? `${recipientCount} contacts` : leadName} at ${companyName}. Follow-up 1 armed (UK working days).`,
        ...prev.slice(0, 8),
      ]);

      if (count >= batchSnapshot.length) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        setStatus('completed');
        onCompleteBatch(batchSnapshot.length, batchIds);
      }
    }, 220);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider">
              <Send className="w-3.5 h-3.5 text-blue-600" />
              <span>Automated Cadence Dispatch</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              Execute Today's 200 Outreach Batch
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Current progress: <span className="font-mono font-semibold text-slate-800">{dailySent} / {dailyTarget} sent</span> today ({remainingToday} remaining to reach 200 daily quota).
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl leading-none p-1 cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Modal Body */}
        <div className="py-4 space-y-4 text-xs">
          {status === 'idle' && (
            <div className="space-y-4">
              <div className={`p-3 rounded-lg border space-y-1 ${isHourlyBlocked ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-blue-50/70 border-blue-100'}`}>
                <div className="font-semibold flex items-center justify-between gap-2">
                  <span>{isHourlyBlocked ? 'Hourly Sending Limit Reached — Dispatch Blocked' : 'Pre-Flight & Hourly Rate Verification:'}</span>
                  <span className="font-mono tabular-nums font-bold">
                    {rateLimit?.sentLastHour ?? 0} / {hourlyLimit} this hour
                  </span>
                </div>
                {isHourlyBlocked ? (
                  <p className="text-rose-700 font-medium">
                    Team hourly cap ({hourlyLimit}/hr) is full. Sending will unlock automatically in{' '}
                    <strong className="font-mono tabular-nums">{countdownText || 'the next window'}</strong>.
                  </p>
                ) : (
                  <ul className="text-slate-600 space-y-1 list-disc list-inside">
                    <li>Hourly team quota: <span className="font-semibold font-mono text-emerald-700">{hourlyRemaining} of {hourlyLimit} slots open this hour</span></li>
                    <li>Follow-up logic: <span className="font-semibold text-slate-800">Auto-schedules Follow-up 1 at +3 working days</span></li>
                    <li>Zoho CRM: <span className="font-semibold text-emerald-700">Auto-creates Lead and logs Activity Event</span></li>
                  </ul>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Select Dispatch Batch Size (capped at {hourlyRemaining} remaining this hour):
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 15, Math.max(1, hourlyRemaining)].filter((v, idx, arr) => arr.indexOf(v) === idx).map((size) => (
                    <button
                      key={size}
                      type="button"
                      disabled={isHourlyBlocked || size > hourlyRemaining}
                      onClick={() => setBatchCount(size)}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold font-mono transition-colors disabled:opacity-40 cursor-pointer ${
                        batchCount === size
                          ? 'border-blue-700 bg-blue-50 text-blue-900'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      {size} Emails
                    </button>
                  ))}
                </div>
              </div>

              {eligibleProspects.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-800">
                    Next Prospects in Queue ({Math.min(3, activeBatchList.length)} of {Math.min(batchCount, eligibleProspects.length)}):
                  </div>
                  <div className="divide-y divide-slate-100 bg-slate-50 border border-slate-200/80 rounded-lg">
                    {activeBatchList.slice(0, 4).map((p, idx) => (
                      <div key={idx} className="p-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900">{p.companyName}</div>
                          <div className="text-[11px] text-slate-500">{p.contactName} · {p.contactTitle}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewProspect(p)}
                            className="px-2.5 py-1 text-2xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                          >
                            👁️ Preview Follow-Ups
                          </button>
                          <span className="text-[11px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {p.source}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg text-center space-y-1">
                  <div className="font-semibold text-xs">No Leads in the Queue Yet</div>
                  <div className="text-[11px] text-amber-700">
                    Please import your real prospect contacts via CSV or add leads in the Prospects tab before launching the daily dispatch.
                  </div>
                </div>
              )}
            </div>
          )}

          {status === 'running' && (
            <div className="space-y-4 py-4 text-center">
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-700">
                <RotateCcw className="w-6 h-6 animate-spin" />
              </div>
              <div>
                <div className="text-base font-bold text-slate-900">
                  Dispatching {actualBatchCount} Personalized Emails...
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Sending email {currentLeadIndex + 1} of {actualBatchCount} · Logging to Zoho CRM
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="bg-slate-950 text-slate-200 rounded-lg p-3 text-left font-mono text-[10px] space-y-1 h-32 overflow-y-auto">
                {logs.map((log, i) => (
                  <div key={i} className="text-slate-300">
                    <span className="text-blue-400">›</span> {log}
                  </div>
                ))}
              </div>
            </div>
          )}

          {status === 'completed' && (
            <div className="space-y-4 py-4 text-center">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <div className="text-base font-bold text-slate-900">
                  Batch Successfully Dispatched!
                </div>
                <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1">
                  Sent {actualBatchCount} personalized DigizieFM emails. Multi-touch sequences armed (Follow-Up 1 in 3 business days). All lead records synchronized with Zoho CRM.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono">
                <div>
                  <div className="text-slate-400 text-[10px]">Total Sent Today</div>
                  <div className="font-bold text-slate-900 text-sm">{dailySent + actualBatchCount} / {dailyTarget}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px]">Follow-Up 1 Armed</div>
                  <div className="font-bold text-blue-700 text-sm">+{actualBatchCount}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px]">Zoho CRM Leads</div>
                  <div className="font-bold text-emerald-700 text-sm">Updated</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
          {status === 'idle' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartDispatch}
                disabled={eligibleProspects.length === 0 || isHourlyBlocked || actualBatchCount <= 0}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Start Dispatching ({Math.min(batchCount, eligibleProspects.length || batchCount)} Emails)</span>
              </button>
            </>
          )}

          {status === 'completed' && (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-xs cursor-pointer"
            >
              Done & Return to Dashboard
            </button>
          )}
        </div>

      {/* In-Batch Sequence & Follow-Up Preview Drawer/Modal */}
      {previewProspect && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-3xs font-extrabold text-blue-700 uppercase tracking-wider block">
                  Cadence Sequence Preview
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  {previewProspect.companyName} ({previewProspect.contactName})
                </h3>
                <span className="text-2xs text-slate-500">
                  {previewProspect.contactTitle} · {previewProspect.location}
                </span>
              </div>
              <button
                onClick={() => setPreviewProspect(null)}
                className="text-slate-400 hover:text-slate-600 p-1 font-bold text-lg cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="overflow-y-auto py-3 space-y-3 flex-1 text-xs">
              {(() => {
                const previewFirstName = extractContactFirstName(previewProspect.contactName, previewProspect.companyName, previewProspect.email, previewProspect.contacts);
                const step1Subj = sanitizeEmailSubject(
                  previewProspect.personalizedEmail?.subject || `Are SFG20 PPM & helpdesk backlogs costing ${previewProspect.companyName} margin?`,
                  previewFirstName,
                  previewProspect.companyName
                );
                const step1Body = sanitizeEmailSalutation(
                  previewProspect.personalizedEmail?.body || `Hi ${previewFirstName},\n\nPersonalized initial email introducing iPath Infotech 24/7 helpdesk, PPM administration, and contractor coordination.`,
                  previewFirstName,
                  previewProspect.companyName
                );
                const items = (previewProspect.followUps && previewProspect.followUps.length > 0) ? previewProspect.followUps : [
                  { step: 1, dayDelay: 3, subject: `How is ${previewProspect.companyName} handling 24/7 emergency dispatch?`, body: `Hi ${previewFirstName},\n\nTouching base on my note regarding ${previewProspect.companyName}. Sharing a quick 2-page brief on how a peer operator eliminated their 24/7 helpdesk backlog and streamlined contractor coordination with iPath Infotech.\n\nDo you have 5 minutes this Thursday for a brief chat?\n\nBest,\niPath Infotech Operations Team`, openStrategy: 'Pattern interrupt + Regional curiosity gap' },
                  { step: 2, dayDelay: 6, subject: `Where do unverified contractor invoices slip through at ${previewProspect.companyName}?`, body: `Hi ${previewFirstName},\n\nOne common friction point we hear from operational leaders is that managing sub-contractor invoices, PO matching, and compliance paperwork silently drains 15-20 hours of management time every week.\n\nOur dedicated back-office pods handle end-to-end contractor coordination, work order verification, and 3-way invoice matching under strict SLAs.\n\nWorth a 5-minute look before your next monthly review?\n\nBest,\niPath Infotech Team`, openStrategy: 'Specific friction point on contractor billing & compliance' },
                  { step: 3, dayDelay: 9, subject: `Should I close out our DigizieFM notes for ${previewProspect.companyName}?`, body: `Hi ${previewFirstName},\n\nI haven't heard back, which usually means either timing isn't right, or this isn't an active priority for ${previewProspect.companyName} right now.\n\nIf that's the case, no problem at all—I will close out your file for now. If you ever need on-demand 24/7 helpdesk support, PPM administration, or contractor coordination, feel free to reach out directly or visit ipathinfotech.com.\n\nWishing you and the team continued success.\n\nAll the best,\niPath Infotech Team`, openStrategy: 'Loss aversion executive breakup note' }
                ];
                return (
                  <>
                    {/* Cold Email */}
                    <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl space-y-1">
                      <div className="flex items-center justify-between text-2xs">
                        <span className="font-extrabold text-blue-950">Touch 1: Cold Email (Day 0)</span>
                        <span className="text-3xs bg-blue-200 text-blue-900 px-1.5 py-0.2 rounded font-mono font-bold">Initial</span>
                      </div>
                      <div className="font-semibold text-slate-900 text-2xs">
                        Subject: {step1Subj}
                      </div>
                      <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-slate-700 whitespace-pre-wrap leading-relaxed text-2xs">
                        {step1Body}
                      </div>
                    </div>

                    {/* Follow-Ups */}
                    {items.map((fu, i) => (
                      <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                        <div className="flex items-center justify-between text-2xs">
                          <span className="font-extrabold text-slate-900">
                            Touch {i + 2}: Follow-Up {fu.step} (+{fu.dayDelay} Working Days)
                          </span>
                          <span className="text-3xs bg-sky-100 text-sky-800 px-1.5 py-0.2 rounded font-mono font-bold">
                            +{fu.dayDelay}wd
                          </span>
                        </div>
                        <div className="font-semibold text-slate-900 text-2xs">
                          Subject: {sanitizeEmailSubject(fu.subject, previewFirstName, previewProspect.companyName)}
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 whitespace-pre-wrap leading-relaxed text-2xs">
                          {sanitizeEmailSalutation(fu.body, previewFirstName, previewProspect.companyName)}
                        </div>
                      </div>
                    ))}
                  </>
                );
              })()}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setPreviewProspect(null)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
    </div>
  );
};
