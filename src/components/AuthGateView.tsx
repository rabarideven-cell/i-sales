import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { TeamUser, EmailRateLimitStatus } from '../types';

interface AuthGateViewProps {
  onAuthenticated: (token: string, user: TeamUser, rateLimit: EmailRateLimitStatus) => void;
}

interface BootstrapInfo {
  needsAdminSetup: boolean;
  envAdminConfigured: boolean;
  primaryAdminName: string;
  primaryAdminEmail: string;
}

const BRAND_LOGO_SRC = '/assets/aistudio/IpathSales_Logo_6a62fa79.png';
const BRAND_VIDEO_SRC = '/assets/aistudio/Ipath_logo_Video_e410f5d0.mp4';

export const AuthGateView: React.FC<AuthGateViewProps> = ({ onAuthenticated }) => {
  const [bootstrap, setBootstrap] = useState<BootstrapInfo | null>(null);
  const [isLoadingBootstrap, setIsLoadingBootstrap] = useState(true);

  // Sign-in form state
  const [email, setEmail] = useState('rabarideven@gmail.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Resilient logo reveal media state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || videoFailed) return;
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Keep poster/final frame visible if browser autoplay policy blocks playback
      });
    }
  }, [prefersReducedMotion, videoFailed]);

  const fetchBootstrap = async () => {
    setIsLoadingBootstrap(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/bootstrap');
      const data = await res.json();
      if (data?.success) {
        setBootstrap({
          needsAdminSetup: Boolean(data.needsAdminSetup),
          envAdminConfigured: Boolean(data.envAdminConfigured),
          primaryAdminName: data.primaryAdminName || 'Deven Rabari',
          primaryAdminEmail: data.primaryAdminEmail || 'rabarideven@gmail.com',
        });
        setEmail(data.primaryAdminEmail || 'rabarideven@gmail.com');
      }
    } catch {
      setError('Unable to reach authentication service. Please refresh.');
    } finally {
      setIsLoadingBootstrap(false);
    }
  };

  useEffect(() => {
    fetchBootstrap();
  }, []);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Admin password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/claim-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setError(data?.error || 'Could not initialize Main Admin account.');
        return;
      }
      onAuthenticated(data.token, data.user, data.rateLimit);
    } catch {
      setError('Network error while initializing Main Admin account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter both your work email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setError(data?.error || 'Sign-in failed. Check your email and password.');
        return;
      }
      onAuthenticated(data.token, data.user, data.rateLimit);
    } catch {
      setError('Network error while signing in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const showStaticLogo = prefersReducedMotion || videoFailed;

  return (
    <div className="min-h-screen bg-[#f8fafc] grid grid-cols-1 lg:grid-cols-12 items-stretch font-sans antialiased text-slate-900">
      {/* Left Clean White Studio Brand Showcase */}
      <section className="lg:col-span-6 bg-[#f6f7f9] border-b lg:border-b-0 lg:border-r border-slate-200/90 px-6 py-8 sm:px-10 sm:py-10 lg:px-14 lg:py-12 flex flex-col justify-between gap-8">
        {/* Top Clean Brand Bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_LOGO_SRC}
              alt="i-Sales logo mark"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-lg font-extrabold tracking-tight text-[#0a1a3a] whitespace-nowrap">
                i-Sales
              </span>
              <span className="text-xs text-slate-400" aria-hidden="true">·</span>
              <span className="text-xs font-medium text-slate-500 truncate">
                By iPath Infotech
              </span>
            </div>
          </div>
        </div>

        {/* Center Animated Logo Reveal Stage & Editorial Value Copy */}
        <div className="w-full max-w-xl mx-auto flex flex-col items-center lg:items-start gap-7 my-auto">
          <div className="w-full aspect-video rounded-2xl overflow-hidden bg-[#f6f7f9] relative flex items-center justify-center">
            {showStaticLogo ? (
              <div className="w-full h-full bg-white flex items-center justify-center p-8 sm:p-12 border border-slate-200/70 rounded-2xl">
                <img
                  src={BRAND_LOGO_SRC}
                  alt="i-Sales by iPath Infotech"
                  referrerPolicy="no-referrer"
                  className="max-h-44 sm:max-h-52 w-auto object-contain"
                />
              </div>
            ) : (
              <>
                {!videoReady && (
                  <div className="absolute inset-0 bg-[#f6f7f9] flex items-center justify-center p-8">
                    <img
                      src={BRAND_LOGO_SRC}
                      alt="i-Sales logo preview"
                      referrerPolicy="no-referrer"
                      className="max-h-36 sm:max-h-44 w-auto object-contain opacity-90"
                    />
                  </div>
                )}
                <video
                  ref={videoRef}
                  src={BRAND_VIDEO_SRC}
                  poster={BRAND_LOGO_SRC}
                  autoPlay
                  muted
                  playsInline
                  preload="auto"
                  aria-label="i-Sales animated logo reveal"
                  onLoadedData={() => setVideoReady(true)}
                  onError={() => setVideoFailed(true)}
                  className={`w-full h-full object-contain transition-opacity duration-300 ${
                    videoReady ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </>
            )}
          </div>

          <div className="space-y-2.5 text-center lg:text-left max-w-lg">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0a1a3a] leading-tight [text-wrap:balance]">
              Enterprise B2B Sales &amp; Outreach Workspace
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Manage UK sector prospecting, AI company research, personalized email approvals, and daily follow-up cadences from a unified portal built for iPath Infotech sales teams.
            </p>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-slate-200/90 text-left">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0a1a3a]">Sector Isolation</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Dedicated lead queues and review drafts scoped to assigned sectors.
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0a1a3a]">Admin Governance</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Full oversight by {bootstrap?.primaryAdminName || 'Deven Rabari'} with hourly send caps.
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0a1a3a]">Site ID Tracking</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Internal company identifiers with timestamped team audit trails.
              </p>
            </div>
          </div>
        </div>

        {/* Quiet Footer */}
        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200/80 text-xs text-slate-500">
          <span>iPath Infotech Ltd</span>
          <span className="text-slate-400">UK B2B Outreach Automation</span>
        </div>
      </section>

      {/* Right Sign-In & First-Run Setup Panel */}
      <main className="lg:col-span-6 bg-[#f8fafc] px-5 py-10 sm:px-10 lg:px-14 flex flex-col items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-7 sm:p-9 shadow-xs">
          {isLoadingBootstrap ? (
            <div className="py-14 flex flex-col items-center justify-center gap-3 text-slate-500 text-xs">
              <RefreshCw className="w-5 h-5 animate-spin text-[#0052cc]" />
              <span>Checking workspace access status...</span>
            </div>
          ) : bootstrap?.needsAdminSetup ? (
            <form onSubmit={handleClaimAdmin} className="space-y-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0052cc]">
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>First-Run Main Admin Setup</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0a1a3a] [text-wrap:balance]">
                  Set Password for {bootstrap.primaryAdminName}
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Claim the Main Admin account once to unlock full access across all sectors, create sales team logins, and control hourly email limits.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">{bootstrap.primaryAdminName}</div>
                  <div className="text-slate-500 font-mono text-[11px] truncate">{bootstrap.primaryAdminEmail}</div>
                </div>
                <span className="text-[11px] font-semibold text-[#0052cc] whitespace-nowrap shrink-0">
                  Main Admin · All Sectors
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label htmlFor="admin-setup-password" className="block font-semibold text-slate-700 mb-1.5">
                    Choose Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-setup-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      autoComplete="new-password"
                      className="w-full min-h-[44px] pl-10 pr-11 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052cc]/20 focus:border-[#0052cc] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]/30 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-setup-confirm" className="block font-semibold text-slate-700 mb-1.5">
                    Confirm Admin Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-setup-confirm"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052cc]/20 focus:border-[#0052cc] transition-colors"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#0052cc] hover:bg-[#0041a8] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0052cc] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{isSubmitting ? 'Setting Up Main Admin...' : `Set Password & Enter as ${bootstrap.primaryAdminName}`}</span>
              </button>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Tip: You can also manage the Main Admin password via <code className="font-mono text-slate-700">ADMIN_PASSWORD</code> in <strong>Settings → Secrets</strong>.
              </p>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#0052cc]">
                  Team Member &amp; Admin Sign In
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0a1a3a]">
                  Sign in to i-Sales
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Enter the work email and password issued by Admin ({bootstrap?.primaryAdminName || 'Deven Rabari'}).
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label htmlFor="login-email" className="block font-semibold text-slate-700 mb-1.5">
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@ipathinfotech.com"
                      autoComplete="username"
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052cc]/20 focus:border-[#0052cc] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="w-full min-h-[44px] pl-10 pr-11 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052cc]/20 focus:border-[#0052cc] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]/30 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] py-2.5 px-4 bg-[#0052cc] hover:bg-[#0041a8] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0052cc] cursor-pointer"
              >
                {isSubmitting ? 'Signing In...' : 'Sign In'}
              </button>

              <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Main Admin: <strong className="font-semibold text-slate-700">{bootstrap?.primaryAdminName || 'Deven Rabari'}</strong>
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {bootstrap?.primaryAdminEmail || 'rabarideven@gmail.com'}
                </span>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
