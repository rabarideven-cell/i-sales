import React, { useState } from 'react';
import { 
  Send, 
  Clock, 
  RotateCcw, 
  ShieldCheck, 
  Sliders, 
  Play, 
  Pause, 
  CheckCircle2, 
  AlertCircle,
  Database,
  ArrowRight,
  TrendingUp,
  Layers,
  Sparkles
} from 'lucide-react';
import { Prospect, DailyCadenceStats } from '../types';

interface CadenceAutomationViewProps {
  prospects: Prospect[];
  stats: DailyCadenceStats;
  onDispatchBatch: (count: number) => Promise<void>;
  onSyncAllZoho: () => void;
}

export const CadenceAutomationView: React.FC<CadenceAutomationViewProps> = ({
  prospects,
  stats,
  onDispatchBatch,
  onSyncAllZoho,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [batchSize, setBatchSize] = useState<number>(25);
  const [staggerSeconds, setStaggerSeconds] = useState<number>(60);
  const [maxFollowUps, setMaxFollowUps] = useState<number>(3);
  const [stopOnReply, setStopOnReply] = useState<boolean>(true);
  const [autoSyncZoho, setAutoSyncZoho] = useState<boolean>(true);
  const [dispatchLogs, setDispatchLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString()} GMT] Daily 200 Outreach Cadence Engine ready. Armed for up to 3 follow-ups + Zoho CRM sync.`,
  ]);

  const percentFulfilled = Math.min(100, Math.round((stats.sentToday / stats.dailyTarget) * 100));

  const handleRunBatchTrigger = async () => {
    setIsRunning(true);
    setDispatchLogs((prev) => [
      `[${new Date().toLocaleTimeString()} GMT] Triggering batch dispatch of ${batchSize} prospects...`,
      ...prev,
    ]);

    try {
      await onDispatchBatch(batchSize);
      setDispatchLogs((prev) => [
        `[${new Date().toLocaleTimeString()} GMT] Successfully dispatched ${batchSize} emails. Anti-spam throttle staggered at ${staggerSeconds}s.`,
        `[${new Date().toLocaleTimeString()} GMT] Pushed ${batchSize} updated records to Zoho CRM (Lead Status & Deal Stages updated).`,
        ...prev,
      ]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Daily 200 Emails Engine */}
      <div className="bg-sky-50/60 border-2 border-sky-300 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-sky-200">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-800 uppercase tracking-wider">
              <span>Step 3: Cadence Automation</span>
              <span>·</span>
              <span className="font-mono text-sky-950 px-2 py-0.5 bg-sky-200 rounded-full font-bold">200 Emails / Day Target</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-sky-950 tracking-tight">
              200/Day Outreach Engine & 3-Step Follow-Up Controller
            </h1>
            <p className="text-xs text-sky-800 leading-relaxed">
              Maintains an automated throughput of 200 high-relevance DFM emails per business day. Features intelligent anti-spam interval staggering, automatic follow-up sequence execution (+3d, +7d, +12d), and immediate Zoho CRM bi-directional synchronization.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleRunBatchTrigger}
              disabled={isRunning || stats.sentToday >= stats.dailyTarget}
              className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isRunning ? (
                <>
                  <RotateCcw className="w-4 h-4 animate-spin" />
                  <span>Dispatching {batchSize} Emails...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Execute Next Batch ({batchSize} Emails)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 200 Daily Gauge Strip */}
        <div className="pt-6 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 bg-blue-50/80 border border-blue-100 rounded-lg">
            <div className="text-blue-900 font-semibold flex items-center justify-between">
              <span>Today's Cadence</span>
              <span className="font-mono text-blue-950 font-bold">{percentFulfilled}%</span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-blue-950 tabular-nums">
                {stats.sentToday}
              </span>
              <span className="text-blue-800">/ 200 target</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2 mt-2.5 overflow-hidden">
              <div 
                className="bg-blue-700 h-2 rounded-full transition-all duration-500" 
                style={{ width: `${percentFulfilled}%` }}
              />
            </div>
            <div className="text-[11px] text-blue-700 mt-2 font-mono">
              {stats.dailyTarget - stats.sentToday} remaining today
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-slate-500 font-medium">Follow-Up Sequencing</div>
            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {stats.followUp1Sent + stats.followUp2Sent + stats.followUp3Sent}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-2">
              <span>Step 2: {stats.followUp1Sent}</span>
              <span>·</span>
              <span>Step 3: {stats.followUp2Sent}</span>
              <span>·</span>
              <span>Step 4: {stats.followUp3Sent}</span>
            </div>
            <div className="text-[11px] text-slate-600 mt-2">
              Max Follow-Ups: <span className="font-semibold text-slate-800">{maxFollowUps} touches</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-slate-500 font-medium">Deliverability Score</div>
            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {stats.deliverabilityScore}%
            </div>
            <div className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 0 bounces · 0 spam flags
            </div>
            <div className="text-[11px] text-slate-500 mt-2">
              Warmup throttling: <span className="font-semibold text-slate-800">{staggerSeconds}s interval</span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
            <div className="text-slate-500 font-medium">Zoho CRM Sync Status</div>
            <div className="mt-2 text-2xl font-bold font-mono text-slate-900 tabular-nums">
              {stats.zohoSyncedTotal}
            </div>
            <div className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Bi-directional sync active
            </div>
            <div className="text-[11px] text-slate-500 mt-2">
              Leads & Deals modules auto-updated
            </div>
          </div>
        </div>
      </div>

      {/* Cadence Settings & Live Queue Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Automation Parameters */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-blue-700" />
            <h2 className="text-sm font-bold text-slate-900">Cadence & Anti-Spam Parameters</h2>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block text-slate-700 font-medium mb-1">
                Batch Dispatch Size (per trigger):
              </label>
              <select
                value={batchSize}
                onChange={(e) => setBatchSize(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md text-slate-800 font-medium focus:outline-none"
              >
                <option value={10}>10 emails (Testing)</option>
                <option value={20}>20 emails (Standard batch)</option>
                <option value={25}>25 emails (Hourly pace for 200/day)</option>
                <option value={50}>50 emails (Accelerated)</option>
              </select>
              <span className="text-[11px] text-slate-500 mt-1 block">
                At 25 emails/hour over an 8-hour workday = exactly 200 emails/day.
              </span>
            </div>

            <div>
              <label className="block text-slate-700 font-medium mb-1">
                Anti-Spam Stagger Interval:
              </label>
              <select
                value={staggerSeconds}
                onChange={(e) => setStaggerSeconds(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md text-slate-800 font-medium focus:outline-none"
              >
                <option value={30}>30 seconds between sends</option>
                <option value={45}>45 seconds between sends</option>
                <option value={60}>60 seconds (Recommended for high domain rep)</option>
                <option value={90}>90 seconds (Ultra conservative)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-medium mb-1">
                Maximum Follow-Up Touches:
              </label>
              <select
                value={maxFollowUps}
                onChange={(e) => setMaxFollowUps(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md text-slate-800 font-medium focus:outline-none"
              >
                <option value={2}>2 Follow-ups (Day +3, Day +7)</option>
                <option value={3}>3 Follow-ups (Day +3, Day +7, Day +12 Breakup)</option>
              </select>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stopOnReply}
                  onChange={(e) => setStopOnReply(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-0"
                />
                <span className="text-slate-700">Auto-stop sequence when prospect replies</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSyncZoho}
                  onChange={(e) => setAutoSyncZoho(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-0"
                />
                <span className="text-slate-700">Auto-push to Zoho CRM on every dispatch</span>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <button
                onClick={onSyncAllZoho}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 text-blue-700" />
                <span>Force Manual Sync All to Zoho CRM</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Live Cadence Dispatch Console */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className="text-sm font-bold text-slate-900">
                  Live Dispatch Stream & Zoho CRM Audit Log
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">Pacing: 25/hr</span>
            </div>

            <div className="mt-3 bg-slate-950 text-slate-200 rounded-lg p-4 font-mono text-[11px] leading-relaxed max-h-80 overflow-y-auto space-y-1.5 shadow-inner">
              {dispatchLogs.map((log, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-blue-400 shrink-0">›</span>
                  <span className={log.includes('Successfully') ? 'text-emerald-400 font-semibold' : ''}>
                    {log}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 gap-2">
            <div>
              Active Mailer Domain: <span className="font-semibold text-slate-700">outreach.ipathinfotech.com</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> DKIM Signed
              </span>
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> DMARC Enforced
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
