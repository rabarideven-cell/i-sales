import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Send,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Lock,
  Server,
  Mail,
  Building2,
  Users,
  Linkedin,
  Database,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import { ApiConfig } from '../types';

export type IntegrationServiceKey = 'companiesHouse' | 'apollo' | 'proxycurl' | 'zoho' | 'smtp';

export interface ServerIntegrationInfo {
  configured: boolean;
  requiredSecrets: string[];
  optionalSecrets?: string[];
  hostHint?: string;
  portHint?: number;
  senderEmailHint?: string;
  senderNameHint?: string;
  domainHint?: string;
  label: string;
}

export interface ServerIntegrationsMap {
  companiesHouse: ServerIntegrationInfo;
  apollo: ServerIntegrationInfo;
  proxycurl: ServerIntegrationInfo;
  smtp: ServerIntegrationInfo;
  zoho: ServerIntegrationInfo;
}

export interface TestEmailResult {
  ok: boolean;
  deliveryMode?: 'live_smtp' | 'preview';
  message?: string;
}

interface ApiIntegrationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ApiConfig;
  onSaveConfig: (newConfig: ApiConfig) => void;
  onSendTestEmail: (recipientEmail: string, senderEmail?: string, senderName?: string) => Promise<TestEmailResult>;
  focusService?: IntegrationServiceKey | null;
  onStatusUpdated?: (integrations: ServerIntegrationsMap) => void;
}

export const ApiIntegrationsModal: React.FC<ApiIntegrationsModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  onSendTestEmail,
  focusService = null,
  onStatusUpdated,
}) => {
  const [senderEmail, setSenderEmail] = useState(config.senderEmail || 'contact@ipathinfotech.com');
  const [senderName, setSenderName] = useState(config.senderName || 'iPath Infotech DigizieFM Sales');
  const [testRecipientEmail, setTestRecipientEmail] = useState(config.testRecipientEmail || '');

  const [serverStatus, setServerStatus] = useState<ServerIntegrationsMap | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  const [isTestingAll, setIsTestingAll] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState<string | null>(null);
  const [testState, setTestState] = useState<
    Record<string, { status: 'idle' | 'testing' | 'success' | 'failed'; message?: string }>
  >({});
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [emailSentFeedback, setEmailSentFeedback] = useState<{ ok: boolean; mode?: string; text: string } | null>(null);

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const loadServerStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const res = await fetch('/api/integrations/status');
      const data = await res.json();
      if (data?.success && data?.integrations) {
        setServerStatus(data.integrations);
        onStatusUpdated?.(data.integrations);
        if (data.integrations.smtp?.senderEmailHint && !config.senderEmail) {
          setSenderEmail(data.integrations.smtp.senderEmailHint);
        }
        if (data.integrations.smtp?.senderNameHint && !config.senderName) {
          setSenderName(data.integrations.smtp.senderNameHint);
        }
      }
    } catch {
      // ignore transient network error
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSenderEmail(config.senderEmail || 'contact@ipathinfotech.com');
      setSenderName(config.senderName || 'iPath Infotech DigizieFM Sales');
      setTestRecipientEmail(config.testRecipientEmail || '');
      setTestState({});
      setEmailSentFeedback(null);
      setCopiedSecret(null);
      loadServerStatus();
    }
    // Only reset and fetch live status when modal transitions to open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && focusService) {
      const timer = setTimeout(() => {
        const el = rowRefs.current[focusService];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen, focusService]);

  if (!isOpen) return null;

  const handleCopySecretName = async (secretName: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(secretName);
      }
      setCopiedSecret(secretName);
      setTimeout(() => {
        setCopiedSecret((prev) => (prev === secretName ? null : prev));
      }, 1800);
    } catch {
      setCopiedSecret(secretName);
      setTimeout(() => setCopiedSecret(null), 1800);
    }
  };

  const handleTestConnection = async (service: IntegrationServiceKey) => {
    setTestState((prev) => ({ ...prev, [service]: { status: 'testing' } }));
    try {
      const res = await fetch('/api/integrations/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service }),
      });
      const data = await res.json();
      if (data?.success) {
        setTestState((prev) => ({
          ...prev,
          [service]: { status: 'success', message: data.status || 'Live connection verified' },
        }));
      } else {
        setTestState((prev) => ({
          ...prev,
          [service]: { status: 'failed', message: data?.error || 'Connection test failed' },
        }));
      }
    } catch {
      setTestState((prev) => ({
        ...prev,
        [service]: { status: 'failed', message: 'Unable to reach verification endpoint.' },
      }));
    }
  };

  const handleTestAllConfigured = async () => {
    setIsTestingAll(true);
    const services: IntegrationServiceKey[] = ['companiesHouse', 'apollo', 'proxycurl', 'zoho', 'smtp'];
    await Promise.all(services.map((svc) => handleTestConnection(svc)));
    setIsTestingAll(false);
  };

  const handleSendTest = async () => {
    if (!testRecipientEmail.trim()) return;
    setIsSendingTestEmail(true);
    setEmailSentFeedback(null);
    try {
      const res = await onSendTestEmail(testRecipientEmail.trim(), senderEmail.trim(), senderName.trim());
      setEmailSentFeedback({
        ok: res.ok,
        mode: res.deliveryMode,
        text:
          res.message ||
          (res.ok
            ? `Test email processed for ${testRecipientEmail.trim()}.`
            : 'Failed to send test email. Verify SMTP secrets and sender details.'),
      });
    } catch {
      setEmailSentFeedback({ ok: false, text: 'Failed to dispatch test email.' });
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Save only non-secret display preferences; confidential keys stay strictly on the server
    onSaveConfig({
      ...config,
      companiesHouseApiKey: '',
      apolloApiKey: '',
      linkedinApiKey: '',
      zohoClientId: '',
      zohoClientSecret: '',
      zohoRefreshToken: '',
      senderEmail: senderEmail.trim(),
      senderName: senderName.trim(),
      testRecipientEmail: testRecipientEmail.trim(),
      isCompaniesHouseConnected: Boolean(serverStatus?.companiesHouse?.configured),
      isApolloConnected: Boolean(serverStatus?.apollo?.configured),
      isLinkedinConnected: Boolean(serverStatus?.proxycurl?.configured || serverStatus?.apollo?.configured),
      isZohoConnected: Boolean(serverStatus?.zoho?.configured),
    });
    onClose();
  };

  const integrationRows: Array<{
    key: IntegrationServiceKey;
    title: string;
    subtitle: string;
    docsUrl?: string;
    docsLabel?: string;
    icon: React.ReactNode;
    info?: ServerIntegrationInfo;
    hint?: string;
  }> = [
    {
      key: 'companiesHouse',
      title: '1. Companies House UK API',
      subtitle: 'Live UK company register by SIC code, city, and active directors (100% Free).',
      docsUrl: 'https://developer.company-information.service.gov.uk/',
      docsLabel: 'UK Gov Portal',
      icon: <Building2 className="w-4 h-4 text-blue-700" />,
      info: serverStatus?.companiesHouse,
    },
    {
      key: 'apollo',
      title: '2. Apollo.io People & Organization API',
      subtitle: 'Live decision-maker search, verified work emails, headcount, and LinkedIn URLs.',
      docsUrl: 'https://app.apollo.io/#/settings/integrations/api',
      docsLabel: 'Apollo API Keys',
      icon: <Users className="w-4 h-4 text-indigo-700" />,
      info: serverStatus?.apollo,
    },
    {
      key: 'proxycurl',
      title: '3. LinkedIn / Proxycurl Enrichment (Optional)',
      subtitle: 'Apollo.io already returns LinkedIn URLs; add Proxycurl for deep LinkedIn profile enrichment.',
      docsUrl: 'https://nubela.co/proxycurl/',
      docsLabel: 'Proxycurl Docs',
      icon: <Linkedin className="w-4 h-4 text-sky-700" />,
      info: serverStatus?.proxycurl,
    },
    {
      key: 'zoho',
      title: '4. Zoho CRM REST API (v6)',
      subtitle: 'Live OAuth lead & pipeline synchronization into Zoho CRM Leads & Deals.',
      docsUrl: 'https://api-console.zoho.com/',
      docsLabel: 'Zoho API Console',
      icon: <Database className="w-4 h-4 text-teal-700" />,
      info: serverStatus?.zoho,
      hint: serverStatus?.zoho?.domainHint ? `Active Zoho region: ${serverStatus.zoho.domainHint}` : undefined,
    },
    {
      key: 'smtp',
      title: '5. Outbound Email Dispatcher (SMTP)',
      subtitle: 'Real outbound email delivery via Zoho Mail, Microsoft 365, or Gmail App Password.',
      icon: <Mail className="w-4 h-4 text-emerald-700" />,
      info: serverStatus?.smtp,
      hint: serverStatus?.smtp?.hostHint
        ? `Configured host: ${serverStatus.smtp.hostHint}:${serverStatus.smtp.portHint || 587}`
        : 'Examples: smtp.zoho.eu (465/587), smtp.office365.com (587), smtp.gmail.com (587 App Password)',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Server-Side API Connections</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              Configure API Secrets & Live Diagnostics
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Click any secret name below to copy it, paste it with your key into{' '}
              <span className="font-semibold text-slate-700">Settings → Secrets</span>, then run{' '}
              <span className="font-semibold text-slate-700">Test Live</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-600 text-xl leading-none p-1 cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="py-4 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Security & Quick Actions Banner */}
          <div className="p-3.5 bg-slate-900 text-slate-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold text-white">Confidential Keys Stay on the Server</div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Add keys in <strong className="text-white">Settings → Secrets</strong> (never stored in browser storage).
                  Click any secret badge to copy its exact variable name.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleTestAllConfigured}
                disabled={isTestingAll}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Zap className={`w-3.5 h-3.5 ${isTestingAll ? 'animate-pulse' : ''}`} />
                <span>{isTestingAll ? 'Testing...' : 'Test All'}</span>
              </button>
              <button
                type="button"
                onClick={loadServerStatus}
                disabled={isLoadingStatus}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStatus ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Integration Status Rows */}
          <div className="space-y-3">
            {integrationRows.map((row) => {
              const configured = Boolean(row.info?.configured);
              const tState = testState[row.key] || { status: 'idle' };
              const isFocused = focusService === row.key;

              return (
                <div
                  key={row.key}
                  ref={(el) => {
                    rowRefs.current[row.key] = el;
                  }}
                  className={`p-4 rounded-xl border space-y-2.5 transition-all ${
                    isFocused
                      ? 'bg-blue-50/50 border-blue-400 ring-2 ring-blue-500/25'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 bg-white border border-slate-200 rounded-lg shrink-0">{row.icon}</div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{row.title}</span>
                          {configured ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Connected on Server
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                              <Server className="w-3.5 h-3.5" />
                              Secret Needed
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">{row.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {row.docsUrl && (
                        <a
                          href={row.docsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 font-semibold whitespace-nowrap"
                        >
                          <span>{row.docsLabel}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTestConnection(row.key)}
                        disabled={tState.status === 'testing'}
                        className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          tState.status === 'success'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : tState.status === 'failed'
                            ? 'bg-rose-50 border-rose-300 text-rose-700'
                            : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
                        }`}
                      >
                        {tState.status === 'testing'
                          ? 'Testing...'
                          : tState.status === 'success'
                          ? 'Live Verified'
                          : 'Test Live'}
                      </button>
                    </div>
                  </div>

                  {/* Click-to-copy Server Secret Names */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-semibold text-slate-500">Click to copy secret name:</span>
                    {(row.info?.requiredSecrets || []).map((secretName) => {
                      const isCopied = copiedSecret === secretName;
                      return (
                        <button
                          key={secretName}
                          type="button"
                          onClick={() => handleCopySecretName(secretName)}
                          title={`Copy ${secretName} for Settings → Secrets`}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono font-semibold transition-colors cursor-pointer ${
                            isCopied
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : 'bg-white border-slate-200 hover:border-blue-400 hover:text-blue-700 text-slate-800'
                          }`}
                        >
                          <span>{secretName}</span>
                          {isCopied ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5 text-slate-400" />}
                        </button>
                      );
                    })}
                    {(row.info?.optionalSecrets || []).map((optName) => {
                      const isCopied = copiedSecret === optName;
                      return (
                        <button
                          key={optName}
                          type="button"
                          onClick={() => handleCopySecretName(optName)}
                          title={`Copy optional secret ${optName}`}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                            isCopied
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : 'bg-slate-100 border-slate-200 hover:border-blue-300 text-slate-600'
                          }`}
                        >
                          <span>{optName} (optional)</span>
                          {isCopied ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5 text-slate-400" />}
                        </button>
                      );
                    })}
                  </div>

                  {row.hint && <div className="text-[11px] text-slate-500">{row.hint}</div>}

                  {tState.message && (
                    <div
                      className={`text-[11px] font-semibold flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ${
                        tState.status === 'success'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {tState.status === 'success' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{tState.message}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Non-secret Sender Display Preferences & Live Test Email */}
          <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl space-y-3">
            <div className="font-bold text-blue-950 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Send className="w-4 h-4 text-blue-700" />
                <span>Sender Display Preferences & Live SMTP Test</span>
              </div>
              <span
                className={`text-[11px] font-semibold ${
                  serverStatus?.smtp?.configured ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {serverStatus?.smtp?.configured ? 'Live SMTP Active' : 'Preview Mode (Add SMTP Secrets)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Reply-To / Sender Email</label>
                <input
                  type="email"
                  placeholder="sales@ipathinfotech.com"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Sender Display Name</label>
                <input
                  type="text"
                  placeholder="iPath Infotech DigizieFM Team"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800 font-medium"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-blue-200/60 flex flex-col sm:flex-row items-center gap-2">
              <input
                type="email"
                placeholder="Recipient email for live SMTP test (e.g. you@company.co.uk)"
                value={testRecipientEmail}
                onChange={(e) => setTestRecipientEmail(e.target.value)}
                className="flex-1 w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
              <button
                type="button"
                onClick={handleSendTest}
                disabled={isSendingTestEmail || !testRecipientEmail.trim()}
                className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {isSendingTestEmail ? 'Sending...' : 'Send Live Test Email'}
              </button>
            </div>
            {emailSentFeedback && (
              <div
                className={`text-[11px] font-semibold flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ${
                  emailSentFeedback.ok && emailSentFeedback.mode === 'live_smtp'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : emailSentFeedback.ok
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {emailSentFeedback.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{emailSentFeedback.text}</span>
              </div>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold cursor-pointer shadow-xs"
            >
              Save Sender Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
