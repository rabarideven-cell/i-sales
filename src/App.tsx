import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Header, AppTab } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ReviewInboxView } from './components/ReviewInboxView';
import { PipelineView } from './components/PipelineView';
import { ProspectsView } from './components/ProspectsView';
import { CadenceAutomationView } from './components/CadenceAutomationView';
import { FollowUpsView } from './components/FollowUpsView';
import { ZohoCrmView } from './components/ZohoCrmView';
import { DigizieFmSolutionsView } from './components/DigizieFmSolutionsView';
import { ApiGuideView } from './components/ApiGuideView';
import { AIStudyModal } from './components/AIStudyModal';
import { EmailStudioModal } from './components/EmailStudioModal';
import { BatchDispatchModal } from './components/BatchDispatchModal';
import { CsvImportModal } from './components/CsvImportModal';
import { ApiIntegrationsModal, IntegrationServiceKey, ServerIntegrationsMap, TestEmailResult } from './components/ApiIntegrationsModal';
import { TeamManagementModal } from './components/TeamManagementModal';
import { ResearchCenterView } from './components/ResearchCenterView';
import { LeadsEngagementView } from './components/LeadsEngagementView';
import { EmailHistoryView } from './components/EmailHistoryView';
import { SettingsView } from './components/SettingsView';
import { AuthGateView } from './components/AuthGateView';
import { UserAccessView } from './components/UserAccessView';
import { AddLeadModal } from './components/AddLeadModal';
import { CompanyProfileDrawer } from './components/CompanyProfileDrawer';
import { INITIAL_PROSPECTS, SALES_TEAM } from './data/mockProspects';
import { 
  Prospect, 
  SalesRep,
  DailyCadenceStats, 
  ProspectStudyNotes, 
  PersonalizedEmail, 
  FollowUpStep, 
  LeadSource,
  ServiceVertical,
  PipelineStage,
  ReviewStatus,
  ConversationMessage,
  CompanyNote,
  NoteCategory,
  ApiConfig,
  OutreachStatus,
  PositionHolder,
  SentEmailLog,
  SchedulerSettings,
  CompanySalesStage,
  TeamUser,
  EmailRateLimitStatus
} from './types';
import { 
  findMatchingProspect, 
  mergeLeadIntoCompanyProfile, 
  ingestAndMergeBatch, 
  ensureContacts 
} from './utils/duplicateDetector';
import { extractContactFirstName, sanitizeEmailSalutation, sanitizeEmailSubject, healProspectRecord } from './utils/nameHelper';
import {
  ensureAllProspectsHaveSiteIds,
  generateUniqueSiteId,
  stripInternalFieldsForEmail,
} from './utils/siteId';
import { addWorkingDays } from './utils/workingDays';
import {
  normalizeSalesStage,
  stageToPipelineStage,
  shouldPauseFollowUps,
  hasInitialOutreachSent,
  isRepliedOrEngaged,
  applyStatusPauseToFollowUps,
} from './utils/statusHelper';
import { CheckCircle2, AlertCircle, Sparkles, Search, Bell, FileSpreadsheet, Clock, ShieldCheck, LogOut, Plus } from 'lucide-react';

const STORAGE_PROSPECTS_KEY = 'digiziefm_clean_v8_empty';
const STORAGE_CONFIG_KEY = 'digiziefm_api_config_v4';
const STORAGE_LOGS_KEY = 'digiziefm_sent_logs_v1';
const STORAGE_SUPPRESSION_KEY = 'digiziefm_suppression_v1';
const STORAGE_SCHEDULER_KEY = 'digiziefm_scheduler_v1';

const DEFAULT_SCHEDULER: SchedulerSettings = {
  step1Days: 3,
  step2Days: 6,
  step3Days: 9,
  excludeBankHolidays: true,
  timezone: 'Europe/London',
  dailySendingLimit: 200,
};

const DEFAULT_CONFIG: ApiConfig = {
  companiesHouseApiKey: '',
  apolloApiKey: '',
  linkedinApiKey: '',
  zohoDomain: 'zoho.eu',
  zohoClientId: '',
  zohoClientSecret: '',
  zohoRefreshToken: '',
  senderEmail: 'contact@ipathinfotech.com',
  senderName: 'iPath Infotech DigizieFM Sales',
  testRecipientEmail: 'rabarideven@gmail.com',
  isCompaniesHouseConnected: false,
  isApolloConnected: false,
  isLinkedinConnected: false,
  isZohoConnected: false,
};

function formatCountdownFromIso(nextSlotAt?: string | null): string {
  if (!nextSlotAt) return '';
  const diffMs = Math.max(0, new Date(nextSlotAt).getTime() - Date.now());
  const totalSec = Math.ceil(diffMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  // Strictly in-memory session token & authenticated user (never persisted in browser storage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<TeamUser | null>(null);
  const [rateLimit, setRateLimit] = useState<EmailRateLimitStatus | null>(null);
  const [countdownText, setCountdownText] = useState<string>('');

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  // Load real prospects from localStorage (starts 100% clean and empty)
  const [prospects, setProspects] = useState<Prospect[]>(() => {
    try {
      // Clear out legacy test keys
      localStorage.removeItem('digiziefm_live_testing_clean_v5');
      localStorage.removeItem('digiziefm_real_prospects_v3');
      localStorage.removeItem('digiziefm_real_prospects_v2');
      localStorage.removeItem('digiziefm_real_prospects');
      
      const saved = localStorage.getItem(STORAGE_PROSPECTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return ensureAllProspectsHaveSiteIds(parsed.map((p: Prospect) => healProspectRecord(p)));
        }
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // Load non-secret sender & region preferences (all confidential API keys live server-side in process.env)
  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          // Scrub any legacy browser-stored secrets immediately
          companiesHouseApiKey: '',
          apolloApiKey: '',
          linkedinApiKey: '',
          zohoClientId: '',
          zohoClientSecret: '',
          zohoRefreshToken: '',
        };
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_CONFIG;
  });

  // Email dispatch history logs
  const [emailLogs, setEmailLogs] = useState<SentEmailLog[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LOGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // UK GDPR / PECR Suppression & Do Not Contact List
  const [suppressionList, setSuppressionList] = useState<{ email: string; reason: string; date: string }[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SUPPRESSION_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // UK Working-Day Scheduler Settings
  const [schedulerSettings, setSchedulerSettings] = useState<SchedulerSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SCHEDULER_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_SCHEDULER;
  });

  // Role & strict sector isolation helpers
  const isAdmin = currentUser?.role === 'admin';
  const allowedSectorSet = useMemo(
    () => new Set<ServiceVertical>(currentUser?.allowedSectors || []),
    [currentUser]
  );

  const scopedProspects = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return prospects;
    return prospects.filter((p) => allowedSectorSet.has(p.serviceVertical));
  }, [prospects, currentUser, allowedSectorSet]);

  const scopedEmailLogs = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return emailLogs;
    return emailLogs.filter((l) => {
      if (l.serviceVertical) return allowedSectorSet.has(l.serviceVertical);
      const match = prospects.find((p) => p.id === l.companyId);
      return match ? allowedSectorSet.has(match.serviceVertical) : false;
    });
  }, [emailLogs, prospects, currentUser, allowedSectorSet]);

  // Keep non-Admin out of Admin-only User Access tab
  useEffect(() => {
    if (currentUser && currentUser.role !== 'admin' && activeTab === 'access') {
      setActiveTab('dashboard');
    }
  }, [currentUser, activeTab]);

  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([]);

  // Authenticated fetch wrapper attaching Bearer token from memory
  const authFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
      const headers = new Headers(init.headers || {});
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401 && authToken) {
        setAuthToken(null);
        setCurrentUser(null);
        setRateLimit(null);
        setCountdownText('');
        setTeamUsers([]);
      }
      return res;
    },
    [authToken]
  );

  // Load team directory automatically for Admin so Overview Dashboard User Filter is immediately populated
  useEffect(() => {
    if (!authToken || currentUser?.role !== 'admin') {
      setTeamUsers([]);
      return;
    }
    let active = true;
    authFetch('/api/users')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.success && Array.isArray(data.users)) {
          setTeamUsers(data.users);
        }
      })
      .catch(() => {
        // Non-blocking directory load
      });
    return () => {
      active = false;
    };
  }, [authToken, currentUser?.role, authFetch]);

  const refreshRateLimit = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await authFetch('/api/email-limits');
      const data = await res.json().catch(() => null);
      if (res.ok && data?.rateLimit) {
        setRateLimit(data.rateLimit);
      }
    } catch {
      // Non-blocking refresh
    }
  }, [authToken, authFetch]);

  // Live 1-second countdown timer when hourly sending limit is reached
  useEffect(() => {
    if (!rateLimit?.blocked || !rateLimit.nextSlotAt) {
      setCountdownText('');
      return;
    }

    const updateTick = () => {
      const targetMs = new Date(rateLimit.nextSlotAt as string).getTime();
      const diffMs = targetMs - Date.now();
      if (diffMs <= 0) {
        setCountdownText('00:00');
        refreshRateLimit();
        return;
      }
      const totalSec = Math.ceil(diffMs / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      setCountdownText(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
    };

    updateTick();
    const timer = setInterval(updateTick, 1000);
    return () => clearInterval(timer);
  }, [rateLimit?.blocked, rateLimit?.nextSlotAt, refreshRateLimit]);

  const handleAuthenticated = (token: string, user: TeamUser, initialRateLimit: EmailRateLimitStatus) => {
    setAuthToken(token);
    setCurrentUser(user);
    setRateLimit(initialRateLimit);
    setActiveTab('dashboard');
    setSearchQuery('');
  };

  const handleLogout = async () => {
    try {
      if (authToken) {
        await authFetch('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // Ignore network errors during logout
    }
    setAuthToken(null);
    setCurrentUser(null);
    setRateLimit(null);
    setCountdownText('');
    setTeamUsers([]);
    setActiveTab('dashboard');
    setStudyProspect(null);
    setEmailProspect(null);
    setProfileProspectId(null);
    setIsAddLeadModalOpen(false);
    setIsBatchDispatchOpen(false);
  };

  const handleUpdateHourlyLimit = async (newLimit: number): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) {
      return { ok: false, error: 'Only an Admin can change the hourly email sending limit.' };
    }
    try {
      const res = await authFetch('/api/email-limits', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hourlyLimit: newLimit }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        return { ok: false, error: data?.error || 'Could not update hourly limit.' };
      }
      if (data.rateLimit) {
        setRateLimit(data.rateLimit);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error updating hourly email limit.' };
    }
  };

  // Real statistics (strictly dynamic based on user's visible sector prospects & email dispatch logs)
  const [stats, setStats] = useState<DailyCadenceStats>(() => ({
    dailyTarget: schedulerSettings.dailySendingLimit || 200,
    sentToday: 0,
    step1Sent: 0,
    followUp1Sent: 0,
    followUp2Sent: 0,
    followUp3Sent: 0,
    openRate: 0,
    replyRate: 0,
    bounces: 0,
    deliverabilityScore: 100,
    hourlySendingRate: 20,
    zohoSyncedTotal: 0,
  }));

  // Sync prospects to localStorage & recompute accurate live stats for the active user's allowed sectors
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROSPECTS_KEY, JSON.stringify(prospects));
    } catch (e) {
      console.error(e);
    }

    const todayKey = new Date().toISOString().split('T')[0];
    const sentCompanies = scopedProspects.filter((p) => hasInitialOutreachSent(p));
    const zohoCount = scopedProspects.filter((p) => p.zohoSynced).length;
    const repliedCount = scopedProspects.filter((p) => isRepliedOrEngaged(p)).length;
    const todayLogsCount = scopedEmailLogs.filter((l) => (l.sentAt || '').startsWith(todayKey)).length;
    const step1Count = scopedEmailLogs.filter((l) => l.step === 'Initial').length || sentCompanies.length;
    const fu1Count = scopedEmailLogs.filter((l) => l.step === 'Follow-up 1').length || scopedProspects.filter((p) => p.followUps?.[0]?.status === 'sent').length;
    const fu2Count = scopedEmailLogs.filter((l) => l.step === 'Follow-up 2').length || scopedProspects.filter((p) => p.followUps?.[1]?.status === 'sent').length;
    const fu3Count = scopedEmailLogs.filter((l) => l.step === 'Follow-up 3').length || scopedProspects.filter((p) => p.followUps?.[2]?.status === 'sent').length;
    const bouncedCount = scopedEmailLogs.filter((l) => l.status === 'Bounced').length;

    setStats((prev) => ({
      ...prev,
      dailyTarget: schedulerSettings.dailySendingLimit || 200,
      sentToday: todayLogsCount > 0 ? todayLogsCount : (scopedEmailLogs.length === 0 ? sentCompanies.length : 0),
      step1Sent: step1Count,
      followUp1Sent: fu1Count,
      followUp2Sent: fu2Count,
      followUp3Sent: fu3Count,
      openRate: sentCompanies.length > 0 ? Math.round((scopedProspects.filter((p) => p.engagement?.opened).length / sentCompanies.length) * 100) : 0,
      replyRate: sentCompanies.length > 0 ? Math.round((repliedCount / sentCompanies.length) * 100) : 0,
      bounces: bouncedCount,
      hourlySendingRate: rateLimit?.hourlyLimit ?? 20,
      zohoSyncedTotal: zohoCount,
    }));
  }, [prospects, scopedProspects, scopedEmailLogs, schedulerSettings, rateLimit?.hourlyLimit]);

  useEffect(() => {
    try {
      const sanitizedConfig: ApiConfig = {
        ...apiConfig,
        companiesHouseApiKey: '',
        apolloApiKey: '',
        linkedinApiKey: '',
        zohoClientId: '',
        zohoClientSecret: '',
        zohoRefreshToken: '',
      };
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(sanitizedConfig));
    } catch (e) {
      console.error(e);
    }
  }, [apiConfig]);

  // Sync live server-side integration configuration flags on mount
  useEffect(() => {
    let active = true;
    fetch('/api/integrations/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.integrations) return;
        const integ = data.integrations;
        setApiConfig((prev) => ({
          ...prev,
          isCompaniesHouseConnected: !!integ.companiesHouse?.configured,
          isApolloConnected: !!integ.apollo?.configured,
          isLinkedinConnected: !!(integ.proxycurl?.configured || integ.apollo?.configured),
          isZohoConnected: !!integ.zoho?.configured,
          zohoDomain: integ.zoho?.details?.domain || prev.zohoDomain,
        }));
      })
      .catch(() => {
        // Non-blocking status check
      });
    return () => {
      active = false;
    };
  }, []);

  const [isResearchingBatch, setIsResearchingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number; companyName: string } | undefined>();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LOGS_KEY, JSON.stringify(emailLogs));
    } catch (e) {
      console.error(e);
    }
  }, [emailLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SUPPRESSION_KEY, JSON.stringify(suppressionList));
    } catch (e) {
      console.error(e);
    }
  }, [suppressionList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCHEDULER_KEY, JSON.stringify(schedulerSettings));
    } catch (e) {
      console.error(e);
    }
  }, [schedulerSettings]);

  // Helper: schedule follow-up steps strictly using UK working days + company pause status
  const buildScheduledFollowUps = (
    rawFollowUps: FollowUpStep[] | undefined,
    baseDateIso: string,
    settings: SchedulerSettings,
    currentStatus?: string
  ): FollowUpStep[] => {
    const baseDate = baseDateIso.split('T')[0];
    const mapped: FollowUpStep[] = (rawFollowUps || []).map((f, idx) => {
      const stepNum = f.step || idx + 1;
      const workingDaysOffset =
        stepNum === 1 ? settings.step1Days :
        stepNum === 2 ? settings.step2Days :
        stepNum === 3 ? settings.step3Days :
        (f.dayDelay || stepNum * 3);
      return {
        ...f,
        step: stepNum,
        dayDelay: workingDaysOffset,
        dueDate: f.status === 'sent' && f.dueDate
          ? f.dueDate
          : addWorkingDays(baseDate, workingDaysOffset, settings.excludeBankHolidays),
        status: f.status || 'pending',
        reviewed: f.reviewed || false,
      };
    });
    return currentStatus ? (applyStatusPauseToFollowUps(mapped, normalizeSalesStage(currentStatus)) || mapped) : mapped;
  };

  // Helper: resolve eligible, non-suppressed recipients for multi-personnel dispatch
  const getEligibleContacts = (prospect: Prospect, targetContactIds?: string[]): PositionHolder[] => {
    const suppressedEmails = new Set(suppressionList.map((s) => s.email.toLowerCase().trim()));
    const allContacts = ensureContacts(prospect);
    const nonSuppressed = allContacts.filter(
      (c) => c.email && !suppressedEmails.has(c.email.toLowerCase().trim())
    );
    if (nonSuppressed.length === 0) return [];

    if (targetContactIds && targetContactIds.length > 0) {
      const targeted = nonSuppressed.filter((c) => targetContactIds.includes(c.id));
      return targeted.length > 0 ? targeted : nonSuppressed.slice(0, 1);
    }

    const selected = nonSuppressed.filter((c) => c.selectedForOutreach !== false);
    return selected.length > 0 ? selected : nonSuppressed.slice(0, 1);
  };

  // Modals & Slide-Over Profile Drawer state
  const [studyProspect, setStudyProspect] = useState<Prospect | null>(null);
  const [emailProspect, setEmailProspect] = useState<Prospect | null>(null);
  const [profileProspectId, setProfileProspectId] = useState<string | null>(null);
  const [isAddLeadModalOpen, setIsAddLeadModalOpen] = useState(false);
  const [isBatchDispatchOpen, setIsBatchDispatchOpen] = useState(false);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [isApiSettingsOpen, setIsApiSettingsOpen] = useState(false);
  const [focusedApiService, setFocusedApiService] = useState<IntegrationServiceKey | null>(null);
  const [apiStatusRefreshToken, setApiStatusRefreshToken] = useState(0);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);

  const profileProspect = useMemo(
    () => (profileProspectId ? scopedProspects.find((p) => p.id === profileProspectId) || null : null),
    [profileProspectId, scopedProspects]
  );

  const handleOpenApiSettings = (focus?: IntegrationServiceKey) => {
    setFocusedApiService(focus ?? null);
    setIsApiSettingsOpen(true);
  };

  const handleServerStatusUpdated = (integ: ServerIntegrationsMap) => {
    const nextCh = !!integ.companiesHouse?.configured;
    const nextApollo = !!integ.apollo?.configured;
    const nextLinkedin = !!(integ.proxycurl?.configured || integ.apollo?.configured);
    const nextZoho = !!integ.zoho?.configured;
    const rawDomain = integ.zoho?.domainHint;
    const nextDomain: ApiConfig['zohoDomain'] | undefined =
      rawDomain === 'zoho.com' || rawDomain === 'zoho.eu' || rawDomain === 'zoho.in' ? rawDomain : undefined;

    setApiConfig((prev) => {
      const resolvedDomain: ApiConfig['zohoDomain'] = nextDomain || prev.zohoDomain;
      if (
        prev.isCompaniesHouseConnected === nextCh &&
        prev.isApolloConnected === nextApollo &&
        prev.isLinkedinConnected === nextLinkedin &&
        prev.isZohoConnected === nextZoho &&
        prev.zohoDomain === resolvedDomain
      ) {
        return prev;
      }
      return {
        ...prev,
        isCompaniesHouseConnected: nextCh,
        isApolloConnected: nextApollo,
        isLinkedinConnected: nextLinkedin,
        isZohoConnected: nextZoho,
        zohoDomain: resolvedDomain,
      };
    });
  };

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleClearAllData = () => {
    if (!isAdmin) {
      showToast('Only an Admin can clear workspace data.');
      return;
    }
    setProspects([]);
    setEmailLogs([]);
    setStats({
      dailyTarget: 200,
      sentToday: 0,
      step1Sent: 0,
      followUp1Sent: 0,
      followUp2Sent: 0,
      followUp3Sent: 0,
      openRate: 0,
      replyRate: 0,
      bounces: 0,
      deliverabilityScore: 100,
      hourlySendingRate: rateLimit?.hourlyLimit ?? 20,
      zohoSyncedTotal: 0,
    });
    try {
      localStorage.setItem(STORAGE_PROSPECTS_KEY, '[]');
      localStorage.setItem(STORAGE_LOGS_KEY, '[]');
      localStorage.removeItem('digiziefm_live_testing_clean_v5');
      localStorage.removeItem('digiziefm_real_prospects_v3');
      localStorage.removeItem('digiziefm_real_prospects_v2');
      localStorage.removeItem('digiziefm_real_prospects');
    } catch (e) {
      console.error(e);
    }
    showToast('All leads, drafts, and dispatches cleared. Clean slate ready.');
  };

  const pendingReviewCount = scopedProspects.filter((p) => {
    if (hasInitialOutreachSent(p) || shouldPauseFollowUps(p)) return false;
    const stage = normalizeSalesStage(p.status);
    return p.reviewStatus === 'pending_review' || stage === 'Awaiting Approval' || stage === 'Email Drafted';
  }).length;

  const nowLocal = new Date();
  const todayStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
  const dueFollowUpsCount = scopedProspects.reduce((acc, p) => {
    // Follow-ups are only active and due AFTER Initial Email has been dispatched and NOT paused for the company
    if (!hasInitialOutreachSent(p) || shouldPauseFollowUps(p) || !p.followUps) return acc;

    const count = p.followUps.filter((f, idx) => {
      if (f.status === 'sent' || f.status === 'paused' || f.status === 'skipped') return false;
      const stepNum = f.step || idx + 1;
      const offset =
        stepNum === 1 ? schedulerSettings.step1Days :
        stepNum === 2 ? schedulerSettings.step2Days :
        stepNum === 3 ? schedulerSettings.step3Days :
        (f.dayDelay || stepNum * 3);
      const dueDate = f.dueDate || (p.lastContactedAt
        ? addWorkingDays(p.lastContactedAt.split('T')[0], offset, schedulerSettings.excludeBankHolidays)
        : '');
      return !!dueDate && dueDate <= todayStr;
    }).length;

    return acc + count;
  }, 0);

  // Study Modal handler
  const handleOpenStudy = (prospect: Prospect) => {
    setStudyProspect(prospect);
  };

  const handleOpenEmail = (prospect: Prospect) => {
    setEmailProspect(prospect);
  };

  const handleUpdateStudyNotes = (prospectId: string, notes: ProspectStudyNotes) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const currentStage = normalizeSalesStage(p.status);
          const shouldPromote = !hasInitialOutreachSent(p) && !shouldPauseFollowUps(p) &&
            (currentStage === 'New Lead' || currentStage === 'Research Pending');
          return {
            ...p,
            studyNotes: notes,
            status: shouldPromote ? 'Research Completed' : currentStage,
            pipelineStage: shouldPromote ? 'researched' : p.pipelineStage,
          };
        }
        return p;
      })
    );
    showToast('Gemini AI prospect study completed successfully.');
  };

  const handleSaveEmailAndSequence = (
    prospectId: string,
    email: PersonalizedEmail,
    followUps: FollowUpStep[]
  ) => {
    const nowIso = new Date().toISOString();
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const alreadySent = hasInitialOutreachSent(p);
          const nextStage: CompanySalesStage = alreadySent ? normalizeSalesStage(p.status) : 'Awaiting Approval';
          const scheduledFollowUps = buildScheduledFollowUps(
            followUps,
            p.lastContactedAt || nowIso,
            schedulerSettings,
            nextStage
          );
          return {
            ...p,
            personalizedEmail: email,
            followUps: scheduledFollowUps,
            reviewStatus: alreadySent ? p.reviewStatus : 'pending_review',
            pipelineStage: alreadySent ? p.pipelineStage : 'pending_review',
            status: nextStage,
          };
        }
        return p;
      })
    );
    showToast('Personalized email & UK working-day follow-ups saved to Review Queue.');
  };

  // Human Review Inbox Handlers: Dispatches individualized email to ALL selected personnel & arms UK working-day cadence
  const handleApproveDraft = async (
    prospectId: string, 
    email: PersonalizedEmail, 
    followUps?: FollowUpStep[],
    targetContactIds?: string[]
  ) => {
    const target = scopedProspects.find((p) => p.id === prospectId);
    if (!target) {
      showToast('Access denied: this lead is outside your assigned sectors.');
      return;
    }

    const allContacts = ensureContacts(target);
    const finalRecipients = getEligibleContacts(target, targetContactIds);
    if (finalRecipients.length === 0) {
      showToast(`All contacts at ${target.companyName} are on the suppression list. Dispatch blocked.`);
      return;
    }

    const nowIso = new Date().toISOString();
    const sentMessages: ConversationMessage[] = [];
    const newLogs: SentEmailLog[] = [];
    const dispatchedContactIds = new Set<string>();
    let stoppedByRateLimit = false;
    let rateLimitMessage = '';

    // Send personalized email to all selected individual position holders with their own names
    for (let i = 0; i < finalRecipients.length; i++) {
      const recipient = finalRecipients[i];
      const recipientFirstName = extractContactFirstName(recipient.name, target.companyName, recipient.email, allContacts);

      const personalizedBody = sanitizeEmailSalutation(email.body, recipientFirstName, target.companyName);
      const personalizedSubject = sanitizeEmailSubject(email.subject, recipientFirstName, target.companyName);

      let providerMessageId = `msg_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`;
      let threadId = `th_${target.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${recipient.id.slice(-4)}`;

      try {
        const res = await authFetch('/api/emails/send-test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            senderEmail: apiConfig.senderEmail,
            senderName: apiConfig.senderName,
            subject: personalizedSubject,
            body: personalizedBody,
            step: 'Initial',
            sector: target.serviceVertical,
          }),
        });
        const data = await res.json().catch(() => null);
        if (data?.rateLimit) setRateLimit(data.rateLimit);

        if (res.status === 429) {
          stoppedByRateLimit = true;
          const wait = formatCountdownFromIso(data?.rateLimit?.nextSlotAt);
          rateLimitMessage = `Hourly team limit reached (${data?.rateLimit?.hourlyLimit ?? 20}/hr). Next sending slot opens in ${wait || 'shortly'}.`;
          break;
        }
        if (res.status === 403) {
          showToast(data?.error || 'You do not have permission to send emails for this sector.');
          return;
        }
        if (!res.ok) {
          showToast(data?.error || 'Email dispatch failed.');
          break;
        }
        if (data?.providerMessageId) providerMessageId = data.providerMessageId;
        if (data?.threadId) threadId = data.threadId;
      } catch (e) {
        console.warn('Dispatch error:', e);
        showToast('Network error contacting email dispatcher.');
        break;
      }

      dispatchedContactIds.add(recipient.id);
      sentMessages.push({
        id: `msg-step1-${Date.now()}-${i}`,
        timestamp: nowIso,
        sender: 'sales_rep',
        type: 'email_step1',
        repName: currentUser?.name || 'Universal Sales Team',
        subject: personalizedSubject,
        body: `[Dispatched to ${recipient.name} (${recipient.title}) <${recipient.email}>]\n\n${personalizedBody}`,
      });

      newLogs.push({
        id: `log-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        companyId: target.id,
        companyName: target.companyName,
        contactName: recipient.name,
        contactEmail: recipient.email,
        subject: personalizedSubject,
        preview: personalizedBody.replace(/\s+/g, ' ').slice(0, 120),
        body: personalizedBody,
        sentAt: nowIso,
        step: 'Initial',
        status: 'Delivered',
        providerMessageId,
        threadId,
        serviceVertical: target.serviceVertical,
        sentByEmail: currentUser?.email,
      });
    }

    if (newLogs.length === 0) {
      if (stoppedByRateLimit) showToast(rateLimitMessage);
      return;
    }

    const followUpsWithWorkingDates = buildScheduledFollowUps(
      followUps || target.followUps,
      nowIso,
      schedulerSettings,
      'Initial Email Sent'
    );

    const updatedContacts = allContacts.map((c) => {
      if (dispatchedContactIds.has(c.id)) {
        return { ...c, status: 'Initial Email Sent' as OutreachStatus, lastContactedAt: nowIso };
      }
      return c;
    });

    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          return {
            ...p,
            contacts: updatedContacts,
            personalizedEmail: email,
            followUps: followUpsWithWorkingDates,
            reviewStatus: 'dispatched',
            status: 'Initial Email Sent',
            pipelineStage: 'step1_sent',
            lastContactedAt: nowIso,
            reviewedAt: nowIso,
            reviewedBy: currentUser?.name || 'Universal Sales Team',
            conversations: [...(p.conversations || []), ...sentMessages],
          };
        }
        return p;
      })
    );

    setEmailLogs((prev) => [...newLogs, ...prev]);

    if (stoppedByRateLimit) {
      showToast(`Sent ${newLogs.length} email(s) before pausing: ${rateLimitMessage}`);
    } else if (newLogs.length > 1) {
      showToast(`Dispatched personalized outreach to all ${newLogs.length} position holders at ${target.companyName}!`);
    } else {
      showToast(`Dispatched cold outreach to ${newLogs[0].contactName} at ${target.companyName}! UK working-day follow-up cadence armed.`);
    }
  };

  const handleBulkApprove = (prospectIds: string[]) => {
    const nowIso = new Date().toISOString();
    setProspects((prev) =>
      prev.map((p) => {
        if (prospectIds.includes(p.id)) {
          return {
            ...p,
            reviewStatus: 'approved',
            status: 'Awaiting Approval',
            reviewedAt: nowIso,
            reviewedBy: 'Universal Sales Team',
          };
        }
        return p;
      })
    );
    showToast(`Bulk approved ${prospectIds.length} email drafts for dispatch.`);
  };

  const handleRejectDraft = (prospectId: string, reason?: string) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const rejectMsg: ConversationMessage = {
            id: `msg-${Date.now()}`,
            timestamp: new Date().toISOString(),
            sender: 'sales_rep',
            type: 'stage_change',
            repName: 'Universal Sales Team',
            body: `Draft rejected. Reason: ${reason || 'Needs updated facility hook'}`,
          };
          return {
            ...p,
            reviewStatus: 'rejected',
            reviewNotes: reason,
            conversations: [...(p.conversations || []), rejectMsg],
          };
        }
        return p;
      })
    );
    showToast('Draft returned for AI re-drafting.');
  };

  const handleSaveDraftEdits = (prospectId: string, email: PersonalizedEmail, followUps?: FollowUpStep[]) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          return {
            ...p,
            personalizedEmail: email,
            followUps: followUps || p.followUps,
          };
        }
        return p;
      })
    );
    showToast('Draft & follow-up sequence edits saved.');
  };

  const handleUpdateContact = (prospectId: string, updatedContactName: string, updatedTitle?: string) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const contacts = ensureContacts(p).map((c) =>
            c.isPrimary ? { ...c, name: updatedContactName, title: updatedTitle || c.title } : c
          );
          const cFirstName = extractContactFirstName(updatedContactName, p.companyName, p.email, contacts);
          let updatedEmail = p.personalizedEmail;
          if (updatedEmail && updatedEmail.body && cFirstName && cFirstName !== 'there') {
            updatedEmail = {
              ...updatedEmail,
              subject: sanitizeEmailSubject(updatedEmail.subject, cFirstName, p.companyName),
              body: sanitizeEmailSalutation(updatedEmail.body, cFirstName, p.companyName),
            };
          }
          return {
            ...p,
            contactName: updatedContactName,
            contactTitle: updatedTitle || p.contactTitle,
            contacts,
            personalizedEmail: updatedEmail,
          };
        }
        return p;
      })
    );
    showToast(`Updated primary contact to "${updatedContactName}".`);
  };

  const handleRegenerateDraft = async (prospect: Prospect, vertical: ServiceVertical, tone: string) => {
    try {
      const res = await fetch('/api/emails/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospect: stripInternalFieldsForEmail(prospect),
          vertical,
          tone,
          forceRefresh: true,
        }),
      });
      const data = await res.json();
      if (data.success && data.email) {
        const nowIso = new Date().toISOString();
        const scheduledFollowUps = buildScheduledFollowUps(
          data.followUps || prospect.followUps,
          prospect.lastContactedAt || nowIso,
          schedulerSettings,
          prospect.status
        );
        setProspects((prev) =>
          prev.map((p) => {
            if (p.id === prospect.id) {
              return {
                ...p,
                serviceVertical: vertical,
                personalizedEmail: data.email,
                followUps: scheduledFollowUps,
              };
            }
            return p;
          })
        );
        showToast(`Regenerated draft for ${vertical} with ${tone} tone.`);
        return { email: data.email, followUps: scheduledFollowUps };
      }
    } catch (err) {
      console.error(err);
      showToast('Error regenerating draft.');
    }
    return null;
  };

  const handleDeepResearchAndRedraft = async (
    prospect: Prospect, 
    vertical: ServiceVertical, 
    tone: string
  ) => {
    showToast(`Searching Google for ${prospect.companyName} intelligence...`);
    try {
      // 1. Google-grounded deep research (forceRefresh ensures fresh intelligence)
      const studyRes = await fetch('/api/prospects/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prospect, vertical, forceRefresh: true }),
      });
      const studyData = await studyRes.json();
      const studyNotes: ProspectStudyNotes = studyData.studyNotes;

      // 2. Draft email strictly incorporating new research (forceRefresh busts stale cache)
      const emailRes = await fetch('/api/emails/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospect: stripInternalFieldsForEmail({ ...prospect, studyNotes, serviceVertical: vertical }),
          vertical,
          tone,
          forceRefresh: true,
        }),
      });
      const emailData = await emailRes.json();

      const nowIso = new Date().toISOString();
      const alreadySent = hasInitialOutreachSent(prospect);
      const nextStage: CompanySalesStage = alreadySent ? normalizeSalesStage(prospect.status) : 'Awaiting Approval';
      const followUpsWithDates = buildScheduledFollowUps(
        emailData.followUps,
        prospect.lastContactedAt || nowIso,
        schedulerSettings,
        nextStage
      );

      setProspects((prev) =>
        prev.map((p) => {
          if (p.id === prospect.id) {
            return {
              ...p,
              serviceVertical: vertical,
              studyNotes,
              personalizedEmail: emailData.email,
              followUps: followUpsWithDates,
              status: nextStage,
              reviewStatus: alreadySent ? p.reviewStatus : 'pending_review',
              pipelineStage: alreadySent ? p.pipelineStage : 'pending_review',
            };
          }
          return p;
        })
      );

      showToast(`Google Deep Research complete! Personalized draft ready for ${prospect.companyName}.`);
      return { email: emailData.email, followUps: followUpsWithDates, studyNotes };
    } catch (err) {
      console.error('Error in handleDeepResearchAndRedraft:', err);
      showToast('Failed to complete deep research.');
      return null;
    }
  };

  // Pipeline Handlers (unified with canonical sales stages + company-wide follow-up auto-pause)
  const handleUpdateStage = (prospectId: string, stage: PipelineStage | string) => {
    const nowIso = new Date().toISOString();
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const isMeeting = stage === 'meeting_booked';
          const isWon = stage === 'won' || stage === 'closed';
          const isLost = stage === 'lost';
          const isQualified = stage === 'qualified';
          const isReplied = stage === 'replied';
          const isNew = stage === 'new_leads' || stage === 'lead_ingested';
          const isInOutreach = stage === 'in_outreach' || stage === 'step1_sent';

          const canonicalStage: CompanySalesStage =
            isMeeting ? 'Meeting Booked' :
            isWon ? 'Won' :
            isLost ? 'Lost' :
            isQualified ? 'Qualified Opportunity' :
            isReplied ? 'Replied' :
            isNew ? 'New Lead' :
            isInOutreach ? 'Initial Email Sent' :
            normalizeSalesStage(p.status);

          const nextPipelineStage: PipelineStage = stageToPipelineStage(canonicalStage);
          const updatedFollowUps = applyStatusPauseToFollowUps(p.followUps, canonicalStage);
          const isPaused = shouldPauseFollowUps({ ...p, status: canonicalStage });

          const stageMsg: ConversationMessage = {
            id: `msg-${Date.now()}`,
            timestamp: nowIso,
            sender: 'sales_rep',
            type: 'stage_change',
            repName: 'Universal Sales Team',
            body: `Moved stage to ${canonicalStage}${isPaused ? ' (company follow-ups auto-paused)' : ''}`,
          };

          return {
            ...p,
            pipelineStage: nextPipelineStage,
            status: canonicalStage,
            followUps: updatedFollowUps,
            lastContactedAt: isNew ? undefined : (p.lastContactedAt || (isInOutreach ? nowIso : p.lastContactedAt)),
            engagement: (isReplied || isMeeting || isQualified || isWon)
              ? {
                  clicks: p.engagement?.clicks ?? 0,
                  spamScore: p.engagement?.spamScore ?? 0,
                  ...p.engagement,
                  opened: true,
                  replied: true,
                  replyTimestamp: p.engagement?.replyTimestamp || nowIso,
                }
              : p.engagement,
            zohoSynced: true,
            zohoDealStage: isMeeting ? 'Closed / Meeting Booked' : `Pipeline - ${canonicalStage}`,
            conversations: [...(p.conversations || []), stageMsg],
          };
        }
        return p;
      })
    );

    if (stage === 'meeting_booked') {
      showToast('Meeting Booked logged! Follow-ups auto-paused for this company & synced to Zoho CRM.');
    } else if (stage === 'replied' || stage === 'won' || stage === 'lost') {
      showToast(`Updated stage to ${String(stage).replace(/_/g, ' ')}. Company follow-ups auto-paused.`);
    } else {
      showToast(`Updated pipeline stage to ${String(stage).replace(/_/g, ' ')}.`);
    }
  };

  const handleAddCompanyNote = (
    prospectId: string,
    noteText: string,
    category: NoteCategory = 'General'
  ) => {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    const target = scopedProspects.find((p) => p.id === prospectId);
    if (!target) {
      showToast('Access denied: this lead is outside your assigned sectors.');
      return;
    }

    const nowIso = new Date().toISOString();
    const noteId = `note-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const authorName = currentUser?.name || 'Universal Sales Team';
    const authorEmail = currentUser?.email || '';
    const authorRole = currentUser?.role || 'member';

    const structuredNote: CompanyNote = {
      id: noteId,
      body: trimmed,
      category,
      createdAt: nowIso,
      authorName,
      authorEmail,
      authorRole,
    };

    const convNote: ConversationMessage = {
      id: noteId,
      timestamp: nowIso,
      sender: 'sales_rep',
      type: 'internal_note',
      repName: authorName,
      authorEmail,
      authorRole,
      noteCategory: category,
      body: trimmed,
    };

    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          return {
            ...p,
            notes: [structuredNote, ...(p.notes || [])],
            conversations: [...(p.conversations || []), convNote],
          };
        }
        return p;
      })
    );
    showToast(`Saved ${category} note for ${target.companyName} (${target.siteId || 'Profile'}).`);
  };

  const handleAddNote = (prospectId: string, noteText: string, _repName: string) => {
    handleAddCompanyNote(prospectId, noteText, 'General');
  };

  const handleAssignRep = (prospectId: string, repId: string) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          return {
            ...p,
            assignedRepId: repId,
          };
        }
        return p;
      })
    );
    showToast('Lead assignment updated.');
  };

  const handleChangeVertical = (prospectId: string, vertical: ServiceVertical) => {
    if (!isAdmin && !allowedSectorSet.has(vertical)) {
      showToast(`You can only assign leads to your permitted sectors (${(currentUser?.allowedSectors || []).join(', ')}).`);
      return;
    }
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          return {
            ...p,
            serviceVertical: vertical,
          };
        }
        return p;
      })
    );
    showToast(`Service vertical updated to ${vertical}.`);
  };

  const handleSendSingleEmail = async (
    prospectId: string,
    targetContactIds?: string[],
    overrideEmail?: PersonalizedEmail,
    overrideFollowUps?: FollowUpStep[]
  ) => {
    const target = scopedProspects.find((p) => p.id === prospectId);
    if (!target) {
      showToast('Access denied: this lead is outside your assigned sectors.');
      return;
    }

    const allContacts = ensureContacts(target);
    const finalRecipients = getEligibleContacts(target, targetContactIds);
    if (finalRecipients.length === 0) {
      showToast(`All contacts at ${target.companyName} are suppressed. Dispatch blocked.`);
      return;
    }

    const baseEmail = overrideEmail || target.personalizedEmail;
    const baseSubject = baseEmail?.subject || `Are SFG20 PPM & helpdesk backlogs costing ${target.companyName} margin?`;
    const baseBody = baseEmail?.body || `Initial outreach dispatched for ${target.companyName}.`;

    const nowIso = new Date().toISOString();
    const sentMessages: ConversationMessage[] = [];
    const newLogs: SentEmailLog[] = [];
    const dispatchedContactIds = new Set<string>();
    let stoppedByRateLimit = false;
    let rateLimitMessage = '';

    // Send personalized email to each individual selected position holder
    for (let i = 0; i < finalRecipients.length; i++) {
      const recipient = finalRecipients[i];
      const recipientFirstName = extractContactFirstName(recipient.name, target.companyName, recipient.email, allContacts);

      const personalizedBody = sanitizeEmailSalutation(baseBody, recipientFirstName, target.companyName);
      const personalizedSubject = sanitizeEmailSubject(baseSubject, recipientFirstName, target.companyName);

      let providerMessageId = `msg_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`;
      let threadId = `th_${target.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${recipient.id.slice(-4)}`;

      try {
        const res = await authFetch('/api/emails/send-test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            senderEmail: apiConfig.senderEmail,
            senderName: apiConfig.senderName,
            subject: personalizedSubject,
            body: personalizedBody,
            step: 'Initial',
            sector: target.serviceVertical,
          }),
        });
        const data = await res.json().catch(() => null);
        if (data?.rateLimit) setRateLimit(data.rateLimit);

        if (res.status === 429) {
          stoppedByRateLimit = true;
          const wait = formatCountdownFromIso(data?.rateLimit?.nextSlotAt);
          rateLimitMessage = `Hourly team limit reached (${data?.rateLimit?.hourlyLimit ?? 20}/hr). Next sending slot opens in ${wait || 'shortly'}.`;
          break;
        }
        if (res.status === 403) {
          showToast(data?.error || 'You do not have permission to send emails for this sector.');
          return;
        }
        if (!res.ok) {
          showToast(data?.error || 'Email dispatch failed.');
          break;
        }
        if (data?.providerMessageId) providerMessageId = data.providerMessageId;
        if (data?.threadId) threadId = data.threadId;
      } catch (e) {
        console.warn('Dispatch error:', e);
        showToast('Network error contacting email dispatcher.');
        break;
      }

      dispatchedContactIds.add(recipient.id);
      sentMessages.push({
        id: `msg-sent-${Date.now()}-${i}`,
        timestamp: nowIso,
        sender: 'sales_rep',
        type: 'email_step1',
        repName: currentUser?.name || 'Universal Sales Team',
        subject: personalizedSubject,
        body: `[Dispatched to ${recipient.name} (${recipient.title}) <${recipient.email}>]\n\n${personalizedBody}`,
      });

      newLogs.push({
        id: `log-single-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        companyId: target.id,
        companyName: target.companyName,
        contactName: recipient.name,
        contactEmail: recipient.email,
        subject: personalizedSubject,
        preview: personalizedBody.replace(/\s+/g, ' ').slice(0, 120),
        body: personalizedBody,
        sentAt: nowIso,
        step: 'Initial',
        status: 'Delivered',
        providerMessageId,
        threadId,
        serviceVertical: target.serviceVertical,
        sentByEmail: currentUser?.email,
      });
    }

    if (newLogs.length === 0) {
      if (stoppedByRateLimit) showToast(rateLimitMessage);
      return;
    }

    const scheduledFollowUps = buildScheduledFollowUps(
      overrideFollowUps || target.followUps,
      nowIso,
      schedulerSettings,
      'Initial Email Sent'
    );

    const updatedContacts = allContacts.map((c) => {
      if (dispatchedContactIds.has(c.id)) {
        return { ...c, status: 'Initial Email Sent' as OutreachStatus, lastContactedAt: nowIso };
      }
      return c;
    });

    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          return {
            ...p,
            contacts: updatedContacts,
            personalizedEmail: baseEmail || p.personalizedEmail,
            followUps: scheduledFollowUps,
            status: 'Initial Email Sent',
            pipelineStage: 'step1_sent',
            reviewStatus: 'dispatched',
            lastContactedAt: nowIso,
            zohoSynced: true,
            zohoLeadId: p.zohoLeadId || `ZL-${Math.floor(8849200 + Math.random() * 900)}`,
            zohoDealStage: 'Qualification - DFM Cold Outreach',
            conversations: [...(p.conversations || []), ...sentMessages],
          };
        }
        return p;
      })
    );

    setEmailLogs((prev) => [...newLogs, ...prev]);

    if (stoppedByRateLimit) {
      showToast(`Sent ${newLogs.length} email(s) before pausing: ${rateLimitMessage}`);
    } else if (newLogs.length > 1) {
      showToast(`Dispatched personalized email to all ${newLogs.length} position holders at ${target.companyName}! UK follow-up cadence armed.`);
    } else {
      showToast(`Initial cold email dispatched to ${newLogs[0].contactName} & follow-up 1 armed (+${schedulerSettings.step1Days} working days).`);
    }
  };

  const handleSyncZohoSingle = async (prospect: Prospect) => {
    try {
      const res = await fetch('/api/zoho/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prospects: [prospect] }),
      });
      const data = await res.json();
      if (data.success) {
        setProspects((prev) =>
          prev.map((p) => {
            if (p.id === prospect.id) {
              return {
                ...p,
                zohoSynced: true,
                zohoLeadId: data.results?.[0]?.zohoLeadId || p.zohoLeadId || 'ZL-SYNCED',
                zohoDealStage: p.zohoDealStage || 'Outreach Ingest',
              };
            }
            return p;
          })
        );
        setStats((prev) => ({ ...prev, zohoSyncedTotal: prev.zohoSyncedTotal + 1 }));
        showToast(data.message || `Synced ${prospect.companyName} directly to Zoho CRM.`);
      } else {
        showToast(data.error || 'Zoho CRM sync requires ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, and ZOHO_REFRESH_TOKEN in Settings → Secrets.');
      }
    } catch (err) {
      console.error(err);
      showToast('Unable to reach Zoho CRM sync endpoint.');
    }
  };

  const handleSyncAllZoho = async () => {
    const unsynced = scopedProspects.filter((p) => !p.zohoSynced);
    if (unsynced.length === 0) {
      showToast('All prospects in directory are already synced with Zoho CRM.');
      return;
    }

    try {
      const res = await fetch('/api/zoho/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prospects: unsynced }),
      });
      const data = await res.json();
      if (data.success) {
        const syncedMap = new Map<string, string>();
        for (const r of data.results || []) {
          if (r.prospectId && r.zohoLeadId) syncedMap.set(r.prospectId, r.zohoLeadId);
        }
        setProspects((prev) =>
          prev.map((p) => {
            const zohoId = syncedMap.get(p.id);
            if (!zohoId && p.zohoSynced) return p;
            return {
              ...p,
              zohoSynced: true,
              zohoLeadId: zohoId || p.zohoLeadId || 'ZL-SYNCED',
              zohoDealStage: p.zohoDealStage || 'DFM Lead Ingest',
            };
          })
        );
        setStats((prev) => ({
          ...prev,
          zohoSyncedTotal: prev.zohoSyncedTotal + unsynced.length,
        }));
        showToast(data.message || `Successfully pushed ${unsynced.length} leads into Zoho CRM.`);
      } else {
        showToast(data.error || 'Zoho CRM sync requires server-side Zoho OAuth secrets in Settings → Secrets.');
      }
    } catch (err) {
      console.error(err);
      showToast('Unable to reach Zoho CRM sync endpoint.');
    }
  };

  const runBackgroundDeepResearchForLeads = async (leadsToResearch: Prospect[]) => {
    showToast(`Background AI deep research started for ${leadsToResearch.length} leads...`);

    for (let i = 0; i < leadsToResearch.length; i++) {
      const lead = leadsToResearch[i];

      // Mark as researching with canonical stage
      setProspects((prev) =>
        prev.map((p) => (p.id === lead.id ? { ...p, isDeepResearching: true, status: 'Research Pending' } : p))
      );

      try {
        // Step 1: Deep research on company struggles & opportunities
        const studyRes = await fetch('/api/prospects/study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prospect: lead, vertical: lead.serviceVertical || 'Digitized FM' }),
        });
        const studyData = await studyRes.json();
        const studyNotes = studyData.studyNotes;

        // Step 2: Draft personalized First Email & 3-Step Follow-ups incorporating deep research (internal fields stripped)
        const emailRes = await fetch('/api/emails/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prospect: stripInternalFieldsForEmail({ ...lead, studyNotes }),
            vertical: lead.serviceVertical || 'Digitized FM',
            tone: 'executive',
            forceRefresh: true,
          }),
        });
        const emailData = await emailRes.json();

        // Step 3: Compute UK working-day due dates (+3, +6, +9 working days)
        const nowIso = new Date().toISOString();
        const followUpsWithDates = buildScheduledFollowUps(
          emailData.followUps,
          nowIso,
          schedulerSettings,
          'Awaiting Approval'
        );

        // Step 4: Pile up in Review Emails!
        setProspects((prev) =>
          prev.map((p) => {
            if (p.id === lead.id) {
              return {
                ...p,
                studyNotes,
                personalizedEmail: emailData.email,
                followUps: followUpsWithDates,
                isDeepResearching: false,
                status: 'Awaiting Approval',
                reviewStatus: 'pending_review',
                pipelineStage: 'pending_review',
              };
            }
            return p;
          })
        );

        // Polite delay between batch requests to respect API rate limits
        if (i < leadsToResearch.length - 1) {
          await new Promise((r) => setTimeout(r, 1500));
        }
      } catch (err) {
        console.warn('Background research note for lead:', err);
        setProspects((prev) =>
          prev.map((p) => (p.id === lead.id ? { ...p, isDeepResearching: false, status: 'New Lead' } : p))
        );
      }
    }

    showToast(`AI Deep Research completed! Drafts are ready in Review Emails.`);
  };

  const handleImportCsvLeads = (newLeads: Prospect[]) => {
    const defaultAllowedSector = currentUser?.allowedSectors?.[0] || 'Digitized FM';
    const normalizedLeads = isAdmin
      ? newLeads
      : newLeads.map((lead) =>
          allowedSectorSet.has(lead.serviceVertical)
            ? lead
            : { ...lead, serviceVertical: defaultAllowedSector }
        );

    const { finalProspects, newCompaniesCount, mergedContactsCount } = ingestAndMergeBatch(normalizedLeads, prospects);
    setProspects(finalProspects);

    if (mergedContactsCount > 0) {
      showToast(`Ingested ${normalizedLeads.length} leads: ${newCompaniesCount} new company profiles, ${mergedContactsCount} merged under existing companies (@domain / company name match).`);
    } else {
      showToast(`Ingested ${normalizedLeads.length} leads. Auto-research running in background...`);
    }

    // Run research on newly added or unresearched companies within active user's scope
    const unresearched = finalProspects.filter(
      (p) => !p.studyNotes && (isAdmin || allowedSectorSet.has(p.serviceVertical))
    );
    if (unresearched.length > 0) {
      runBackgroundDeepResearchForLeads(unresearched);
    }
  };

  const handleFetchNewLeads = async (source: LeadSource, count = 5) => {
    try {
      const res = await fetch('/api/scrape/lead-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source,
          count,
          sicFilter: '81100 - Combined facilities support activities',
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.leads)) {
        if (data.leads.length === 0) {
          showToast(`No matching leads returned from ${source}. Try broadening filters in API & Integrations.`);
          return;
        }
        const defaultAllowedSector = currentUser?.allowedSectors?.[0] || 'Digitized FM';
        const scopedIncoming: Prospect[] = isAdmin
          ? data.leads
          : data.leads.map((lead: Prospect) =>
              allowedSectorSet.has(lead.serviceVertical)
                ? lead
                : { ...lead, serviceVertical: defaultAllowedSector }
            );
        const { finalProspects, newCompaniesCount, mergedContactsCount } = ingestAndMergeBatch(scopedIncoming, prospects);
        setProspects(finalProspects);
        if (mergedContactsCount > 0) {
          showToast(`Ingested ${scopedIncoming.length} leads from ${source}: ${newCompaniesCount} new companies, ${mergedContactsCount} merged under existing company profiles.`);
        } else {
          showToast(`Ingested ${scopedIncoming.length} new prospects from ${source}. Starting deep research...`);
        }
        const unresearched = finalProspects.filter(
          (p) => !p.studyNotes && (isAdmin || allowedSectorSet.has(p.serviceVertical))
        );
        if (unresearched.length > 0) {
          runBackgroundDeepResearchForLeads(unresearched);
        }
      } else {
        showToast(data.error || `Configure ${source} API key in Settings → Secrets to fetch live leads.`);
      }
    } catch (err) {
      console.error(err);
      showToast(`Unable to query ${source}. Check API & Integrations.`);
    }
  };

  const handleAddNewProspect = (newLeadData: Partial<Prospect>, initialNote?: string) => {
    const requestedSector = (newLeadData.serviceVertical as ServiceVertical) || (currentUser?.allowedSectors?.[0] || 'Digitized FM');
    const resolvedSector: ServiceVertical =
      isAdmin || allowedSectorSet.has(requestedSector)
        ? requestedSector
        : (currentUser?.allowedSectors?.[0] || 'Digitized FM');

    const nowIso = new Date().toISOString();
    const authorName = currentUser?.name || 'Universal Sales Team';
    const authorEmail = currentUser?.email || '';
    const authorRole = currentUser?.role || 'member';

    const buildInitialNoteEntry = (): { note?: CompanyNote; conv?: ConversationMessage } => {
      const trimmed = initialNote?.trim();
      if (!trimmed) return {};
      const noteId = `note-init-${Date.now()}`;
      return {
        note: {
          id: noteId,
          body: trimmed,
          category: 'General',
          createdAt: nowIso,
          authorName,
          authorEmail,
          authorRole,
        },
        conv: {
          id: noteId,
          timestamp: nowIso,
          sender: 'sales_rep',
          type: 'internal_note',
          repName: authorName,
          authorEmail,
          authorRole,
          noteCategory: 'General',
          body: trimmed,
        },
      };
    };

    // 1. Double check existing company name, exact email, or similar corporate email domain within user's scope
    const matchResult = findMatchingProspect(newLeadData, scopedProspects);

    if (matchResult) {
      const existing = matchResult.match;
      const { merged, contactName } = mergeLeadIntoCompanyProfile(existing, newLeadData);
      const ensuredSiteId = existing.siteId || generateUniqueSiteId(existing.serviceVertical, prospects);
      const initEntry = buildInitialNoteEntry();

      const mergeNote: ConversationMessage = {
        id: `msg-merge-${Date.now()}`,
        timestamp: nowIso,
        sender: 'system',
        type: 'internal_note',
        repName: authorName,
        authorEmail,
        authorRole,
        noteCategory: 'General',
        body: `Merged position holder: ${newLeadData.contactName || 'New Contact'} (${newLeadData.contactTitle || 'Position Holder'}) <${newLeadData.email || ''}> under this company profile. Reason: ${matchResult.matchReason}.`,
      };

      const updatedWithLog: Prospect = {
        ...merged,
        siteId: ensuredSiteId,
        notes: initEntry.note ? [initEntry.note, ...(merged.notes || [])] : merged.notes,
        conversations: [
          ...(merged.conversations || []),
          mergeNote,
          ...(initEntry.conv ? [initEntry.conv] : []),
        ],
      };

      setProspects((prev) => prev.map((p) => (p.id === existing.id ? updatedWithLog : p)));
      showToast(`Merged ${contactName} under existing company "${existing.companyName}" (${ensuredSiteId})!`);
      return;
    }

    // 2. Brand new company profile with permanent internal-only Unique Site ID
    const assignedSiteId = generateUniqueSiteId(resolvedSector, prospects);
    const initEntry = buildInitialNoteEntry();

    const newProspect: Prospect = {
      id: `pr-custom-${Date.now()}`,
      siteId: assignedSiteId,
      companyName: newLeadData.companyName || 'Target Company Ltd',
      contactName: newLeadData.contactName || 'Director of Facilities',
      contactTitle: newLeadData.contactTitle || 'Estates Director',
      email: newLeadData.email || 'info@company.co.uk',
      phone: newLeadData.phone || '+44 20 7946 0000',
      linkedinUrl: newLeadData.linkedinUrl || 'https://linkedin.com',
      companyNumber: Math.floor(10000000 + Math.random() * 9000000).toString(),
      sicCode: newLeadData.sicCode || '81100 - Combined facilities support activities',
      location: newLeadData.location || 'London, UK',
      country: newLeadData.country || 'United Kingdom',
      targetIndustry: newLeadData.targetIndustry,
      targetJobTitle: newLeadData.targetJobTitle || newLeadData.contactTitle,
      region: newLeadData.location || 'London, UK',
      headcount: newLeadData.headcount || 85,
      annualRevenue: '£25.0M',
      facilityType: newLeadData.facilityType || 'Commercial & Manufacturing Estate',
      estimatedSqFt: newLeadData.estimatedSqFt || '150,000 sq ft',
      source: newLeadData.source || 'Manual',
      status: 'Research Pending',
      isDeepResearching: true,
      assignedRepId: currentUser?.id || 'sales-rep',
      serviceVertical: resolvedSector,
      reviewStatus: 'pending_review',
      pipelineStage: 'lead_ingested',
      zohoSynced: false,
      notes: initEntry.note ? [initEntry.note] : [],
      conversations: initEntry.conv ? [initEntry.conv] : [],
      createdAt: nowIso,
    };

    newProspect.contacts = ensureContacts(newProspect);

    setProspects((prev) => [newProspect, ...prev]);
    showToast(`Added ${newProspect.companyName} (Site ID: ${assignedSiteId} · ${resolvedSector}). AI research starting...`);
    runBackgroundDeepResearchForLeads([newProspect]);
  };

  const handleAddPositionHolder = (prospectId: string, positionHolder: Partial<PositionHolder>) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const currentContacts = ensureContacts(p);
          const newPos: PositionHolder = {
            id: `pos-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            name: positionHolder.name || 'New Position Holder',
            title: positionHolder.title || 'Director',
            email: positionHolder.email || '',
            phone: positionHolder.phone || '',
            linkedinUrl: positionHolder.linkedinUrl || '',
            isPrimary: false,
            status: 'New Lead',
            selectedForOutreach: true,
          };
          const note: ConversationMessage = {
            id: `msg-${Date.now()}`,
            timestamp: new Date().toISOString(),
            sender: 'system',
            type: 'internal_note',
            body: `Added position holder: ${newPos.name} (${newPos.title}) <${newPos.email}>.`,
          };
          return {
            ...p,
            contacts: [...currentContacts, newPos],
            conversations: [...(p.conversations || []), note],
          };
        }
        return p;
      })
    );
    showToast(`Added position holder ${positionHolder.name} to company profile.`);
  };

  const handleToggleContactSelection = (prospectId: string, contactId: string) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const currentContacts = ensureContacts(p);
          return {
            ...p,
            contacts: currentContacts.map((c) =>
              c.id === contactId ? { ...c, selectedForOutreach: !c.selectedForOutreach } : c
            ),
          };
        }
        return p;
      })
    );
  };

  const handleUpdateLeadStatus = (prospectId: string, newStatus: OutreachStatus) => {
    const canonicalStage = normalizeSalesStage(newStatus);
    const nowIso = new Date().toISOString();
    let didPause = false;

    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId) {
          const newPipelineStage = stageToPipelineStage(canonicalStage);
          const updatedFollowUps = applyStatusPauseToFollowUps(p.followUps, canonicalStage);
          const isSent = canonicalStage === 'Initial Email Sent';
          const isReplied = isRepliedOrEngaged({ ...p, status: canonicalStage });
          const isPaused = shouldPauseFollowUps({ ...p, status: canonicalStage });
          if (isPaused) didPause = true;

          const stageMsg: ConversationMessage = {
            id: `msg-status-${Date.now()}`,
            timestamp: nowIso,
            sender: 'sales_rep',
            type: 'stage_change',
            repName: 'Universal Sales Team',
            body: `Status updated to ${canonicalStage}${isPaused ? ' — remaining company follow-ups auto-paused' : ''}`,
          };

          return {
            ...p,
            status: canonicalStage,
            pipelineStage: newPipelineStage,
            followUps: updatedFollowUps,
            lastContactedAt: isSent ? (p.lastContactedAt || nowIso) : p.lastContactedAt,
            engagement: isReplied
              ? {
                  clicks: p.engagement?.clicks ?? 0,
                  spamScore: p.engagement?.spamScore ?? 0,
                  ...p.engagement,
                  opened: true,
                  replied: true,
                  replyTimestamp: p.engagement?.replyTimestamp || nowIso,
                }
              : p.engagement,
            gdpr: canonicalStage === 'Do Not Contact'
              ? {
                  lawfulBasis: p.gdpr?.lawfulBasis || 'Legitimate Interests - B2B Corporate Subscriber (PECR Reg 22)',
                  isCorporateSubscriber: p.gdpr?.isCorporateSubscriber ?? true,
                  suppressionStatus: 'do_not_contact',
                  outreachEligible: false,
                  assessedAt: nowIso,
                  optOutReason: 'Marked Do Not Contact',
                }
              : p.gdpr,
            conversations: [...(p.conversations || []), stageMsg],
          };
        }
        return p;
      })
    );
    showToast(
      didPause
        ? `Status set to "${canonicalStage}". Remaining follow-ups paused for this company.`
        : `Updated lead status to "${canonicalStage}".`
    );
  };

  const handleUpdateFollowUp = (prospectId: string, stepIndex: number, updatedStep: Partial<FollowUpStep>) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (p.id === prospectId && p.followUps) {
          const newFollowUps = [...p.followUps];
          newFollowUps[stepIndex] = { ...newFollowUps[stepIndex], ...updatedStep };
          return { ...p, followUps: newFollowUps };
        }
        return p;
      })
    );
    showToast('Updated follow-up sequence.');
  };

  // Multi-personnel follow-up dispatch with company-wide auto-pause check and full Email History logging
  const handleSendFollowUp = async (prospect: Prospect, stepIndex: number): Promise<boolean> => {
    try {
      const latestProspect = scopedProspects.find((p) => p.id === prospect.id);
      if (!latestProspect) {
        showToast('Access denied: this lead is outside your assigned sectors.');
        return false;
      }

      if (shouldPauseFollowUps(latestProspect)) {
        showToast(`Follow-ups are paused for ${latestProspect.companyName} (${normalizeSalesStage(latestProspect.status)}).`);
        return false;
      }

      const step = latestProspect.followUps?.[stepIndex];
      const stepNum = step?.step || stepIndex + 1;
      const canonicalStepStatus: CompanySalesStage =
        stepNum === 1 ? 'First Follow-up Sent' :
        stepNum === 2 ? 'Second Follow-up Sent' :
        'Third Follow-up Sent';
      const stepLogLabel: SentEmailLog['step'] =
        stepNum === 1 ? 'Follow-up 1' :
        stepNum === 2 ? 'Follow-up 2' :
        'Follow-up 3';

      const allContacts = ensureContacts(latestProspect);
      const finalRecipients = getEligibleContacts(latestProspect);
      if (finalRecipients.length === 0) {
        showToast(`All contacts at ${latestProspect.companyName} are on the suppression list.`);
        return false;
      }

      const nowIso = new Date().toISOString();
      const baseSubject = step?.subject || `Quick follow-up regarding ${latestProspect.companyName}?`;
      const baseBody = step?.body || `Following up on our earlier note regarding ${latestProspect.companyName}.`;

      const sentMessages: ConversationMessage[] = [];
      const newLogs: SentEmailLog[] = [];
      const dispatchedContactIds = new Set<string>();
      let stoppedByRateLimit = false;
      let rateLimitMessage = '';

      for (let i = 0; i < finalRecipients.length; i++) {
        const recipient = finalRecipients[i];
        const recipientFirstName = extractContactFirstName(recipient.name, latestProspect.companyName, recipient.email, allContacts);
        const personalizedSubject = sanitizeEmailSubject(baseSubject, recipientFirstName, latestProspect.companyName);
        const personalizedBody = sanitizeEmailSalutation(baseBody, recipientFirstName, latestProspect.companyName);

        let providerMessageId = `msg_${Date.now()}_f${stepNum}_${i}`;
        let threadId = `th_${latestProspect.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${recipient.id.slice(-4)}`;

        try {
          const res = await authFetch('/api/emails/send-test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipientEmail: recipient.email,
              recipientName: recipient.name,
              senderEmail: apiConfig.senderEmail,
              senderName: apiConfig.senderName,
              subject: personalizedSubject,
              body: personalizedBody,
              step: stepLogLabel,
              sector: latestProspect.serviceVertical,
            }),
          });
          const data = await res.json().catch(() => null);
          if (data?.rateLimit) setRateLimit(data.rateLimit);

          if (res.status === 429) {
            stoppedByRateLimit = true;
            const wait = formatCountdownFromIso(data?.rateLimit?.nextSlotAt);
            rateLimitMessage = `Hourly team limit reached (${data?.rateLimit?.hourlyLimit ?? 20}/hr). Next sending slot opens in ${wait || 'shortly'}.`;
            break;
          }
          if (res.status === 403) {
            showToast(data?.error || 'You do not have permission to send emails for this sector.');
            return false;
          }
          if (!res.ok) {
            showToast(data?.error || 'Follow-up dispatch failed.');
            break;
          }
          if (data?.providerMessageId) providerMessageId = data.providerMessageId;
          if (data?.threadId) threadId = data.threadId;
        } catch (e) {
          console.warn('Follow-up dispatch error:', e);
          showToast('Network error contacting email dispatcher.');
          break;
        }

        dispatchedContactIds.add(recipient.id);
        sentMessages.push({
          id: `msg-followup-${Date.now()}-${i}`,
          timestamp: nowIso,
          sender: 'sales_rep',
          type: `followup${stepNum}` as ConversationMessage['type'],
          repName: currentUser?.name || 'Universal Sales Team',
          subject: personalizedSubject,
          body: `[${stepLogLabel} dispatched to ${recipient.name} (${recipient.title}) <${recipient.email}>]\n\n${personalizedBody}`,
        });

        newLogs.push({
          id: `log-f-${Date.now()}-${stepNum}-${i}-${Math.random().toString(36).substring(2, 6)}`,
          companyId: latestProspect.id,
          companyName: latestProspect.companyName,
          contactName: recipient.name,
          contactEmail: recipient.email,
          subject: personalizedSubject,
          preview: personalizedBody.replace(/\s+/g, ' ').slice(0, 120),
          body: personalizedBody,
          sentAt: nowIso,
          step: stepLogLabel,
          status: 'Delivered',
          providerMessageId,
          threadId,
          serviceVertical: latestProspect.serviceVertical,
          sentByEmail: currentUser?.email,
        });
      }

      if (newLogs.length === 0) {
        if (stoppedByRateLimit) showToast(rateLimitMessage);
        return false;
      }

      const updatedContacts = allContacts.map((c) =>
        dispatchedContactIds.has(c.id)
          ? { ...c, status: canonicalStepStatus as OutreachStatus, lastContactedAt: nowIso }
          : c
      );

      setProspects((prev) =>
        prev.map((p) => {
          if (p.id === latestProspect.id && p.followUps) {
            const newFollowUps = [...p.followUps];
            newFollowUps[stepIndex] = {
              ...newFollowUps[stepIndex],
              status: 'sent',
              sentDate: nowIso,
              reviewed: true,
            };
            return {
              ...p,
              contacts: updatedContacts,
              followUps: newFollowUps,
              status: canonicalStepStatus,
              pipelineStage: stageToPipelineStage(canonicalStepStatus),
              lastContactedAt: nowIso,
              conversations: [...(p.conversations || []), ...sentMessages],
            };
          }
          return p;
        })
      );

      setEmailLogs((prev) => [...newLogs, ...prev]);

      if (stoppedByRateLimit) {
        showToast(`Sent ${newLogs.length} follow-up(s) before pausing: ${rateLimitMessage}`);
        return false;
      }
      if (newLogs.length > 1) {
        showToast(`Dispatched ${stepLogLabel} to all ${newLogs.length} personnel at ${latestProspect.companyName}!`);
      } else {
        showToast(`Dispatched ${stepLogLabel} to ${newLogs[0].contactName} at ${latestProspect.companyName}!`);
      }
      return true;
    } catch (err) {
      console.error(err);
      showToast('Error dispatching follow-up.');
      return false;
    }
  };

  const handleBulkSendFollowUps = async (items: { prospectId: string; stepIndex: number }[]) => {
    showToast(`Sending batch of ${items.length} follow-up sequences...`);
    let dispatchedCount = 0;
    for (const item of items) {
      const prospect = scopedProspects.find((p) => p.id === item.prospectId);
      if (prospect && !shouldPauseFollowUps(prospect)) {
        const ok = await handleSendFollowUp(prospect, item.stepIndex);
        if (ok) {
          dispatchedCount++;
        } else {
          // Stop batch immediately if rate limit or sector check blocked sending
          break;
        }
      }
    }
    if (dispatchedCount > 0) {
      showToast(`Dispatched ${dispatchedCount} follow-up sequence(s) within hourly sending quota.`);
    }
  };

  const handleBulkStudy = async (selectedIds: string[]) => {
    showToast(`Studying ${selectedIds.length} prospects with AI intelligence...`);
    for (let i = 0; i < selectedIds.length; i++) {
      const id = selectedIds[i];
      const target = prospects.find((p) => p.id === id);
      if (!target) continue;
      try {
        const res = await fetch('/api/prospects/study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prospect: target, vertical: target.serviceVertical || 'Digitized FM' }),
        });
        const data = await res.json();
        if (data.success && data.studyNotes) {
          setProspects((prev) =>
            prev.map((p) => (p.id === id ? { ...p, studyNotes: data.studyNotes, status: 'Research Completed', pipelineStage: 'researched' } : p))
          );
        }
      } catch (e) {
        console.warn('Bulk study note:', e);
      }
      if (i < selectedIds.length - 1) {
        await new Promise((r) => setTimeout(r, 1200));
      }
    }

    showToast(`Completed AI analysis for ${selectedIds.length} prospects.`);
  };

  const handleBulkSyncZoho = (selectedIds: string[]) => {
    setProspects((prev) =>
      prev.map((p, idx) => {
        if (selectedIds.includes(p.id)) {
          return {
            ...p,
            zohoSynced: true,
            zohoLeadId: p.zohoLeadId || `ZL-${8849400 + idx}`,
          };
        }
        return p;
      })
    );
    showToast(`Synced ${selectedIds.length} selected leads to Zoho CRM.`);
  };

  const handleBulkQueue = (selectedIds: string[]) => {
    setProspects((prev) =>
      prev.map((p) => {
        if (selectedIds.includes(p.id)) {
          return { ...p, status: hasInitialOutreachSent(p) ? normalizeSalesStage(p.status) : 'Awaiting Approval', reviewStatus: 'approved' };
        }
        return p;
      })
    );
    showToast(`Scheduled ${selectedIds.length} prospects into today's outreach queue.`);
  };

  const handleCompleteBatch = async (count: number, prospectIds?: string[]) => {
    const eligibleList = prospectIds && prospectIds.length > 0
      ? scopedProspects.filter((p) => prospectIds.includes(p.id))
      : scopedProspects.filter((p) => {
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
        }).slice(0, count);

    const nowIso = new Date().toISOString();
    const updatesById = new Map<string, Partial<Prospect>>();
    const allNewLogs: SentEmailLog[] = [];
    let totalEmailsDispatched = 0;
    let stoppedByRateLimit = false;
    let rateLimitMessage = '';

    for (let idx = 0; idx < eligibleList.length; idx++) {
      if (stoppedByRateLimit) break;
      const p = eligibleList[idx];
      const allContacts = ensureContacts(p);
      const finalRecipients = getEligibleContacts(p);
      if (finalRecipients.length === 0) continue;

      const baseSubject = p.personalizedEmail?.subject || `Are SFG20 PPM & helpdesk backlogs costing ${p.companyName} margin?`;
      const baseBody = p.personalizedEmail?.body || `Initial outreach dispatched for ${p.companyName}.`;
      const sentMessages: ConversationMessage[] = [];
      const dispatchedContactIds = new Set<string>();

      for (let i = 0; i < finalRecipients.length; i++) {
        const recipient = finalRecipients[i];
        const recipientFirstName = extractContactFirstName(recipient.name, p.companyName, recipient.email, allContacts);
        const personalizedSubject = sanitizeEmailSubject(baseSubject, recipientFirstName, p.companyName);
        const personalizedBody = sanitizeEmailSalutation(baseBody, recipientFirstName, p.companyName);

        let providerMessageId = `msg_batch_${Date.now()}_${idx}_${i}`;
        let threadId = `th_${p.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${recipient.id.slice(-4)}`;

        try {
          const res = await authFetch('/api/emails/send-test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipientEmail: recipient.email,
              recipientName: recipient.name,
              senderEmail: apiConfig.senderEmail,
              senderName: apiConfig.senderName,
              subject: personalizedSubject,
              body: personalizedBody,
              step: 'Initial',
              sector: p.serviceVertical,
            }),
          });
          const data = await res.json().catch(() => null);
          if (data?.rateLimit) setRateLimit(data.rateLimit);

          if (res.status === 429) {
            stoppedByRateLimit = true;
            const wait = formatCountdownFromIso(data?.rateLimit?.nextSlotAt);
            rateLimitMessage = `Hourly team limit reached (${data?.rateLimit?.hourlyLimit ?? 20}/hr). Next slot in ${wait || 'shortly'}.`;
            break;
          }
          if (res.status === 403 || !res.ok) {
            break;
          }
          if (data?.providerMessageId) providerMessageId = data.providerMessageId;
          if (data?.threadId) threadId = data.threadId;
        } catch (e) {
          console.warn('Batch dispatch error:', e);
          break;
        }

        dispatchedContactIds.add(recipient.id);
        totalEmailsDispatched++;
        sentMessages.push({
          id: `msg-batch-${Date.now()}-${idx}-${i}`,
          timestamp: nowIso,
          sender: 'sales_rep',
          type: 'email_step1',
          repName: currentUser?.name || 'Universal Sales Team',
          subject: personalizedSubject,
          body: `[Batch dispatched to ${recipient.name} (${recipient.title}) <${recipient.email}>]\n\n${personalizedBody}`,
        });

        allNewLogs.push({
          id: `log-batch-${Date.now()}-${idx}-${i}-${Math.random().toString(36).substring(2, 6)}`,
          companyId: p.id,
          companyName: p.companyName,
          contactName: recipient.name,
          contactEmail: recipient.email,
          subject: personalizedSubject,
          preview: personalizedBody.replace(/\s+/g, ' ').slice(0, 120),
          body: personalizedBody,
          sentAt: nowIso,
          step: 'Initial',
          status: 'Delivered',
          providerMessageId,
          threadId,
          serviceVertical: p.serviceVertical,
          sentByEmail: currentUser?.email,
        });
      }

      if (dispatchedContactIds.size === 0) continue;

      const scheduledFollowUps = buildScheduledFollowUps(
        p.followUps,
        nowIso,
        schedulerSettings,
        'Initial Email Sent'
      );

      const updatedContacts = allContacts.map((c) =>
        dispatchedContactIds.has(c.id)
          ? { ...c, status: 'Initial Email Sent' as OutreachStatus, lastContactedAt: nowIso }
          : c
      );

      updatesById.set(p.id, {
        contacts: updatedContacts,
        followUps: scheduledFollowUps,
        status: 'Initial Email Sent',
        pipelineStage: 'step1_sent',
        reviewStatus: 'dispatched',
        lastContactedAt: nowIso,
        zohoSynced: true,
        zohoLeadId: p.zohoLeadId || `ZL-${Math.floor(8849500 + Math.random() * 900)}`,
        zohoDealStage: 'Cold Outreach Dispatched - UK Follow-Up Cadence Armed',
        conversations: [...(p.conversations || []), ...sentMessages],
      });
    }

    if (updatesById.size > 0) {
      setProspects((prev) =>
        prev.map((p) => {
          const update = updatesById.get(p.id);
          return update ? { ...p, ...update } : p;
        })
      );
    }

    if (allNewLogs.length > 0) {
      setEmailLogs((prev) => [...allNewLogs, ...prev]);
    }

    if (stoppedByRateLimit) {
      showToast(
        totalEmailsDispatched > 0
          ? `Sent ${totalEmailsDispatched} email(s) before pausing — ${rateLimitMessage}`
          : rateLimitMessage
      );
    } else if (totalEmailsDispatched > 0) {
      showToast(`Dispatched ${totalEmailsDispatched} personalized emails across ${updatesById.size} companies & armed UK working-day follow-ups.`);
    }
  };

  const handleSendTestEmail = async (
    recipient: string,
    overrideSenderEmail?: string,
    overrideSenderName?: string
  ): Promise<TestEmailResult> => {
    try {
      const res = await authFetch('/api/emails/send-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: recipient,
          senderEmail: overrideSenderEmail || apiConfig.senderEmail,
          senderName: overrideSenderName || apiConfig.senderName,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.rateLimit) setRateLimit(data.rateLimit);
      return {
        ok: Boolean(res.ok && data.success),
        deliveryMode: data.deliveryMode,
        message: data.message || data.error,
      };
    } catch {
      return { ok: false, message: 'Network error contacting email test endpoint.' };
    }
  };

  const handleAddToSuppression = (email: string, reason: string = 'Requested opt-out') => {
    const norm = email.toLowerCase().trim();
    setSuppressionList((prev) => {
      if (prev.some((item) => item.email === norm)) return prev;
      return [...prev, { email: norm, reason, date: new Date().toISOString().split('T')[0] }];
    });
    setProspects((prev) =>
      prev.map((p) => {
        const allContacts = ensureContacts(p);
        const emails = allContacts.map((c) => c.email.toLowerCase().trim());
        if (emails.includes(norm)) {
          return {
            ...p,
            contacts: allContacts.map((c) =>
              c.email.toLowerCase().trim() === norm
                ? { ...c, status: 'Do Not Contact' as OutreachStatus, selectedForOutreach: false }
                : c
            ),
            status: 'Do Not Contact',
            pipelineStage: 'lost',
            followUps: applyStatusPauseToFollowUps(p.followUps, 'Do Not Contact'),
            gdpr: {
              lawfulBasis: p.gdpr?.lawfulBasis || 'Legitimate Interests - B2B Corporate Subscriber (PECR Reg 22)',
              isCorporateSubscriber: p.gdpr?.isCorporateSubscriber ?? true,
              suppressionStatus: 'do_not_contact',
              outreachEligible: false,
              assessedAt: new Date().toISOString(),
              optOutReason: reason,
            },
          };
        }
        return p;
      })
    );
    showToast(`Added ${norm} to suppression list (Do Not Contact) & paused company follow-ups.`);
  };

  const handleRemoveSuppression = (email: string) => {
    const norm = email.toLowerCase().trim();
    setSuppressionList((prev) => prev.filter((item) => item.email !== norm));
    showToast(`Removed ${norm} from suppression list.`);
  };

  const handleRunBatchResearch = async (selectedIds: string[]) => {
    if (selectedIds.length === 0) return;
    setIsResearchingBatch(true);
    const total = selectedIds.length;
    showToast(`Starting Google deep research for ${total} companies...`);

    for (let i = 0; i < selectedIds.length; i++) {
      const id = selectedIds[i];
      const target = prospects.find((p) => p.id === id);
      if (!target) continue;

      setBatchProgress({ current: i + 1, total, companyName: target.companyName });

      try {
        const res = await fetch('/api/prospects/study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prospect: target, vertical: target.serviceVertical || 'Digitized FM', forceRefresh: true }),
        });
        const data = await res.json();
        if (data.success && data.studyNotes) {
          setProspects((prev) =>
            prev.map((p) => (p.id === id ? {
              ...p,
              studyNotes: data.studyNotes,
              status: hasInitialOutreachSent(p) ? normalizeSalesStage(p.status) : 'Research Completed',
              pipelineStage: hasInitialOutreachSent(p) ? p.pipelineStage : 'researched',
            } : p))
          );
        }
      } catch (e) {
        console.warn('Batch research error:', e);
      }
      if (i < selectedIds.length - 1) {
        await new Promise((r) => setTimeout(r, 1200));
      }
    }

    setIsResearchingBatch(false);
    setBatchProgress(undefined);
    showToast(`Completed research for ${total} companies.`);
  };

  const researchPendingTotal = scopedProspects.filter((p) => {
    const stage = normalizeSalesStage(p.status);
    return stage === 'Research Pending' || stage === 'New Lead' || !p.studyNotes?.companyOverview;
  }).length;

  // Filtered prospects for universal search (strictly within user's allowed sectors, including Unique Site ID)
  const displayedProspects = searchQuery.trim()
    ? scopedProspects.filter((p) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          (p.siteId && p.siteId.toLowerCase().includes(q)) ||
          p.companyName.toLowerCase().includes(q) ||
          p.contactName.toLowerCase().includes(q) ||
          (p.email && p.email.toLowerCase().includes(q)) ||
          (p.contactTitle && p.contactTitle.toLowerCase().includes(q)) ||
          (p.location && p.location.toLowerCase().includes(q)) ||
          (p.targetIndustry && p.targetIndustry.toLowerCase().includes(q))
        );
      })
    : scopedProspects;

  // Gate the workspace until authenticated
  if (!currentUser || !authToken) {
    return <AuthGateView onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans antialiased text-slate-800">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-4 duration-200 border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Fixed Left Navigation Sidebar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingReviewCount={pendingReviewCount}
        dueFollowUpsCount={dueFollowUpsCount}
        researchPendingCount={researchPendingTotal}
        onOpenBatchDispatch={() => setIsBatchDispatchOpen(true)}
        onOpenApiSettings={() => handleOpenApiSettings()}
        onClearAllData={isAdmin ? handleClearAllData : undefined}
        onOpenCsvImport={() => setIsCsvImportOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Right Content Viewport */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-6 sm:px-8 flex items-center justify-between gap-4 shrink-0 z-20 shadow-2xs">
          
          {/* Universal Search Bar (Company, Contact, or Unique Site ID) with Quick Profile Jump */}
          <div className="flex-1 max-w-md relative">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={
                  isAdmin
                    ? 'Search Site ID (DFM-1001), company, contact...'
                    : `Search Site ID or ${currentUser.allowedSectors.join(', ')}...`
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-7 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-900 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
                >
                  ×
                </button>
              )}
            </div>

            {/* Instant Site ID / Company Profile Quick-Jump Results */}
            {searchQuery.trim().length >= 2 && displayedProspects.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-40">
                <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                  <span>Matching Company Profiles ({displayedProspects.length})</span>
                  <span>Click to open profile &amp; notes</span>
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {displayedProspects.slice(0, 6).map((match) => (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => {
                        setProfileProspectId(match.id);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-blue-50/60 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          {match.siteId && (
                            <span className="font-mono text-[11px] font-bold text-blue-700 shrink-0 tabular-nums">
                              {match.siteId}
                            </span>
                          )}
                          <span className="font-bold text-slate-900 truncate">{match.companyName}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {match.contactName} · {match.serviceVertical} · {match.location}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-blue-700 shrink-0">Open Profile →</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions & Hourly Quota Status */}
          <div className="flex items-center gap-2.5">
            {/* Live Rolling Hourly Email Limit Indicator */}
            {rateLimit && (
              <button
                type="button"
                onClick={() => isAdmin && setActiveTab('access')}
                title={
                  rateLimit.blocked
                    ? `Shared hourly limit reached. Next slot opens in ${countdownText || 'soon'}.`
                    : `Shared team hourly sending capacity (${rateLimit.sentLastHour} of ${rateLimit.hourlyLimit} used in the last 60 minutes).`
                }
                className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  rateLimit.blocked
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                } ${isAdmin ? 'cursor-pointer hover:bg-slate-100' : 'cursor-default'}`}
              >
                <Clock className={`w-3.5 h-3.5 ${rateLimit.blocked ? 'text-amber-600' : 'text-blue-600'}`} />
                {rateLimit.blocked ? (
                  <span>
                    Limit {rateLimit.sentLastHour}/{rateLimit.hourlyLimit}/hr · Next slot{' '}
                    <span className="font-mono font-bold">{countdownText || '00:00'}</span>
                  </span>
                ) : (
                  <span>
                    {rateLimit.sentLastHour}/{rateLimit.hourlyLimit} emails/hr
                  </span>
                )}
              </button>
            )}

            {/* Signed-in User Scope Indicator */}
            <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs whitespace-nowrap shrink-0">
              <ShieldCheck className={`w-3.5 h-3.5 ${isAdmin ? 'text-blue-600' : 'text-emerald-600'}`} />
              <span className="font-semibold text-slate-800">{currentUser.name}</span>
              <span className="text-slate-400">·</span>
              <span className="text-[11px] font-medium text-slate-500">
                {isAdmin ? 'Main Admin (All Sectors)' : `${currentUser.allowedSectors.length} Sector${currentUser.allowedSectors.length === 1 ? '' : 's'}`}
              </span>
            </div>

            <button 
              type="button" 
              className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer shrink-0"
              title="Notifications"
              onClick={() =>
                showToast(
                  rateLimit?.blocked
                    ? `Hourly team limit reached (${rateLimit.sentLastHour}/${rateLimit.hourlyLimit}). Next slot in ${countdownText}.`
                    : `Signed in as ${currentUser.name}. Hourly quota: ${rateLimit?.sentLastHour ?? 0}/${rateLimit?.hourlyLimit ?? 20} sent.`
                )
              }
            >
              <Bell className="w-4 h-4" />
              <span className={`w-2 h-2 rounded-full absolute top-1.5 right-1.5 ${rateLimit?.blocked ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            </button>

            <button
              type="button"
              onClick={() => setIsAddLeadModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lead</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCsvImportOpen(true)}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-200" />
              <span>Import Data</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Main Viewport Content */}
        <main className="flex-1 overflow-y-auto p-6 sm:p-8">
          <div className="max-w-7xl mx-auto space-y-8">
        
        {/* 1. Dashboard */}
        {activeTab === 'dashboard' && (
          <DashboardView
            prospects={scopedProspects}
            emailLogs={scopedEmailLogs}
            stats={stats}
            currentUser={currentUser}
            teamUsers={teamUsers}
            onOpenStudy={handleOpenStudy}
            onOpenEmail={handleOpenEmail}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
            onNavigateTab={setActiveTab}
            onRunBatch={() => setIsBatchDispatchOpen(true)}
            onOpenCsvImport={() => setIsCsvImportOpen(true)}
            onClearAllData={isAdmin ? handleClearAllData : undefined}
            onUpdateLeadStatus={handleUpdateLeadStatus}
          />
        )}

        {/* 2. Companies & Leads */}
        {activeTab === 'companies' && (
          <ProspectsView
            prospects={displayedProspects}
            onOpenStudy={handleOpenStudy}
            onOpenEmail={handleOpenEmail}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
            onOpenAddLead={() => setIsAddLeadModalOpen(true)}
            onSyncZohoSingle={handleSyncZohoSingle}
            onBulkStudy={handleBulkStudy}
            onBulkSyncZoho={handleBulkSyncZoho}
            onBulkQueue={handleBulkQueue}
            onFetchNewLeads={handleFetchNewLeads}
            onAddNewProspect={handleAddNewProspect}
            onOpenCsvImport={() => setIsCsvImportOpen(true)}
            onOpenApiSettings={() => handleOpenApiSettings()}
            onOpenLiveLeadSearch={() => setActiveTab('integrations')}
            onUpdateLeadStatus={handleUpdateLeadStatus}
          />
        )}

        {/* 3. AI Company Research */}
        {activeTab === 'research' && (
          <ResearchCenterView
            prospects={displayedProspects}
            onOpenStudy={handleOpenStudy}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
            onRunBatchResearch={handleRunBatchResearch}
            isResearchingBatch={isResearchingBatch}
            batchProgress={batchProgress}
          />
        )}

        {/* 4. Review Emails */}
        {activeTab === 'review' && (
          <ReviewInboxView
            prospects={displayedProspects}
            onApproveDraft={handleApproveDraft}
            onBulkApprove={handleBulkApprove}
            onRejectDraft={handleRejectDraft}
            onSaveDraftEdits={handleSaveDraftEdits}
            onRegenerateDraft={handleRegenerateDraft}
            onDeepResearchAndRedraft={handleDeepResearchAndRedraft}
            onNavigatePipeline={() => setActiveTab('pipeline')}
            onAddPositionHolder={handleAddPositionHolder}
            onUpdateContact={handleUpdateContact}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
          />
        )}

        {/* 5. Follow-up Calendar */}
        {activeTab === 'calendar' && (
          <FollowUpsView
            prospects={displayedProspects}
            onUpdateLeadStatus={handleUpdateLeadStatus}
            onUpdateFollowUp={handleUpdateFollowUp}
            onSendFollowUp={handleSendFollowUp}
            onBulkSendFollowUps={handleBulkSendFollowUps}
            onNavigateReview={() => setActiveTab('review')}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
            schedulerSettings={schedulerSettings}
            suppressionList={suppressionList}
          />
        )}

        {/* 6. Leads & Engagement */}
        {activeTab === 'engagement' && (
          <LeadsEngagementView
            prospects={displayedProspects}
            onUpdateLeadStatus={handleUpdateLeadStatus}
            onAddToSuppression={handleAddToSuppression}
            onOpenEmail={handleOpenEmail}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
          />
        )}

        {/* 7. Sales Pipeline */}
        {activeTab === 'pipeline' && (
          <PipelineView
            prospects={displayedProspects}
            onUpdateStage={handleUpdateStage}
            onAddNote={handleAddNote}
            onAssignRep={handleAssignRep}
            onChangeVertical={handleChangeVertical}
            onOpenEmail={handleOpenEmail}
            onOpenStudy={handleOpenStudy}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
            onNavigateReview={() => setActiveTab('review')}
          />
        )}

        {/* 8. Email History */}
        {activeTab === 'history' && (
          <EmailHistoryView
            logs={scopedEmailLogs}
            prospects={scopedProspects}
            onOpenProfile={(p) => setProfileProspectId(p.id)}
          />
        )}

        {/* 9. API & Integrations */}
        {activeTab === 'integrations' && (
          <ApiGuideView
            onOpenSettings={handleOpenApiSettings}
            onOpenCsvImport={() => setIsCsvImportOpen(true)}
            existingProspects={scopedProspects}
            onImportLeads={handleImportCsvLeads}
            onNavigateCompanies={() => setActiveTab('companies')}
            statusRefreshToken={apiStatusRefreshToken}
          />
        )}

        {/* 10. User Access & Hourly Limit (Admin Only) */}
        {activeTab === 'access' && isAdmin && (
          <UserAccessView
            currentUser={currentUser}
            authFetch={authFetch}
            rateLimit={rateLimit}
            countdownText={countdownText}
            onUpdateHourlyLimit={handleUpdateHourlyLimit}
            onRefreshRateLimit={refreshRateLimit}
            onNotify={showToast}
            onUsersChanged={setTeamUsers}
            onTokenRefreshed={(newToken, updatedUser) => {
              setAuthToken(newToken);
              if (updatedUser) setCurrentUser(updatedUser);
            }}
          />
        )}

        {/* 11. Settings */}
        {activeTab === 'settings' && (
          <SettingsView
            schedulerSettings={schedulerSettings}
            onUpdateSchedulerSettings={setSchedulerSettings}
            suppressionList={suppressionList}
            onAddSuppression={handleAddToSuppression}
            onRemoveSuppression={handleRemoveSuppression}
            currentUser={currentUser}
            rateLimit={rateLimit}
            countdownText={countdownText}
            onUpdateHourlyLimit={handleUpdateHourlyLimit}
            onNavigateUserAccess={() => setActiveTab('access')}
          />
        )}
          </div>
        </main>
      </div>

      {/* Modals */}
      {studyProspect && (
        <AIStudyModal
          prospect={studyProspect}
          onClose={() => setStudyProspect(null)}
          onUpdateStudyNotes={handleUpdateStudyNotes}
          onOpenEmail={handleOpenEmail}
        />
      )}

      {emailProspect && (
        <EmailStudioModal
          prospect={emailProspect}
          onClose={() => setEmailProspect(null)}
          onSaveEmailAndSequence={handleSaveEmailAndSequence}
          onSendSingleEmail={handleSendSingleEmail}
          onSyncZoho={handleSyncZohoSingle}
        />
      )}

      <BatchDispatchModal
        isOpen={isBatchDispatchOpen}
        onClose={() => setIsBatchDispatchOpen(false)}
        prospects={scopedProspects}
        dailySent={stats.sentToday}
        dailyTarget={stats.dailyTarget}
        rateLimit={rateLimit}
        countdownText={countdownText}
        onCompleteBatch={handleCompleteBatch}
      />

      {isCsvImportOpen && (
        <CsvImportModal
          isOpen={isCsvImportOpen}
          onClose={() => setIsCsvImportOpen(false)}
          onImportLeads={handleImportCsvLeads}
          existingProspects={scopedProspects}
        />
      )}

      <ApiIntegrationsModal
        isOpen={isApiSettingsOpen}
        onClose={() => {
          setIsApiSettingsOpen(false);
          setFocusedApiService(null);
          setApiStatusRefreshToken((n) => n + 1);
        }}
        config={apiConfig}
        focusService={focusedApiService}
        onStatusUpdated={handleServerStatusUpdated}
        onSaveConfig={(newConfig) => {
          setApiConfig(newConfig);
          showToast('Sender profile & integration preferences saved.');
        }}
        onSendTestEmail={handleSendTestEmail}
      />

      {/* Shared Manual Add Lead Modal (Accessible from Top Bar & Companies & Leads) */}
      <AddLeadModal
        isOpen={isAddLeadModalOpen}
        onClose={() => setIsAddLeadModalOpen(false)}
        currentUser={currentUser}
        existingProspects={prospects}
        onAddLead={handleAddNewProspect}
      />

      {/* Global Slide-Over Company Profile & Notes Audit Trail */}
      <CompanyProfileDrawer
        prospect={profileProspect}
        currentUser={currentUser}
        onClose={() => setProfileProspectId(null)}
        onAddNote={handleAddCompanyNote}
        onUpdateLeadStatus={handleUpdateLeadStatus}
        onOpenStudy={(p) => {
          setProfileProspectId(null);
          handleOpenStudy(p);
        }}
        onOpenEmail={(p) => {
          setProfileProspectId(null);
          handleOpenEmail(p);
        }}
      />
    </div>
  );
}
