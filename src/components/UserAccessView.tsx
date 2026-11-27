import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  UserPlus,
  Clock,
  Lock,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Power,
  RefreshCw,
  KeyRound,
  X,
  Sliders,
  Copy,
  Check,
} from 'lucide-react';
import {
  ALL_SERVICE_VERTICALS,
  EmailRateLimitStatus,
  ServiceVertical,
  TeamUser,
  UserRole,
} from '../types';

interface UserAccessViewProps {
  currentUser: TeamUser;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  rateLimit: EmailRateLimitStatus | null;
  countdownText: string;
  onUpdateHourlyLimit: (newLimit: number) => Promise<{ ok: boolean; error?: string }>;
  onRefreshRateLimit: () => void;
  onNotify: (msg: string) => void;
  onUsersChanged?: (users: TeamUser[]) => void;
  onTokenRefreshed?: (token: string, user?: TeamUser) => void;
}

export const UserAccessView: React.FC<UserAccessViewProps> = ({
  currentUser,
  authFetch,
  rateLimit,
  countdownText,
  onUpdateHourlyLimit,
  onRefreshRateLimit,
  onNotify,
  onUsersChanged,
  onTokenRefreshed,
}) => {
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [envAdminConfigured, setEnvAdminConfigured] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Hourly rate limit editor (Admin-only)
  const [hourlyInput, setHourlyInput] = useState<number>(rateLimit?.hourlyLimit ?? 20);
  const [isSavingLimit, setIsSavingLimit] = useState(false);
  const [limitError, setLimitError] = useState<string | null>(null);

  // Create new user form state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<UserRole>('member');
  const [newSectors, setNewSectors] = useState<ServiceVertical[]>(['Digitized FM']);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<TeamUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('member');
  const [editSectors, setEditSectors] = useState<ServiceVertical[]>([]);
  const [editPassword, setEditPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Dedicated Reset Password modal state (Admin self-reset + team member reset)
  const [resettingUser, setResettingUser] = useState<TeamUser | null>(null);
  const [resetCurrentPassword, setResetCurrentPassword] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [copiedResetPassword, setCopiedResetPassword] = useState(false);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (rateLimit?.hourlyLimit) {
      setHourlyInput(rateLimit.hourlyLimit);
    }
  }, [rateLimit?.hourlyLimit]);

  const syncUsers = (next: TeamUser[]) => {
    setUsers(next);
    onUsersChanged?.(next);
  };

  const loadUsers = async () => {
    setIsLoadingUsers(true);
    setLoadError(null);
    try {
      const res = await authFetch('/api/users');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setLoadError(data?.error || 'Could not load sales team accounts.');
        return;
      }
      const fetched = Array.isArray(data.users) ? data.users : [];
      syncUsers(fetched);
      setEnvAdminConfigured(Boolean(data.envAdminConfigured));
    } catch {
      setLoadError('Network error loading team directory.');
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (currentUser.role === 'admin') {
      loadUsers();
    }
  }, [currentUser.role]);

  if (currentUser.role !== 'admin') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2 max-w-lg mx-auto">
        <Lock className="w-8 h-8 text-slate-400 mx-auto" />
        <h2 className="text-base font-bold text-slate-900">Admin Access Only</h2>
        <p className="text-xs text-slate-500">
          User accounts, sector permissions, and hourly email limits can only be managed by Main Admin (Deven Rabari).
        </p>
      </div>
    );
  }

  const toggleSector = (
    sector: ServiceVertical,
    list: ServiceVertical[],
    setter: React.Dispatch<React.SetStateAction<ServiceVertical[]>>
  ) => {
    if (list.includes(sector)) {
      setter(list.filter((s) => s !== sector));
    } else {
      setter([...list, sector]);
    }
  };

  const generateStrongPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
    const arr = new Uint32Array(12);
    window.crypto.getRandomValues(arr);
    const pwd = Array.from(arr, (n) => chars[n % chars.length]).join('');
    setNewPassword(pwd);
    setShowNewPassword(true);
  };

  const handleSaveHourlyLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLimitError(null);
    const parsed = Math.floor(Number(hourlyInput));
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 200) {
      setLimitError('Enter a whole number between 1 and 200 emails per hour.');
      return;
    }
    setIsSavingLimit(true);
    try {
      const result = await onUpdateHourlyLimit(parsed);
      if (!result.ok) {
        setLimitError(result.error || 'Unable to update hourly sending limit.');
      } else {
        onNotify(`Shared team email limit updated to ${parsed} emails per hour.`);
      }
    } finally {
      setIsSavingLimit(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (newName.trim().length < 2) {
      setCreateError('Enter the team member full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      setCreateError('Enter a valid work email address.');
      return;
    }
    if (newPassword.length < 6) {
      setCreateError('Password must be at least 6 characters.');
      return;
    }
    if (newRole === 'member' && newSectors.length === 0) {
      setCreateError('Select at least one dedicated sector for this sales team member.');
      return;
    }

    setIsCreating(true);
    try {
      const res = await authFetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim().toLowerCase(),
          password: newPassword,
          role: newRole,
          allowedSectors: newRole === 'admin' ? ALL_SERVICE_VERTICALS : newSectors,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setCreateError(data?.error || 'Could not create team account.');
        return;
      }

      const nextUsers = [...users, data.user];
      syncUsers(nextUsers);
      onNotify(
        `Created login for ${data.user.name} (${
          data.user.role === 'admin'
            ? 'Admin · All Sectors'
            : `${data.user.allowedSectors.length} sector${data.user.allowedSectors.length === 1 ? '' : 's'}`
        }).`
      );
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('member');
      setNewSectors(['Digitized FM']);
    } catch {
      setCreateError('Network error creating team user.');
    } finally {
      setIsCreating(false);
    }
  };

  const openEditModal = (user: TeamUser) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditRole(user.role);
    setEditSectors(user.allowedSectors || []);
    setEditPassword('');
    setShowEditPassword(false);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditError(null);

    if (!editingUser.isPrimaryAdmin && editRole === 'member' && editSectors.length === 0) {
      setEditError('Select at least one sector for this sales member.');
      return;
    }
    if (editPassword.length > 0 && editPassword.length < 6) {
      setEditError('Replacement password must be at least 6 characters.');
      return;
    }

    setIsSavingEdit(true);
    try {
      const payload: Record<string, any> = editingUser.isPrimaryAdmin
        ? { password: editPassword || undefined }
        : {
            name: editName.trim(),
            role: editRole,
            allowedSectors: editRole === 'admin' ? ALL_SERVICE_VERTICALS : editSectors,
            password: editPassword || undefined,
          };

      const res = await authFetch(`/api/users/${encodeURIComponent(editingUser.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setEditError(data?.error || 'Could not save user changes.');
        return;
      }

      syncUsers(users.map((u) => (u.id === data.user.id ? data.user : u)));
      setEditingUser(null);
      onNotify(`Updated access settings for ${data.user.name}.`);
    } catch {
      setEditError('Network error updating user.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const openResetPasswordModal = (user: TeamUser) => {
    setResettingUser(user);
    setResetCurrentPassword('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    setShowResetPassword(false);
    setResetError(null);
    setCopiedResetPassword(false);
  };

  const generateResetPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
    const arr = new Uint32Array(12);
    window.crypto.getRandomValues(arr);
    const pwd = Array.from(arr, (n) => chars[n % chars.length]).join('');
    setResetNewPassword(pwd);
    setResetConfirmPassword(pwd);
    setShowResetPassword(true);
    setCopiedResetPassword(false);
  };

  const handleCopyResetPassword = async () => {
    if (!resetNewPassword) return;
    try {
      await navigator.clipboard.writeText(resetNewPassword);
      setCopiedResetPassword(true);
      setTimeout(() => setCopiedResetPassword(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSubmitResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resettingUser) return;
    setResetError(null);

    const isSelf = resettingUser.id === currentUser.id;
    if (isSelf && !resetCurrentPassword) {
      setResetError('Enter your current Admin password first.');
      return;
    }
    if (resetNewPassword.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setResetError('New password and confirmation do not match.');
      return;
    }

    setIsResettingPassword(true);
    try {
      const res = await authFetch(`/api/users/${encodeURIComponent(resettingUser.id)}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: isSelf ? resetCurrentPassword : undefined,
          newPassword: resetNewPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setResetError(data?.error || 'Unable to reset password.');
        return;
      }

      if (data.token && onTokenRefreshed) {
        onTokenRefreshed(data.token, data.user);
      }
      if (data.user) {
        syncUsers(users.map((u) => (u.id === data.user.id ? data.user : u)));
      }
      onNotify(
        data.message ||
          (isSelf
            ? 'Your Admin password has been reset.'
            : `Password reset for ${resettingUser.name}.`)
      );
      setResettingUser(null);
    } catch {
      setResetError('Network error resetting password.');
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleToggleActive = async (user: TeamUser) => {
    if (user.isPrimaryAdmin) return;
    try {
      const res = await authFetch(`/api/users/${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !user.active }),
      });
      const data = await res.json();
      if (data?.success && data.user) {
        syncUsers(users.map((u) => (u.id === data.user.id ? data.user : u)));
        onNotify(`${data.user.name} is now ${data.user.active ? 'Active' : 'Disabled'}.`);
      }
    } catch {
      onNotify('Unable to update user status.');
    }
  };

  const handleDeleteUser = async (user: TeamUser) => {
    if (user.isPrimaryAdmin) return;
    setDeletingId(user.id);
    try {
      const res = await authFetch(`/api/users/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data?.success) {
        syncUsers(users.filter((u) => u.id !== user.id));
        onNotify(`Removed sales login for ${user.name}.`);
      } else {
        onNotify(data?.error || 'Could not remove user.');
      }
    } catch {
      onNotify('Network error removing user.');
    } finally {
      setDeletingId(null);
    }
  };

  const sentThisHour = rateLimit?.sentLastHour ?? 0;
  const currentLimit = rateLimit?.hourlyLimit ?? 20;
  const remainingThisHour = rateLimit?.remaining ?? Math.max(0, currentLimit - sentThisHour);
  const usagePct = currentLimit > 0 ? Math.min(100, Math.round((sentThisHour / currentLimit) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Access Control · {currentUser.name}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Sales Team User Access &amp; Hourly Email Limits
          </h1>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Create email and password logins for your sales team, lock each member strictly to their assigned sectors (so they never see other sectors&rsquo; leads or pending review drafts), and govern the shared hourly email dispatch ceiling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
          <div>
            <div className="text-slate-500">Team Accounts</div>
            <div className="text-lg font-extrabold text-slate-900 font-mono tabular-nums">{users.length}</div>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div>
            <div className="text-slate-500">Hourly Cap</div>
            <div className="text-lg font-extrabold text-blue-700 font-mono tabular-nums">{currentLimit}/hr</div>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" />
          <button
            type="button"
            onClick={() => openResetPasswordModal(currentUser)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-2xs transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Reset Admin Password</span>
          </button>
          <button
            type="button"
            onClick={() => {
              loadUsers();
              onRefreshRateLimit();
            }}
            className="px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingUsers ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Section 1: Shared Hourly Email Sending Limit (Admin Only) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Shared Hourly Email Sending Limit (Admin Only)</span>
            </div>
            <p className="text-xs text-slate-500 max-w-2xl">
              Enforced server-side across the entire sales team over a rolling 60-minute window. Once the hourly cap is reached, all outbound dispatches are blocked automatically until the next slot opens.
            </p>
          </div>

          <div className="text-right shrink-0">
            <div
              className={`text-xs font-bold inline-flex items-center gap-1.5 ${
                rateLimit?.blocked
                  ? 'text-rose-700'
                  : usagePct >= 80
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {rateLimit?.blocked ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>
                {rateLimit?.blocked
                  ? `Limit Reached — Next slot in ${countdownText || 'calculating...'}`
                  : `${remainingThisHour} of ${currentLimit} slots open this hour`}
              </span>
            </div>
            {rateLimit?.updatedBy && (
              <div className="text-[11px] text-slate-400 mt-0.5">
                Last set by {rateLimit.updatedBy}
              </div>
            )}
          </div>
        </div>

        {/* Live Rolling Usage Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600">Team Emails Sent in Last 60 Minutes</span>
            <span className="font-mono tabular-nums text-slate-900">
              {sentThisHour} / {currentLimit} emails ({usagePct}%)
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                rateLimit?.blocked ? 'bg-rose-600' : usagePct >= 80 ? 'bg-amber-500' : 'bg-blue-600'
              }`}
              style={{ width: `${usagePct}%` }}
            />
          </div>
        </div>

        {/* Admin Adjust Form */}
        <form
          onSubmit={handleSaveHourlyLimit}
          className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-xs"
        >
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Max Emails Per Hour (Team-Wide)</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={hourlyInput}
                  onChange={(e) => setHourlyInput(Number(e.target.value))}
                  className="w-28 px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono tabular-nums font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <span className="text-slate-500 font-medium">emails / hour</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pb-0.5">
              {[10, 20, 30, 50].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setHourlyInput(preset)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                    hourlyInput === preset
                      ? 'bg-blue-50 border-blue-400 text-blue-800'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  {preset}/hr
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingLimit}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{isSavingLimit ? 'Updating Limit...' : 'Update Hourly Limit'}</span>
          </button>
        </form>

        {limitError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{limitError}</span>
          </div>
        )}
      </div>

      {/* Section 2: Create Sales Team Login with Multi-Choice Sector Access */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <UserPlus className="w-4 h-4 text-blue-600" />
            <span>Create Sales Team Login</span>
          </div>
          <p className="text-xs text-slate-500">
            Issue an email and password login and choose exactly which sector(s) this team member can access. They will only see leads, AI research, pending review emails, and pipeline deals in their assigned sectors.
          </p>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Login Email</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="sarah@ipathinfotech.com"
                required
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">Initial Password</label>
                <button
                  type="button"
                  onClick={generateStrongPassword}
                  className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Generate
                </button>
              </div>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  required
                  className="w-full pl-3 pr-9 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Access Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              >
                <option value="member">Sales Member (Dedicated Sectors)</option>
                <option value="admin">Admin (All Sectors &amp; Controls)</option>
              </select>
            </div>
          </div>

          {/* Multi-Choice Sector Selector */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900">
                  Assigned Sector Leads (Multi-Choice)
                </div>
                <div className="text-[11px] text-slate-500">
                  {newRole === 'admin'
                    ? 'Admin accounts automatically have access to all 8 sectors.'
                    : `Selected ${newSectors.length} of ${ALL_SERVICE_VERTICALS.length} sectors — this user will ONLY see leads and pending emails from checked sectors.`}
                </div>
              </div>

              {newRole === 'member' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNewSectors([...ALL_SERVICE_VERTICALS])}
                    className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => setNewSectors([])}
                    className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {ALL_SERVICE_VERTICALS.map((sector) => {
                const checked = newRole === 'admin' || newSectors.includes(sector);
                return (
                  <label
                    key={sector}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border transition-colors ${
                      newRole === 'admin'
                        ? 'bg-blue-50/50 border-blue-200 text-blue-900 cursor-not-allowed'
                        : checked
                        ? 'bg-blue-50 border-blue-500 text-blue-950 font-semibold cursor-pointer'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={newRole === 'admin'}
                      onChange={() => toggleSector(sector, newSectors, setNewSectors)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-xs leading-tight">{sector}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {createError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{createError}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isCreating}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-xl shadow-xs flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isCreating ? 'Creating Account...' : 'Create Sales User Login'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Section 3: Team Directory & Sector Access Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Sales Team Accounts &amp; Sector Permissions</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update sector assignments, reset passwords, or disable accounts at any time.
            </p>
          </div>
        </div>

        {loadError && (
          <div className="m-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-100">
            <thead className="bg-slate-50 text-slate-500 font-bold text-[11px]">
              <tr>
                <th className="py-3 px-5">Team Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Allowed Sectors</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Sign-In</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{user.name}</span>
                      {user.isPrimaryAdmin && (
                        <span className="text-[10px] font-bold text-blue-700">(Main Admin)</span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">{user.email}</div>
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`text-xs font-bold ${
                        user.role === 'admin' ? 'text-blue-700' : 'text-slate-700'
                      }`}
                    >
                      {user.role === 'admin' ? 'Admin' : 'Sales Member'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 max-w-md">
                    {user.role === 'admin' ? (
                      <span className="text-xs font-semibold text-emerald-700">
                        All 8 Sectors · Full Access
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {user.allowedSectors.map((sec) => (
                          <span
                            key={sec}
                            className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium"
                          >
                            {sec}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    {user.active ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Disabled
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 font-mono tabular-nums text-[11px] text-slate-500">
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Never'}
                  </td>

                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openResetPasswordModal(user)}
                        className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Reset Password</span>
                      </button>

                      {!user.isPrimaryAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit Sectors</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleActive(user)}
                            title={user.active ? 'Disable account' : 'Re-enable account'}
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user)}
                            disabled={deletingId === user.id}
                            title="Delete user"
                            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Sectors / Reset Password Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingUser.isPrimaryAdmin
                    ? `Update Password — ${editingUser.name}`
                    : `Edit Access — ${editingUser.name}`}
                </h3>
                <div className="text-[11px] font-mono text-slate-500">{editingUser.email}</div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              {!editingUser.isPrimaryAdmin && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Role</label>
                      <select
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-semibold"
                      >
                        <option value="member">Sales Member (Dedicated Sectors)</option>
                        <option value="admin">Admin (All Sectors)</option>
                      </select>
                    </div>
                  </div>

                  {editRole === 'member' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-slate-700">Assigned Sectors (Multi-Choice)</label>
                        <span className="text-[11px] text-slate-500">
                          {editSectors.length} selected
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ALL_SERVICE_VERTICALS.map((sector) => {
                          const checked = editSectors.includes(sector);
                          return (
                            <label
                              key={sector}
                              className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer ${
                                checked
                                  ? 'bg-blue-50 border-blue-500 text-blue-950 font-semibold'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSector(sector, editSectors, setEditSectors)}
                                className="rounded border-slate-300 text-blue-600"
                              />
                              <span>{sector}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Reset Password (Optional — leave blank to keep current)
                </label>
                <div className="relative">
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Enter new password (min. 6 characters)"
                    className="w-full pl-3 pr-9 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showEditPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {editError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-60"
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Reset Password Modal (Admin Self-Reset & Sales Team Member Reset) */}
      {resettingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-indigo-600" />
                  <span>
                    {resettingUser.id === currentUser.id
                      ? 'Reset Admin Password'
                      : `Reset Password — ${resettingUser.name}`}
                  </span>
                </h3>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {resettingUser.email} · {resettingUser.role === 'admin' ? 'Admin' : 'Sales Member'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResettingUser(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resettingUser.isPrimaryAdmin && envAdminConfigured ? (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
                  Your Main Admin password is currently managed by <span className="font-mono font-bold">ADMIN_PASSWORD</span> in <span className="font-semibold">Settings -&gt; Secrets</span>. Update that secret to change the Main Admin password.
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setResettingUser(null)}
                    className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitResetPassword} className="space-y-4 text-xs">
                {resettingUser.id === currentUser.id ? (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Current Admin Password</label>
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      value={resetCurrentPassword}
                      onChange={(e) => setResetCurrentPassword(e.target.value)}
                      required
                      placeholder="Enter your current password"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono"
                    />
                  </div>
                ) : (
                  <p className="text-slate-500 leading-relaxed">
                    Set a new login password for <span className="font-semibold text-slate-800">{resettingUser.name}</span>. Any active sessions signed in with their old password will be signed out immediately.
                  </p>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">New Password</label>
                    <div className="flex items-center gap-2">
                      {resetNewPassword && (
                        <button
                          type="button"
                          onClick={handleCopyResetPassword}
                          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedResetPassword ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedResetPassword ? 'Copied' : 'Copy'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={generateResetPassword}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                      >
                        Generate Strong
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      type={showResetPassword ? 'text' : 'password'}
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-3 pr-9 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showResetPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Confirm New Password</label>
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 font-mono"
                  />
                </div>

                {resetError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{resetError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setResettingUser(null)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isResettingPassword}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>{isResettingPassword ? 'Resetting...' : 'Reset Password'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
