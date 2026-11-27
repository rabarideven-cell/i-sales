import React, { useState } from 'react';
import { 
  Settings, 
  ShieldCheck, 
  Users, 
  Clock, 
  Database, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  AlertTriangle,
  Lock,
  Globe,
  Sliders,
  Calendar
} from 'lucide-react';
import { SchedulerSettings, TeamUser, EmailRateLimitStatus } from '../types';

interface SettingsViewProps {
  schedulerSettings: SchedulerSettings;
  onUpdateSchedulerSettings: (settings: SchedulerSettings) => void;
  suppressionList: { email: string; reason: string; date: string }[];
  onAddSuppression: (email: string, reason: string) => void;
  onRemoveSuppression: (email: string) => void;
  currentUser?: TeamUser | null;
  rateLimit?: EmailRateLimitStatus | null;
  countdownText?: string;
  onUpdateHourlyLimit?: (limit: number) => Promise<{ ok: boolean; error?: string }>;
  onNavigateUserAccess?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  schedulerSettings,
  onUpdateSchedulerSettings,
  suppressionList,
  onAddSuppression,
  onRemoveSuppression,
  currentUser,
  rateLimit,
  countdownText = '',
  onUpdateHourlyLimit,
  onNavigateUserAccess,
}) => {
  const isAdmin = currentUser?.role === 'admin';
  const [activeTab, setActiveTab] = useState<'cadence' | 'compliance' | 'team'>('cadence');
  const [hourlyDraft, setHourlyDraft] = useState<number>(rateLimit?.hourlyLimit ?? 20);
  const [isSavingHourly, setIsSavingHourly] = useState(false);
  const [hourlyFeedback, setHourlyFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    if (rateLimit?.hourlyLimit) setHourlyDraft(rateLimit.hourlyLimit);
  }, [rateLimit?.hourlyLimit]);

  const handleSaveHourly = async () => {
    if (!isAdmin || !onUpdateHourlyLimit) return;
    setIsSavingHourly(true);
    setHourlyFeedback(null);
    const res = await onUpdateHourlyLimit(Math.floor(Number(hourlyDraft)));
    setIsSavingHourly(false);
    setHourlyFeedback(res.ok ? `Hourly cap updated to ${Math.floor(Number(hourlyDraft))} emails/hour.` : res.error || 'Could not update limit.');
  };

  // Form state for adding suppression email
  const [newSuppressionEmail, setNewSuppressionEmail] = useState('');
  const [newSuppressionReason, setNewSuppressionReason] = useState('Unsubscribed / Opted out');

  const handleAddSuppressionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSuppressionEmail.trim()) return;
    onAddSuppression(newSuppressionEmail.trim().toLowerCase(), newSuppressionReason);
    setNewSuppressionEmail('');
  };

  return (
    <div className="space-y-5">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 rounded-2xl p-6 text-white shadow-sm border border-blue-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-800 text-2xs font-bold text-blue-200">
            <Settings className="w-3 h-3 text-blue-300" />
            <span>Section 10, 17 & 18: System Settings</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Platform Settings & Compliance Controls
          </h1>
          <p className="text-xs text-blue-100/90 leading-relaxed">
            Configure UK working-day follow-up cadence, UK GDPR / PECR compliance suppression lists, and role-based sales team access controls.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-1.5 shadow-2xs flex items-center gap-2 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('cadence')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'cadence' ? 'bg-blue-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Working-Day Cadence Scheduler</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('compliance')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'compliance' ? 'bg-blue-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>UK GDPR / PECR & Suppression</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('team')}
          className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'team' ? 'bg-blue-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Team Access & Roles (RBAC)</span>
        </button>
      </div>

      {/* Tab 1: Cadence Scheduler */}
      {activeTab === 'cadence' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-6 text-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-700" />
              <span>Section 7: Automated Follow-Up Working-Day Engine</span>
            </h2>
            <p className="text-slate-500 mt-1">
              Configure business day offsets from initial dispatch date (Day 0). All calculations strictly exclude weekends and official UK bank holidays using Europe/London time.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <label className="font-bold text-slate-900 block">
                First Follow-up (Day 3–4):
              </label>
              <select
                value={schedulerSettings.step1Days}
                onChange={(e) => onUpdateSchedulerSettings({
                  ...schedulerSettings,
                  step1Days: Number(e.target.value),
                })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 cursor-pointer"
              >
                <option value={3}>3 UK Business Days (+3)</option>
                <option value={4}>4 UK Business Days (+4)</option>
              </select>
              <span className="text-3xs text-slate-500 block">
                Refers to initial outreach and introduces an operational case study.
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <label className="font-bold text-slate-900 block">
                Second Follow-up (Day 5–6):
              </label>
              <select
                value={schedulerSettings.step2Days}
                onChange={(e) => onUpdateSchedulerSettings({
                  ...schedulerSettings,
                  step2Days: Number(e.target.value),
                })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 cursor-pointer"
              >
                <option value={5}>5 UK Business Days (+5)</option>
                <option value={6}>6 UK Business Days (+6)</option>
              </select>
              <span className="text-3xs text-slate-500 block">
                Highlights secondary operational bottlenecks and service capabilities.
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <label className="font-bold text-slate-900 block">
                Third Follow-up (Day 8–10):
              </label>
              <select
                value={schedulerSettings.step3Days}
                onChange={(e) => onUpdateSchedulerSettings({
                  ...schedulerSettings,
                  step3Days: Number(e.target.value),
                })}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 cursor-pointer"
              >
                <option value={8}>8 UK Business Days (+8)</option>
                <option value={9}>9 UK Business Days (+9)</option>
                <option value={10}>10 UK Business Days (+10)</option>
              </select>
              <span className="text-3xs text-slate-500 block">
                Executive loss-aversion breakup inquiry.
              </span>
            </div>

          </div>

          <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-3">
            <h3 className="font-bold text-blue-950">UK Calendar & Bank Holiday Rules</h3>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-blue-900">
                <input
                  type="checkbox"
                  checked={true}
                  disabled
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Exclude Saturdays & Sundays (Mandatory - Mon-Fri Only)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-medium text-blue-900">
                <input
                  type="checkbox"
                  checked={schedulerSettings.excludeBankHolidays}
                  onChange={(e) => onUpdateSchedulerSettings({
                    ...schedulerSettings,
                    excludeBankHolidays: e.target.checked,
                  })}
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span>Automatically skip UK Bank Holidays (Good Friday, Easter Monday, May, Christmas, etc.)</span>
              </label>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-700" />
                <span>Shared Hourly Email Sending Limit (Rolling 60 Minutes):</span>
              </label>
              <span className="text-[11px] font-mono tabular-nums font-bold text-slate-700">
                {rateLimit?.sentLastHour ?? 0} / {rateLimit?.hourlyLimit ?? 20} sent this hour
                {rateLimit?.blocked && countdownText ? ` · Next slot in ${countdownText}` : ''}
              </span>
            </div>

            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={hourlyDraft}
                  onChange={(e) => setHourlyDraft(Number(e.target.value))}
                  className="w-28 px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono tabular-nums font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleSaveHourly}
                  disabled={isSavingHourly}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSavingHourly ? 'Saving...' : 'Save Hourly Limit'}
                </button>
                <span className="text-slate-500">
                  Admin-only control. Blocks all team dispatches once reached until the next slot opens.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  Current team limit is <strong className="font-mono text-slate-900">{rateLimit?.hourlyLimit ?? 20} emails / hour</strong> (adjustable by Main Admin Deven Rabari only).
                </span>
              </div>
            )}
            {hourlyFeedback && (
              <div className="text-[11px] font-semibold text-blue-700">{hourlyFeedback}</div>
            )}
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <label className="font-bold text-slate-900 block">
              Daily Safe Outreach Target:
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                disabled={!isAdmin}
                value={schedulerSettings.dailySendingLimit}
                onChange={(e) => onUpdateSchedulerSettings({
                  ...schedulerSettings,
                  dailySendingLimit: Number(e.target.value),
                })}
                className="w-36 px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
              />
              <span className="text-slate-500">
                Recommended: 200 emails / day across initial outreach and active follow-ups to preserve mailbox reputation.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Compliance & Suppression */}
      {activeTab === 'compliance' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-6 text-xs">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>Section 18: UK GDPR, PECR & Outreach Suppression</span>
            </h2>
            <p className="text-slate-500 mt-1">
              Maintains compliance with the UK Privacy and Electronic Communications Regulations (PECR Regulation 22 - corporate subscriber rule) and UK Data Protection Act / GDPR.
            </p>
          </div>

          {/* Add Suppression Form */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <h3 className="font-bold text-slate-900">Add to Do Not Contact / Suppression List</h3>
            <form onSubmit={handleAddSuppressionSubmit} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="email@company.co.uk or domain.co.uk"
                value={newSuppressionEmail}
                onChange={(e) => setNewSuppressionEmail(e.target.value)}
                className="flex-1 min-w-[240px] px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
              />
              <input
                type="text"
                placeholder="Reason (e.g. Unsubscribed, DNC, competitor)"
                value={newSuppressionReason}
                onChange={(e) => setNewSuppressionReason(e.target.value)}
                className="flex-1 min-w-[200px] px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Suppression</span>
              </button>
            </form>
          </div>

          {/* Suppression List Table */}
          <div>
            <h3 className="font-bold text-slate-900 mb-2">
              Active Suppression & Opt-Out Records ({suppressionList.length})
            </h3>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-3xs">
                  <tr>
                    <th className="py-2.5 px-3">Suppressed Identifier</th>
                    <th className="py-2.5 px-3">Reason</th>
                    <th className="py-2.5 px-3">Date Added</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {suppressionList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        Suppression list is currently empty
                      </td>
                    </tr>
                  ) : (
                    suppressionList.map((item) => (
                      <tr key={item.email} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-700">
                          {item.email}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{item.reason}</td>
                        <td className="py-2.5 px-3 text-slate-400 font-mono text-3xs">{item.date}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => onRemoveSuppression(item.email)}
                            className="text-rose-600 hover:text-rose-800 font-bold text-2xs cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Team Access (RBAC) */}
      {activeTab === 'team' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-6 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700" />
                <span>User Management &amp; Sector-Based Role Access</span>
              </h2>
              <p className="text-slate-500 mt-1">
                Active Session: <strong className="text-slate-800">{currentUser?.name || 'Deven Rabari'}</strong> ({currentUser?.role === 'admin' ? 'Main Admin · All 8 Sectors' : `Sales Member · ${currentUser?.allowedSectors?.join(', ')}`}).
              </p>
            </div>
            {isAdmin && onNavigateUserAccess && (
              <button
                type="button"
                onClick={onNavigateUserAccess}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg cursor-pointer"
              >
                Open User Access Console
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Administrator</span>
                <span className="text-3xs font-extrabold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">Full Access</span>
              </div>
              <ul className="text-2xs text-slate-600 space-y-1 list-disc list-inside">
                <li>Full platform access & API configuration</li>
                <li>Connect Google Workspace / M365</li>
                <li>Manage UK GDPR suppression lists</li>
                <li>Configure working-day cadence</li>
                <li>Export pipeline and audit reports</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Sales Manager</span>
                <span className="text-3xs font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">Team Lead</span>
              </div>
              <ul className="text-2xs text-slate-600 space-y-1 list-disc list-inside">
                <li>View all companies and contacts</li>
                <li>Assign company leads across reps</li>
                <li>Bulk review and sign-off outreach drafts</li>
                <li>Manage deal values and stage movement</li>
                <li>Analyze team conversion rates</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Sales Executive</span>
                <span className="text-3xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Operator</span>
              </div>
              <ul className="text-2xs text-slate-600 space-y-1 list-disc list-inside">
                <li>Manage assigned company leads</li>
                <li>Trigger AI deep background research</li>
                <li>Review and edit personalized email drafts</li>
                <li>Dispatch approved outreach</li>
                <li>Follow up on inbound replies and meetings</li>
              </ul>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
