import React, { useState, useEffect, useRef } from 'react';
import {
  Key,
  CheckCircle2,
  Building2,
  FileSpreadsheet,
  Search,
  RefreshCw,
  AlertCircle,
  Users,
  Linkedin,
  Sparkles,
  Download,
  ExternalLink,
  CheckSquare,
  Square,
  ArrowRight,
  ArrowDown,
  GitMerge,
} from 'lucide-react';
import { Prospect } from '../types';
import { findMatchingProspect } from '../utils/duplicateDetector';
import { IntegrationServiceKey, ServerIntegrationsMap } from './ApiIntegrationsModal';

interface DiscoveryPreviewLead extends Prospect {
  _meta?: {
    emailVerified?: boolean;
    emailStatus?: string;
    enrichedViaApollo?: boolean;
    organizationDomain?: string;
    dateOfCreation?: string;
    companyStatus?: string;
    contactsCount?: number;
    linkedinHeadline?: string;
    proxycurlEnriched?: boolean;
  };
}

interface ApiGuideViewProps {
  onOpenSettings: (focusService?: IntegrationServiceKey) => void;
  onOpenCsvImport: () => void;
  existingProspects?: Prospect[];
  onImportLeads?: (leads: Prospect[]) => void;
  onNavigateCompanies?: () => void;
  statusRefreshToken?: number;
}

const SIC_PRESETS = [
  { code: '81100', label: '81100 — Combined Facilities Support' },
  { code: '68320', label: '68320 — Property & Real Estate Management' },
  { code: '43220', label: '43220 — Plumbing, Heating & HVAC' },
  { code: '43210', label: '43210 — Electrical Installation' },
  { code: '81210', label: '81210 — General Commercial Cleaning' },
  { code: '80100', label: '80100 — Private Security Services' },
  { code: '81222', label: '81222 — Industrial & Building Cleaning' },
  { code: '62020', label: '62020 — IT Consultancy Activities' },
];

function isSafeHttpsUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const ApiGuideView: React.FC<ApiGuideViewProps> = ({
  onOpenSettings,
  onOpenCsvImport,
  existingProspects = [],
  onImportLeads,
  onNavigateCompanies,
  statusRefreshToken = 0,
}) => {
  const [serverStatus, setServerStatus] = useState<ServerIntegrationsMap | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  // Refs for smooth jumping from summary tiles or numbered cards
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const discoverySectionRef = useRef<HTMLDivElement | null>(null);

  // Live Lead Discovery state
  const [discoveryTab, setDiscoveryTab] = useState<'companiesHouse' | 'apollo'>('companiesHouse');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchSummary, setSearchSummary] = useState<string | null>(null);
  const [previewLeads, setPreviewLeads] = useState<DiscoveryPreviewLead[]>([]);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [enrichingLinkedinId, setEnrichingLinkedinId] = useState<string | null>(null);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);

  // Companies House search filters
  const [chSicCode, setChSicCode] = useState('81100');
  const [chLocation, setChLocation] = useState('London');
  const [chQuery, setChQuery] = useState('');
  const [chSize, setChSize] = useState(10);
  const [chEnrichApollo, setChEnrichApollo] = useState(true);

  // Apollo.io search filters
  const [apolloTitles, setApolloTitles] = useState(
    'Facilities Director, Operations Director, Estates Manager, Managing Director'
  );
  const [apolloLocation, setApolloLocation] = useState('United Kingdom');
  const [apolloKeywords, setApolloKeywords] = useState('Facilities Management');
  const [apolloHeadcountBand, setApolloHeadcountBand] = useState<'1-200' | '1-50' | '51-200' | 'all'>('1-200');
  const [apolloPerPage, setApolloPerPage] = useState(10);
  const [apolloRevealEmails, setApolloRevealEmails] = useState(true);

  const loadServerStatus = async () => {
    setIsLoadingStatus(true);
    try {
      const res = await fetch('/api/integrations/status');
      const data = await res.json();
      if (data?.success && data?.integrations) {
        setServerStatus(data.integrations);
      }
    } catch {
      // ignore transient error
    } finally {
      setIsLoadingStatus(false);
    }
  };

  useEffect(() => {
    loadServerStatus();
  }, [statusRefreshToken]);

  const scrollToCard = (key: IntegrationServiceKey) => {
    const el = cardRefs.current[key];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const jumpToLiveSearch = (tab: 'companiesHouse' | 'apollo') => {
    setDiscoveryTab(tab);
    setSearchError(null);
    discoverySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSearchCompaniesHouse = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setSearchError(null);
    setSearchSummary(null);
    setImportSuccessMsg(null);
    setPreviewLeads([]);
    setSelectedLeadIds([]);

    try {
      const res = await fetch('/api/leads/companies-house', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sicCodes: chSicCode,
          location: chLocation,
          query: chQuery,
          size: chSize,
          enrichWithApollo: chEnrichApollo,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setSearchError(data?.error || 'Companies House search failed.');
        return;
      }

      const leads: DiscoveryPreviewLead[] = Array.isArray(data.leads) ? data.leads : [];
      setPreviewLeads(leads);
      setSelectedLeadIds(leads.map((l) => l.id));

      const apolloNote = chEnrichApollo
        ? data.apolloConfigured
          ? ` · ${data.enrichedWithApolloCount || 0} enriched with verified Apollo emails`
          : ' · Add APOLLO_API_KEY in Secrets to auto-enrich emails'
        : '';
      setSearchSummary(
        `Found ${leads.length} active UK companies from Companies House (${Number(data.totalHits || leads.length).toLocaleString()} total matches)${apolloNote}.`
      );
    } catch {
      setSearchError('Could not reach Companies House proxy endpoint.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchApollo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setSearchError(null);
    setSearchSummary(null);
    setImportSuccessMsg(null);
    setPreviewLeads([]);
    setSelectedLeadIds([]);

    const employeeRanges =
      apolloHeadcountBand === '1-50'
        ? ['1,10', '11,20', '21,50']
        : apolloHeadcountBand === '51-200'
        ? ['51,100', '101,200']
        : apolloHeadcountBand === 'all'
        ? ['1,10', '11,20', '21,50', '51,100', '101,200', '201,500', '501,1000']
        : ['1,10', '11,20', '21,50', '51,100', '101,200'];

    try {
      const res = await fetch('/api/leads/apollo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titles: apolloTitles
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          locations: apolloLocation
            .split(',')
            .map((l) => l.trim())
            .filter(Boolean),
          keywords: apolloKeywords,
          employeeRanges,
          perPage: apolloPerPage,
          revealEmails: apolloRevealEmails,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setSearchError(data?.error || 'Apollo.io search failed.');
        return;
      }

      const leads: DiscoveryPreviewLead[] = Array.isArray(data.leads) ? data.leads : [];
      setPreviewLeads(leads);
      setSelectedLeadIds(leads.map((l) => l.id));
      setSearchSummary(
        `Returned ${leads.length} live B2B decision-makers from Apollo.io (${Number(data.totalEntries || leads.length).toLocaleString()} total matches).`
      );
    } catch {
      setSearchError('Could not reach Apollo.io proxy endpoint.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleEnrichLinkedin = async (lead: DiscoveryPreviewLead) => {
    if (!lead.linkedinUrl || !isSafeHttpsUrl(lead.linkedinUrl)) return;
    setEnrichingLinkedinId(lead.id);
    try {
      const res = await fetch('/api/leads/enrich-linkedin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkedinUrl: lead.linkedinUrl }),
      });
      const data = await res.json();
      if (data?.success && data?.enrichment) {
        setPreviewLeads((prev) =>
          prev.map((item) =>
            item.id === lead.id
              ? {
                  ...item,
                  contactName: data.enrichment.fullName || item.contactName,
                  contactTitle: data.enrichment.occupation || item.contactTitle,
                  location: data.enrichment.city || item.location,
                  _meta: {
                    ...item._meta,
                    linkedinHeadline: data.enrichment.headline || data.enrichment.summary,
                    proxycurlEnriched: true,
                  },
                }
              : item
          )
        );
      } else {
        setSearchError(data?.error || 'Proxycurl LinkedIn enrichment failed.');
      }
    } catch {
      setSearchError('Proxycurl enrichment request failed.');
    } finally {
      setEnrichingLinkedinId(null);
    }
  };

  const toggleLeadSelection = (id: string) => {
    setSelectedLeadIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedLeadIds.length === previewLeads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(previewLeads.map((l) => l.id));
    }
  };

  const handleImportSelected = () => {
    if (!onImportLeads || selectedLeadIds.length === 0) return;
    const chosen = previewLeads
      .filter((l) => selectedLeadIds.includes(l.id))
      .map(({ _meta, ...cleanLead }) => cleanLead as Prospect);

    onImportLeads(chosen);
    setImportSuccessMsg(
      `Imported ${chosen.length} live lead(s) into Companies & Leads (company deduplication & background AI deep research triggered).`
    );
    setSelectedLeadIds([]);
  };

  const isChConnected = Boolean(serverStatus?.companiesHouse?.configured);
  const isApolloConnected = Boolean(serverStatus?.apollo?.configured);
  const isLinkedinConnected = Boolean(serverStatus?.proxycurl?.configured || serverStatus?.apollo?.configured);
  const isZohoConnected = Boolean(serverStatus?.zoho?.configured);
  const isSmtpConnected = Boolean(serverStatus?.smtp?.configured);

  const connectedCount = [
    isChConnected,
    isApolloConnected,
    isLinkedinConnected,
    isZohoConnected,
    isSmtpConnected,
  ].filter(Boolean).length;

  const summaryTiles: Array<{
    num: string;
    key: IntegrationServiceKey;
    title: string;
    subtitle: string;
    tier: string;
    tierClass: string;
    connected: boolean;
  }> = [
    {
      num: 'API #1',
      key: 'companiesHouse',
      title: 'Companies House',
      subtitle: 'Free UK Gov API',
      tier: '100% Free',
      tierClass: 'text-emerald-700',
      connected: isChConnected,
    },
    {
      num: 'API #2',
      key: 'apollo',
      title: 'Apollo.io',
      subtitle: 'Verified B2B Emails',
      tier: 'Free / Paid tier',
      tierClass: 'text-blue-700',
      connected: isApolloConnected,
    },
    {
      num: 'API #3',
      key: 'proxycurl',
      title: 'LinkedIn / Scraper',
      subtitle: 'Sales Nav Data',
      tier: 'Partner / Proxycurl',
      tierClass: 'text-blue-700',
      connected: isLinkedinConnected,
    },
    {
      num: 'API #4',
      key: 'zoho',
      title: 'Zoho CRM REST',
      subtitle: 'Leads & Deals Sync',
      tier: 'Included in Zoho',
      tierClass: 'text-emerald-700',
      connected: isZohoConnected,
    },
    {
      num: 'API #5',
      key: 'smtp',
      title: 'Outbound Mailer',
      subtitle: '200 Emails/Day',
      tier: 'SMTP / Google / SendGrid',
      tierClass: 'text-slate-600',
      connected: isSmtpConnected,
    },
  ];

  const renderLiveStatusLabel = (connected: boolean, customReadyText = 'Connected') =>
    connected ? (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>{customReadyText}</span>
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>Secret Needed</span>
      </span>
    );

  return (
    <div className="space-y-5">
      {/* Top Blueprint & Setup Hero Card (Matching Attached Reference) */}
      <div className="bg-gradient-to-br from-purple-50/55 via-white to-indigo-50/40 rounded-2xl border-2 border-purple-200/90 p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 pb-6 border-b border-purple-200/60">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-purple-700 tracking-wide">
              <Key className="w-3.5 h-3.5 text-purple-600" />
              <span>API INTEGRATION BLUEPRINT &amp; SETUP</span>
              <span aria-hidden="true" className="text-purple-400">·</span>
              <span className="px-2 py-0.5 rounded-md bg-purple-100/90 text-purple-800 font-extrabold text-[10px]">
                4 TO 5 APIS TOTAL
              </span>
              <span aria-hidden="true" className="text-purple-300">·</span>
              <span className="font-mono tabular-nums text-slate-600 font-semibold">
                {connectedCount}/5 Active
              </span>
            </div>

            <h1 className="text-2xl sm:text-[26px] font-black text-purple-950 tracking-tight leading-snug">
              How Many APIs Are Needed &amp; How to Connect Them
            </h1>

            <p className="text-xs sm:text-[13px] text-purple-950/80 leading-relaxed">
              To fully automate downloading leads, enriching prospect data, drafting personalized DigizieFM emails, sending 200 emails
              daily, and syncing with Zoho CRM, you need a total of{' '}
              <span className="font-bold underline decoration-purple-400 underline-offset-2 text-purple-950">
                4 to 5 APIs
              </span>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadServerStatus}
              disabled={isLoadingStatus}
              title="Refresh live connection status"
              className="px-3 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoadingStatus ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSettings()}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-blue-600/20 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Key className="w-3.5 h-3.5" />
              <span>Configure API Keys</span>
            </button>

            <button
              type="button"
              onClick={onOpenCsvImport}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Import Real CSV Instead</span>
            </button>
          </div>
        </div>

        {/* 5-Column Summary Tiles Strip */}
        <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {summaryTiles.map((tile) => (
            <button
              key={tile.key}
              type="button"
              onClick={() => scrollToCard(tile.key)}
              className="text-left p-3.5 rounded-xl bg-blue-50/40 hover:bg-blue-50/80 border border-blue-200/70 hover:border-blue-300 transition-colors cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-blue-700">{tile.num}</span>
                  <span
                    className={`text-[10px] font-semibold ${
                      tile.connected ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {tile.connected ? 'Connected' : 'Setup'}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-slate-900">{tile.title}</div>
                <div className="text-[11px] text-slate-500">{tile.subtitle}</div>
              </div>
              <div className={`text-[10px] font-bold ${tile.tierClass}`}>{tile.tier}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 5 Numbered Integration Setup Cards */}
      <div className="space-y-4">
        {/* Card 1: Companies House API */}
        <div
          ref={(el) => {
            cardRefs.current.companiesHouse = el;
          }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs hover:border-blue-200 transition-colors"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  1
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Companies House API (UK Government)
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  Free Forever
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                {renderLiveStatusLabel(isChConnected)}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">What it does:</strong> Automatically searches UK companies by SIC code (such as{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">81100</code> for Combined Facilities,{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">68320</code> for Real Estate Management, and{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">28990</code> for Manufacturing). Retrieves official company registration number, active directors, registered office address, and accounts filing dates.
              </p>

              <ul className="text-xs text-slate-600 space-y-1">
                <li>
                  <span className="text-slate-400 mr-1.5">•</span>
                  <strong className="text-slate-800">How to get key:</strong> Register a free developer account at{' '}
                  <a
                    href="https://developer.company-information.service.gov.uk/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline font-medium"
                  >
                    developer.company-information.service.gov.uk
                  </a>
                  , create an application, copy your REST API key, and save it as{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">
                    COMPANIES_HOUSE_API_KEY
                  </code>{' '}
                  in <strong>Settings → Secrets</strong>.
                </li>
                <li>
                  <span className="text-slate-400 mr-1.5">•</span>
                  <strong className="text-slate-800">Rate Limit:</strong> 600 requests per 5-minute window (more than enough for daily 200 outreach).
                </li>
              </ul>
            </div>

            <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenSettings('companiesHouse')}
                className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isChConnected ? 'Manage API Key →' : 'Setup API Key →'}
              </button>
              <button
                type="button"
                onClick={() => jumpToLiveSearch('companiesHouse')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-700 cursor-pointer whitespace-nowrap"
              >
                <span>Search Live Leads</span>
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Apollo.io People & Organization API */}
        <div
          ref={(el) => {
            cardRefs.current.apollo = el;
          }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs hover:border-blue-200 transition-colors"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  2
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Apollo.io People &amp; Organization API
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/70">
                  B2B Contacts
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                {renderLiveStatusLabel(isApolloConnected)}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">What it does:</strong> Companies House only gives director names. Apollo.io matches the company name and finds their verified work email address, direct telephone dial, exact job title (e.g.{' '}
                <em>Director of Facilities</em>, <em>Estates Manager</em>), and employee count.
              </p>

              <ul className="text-xs text-slate-600 space-y-1">
                <li>
                  <span className="text-slate-400 mr-1.5">•</span>
                  <strong className="text-slate-800">How to get key:</strong> Sign in to{' '}
                  <a
                    href="https://app.apollo.io/#/settings/integrations/api"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline font-medium"
                  >
                    Apollo.io
                  </a>{' '}
                  → Go to <strong>Settings → Integrations → API Keys</strong> → Generate Master API Key, then save it as{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">
                    APOLLO_API_KEY
                  </code>{' '}
                  in <strong>Settings → Secrets</strong>.
                </li>
                <li>
                  <span className="text-slate-400 mr-1.5">•</span>
                  <strong className="text-slate-800">Endpoints used:</strong>{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">/v1/people/match</code> and{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">/v1/mixed_people/search</code>.
                </li>
              </ul>
            </div>

            <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenSettings('apollo')}
                className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isApolloConnected ? 'Manage Apollo Key →' : 'Setup Apollo Key →'}
              </button>
              <button
                type="button"
                onClick={() => jumpToLiveSearch('apollo')}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-700 cursor-pointer whitespace-nowrap"
              >
                <span>Search Live Leads</span>
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Card 3: LinkedIn / Sales Navigator Data API */}
        <div
          ref={(el) => {
            cardRefs.current.proxycurl = el;
          }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs hover:border-blue-200 transition-colors"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  3
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  LinkedIn / Sales Navigator Data API
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80">
                  Enrichment
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                {renderLiveStatusLabel(
                  isLinkedinConnected,
                  serverStatus?.proxycurl?.configured ? 'Proxycurl Connected' : 'Included via Apollo'
                )}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">What it does:</strong> Enriches the lead with their public LinkedIn profile URL, recent career changes, and facility updates.
              </p>

              <ul className="text-xs text-slate-600 space-y-1">
                <li>
                  <span className="text-slate-400 mr-1.5">•</span>
                  <strong className="text-slate-800">Recommended Method:</strong> Apollo.io already includes LinkedIn URLs directly in its response! Alternatively, you can add{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">
                    PROXYCURL_API_KEY
                  </code>{' '}
                  in <strong>Settings → Secrets</strong> for deep on-demand profile enrichment.
                </li>
              </ul>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onOpenSettings('proxycurl')}
                className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Configure →
              </button>
            </div>
          </div>
        </div>

        {/* Card 4: Zoho CRM REST API (v2 / v6) */}
        <div
          ref={(el) => {
            cardRefs.current.zoho = el;
          }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs hover:border-blue-200 transition-colors"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  4
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Zoho CRM REST API (v2 / v6)
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  Standard CRM
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                {renderLiveStatusLabel(isZohoConnected)}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">What it does:</strong> Pushes every newly acquired prospect into Zoho CRM under the{' '}
                <strong>Leads</strong> and <strong>Deals</strong> modules with custom fields:{' '}
                <em>Facility Sq Ft, DigizieFM Fit Score, and Statutory Compliance Risks</em>. Automatically advances Deal stage as cold emails and follow-ups are dispatched.
              </p>

              <ul className="text-xs text-slate-600 space-y-1">
                <li>
                  <span className="text-slate-400 mr-1.5">•</span>
                  <strong className="text-slate-800">How to connect:</strong> In Zoho Developer Console (
                  <a
                    href="https://api-console.zoho.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline font-medium"
                  >
                    api-console.zoho.com
                  </a>
                  ), create a &ldquo;Server-based Application&rdquo; or &ldquo;Self-Client&rdquo;, generate a Refresh Token with scopes{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">
                    ZohoCRM.modules.ALL
                  </code>
                  .
                </li>
              </ul>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onOpenSettings('zoho')}
                className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {isZohoConnected ? 'Manage Zoho CRM →' : 'Connect Zoho CRM →'}
              </button>
            </div>
          </div>
        </div>

        {/* Card 5: Outbound Email Dispatcher */}
        <div
          ref={(el) => {
            cardRefs.current.smtp = el;
          }}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs hover:border-blue-200 transition-colors"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-blue-900 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  5
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Outbound Email Dispatcher (SMTP / SendGrid / Google Workspace)
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/70">
                  200 / Day Engine
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                {renderLiveStatusLabel(isSmtpConnected, 'Live SMTP Active')}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-900">What it does:</strong> Dispatches the 200 daily emails safely with 45s–90s delays between sends, DKIM signature alignment, and SPF verification under your domain (
                <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">ipathinfotech.com</code>).
              </p>

              <ul className="text-xs text-slate-600 space-y-1">
                <li>
                  <span className="text-slate-400 mr-1.5">•</span>
                  <strong className="text-slate-800">Setup:</strong> Configure your company sender email (e.g.{' '}
                  <em>sales@ipathinfotech.com</em> or <em>contact@ipathinfotech.com</em>) and add{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">SMTP_HOST</code>,{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">SMTP_USER</code>, and{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px]">SMTP_PASS</code> in <strong>Settings → Secrets</strong>.
                </li>
              </ul>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onOpenSettings('smtp')}
                className="px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Configure Sender →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Directly Below the 5 Numbered Setup Cards: Live Lead Discovery & Preview Console */}
      <div
        ref={discoverySectionRef}
        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden scroll-mt-6"
      >
        {/* Console Header + Source Tabs */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
              <Search className="w-3.5 h-3.5" />
              <span>Live Lead Discovery &amp; Preview Table</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
              Search Real UK Prospects from Companies House &amp; Apollo.io
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Preview live API matches, verify emails &amp; LinkedIn profiles, and import only the accounts you want into your outreach pipeline.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => {
                setDiscoveryTab('companiesHouse');
                setSearchError(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                discoveryTab === 'companiesHouse'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Companies House UK</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDiscoveryTab('apollo');
                setSearchError(null);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                discoveryTab === 'apollo'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Apollo.io People Search</span>
            </button>
          </div>
        </div>

        {/* Search Filters Panel */}
        <div className="p-5 border-b border-slate-100">
          {discoveryTab === 'companiesHouse' ? (
            <form onSubmit={handleSearchCompaniesHouse} className="space-y-4 text-xs">
              {serverStatus && !serverStatus.companiesHouse.configured && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-amber-950">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>COMPANIES_HOUSE_API_KEY</strong> is not configured yet. Add your free UK Gov API key in{' '}
                      <strong>Settings → Secrets</strong> to pull live UK companies.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSettings('companiesHouse')}
                    className="px-3 py-1 bg-amber-700 hover:bg-amber-800 text-white rounded-lg font-bold cursor-pointer whitespace-nowrap"
                  >
                    Setup Guide
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">UK SIC Code</label>
                  <select
                    value={SIC_PRESETS.some((s) => s.code === chSicCode) ? chSicCode : 'custom'}
                    onChange={(e) => {
                      if (e.target.value !== 'custom') setChSicCode(e.target.value);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium"
                  >
                    {SIC_PRESETS.map((preset) => (
                      <option key={preset.code} value={preset.code}>
                        {preset.label}
                      </option>
                    ))}
                    <option value="custom">Custom SIC Code...</option>
                  </select>
                  <input
                    type="text"
                    value={chSicCode}
                    onChange={(e) => setChSicCode(e.target.value)}
                    placeholder="e.g. 81100,68320"
                    className="mt-1.5 w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-mono text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">UK City / Region</label>
                  <input
                    type="text"
                    value={chLocation}
                    onChange={(e) => setChLocation(e.target.value)}
                    placeholder="e.g. London, Manchester, Leeds (blank = All UK)"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Company Name Keyword (Optional)</label>
                  <input
                    type="text"
                    value={chQuery}
                    onChange={(e) => setChQuery(e.target.value)}
                    placeholder="e.g. Facilities, Estates, Maintenance"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Results Limit</label>
                  <select
                    value={chSize}
                    onChange={(e) => setChSize(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 font-semibold"
                  >
                    <option value={5}>5 Companies</option>
                    <option value={10}>10 Companies</option>
                    <option value={15}>15 Companies</option>
                    <option value={25}>25 Companies</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-slate-700 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={chEnrichApollo}
                    onChange={(e) => setChEnrichApollo(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>Auto-enrich Companies House firms with Apollo.io decision-makers, verified emails &amp; LinkedIn URLs</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      serverStatus?.apollo?.configured ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {serverStatus?.apollo?.configured ? '(Apollo Ready)' : '(Requires APOLLO_API_KEY)'}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white rounded-xl font-bold flex items-center gap-2 shadow-xs cursor-pointer whitespace-nowrap"
                >
                  {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{isSearching ? 'Searching Live API...' : 'Search Companies House'}</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSearchApollo} className="space-y-4 text-xs">
              {serverStatus && !serverStatus.apollo.configured && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-amber-950">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>APOLLO_API_KEY</strong> is not configured yet. Add your Apollo Master API Key in{' '}
                      <strong>Settings → Secrets</strong> to search verified B2B contacts.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSettings('apollo')}
                    className="px-3 py-1 bg-amber-700 hover:bg-amber-800 text-white rounded-lg font-bold cursor-pointer whitespace-nowrap"
                  >
                    Setup Guide
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Target Job Titles (comma-separated)</label>
                  <input
                    type="text"
                    value={apolloTitles}
                    onChange={(e) => setApolloTitles(e.target.value)}
                    placeholder="Facilities Director, Operations Director, Estates Manager"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Locations</label>
                  <input
                    type="text"
                    value={apolloLocation}
                    onChange={(e) => setApolloLocation(e.target.value)}
                    placeholder="United Kingdom"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Industry / Keywords</label>
                  <input
                    type="text"
                    value={apolloKeywords}
                    onChange={(e) => setApolloKeywords(e.target.value)}
                    placeholder="Facilities Management, Property"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Company Size:</span>
                    <select
                      value={apolloHeadcountBand}
                      onChange={(e) => setApolloHeadcountBand(e.target.value as any)}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800"
                    >
                      <option value="1-200">1–200 Employees (Target ICP)</option>
                      <option value="1-50">1–50 Employees</option>
                      <option value="51-200">51–200 Employees</option>
                      <option value="all">1–1,000 Employees</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Limit:</span>
                    <select
                      value={apolloPerPage}
                      onChange={(e) => setApolloPerPage(Number(e.target.value))}
                      className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-slate-800"
                    >
                      <option value={5}>5 Contacts</option>
                      <option value={10}>10 Contacts</option>
                      <option value={15}>15 Contacts</option>
                      <option value={25}>25 Contacts</option>
                    </select>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-slate-700 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={apolloRevealEmails}
                      onChange={(e) => setApolloRevealEmails(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Resolve verified work emails via Apollo Match</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-5 py-2.5 bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white rounded-xl font-bold flex items-center gap-2 shadow-xs cursor-pointer whitespace-nowrap"
                >
                  {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{isSearching ? 'Querying Apollo.io...' : 'Search Apollo.io'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Diagnostic Error / Summary Banners */}
          {searchError && (
            <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{searchError}</span>
            </div>
          )}

          {searchSummary && (
            <div className="mt-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-950 font-semibold flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
                <span>{searchSummary}</span>
              </div>
              {previewLeads.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="px-3 py-1 bg-white border border-blue-200 text-blue-800 rounded-lg text-[11px] font-bold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                  >
                    {selectedLeadIds.length === previewLeads.length ? 'Deselect All' : 'Select All'}
                  </button>
                  <button
                    type="button"
                    onClick={handleImportSelected}
                    disabled={selectedLeadIds.length === 0}
                    className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-[11px] font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Import Selected ({selectedLeadIds.length}) to Pipeline</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {importSuccessMsg && (
            <div className="mt-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{importSuccessMsg}</span>
              </div>
              {onNavigateCompanies && (
                <button
                  type="button"
                  onClick={onNavigateCompanies}
                  className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>View in Companies &amp; Leads</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Live Preview Results Table */}
        <div className="overflow-x-auto">
          {previewLeads.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-slate-500 space-y-2">
              <Search className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-700">No Live Search Results Yet</div>
              <p className="max-w-md mx-auto text-slate-500">
                Choose Companies House UK or Apollo.io filters above and click{' '}
                <strong>Search</strong> to preview real companies, verified work emails, and LinkedIn profiles before importing.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs divide-y divide-slate-100">
              <thead className="bg-slate-50 text-slate-500 font-bold text-[11px]">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="text-slate-600 hover:text-blue-700 cursor-pointer"
                      aria-label="Toggle select all"
                    >
                      {selectedLeadIds.length === previewLeads.length ? (
                        <CheckSquare className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3">Company &amp; Registration</th>
                  <th className="py-3 px-3">Decision-Maker</th>
                  <th className="py-3 px-3">Email &amp; Verification</th>
                  <th className="py-3 px-3">LinkedIn</th>
                  <th className="py-3 px-3">Location &amp; Size</th>
                  <th className="py-3 px-3 text-right">CRM Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewLeads.map((lead) => {
                  const isSelected = selectedLeadIds.includes(lead.id);
                  const existingMatch = findMatchingProspect(lead, existingProspects);
                  const extraContacts = Math.max(0, (lead.contacts?.length || 1) - 1);
                  const safeLinkedin = isSafeHttpsUrl(lead.linkedinUrl);

                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-blue-50/35' : ''}`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleLeadSelection(lead.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{lead.companyName}</div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5 tabular-nums">
                          {lead.companyNumber && (
                            <span className="font-mono text-slate-700">CH #{lead.companyNumber}</span>
                          )}
                          {lead._meta?.organizationDomain && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-blue-700">{lead._meta.organizationDomain}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-400 font-mono">{lead.sicCode.split(' - ')[0]}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <span>{lead.contactName}</span>
                          {extraContacts > 0 && (
                            <span className="text-[10px] font-bold text-indigo-700 tabular-nums">
                              (+{extraContacts} more)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">{lead.contactTitle}</div>
                        {lead._meta?.linkedinHeadline && (
                          <div className="text-[10px] text-sky-700 mt-0.5 line-clamp-1">{lead._meta.linkedinHeadline}</div>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        {lead.email ? (
                          <div className="space-y-0.5">
                            <div className="font-mono text-[11px] text-slate-900">{lead.email}</div>
                            <div
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                                lead._meta?.emailVerified ? 'text-emerald-700' : 'text-blue-700'
                              }`}
                            >
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              {lead._meta?.emailVerified ? 'Verified Work Email' : 'Apollo Matched'}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-amber-700">Director Only (No Email)</span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        {safeLinkedin ? (
                          <div className="flex flex-col items-start gap-1">
                            <a
                              href={lead.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline"
                            >
                              <Linkedin className="w-3.5 h-3.5" />
                              <span>Profile</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                            {serverStatus?.proxycurl?.configured && !lead._meta?.proxycurlEnriched && (
                              <button
                                type="button"
                                onClick={() => handleEnrichLinkedin(lead)}
                                disabled={enrichingLinkedinId === lead.id}
                                className="text-[10px] font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 cursor-pointer"
                              >
                                {enrichingLinkedinId === lead.id ? 'Enriching...' : 'Enrich via Proxycurl'}
                              </button>
                            )}
                            {lead._meta?.proxycurlEnriched && (
                              <span className="text-[10px] font-semibold text-emerald-700">Proxycurl Enriched</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-slate-800 font-medium">{lead.location}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {lead.headcount ? `~${lead.headcount} staff` : 'UK Entity'} · {lead.serviceVertical}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right">
                        {existingMatch ? (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700"
                            title={`Will merge under existing "${existingMatch.match.companyName}" (${existingMatch.matchReason})`}
                          >
                            <GitMerge className="w-3 h-3" />
                            Will Merge
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-700">New Company</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
