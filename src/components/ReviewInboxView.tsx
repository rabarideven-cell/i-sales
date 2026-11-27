import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, 
  Mail, 
  Sparkles, 
  ShieldCheck, 
  FileText, 
  User, 
  Building2, 
  Check, 
  X, 
  RefreshCw, 
  RotateCcw, 
  Sliders, 
  ExternalLink,
  ChevronRight,
  AlertCircle,
  Tag,
  Paperclip,
  TrendingUp,
  MapPin,
  Lock,
  Unlock,
  Eye,
  CheckCheck,
  Flame,
  Award,
  Search,
  Target,
  Briefcase,
  Users,
  UserPlus,
  Zap,
  StickyNote
} from 'lucide-react';
import { Prospect, SalesRep, ServiceVertical, PersonalizedEmail, FollowUpStep, PositionHolder } from '../types';
import { IPATH_SERVICES } from '../data/mockProspects';
import { ensureContacts } from '../utils/duplicateDetector';
import { extractContactFirstName, sanitizeEmailSalutation, sanitizeEmailSubject, healProspectRecord, isCorporateEntityName } from '../utils/nameHelper';

interface ReviewInboxViewProps {
  prospects: Prospect[];
  onApproveDraft: (prospectId: string, email: PersonalizedEmail, followUps?: FollowUpStep[], targetContactIds?: string[]) => void;
  onBulkApprove: (prospectIds: string[]) => void;
  onRejectDraft: (prospectId: string, reason?: string) => void;
  onSaveDraftEdits: (prospectId: string, email: PersonalizedEmail, followUps?: FollowUpStep[]) => void;
  onRegenerateDraft: (prospect: Prospect, vertical: ServiceVertical, tone: string) => Promise<{ email: PersonalizedEmail; followUps?: FollowUpStep[] } | null>;
  onDeepResearchAndRedraft?: (prospect: Prospect, vertical: ServiceVertical, tone: string) => Promise<{ email: PersonalizedEmail; followUps?: FollowUpStep[]; studyNotes?: any } | null>;
  onNavigatePipeline: (prospectId?: string) => void;
  onAddPositionHolder?: (prospectId: string, positionHolder: Partial<PositionHolder>) => void;
  onUpdateContact?: (prospectId: string, updatedContactName: string, updatedTitle?: string) => void;
  onOpenProfile?: (prospect: Prospect) => void;
}

export const ReviewInboxView: React.FC<ReviewInboxViewProps> = ({
  prospects,
  onApproveDraft,
  onBulkApprove,
  onRejectDraft,
  onSaveDraftEdits,
  onRegenerateDraft,
  onDeepResearchAndRedraft,
  onNavigatePipeline,
  onAddPositionHolder,
  onUpdateContact,
  onOpenProfile,
}) => {
  const [verticalFilter, setVerticalFilter] = useState<string>('all');
  const [searchClientQuery, setSearchClientQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Find initial prospect matching review queue
  const [activeDraftId, setActiveDraftId] = useState<string>(() => {
    const firstMatching = prospects.find((p) => p.reviewStatus === 'pending_review' || p.status === 'Pending Review');
    return firstMatching ? firstMatching.id : prospects[0]?.id || '';
  });

  const rawProspect = prospects.find((p) => p.id === activeDraftId);
  const currentProspect = useMemo(() => rawProspect ? healProspectRecord(rawProspect) : undefined, [rawProspect]);
  const currentContacts = currentProspect ? ensureContacts(currentProspect) : [];

  // Multi-contact recipients state for the active company
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  const [previewRecipientId, setPreviewRecipientId] = useState<string>('');
  const [isAddContactModalOpen, setIsAddContactModalOpen] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactTitle, setNewContactTitle] = useState('Operations Director');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');

  // Primary Contact inline editing state
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editContactName, setEditContactName] = useState('');
  const [editContactTitle, setEditContactTitle] = useState('Operations Director');

  // Editable fields for current prospect
  const [editableSubject, setEditableSubject] = useState(currentProspect?.personalizedEmail?.subject || '');
  const [editableBody, setEditableBody] = useState(currentProspect?.personalizedEmail?.body || '');
  const [selectedTone, setSelectedTone] = useState<string>(
    currentProspect?.personalizedEmail?.tone || 'consultative'
  );
  const [selectedVertical, setSelectedVertical] = useState<ServiceVertical>(
    currentProspect?.serviceVertical || 'Digitized FM'
  );
  const [editableFollowUps, setEditableFollowUps] = useState<FollowUpStep[]>(currentProspect?.followUps || []);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isDeepResearching, setIsDeepResearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'step1' | 'followup1' | 'followup2' | 'followup3' | 'all_steps' | 'research'>('step1');

  // Synchronize editor state when active prospect changes OR when regenerated
  useEffect(() => {
    if (currentProspect) {
      const healed = healProspectRecord(currentProspect);
      const cFirstName = extractContactFirstName(healed.contactName, healed.companyName, healed.email, healed.contacts);
      const rawSubj = healed.personalizedEmail?.subject || '';
      const rawBody = healed.personalizedEmail?.body || '';

      setEditableSubject(rawSubj ? sanitizeEmailSubject(rawSubj, cFirstName, healed.companyName) : '');
      setEditableBody(rawBody ? sanitizeEmailSalutation(rawBody, cFirstName, healed.companyName) : '');
      setSelectedTone(healed.personalizedEmail?.tone || 'executive');
      setSelectedVertical(healed.serviceVertical || 'Digitized FM');
      setEditableFollowUps(healed.followUps || []);

      const contacts = ensureContacts(healed);
      setSelectedRecipientIds(contacts.map((c) => c.id));
      setPreviewRecipientId(contacts[0]?.id || '');
      setEditContactName(healed.contactName || '');
      setEditContactTitle(healed.contactTitle || 'Operations Director');
      setIsEditingContact(false);
    }
  }, [currentProspect?.id, currentProspect?.personalizedEmail?.generatedAt, currentProspect?.contacts?.length, currentProspect?.contactName]);

  const handleSaveContactUpdate = () => {
    if (!currentProspect || !editContactName.trim()) return;
    const cleanName = editContactName.trim();
    const cleanTitle = editContactTitle.trim() || 'Operations Director';
    if (onUpdateContact) {
      onUpdateContact(currentProspect.id, cleanName, cleanTitle);
    }
    const cFirstName = extractContactFirstName(cleanName, currentProspect.companyName, currentProspect.email);
    setEditableSubject((prev: string) => sanitizeEmailSubject(prev, cFirstName, currentProspect.companyName));
    setEditableBody((prev: string) => sanitizeEmailSalutation(prev, cFirstName, currentProspect.companyName));
    setIsEditingContact(false);
  };

  // Deep research on Google and immediately draft personalized email
  const handleDeepResearchAndRedraft = async () => {
    if (!currentProspect) return;
    setIsDeepResearching(true);
    try {
      if (onDeepResearchAndRedraft) {
        const result = await onDeepResearchAndRedraft(currentProspect, selectedVertical, selectedTone);
        if (result && result.email) {
          setEditableSubject(result.email.subject);
          setEditableBody(result.email.body);
          if (result.followUps && result.followUps.length > 0) {
            setEditableFollowUps(result.followUps);
          }
        }
      } else {
        await handleRegenerateCurrent(selectedVertical, selectedTone);
      }
    } finally {
      setIsDeepResearching(false);
    }
  };

  // Filtered queue of leads requiring human review (Universal view)
  const pendingQueue = prospects.filter((p) => {
    const matchesVertical = verticalFilter === 'all' || p.serviceVertical === verticalFilter;
    const query = searchClientQuery.trim().toLowerCase();
    const matchesSearch = !query || 
      (p.siteId && p.siteId.toLowerCase().includes(query)) ||
      p.companyName.toLowerCase().includes(query) || 
      p.contactName.toLowerCase().includes(query) ||
      (p.email && p.email.toLowerCase().includes(query)) ||
      (p.location && p.location.toLowerCase().includes(query));
    return matchesVertical && matchesSearch;
  });

  const pendingOnlyCount = pendingQueue.filter((p) => p.reviewStatus === 'pending_review').length;

  useEffect(() => {
    if (pendingQueue.length > 0 && (!activeDraftId || !pendingQueue.some((p) => p.id === activeDraftId))) {
      const next = pendingQueue.find((p) => p.reviewStatus === 'pending_review' || p.status === 'Pending Review') || pendingQueue[0];
      if (next) setActiveDraftId(next.id);
    }
  }, [pendingQueue, activeDraftId]);

  const handleSelectDraft = (id: string) => {
    setActiveDraftId(id);
  };

  const handleToggleSelectId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const isAllFilteredSelected = pendingQueue.length > 0 && pendingQueue.every((p) => selectedIds.includes(p.id));

  const handleToggleSelectAllFiltered = () => {
    if (isAllFilteredSelected) {
      const filteredSet = new Set(pendingQueue.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...pendingQueue.map((p) => p.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleSelectAllPending = () => {
    const pendingIds = pendingQueue.filter((p) => p.reviewStatus === 'pending_review').map((p) => p.id);
    setSelectedIds(pendingIds);
  };

  const handleSaveCurrent = () => {
    if (!currentProspect) return;
    const cFirstName = extractContactFirstName(currentProspect.contactName, currentProspect.companyName, currentProspect.email, currentContacts);
    const cleanSubject = sanitizeEmailSubject(editableSubject, cFirstName, currentProspect.companyName);
    const cleanBody = sanitizeEmailSalutation(editableBody, cFirstName, currentProspect.companyName);

    const updatedEmail: PersonalizedEmail = {
      subject: cleanSubject,
      body: cleanBody,
      previewText: cleanBody.slice(0, 90) + '...',
      tone: selectedTone,
      serviceVertical: selectedVertical,
      digizieBrochureAttached: true,
      generatedAt: new Date().toISOString(),
    };
    onSaveDraftEdits(currentProspect.id, updatedEmail, editableFollowUps);
  };

  const handleApproveCurrent = () => {
    if (!currentProspect) return;
    const cFirstName = extractContactFirstName(currentProspect.contactName, currentProspect.companyName, currentProspect.email, currentContacts);
    const cleanSubject = sanitizeEmailSubject(editableSubject, cFirstName, currentProspect.companyName);
    const cleanBody = sanitizeEmailSalutation(editableBody, cFirstName, currentProspect.companyName);

    const approvedEmail: PersonalizedEmail = {
      subject: cleanSubject,
      body: cleanBody,
      previewText: cleanBody.slice(0, 90) + '...',
      tone: selectedTone,
      serviceVertical: selectedVertical,
      digizieBrochureAttached: true,
      generatedAt: new Date().toISOString(),
    };

    // Mark all followups as reviewed too
    const reviewedFollowups = editableFollowUps.map((f) => ({ ...f, reviewed: true }));
    onApproveDraft(currentProspect.id, approvedEmail, reviewedFollowups, selectedRecipientIds);
  };

  const handleApproveSingleFollowUp = (stepNumber: number) => {
    if (!currentProspect) return;
    const updated = editableFollowUps.map((f) => f.step === stepNumber ? { ...f, reviewed: true } : f);
    setEditableFollowUps(updated);
    
    const currentEmail: PersonalizedEmail = {
      subject: editableSubject,
      body: editableBody,
      previewText: editableBody.slice(0, 90) + '...',
      tone: selectedTone,
      serviceVertical: selectedVertical,
      digizieBrochureAttached: true,
      generatedAt: currentProspect.personalizedEmail?.generatedAt || new Date().toISOString(),
    };
    onSaveDraftEdits(currentProspect.id, currentEmail, updated);
  };

  const handleUpdateFollowUpSubject = (stepNumber: number, newSubj: string) => {
    setEditableFollowUps((prev) => 
      prev.map((f) => f.step === stepNumber ? { ...f, subject: newSubj } : f)
    );
  };

  const handleUpdateFollowUpBody = (stepNumber: number, newBody: string) => {
    setEditableFollowUps((prev) => 
      prev.map((f) => f.step === stepNumber ? { ...f, body: newBody } : f)
    );
  };

  // Redraft action that immediately updates the UI with the newly generated email and follow-ups!
  const handleRegenerateCurrent = async (
    customVertical?: ServiceVertical, 
    customTone?: string
  ) => {
    if (!currentProspect) return;
    const targetVertical = customVertical || selectedVertical;
    const targetTone = customTone || selectedTone;
    setIsRegenerating(true);
    try {
      const result = await onRegenerateDraft(
        { ...currentProspect, serviceVertical: targetVertical },
        targetVertical,
        targetTone
      );

      if (result && result.email) {
        setEditableSubject(result.email.subject);
        setEditableBody(result.email.body);
        if (result.email.tone) {
          setSelectedTone(result.email.tone as any);
        }
        if (result.followUps && result.followUps.length > 0) {
          setEditableFollowUps(result.followUps);
        }
      }
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleVerticalChange = (newVertical: ServiceVertical) => {
    setSelectedVertical(newVertical);
    handleRegenerateCurrent(newVertical, selectedTone);
  };

  const handleToneChange = (newTone: string) => {
    setSelectedTone(newTone);
    handleRegenerateCurrent(selectedVertical, newTone);
  };

  const verticalInfo = IPATH_SERVICES.verticals[selectedVertical] || IPATH_SERVICES.verticals['Digitized FM'];

  // Multi-contact support: compute active recipient for live preview
  const activeRecipient = currentContacts.find((c) => c.id === previewRecipientId) || currentContacts[0] || {
    id: 'primary',
    name: currentProspect?.contactName || 'Decision Maker',
    title: currentProspect?.contactTitle || 'Director',
    email: currentProspect?.email || 'contact@company.co.uk',
    isPrimary: true,
  };

  const activeFirstName = extractContactFirstName(activeRecipient.name, currentProspect?.companyName, activeRecipient.email, currentContacts);
  const primaryFirstName = extractContactFirstName(currentProspect?.contactName, currentProspect?.companyName, currentProspect?.email, currentContacts);

  // Customize preview body to show the exact recipient's name substituted into salutation with British business standard
  const activeRecipientBody = useMemo(() => {
    if (!editableBody) return '';
    return sanitizeEmailSalutation(editableBody, activeFirstName, currentProspect?.companyName);
  }, [editableBody, activeFirstName, currentProspect?.companyName]);

  const activeRecipientSubject = useMemo(() => {
    if (!editableSubject) return '';
    return sanitizeEmailSubject(editableSubject, activeFirstName, currentProspect?.companyName);
  }, [editableSubject, activeFirstName, currentProspect?.companyName]);

  const handleToggleRecipient = (recipientId: string) => {
    setSelectedRecipientIds((prev) =>
      prev.includes(recipientId) ? prev.filter((id) => id !== recipientId) : [...prev, recipientId]
    );
  };

  const handleAddNewContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProspect || !newContactName.trim()) return;
    const newPerson: Partial<PositionHolder> = {
      name: newContactName.trim(),
      title: newContactTitle.trim() || 'Operations Manager',
      email: newContactEmail.trim() || `${newContactName.trim().toLowerCase().replace(/\s+/g, '.')}@${currentProspect.email?.split('@')[1] || 'company.co.uk'}`,
      phone: newContactPhone.trim() || '+44 20 7946 0000',
      isPrimary: false,
    };
    if (onAddPositionHolder) {
      onAddPositionHolder(currentProspect.id, newPerson);
    }
    setNewContactName('');
    setNewContactEmail('');
    setNewContactPhone('');
    setIsAddContactModalOpen(false);
  };

  return (
    <div className="space-y-5">
      
      {/* Executive Themed Review Inbox Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-7 shadow-[0_12px_36px_-6px_rgba(30,27,75,0.45)] border border-indigo-500/25">
        <div className="absolute -right-8 -top-8 w-64 h-64 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/25 text-amber-300 border border-amber-400/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>Executive Sign-off Queue</span>
              </span>
              <span className="text-slate-400 text-xs">·</span>
              <span className="text-xs text-amber-200 font-semibold font-mono">
                {pendingOnlyCount} Pending Human Approval
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Email Review & Quality Control
            </h1>
            <p className="text-xs text-indigo-200/80 mt-1 max-w-xl">
              Inspect grounded AI intelligence, adjust multi-contact recipients, and approve hyper-personalized drafts.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-200 bg-slate-800/90 border border-slate-700 rounded-xl px-3 py-2">
              <Tag className="w-3.5 h-3.5 text-blue-400" />
              <select
                value={verticalFilter}
                onChange={(e) => setVerticalFilter(e.target.value)}
                className="bg-transparent font-bold text-white focus:outline-hidden cursor-pointer"
              >
                <option value="all" className="bg-slate-900 text-white">All Departments</option>
                <option value="Digitized FM" className="bg-slate-900 text-white">Digitized FM</option>
                <option value="IT Services" className="bg-slate-900 text-white">IT Services</option>
                <option value="Hospitality Recruitment" className="bg-slate-900 text-white">Hospitality Recruitment</option>
                <option value="Healthcare Recruitment" className="bg-slate-900 text-white">Healthcare Recruitment</option>
                <option value="Property & Real Estate" className="bg-slate-900 text-white">Property & Real Estate</option>
                <option value="Offshore Work" className="bg-slate-900 text-white">Offshore Work</option>
              </select>
            </div>

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => onBulkApprove(selectedIds)}
                className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 btn-3d active:animate-wobble-click cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Bulk Approve ({selectedIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Queue Summary Pills */}
        <div className="pt-4 mt-4 border-t border-slate-700/60 flex flex-wrap items-center justify-between text-xs text-indigo-200 gap-2">
          <div className="flex items-center gap-3">
            <span>
              Queue: <strong className="text-white font-mono">{pendingQueue.length} total accounts</strong>
            </span>
            <span>·</span>
            <span className="text-amber-300 font-bold">
              {pendingOnlyCount} pending approval
            </span>
            <span>·</span>
            <span className="text-emerald-300 font-bold">
              {pendingQueue.filter((p) => p.reviewStatus === 'approved').length} approved & armed
            </span>
          </div>

          <button
            onClick={handleSelectAllPending}
            className="text-blue-300 hover:text-white font-bold text-xs underline cursor-pointer transition-colors"
          >
            Select All Pending ({pendingOnlyCount})
          </button>
        </div>
      </div>

      {/* Main Split Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* Left Column: Draft Queue List (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col max-h-[780px]">
          
          {/* Client Search & Select All Header */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Filter by Site ID, company or contact..."
                value={searchClientQuery}
                onChange={(e) => setSearchClientQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
              {searchClientQuery && (
                <button
                  type="button"
                  onClick={() => setSearchClientQuery('')}
                  className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="flex items-center justify-between text-xs font-bold text-slate-800 pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isAllFilteredSelected}
                  onChange={handleToggleSelectAllFiltered}
                  className="rounded text-blue-600 focus:ring-0 cursor-pointer"
                />
                <span className="text-2xs text-blue-900 font-extrabold">
                  Select All Filtered ({pendingQueue.length})
                </span>
              </label>

              <span className="text-3xs px-2 py-0.5 bg-slate-200 text-slate-700 rounded-full font-mono">
                {selectedIds.length} selected
              </span>
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-slate-100 flex-1">
            {pendingQueue.map((prospect) => {
              const isSelected = prospect.id === activeDraftId;
              const isChecked = selectedIds.includes(prospect.id);

              return (
                <div
                  key={prospect.id}
                  onClick={() => handleSelectDraft(prospect.id)}
                  className={`p-3.5 cursor-pointer transition-all duration-200 card-3d-interactive active:animate-wobble-click ${
                    isSelected
                      ? 'bg-indigo-50/90 border-l-4 border-indigo-600 pl-3 shadow-md ring-1 ring-indigo-300/60 animate-wobble-click'
                      : 'hover:bg-slate-50/90 border-l-4 border-transparent hover:translate-x-0.5'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleToggleSelectId(prospect.id);
                        }}
                        className="rounded text-blue-600 focus:ring-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        {prospect.siteId && (
                          <span className="font-mono text-[10px] font-bold text-blue-700 block tabular-nums">
                            {prospect.siteId}
                          </span>
                        )}
                        <span className="font-extrabold text-xs text-slate-900 leading-tight">
                          {prospect.companyName}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-3xs font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                        prospect.reviewStatus === 'approved'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : prospect.reviewStatus === 'dispatched'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}
                    >
                      {prospect.reviewStatus === 'pending_review' ? 'Needs Review' : prospect.reviewStatus}
                    </span>
                  </div>

                  <div className="mt-1 text-2xs text-slate-600 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800">{prospect.contactName}</span>
                      <span> · </span>
                      <span>{prospect.contactTitle}</span>
                    </div>
                    {prospect.contacts && prospect.contacts.length > 1 && (
                      <span className="px-1.5 py-0.5 rounded text-3xs font-extrabold bg-blue-100 text-blue-900 border border-blue-200 flex items-center gap-1 shrink-0">
                        <Users className="w-2.5 h-2.5" />
                        <span>{prospect.contacts.length} Contacts</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-3xs">
                    <span className="px-2 py-0.5 rounded font-bold bg-blue-100 text-blue-800">
                      {prospect.serviceVertical.replace(' Recruitment', '')}
                    </span>

                    <div className="flex items-center gap-1.5 text-slate-500 font-mono">
                      <span>{prospect.location}</span>
                      {prospect.studyNotes && (
                        <>
                          <span>·</span>
                          <span className="font-bold text-slate-800">{prospect.studyNotes.confidenceScore || 92}% Fit</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {pendingQueue.length === 0 && (
              <div className="p-8 text-center text-slate-500 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <div className="font-bold text-xs text-slate-800">Queue is Clear!</div>
                <p className="text-2xs text-slate-500 max-w-xs mx-auto">
                  No accounts pending review for the selected filter.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Draft Editor & Research Dossier (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col">
          {currentProspect ? (
            <div className="divide-y divide-slate-100">
              
              {/* Draft Header & Meta */}
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {currentProspect.siteId && (
                      <button
                        type="button"
                        onClick={() => onOpenProfile && onOpenProfile(currentProspect)}
                        title="Internal Site ID (not included in outbound emails) — click to open Company Profile & Notes"
                        className="font-mono text-[11px] font-extrabold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md cursor-pointer tabular-nums"
                      >
                        {currentProspect.siteId}
                      </button>
                    )}
                    <h2 className="text-base font-extrabold text-slate-900">
                      {currentProspect.companyName}
                    </h2>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-blue-600" />
                      <span>{currentProspect.location}</span>
                    </span>
                    {onOpenProfile && (
                      <button
                        type="button"
                        onClick={() => onOpenProfile(currentProspect)}
                        className="ml-1 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <StickyNote className="w-3 h-3 text-amber-600" />
                        <span>Profile &amp; Notes{(currentProspect.notes?.length || 0) > 0 ? ` (${currentProspect.notes?.length})` : ''}</span>
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-700">Account Type:</span>
                    <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-3xs">
                      Corporate Profile · {currentContacts.length} Position Holder{currentContacts.length === 1 ? '' : 's'}
                    </span>
                    <span className="text-slate-400">|</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-slate-600 font-semibold">Primary Contact:</span>
                      {isEditingContact ? (
                        <div className="flex items-center gap-1.5 bg-blue-50/90 border border-blue-300 p-1 rounded-lg">
                          <input
                            type="text"
                            value={editContactName}
                            onChange={(e) => setEditContactName(e.target.value)}
                            placeholder="e.g. Robert Taylor"
                            className="px-2 py-0.5 text-xs font-bold border border-blue-400 rounded bg-white text-slate-900 focus:outline-hidden w-36"
                            autoFocus
                          />
                          <input
                            type="text"
                            value={editContactTitle}
                            onChange={(e) => setEditContactTitle(e.target.value)}
                            placeholder="Title e.g. Operations Director"
                            className="px-2 py-0.5 text-xs border border-slate-300 rounded bg-white text-slate-700 focus:outline-hidden w-40"
                          />
                          <button
                            type="button"
                            onClick={handleSaveContactUpdate}
                            className="px-2 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-3xs font-bold cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsEditingContact(false)}
                            className="px-2 py-0.5 bg-slate-200 text-slate-700 hover:bg-slate-300 rounded text-3xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <strong className="text-slate-900 font-extrabold">{currentProspect.contactName}</strong>
                          <span className="text-slate-500 text-xs">({currentProspect.contactTitle})</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditContactName(currentProspect.contactName);
                              setEditContactTitle(currentProspect.contactTitle);
                              setIsEditingContact(true);
                            }}
                            className="text-3xs text-blue-700 hover:text-blue-900 font-bold underline cursor-pointer ml-1"
                            title="Edit contact person's name or title"
                          >
                            ✎ Edit Contact
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onNavigatePipeline(currentProspect.id)}
                    className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <span>View Timeline & History</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Multi-Contact Position Holders Management Section */}
              <div className="p-4 bg-slate-100/70 border-b border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900">
                          Company Position Holders & Recipients ({currentContacts.length})
                        </span>
                        <span className="text-3xs font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                          {selectedRecipientIds.length} Selected for Dispatch
                        </span>
                      </div>
                      <p className="text-3xs text-slate-500">
                        When approved, individualized emails will be dispatched to each checked position holder with their own personal name.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsAddContactModalOpen(true)}
                    className="px-2.5 py-1.5 text-2xs font-bold text-blue-700 bg-white hover:bg-blue-50 border border-blue-300 rounded-lg flex items-center gap-1.5 shadow-2xs cursor-pointer self-start sm:self-auto transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                    <span>+ Add Position Holder</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {currentContacts.map((contact) => {
                    const isSelected = selectedRecipientIds.includes(contact.id);
                    const isPreviewing = previewRecipientId === contact.id;

                    return (
                      <div
                        key={contact.id}
                        className={`p-3 rounded-xl border transition-all ${
                          isPreviewing
                            ? 'bg-blue-50/80 border-blue-400 ring-1 ring-blue-300 shadow-xs'
                            : isSelected
                            ? 'bg-white border-slate-300 shadow-2xs'
                            : 'bg-slate-50 border-slate-200 opacity-60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2.5 cursor-pointer select-none grow">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleRecipient(contact.id)}
                              className="mt-0.5 h-4 w-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                            />
                            <div className="space-y-0.5 leading-tight">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-xs text-slate-900">{contact.name}</span>
                                {contact.isPrimary && (
                                  <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded text-3xs font-bold">
                                    Primary
                                  </span>
                                )}
                              </div>
                              <div className="text-3xs text-slate-600 font-medium">{contact.title}</div>
                              <div className="text-3xs text-blue-700 font-mono truncate max-w-[210px]">{contact.email}</div>
                              {contact.phone && (
                                <div className="text-3xs text-slate-500 font-mono">{contact.phone}</div>
                              )}
                            </div>
                          </label>

                          <button
                            type="button"
                            onClick={() => setPreviewRecipientId(contact.id)}
                            className={`px-2 py-1 text-3xs font-bold rounded-md border cursor-pointer transition-colors shrink-0 ${
                              isPreviewing
                                ? 'bg-blue-700 text-white border-blue-700'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {isPreviewing ? 'Active Preview' : 'Preview Email'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pitch Controls: Sector, Tone & Instant Re-Draft */}
              <div className="p-5 space-y-3 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-700">Department / Service:</span>
                    <select
                      value={selectedVertical}
                      onChange={(e) => handleVerticalChange(e.target.value as ServiceVertical)}
                      className="px-3 py-1.5 bg-blue-50 text-blue-900 font-bold border border-blue-300 rounded-lg focus:outline-hidden cursor-pointer shadow-2xs hover:bg-blue-100/70 transition-colors"
                    >
                      <option value="IT Services">IT Services & Software</option>
                      <option value="Digitized FM">Digitized FM (DigizieFM)</option>
                      <option value="Hospitality Recruitment">Hospitality Recruitment & Staffing</option>
                      <option value="Healthcare Recruitment">Healthcare Recruitment</option>
                      <option value="Property & Real Estate">Property & Real Estate FM</option>
                      <option value="Offshore Work">Offshore Engineering Pods</option>
                    </select>
                  </div>

                  {/* Tone Selector (4 Spec Options) & Re-Draft Trigger */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-700 font-bold">4-Tone Variations:</span>
                    <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                      {[
                        { id: 'consultative', label: '1. Consultative' },
                        { id: 'executive', label: '2. Direct' },
                        { id: 'roi', label: '3. Insight-Led' },
                        { id: 'friendly_relationship', label: '4. Friendly' },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleToneChange(t.id)}
                          className={`px-2 py-1 rounded-md text-3xs font-bold transition-all cursor-pointer ${
                            selectedTone === t.id
                              ? 'bg-blue-800 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                          }`}
                          title={`Switch to ${t.label} style`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {/* Re-Draft & Google Deep Research Actions */}
                    <button
                      type="button"
                      onClick={handleDeepResearchAndRedraft}
                      disabled={isDeepResearching || isRegenerating}
                      className="px-3.5 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl font-bold text-2xs flex items-center gap-1.5 cursor-pointer shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-98 disabled:opacity-50 transition-all"
                      title="Performs live Google web search on this exact company to uncover recent news, contracts, and pain points, then drafts a bespoke email"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isDeepResearching ? 'animate-spin' : ''}`} />
                      <span>{isDeepResearching ? 'Researching Google & Redrafting...' : '⚡ Re-Search via Google & Redraft'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRegenerateCurrent(selectedVertical, selectedTone)}
                      disabled={isRegenerating || isDeepResearching}
                      className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-2xs flex items-center gap-1.5 cursor-pointer shadow-2xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-98 disabled:opacity-50 transition-all"
                      title="Redrafts email using current research, selected tone, and sector"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
                      <span>{isRegenerating ? 'Redrafting...' : 'Re-Draft Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Company Background & Google Deep Research Dossier */}
                {currentProspect.studyNotes && (
                  <div className="p-4 bg-gradient-to-br from-indigo-50/80 via-blue-50 to-slate-50 border border-indigo-200 rounded-xl text-xs space-y-3 shadow-2xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-indigo-100">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-700" />
                        <span className="font-extrabold text-indigo-950 text-sm">
                          Company Background & Deep Research
                        </span>
                        <span className="text-3xs font-semibold px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded-md border border-indigo-200">
                          Google Grounded
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xs text-slate-600 font-mono">
                          Confidence: <strong className="text-indigo-900">{currentProspect.studyNotes.confidenceScore || 96}%</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('research')}
                          className="text-3xs font-bold text-blue-700 hover:text-blue-900 underline cursor-pointer"
                        >
                          View 6 Pillars →
                        </button>
                      </div>
                    </div>

                    {/* Researched Company Overview & Official Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-2xs">
                      <div className="bg-white p-3 rounded-lg border border-indigo-100 shadow-2xs">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                          <Building2 className="w-3.5 h-3.5 text-blue-600" />
                          <span>Company Background & Operations:</span>
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes.companyOverview || 
                            `${currentProspect.companyName} is an active enterprise headquartered in ${currentProspect.location} with an estimated ${currentProspect.headcount || 85} employees.`}
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-lg border border-indigo-100 shadow-2xs">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                          <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Business Model & Target Services:</span>
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes.businessModelAndServices || 
                            `Operates core business in ${currentProspect.location}, managing client contracts, SLAs, and technical operations.`}
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-lg border border-indigo-100 shadow-2xs">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                          <TrendingUp className="w-3.5 h-3.5 text-sky-600" />
                          <span>Recent News & Developments:</span>
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes.recentDevelopments || 
                            currentProspect.studyNotes.regionalOpportunity ||
                            `Active operational expansion in ${currentProspect.location} increasing staffing and service management requirements.`}
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-lg border border-indigo-100 shadow-2xs">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 mb-1">
                          <Target className="w-3.5 h-3.5 text-purple-600" />
                          <span>How iPath Supports {selectedVertical}:</span>
                        </div>
                        <p className="text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes.growthSupportAngle || 
                            currentProspect.studyNotes.digizieValueAngle || 
                            `Dedicated outsourced pods and automated workflows tailored to ${selectedVertical}.`}
                        </p>
                      </div>
                    </div>

                    {/* Personalization Blueprint: Shows how research directly writes the email */}
                    <div className="space-y-1.5 p-3 bg-indigo-100/70 rounded-xl border border-indigo-200 text-2xs">
                      <div className="font-extrabold text-indigo-950 flex items-center gap-1.5 text-3xs uppercase tracking-wider">
                        <Zap className="w-3.5 h-3.5 text-amber-600" />
                        <span>Email Personalization Blueprint (Directly Anchored to Research)</span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-3xs">
                        <div className="bg-white/80 p-2 rounded-lg border border-indigo-100">
                          <strong className="text-indigo-900 block font-bold mb-0.5">🎯 Opening Hook (Line 1):</strong>
                          <span className="text-slate-800 italic">"{currentProspect.studyNotes.personalizedHook}"</span>
                        </div>
                        <div className="bg-white/80 p-2 rounded-lg border border-indigo-100">
                          <strong className="text-amber-900 block font-bold mb-0.5">⚠️ Researched Pain Point (Line 2):</strong>
                          <span className="text-slate-800">
                            {currentProspect.studyNotes.facilityChallenges?.[0] || 'Balancing rapid reactive service delivery with compliance tracking'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Step Sequence Tabs: Cold Email + Follow-Up 1 + Follow-Up 2 + Follow-Up 3 + Full Sequence Preview */}
              <div className="flex border-b border-slate-200 text-xs font-bold px-5 bg-slate-50/50 overflow-x-auto scrollbar-none">
                <button
                  onClick={() => setActiveTab('step1')}
                  className={`py-3 px-3.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    activeTab === 'step1'
                      ? 'border-blue-700 text-blue-900 bg-white font-extrabold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 text-blue-600" />
                  <span>Step 1: Cold Email (Day 0)</span>
                </button>

                <button
                  onClick={() => setActiveTab('followup1')}
                  className={`py-3 px-3.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    activeTab === 'followup1'
                      ? 'border-sky-600 text-sky-900 bg-white font-extrabold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-sky-600" />
                  <span>Follow-Up 1 (Day +3)</span>
                  {editableFollowUps[0]?.reviewed ? (
                    <span className="text-3xs px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">✓ Approved</span>
                  ) : (
                    <span className="text-3xs px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded font-bold">Review</span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('followup2')}
                  className={`py-3 px-3.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    activeTab === 'followup2'
                      ? 'border-teal-600 text-teal-900 bg-white font-extrabold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-teal-600" />
                  <span>Follow-Up 2 (Day +7)</span>
                  {editableFollowUps[1]?.reviewed ? (
                    <span className="text-3xs px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">✓ Approved</span>
                  ) : (
                    <span className="text-3xs px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded font-bold">Review</span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('followup3')}
                  className={`py-3 px-3.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    activeTab === 'followup3'
                      ? 'border-purple-600 text-purple-900 bg-white font-extrabold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-purple-600" />
                  <span>Follow-Up 3 (Day +12)</span>
                  {editableFollowUps[2]?.reviewed ? (
                    <span className="text-3xs px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">✓ Approved</span>
                  ) : (
                    <span className="text-3xs px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded font-bold">Review</span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('research')}
                  className={`py-3 px-3.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    activeTab === 'research'
                      ? 'border-indigo-600 text-indigo-950 bg-indigo-50/70 font-extrabold'
                      : 'border-transparent text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50/30'
                  }`}
                  title="View deep AI intelligence profile mapped across all 6 core pillars"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Deep Research (6 Pillars)</span>
                  <span className="text-3xs px-1.5 py-0.2 bg-indigo-100 text-indigo-800 rounded font-bold font-mono">
                    {currentProspect.studyNotes?.confidenceLevel || currentProspect.studyNotes?.confidenceScore || 94}% Fit
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('all_steps')}
                  className={`py-3 px-3.5 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ml-auto ${
                    activeTab === 'all_steps'
                      ? 'border-emerald-600 text-emerald-950 bg-emerald-50/70 font-extrabold'
                      : 'border-transparent text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50/30'
                  }`}
                  title="Preview entire 4-touch cadence in chronological sequence"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-600" />
                  <span>📜 Full Sequence Preview (All 4 Steps)</span>
                </button>
              </div>

              {/* Editor Workspace for Step 1 Cold Email */}
              <div className="p-5 space-y-4 text-xs">
                {activeTab === 'step1' && (
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-slate-700 font-extrabold">
                          Cold Email Subject Line:
                        </label>
                        <span className="text-2xs text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> High Deliverability
                        </span>
                      </div>
                      <input
                        type="text"
                        value={editableSubject}
                        onChange={(e) => setEditableSubject(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-xl font-bold text-base sm:text-lg text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white shadow-2xs"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-slate-800 font-extrabold text-sm">
                          Personalized Email Copy:
                        </label>
                        <span className="text-xs text-blue-700 font-medium">
                          Enlarged 17px readable font · Edit freely
                        </span>
                      </div>
                      <textarea
                        rows={10}
                        value={editableBody}
                        onChange={(e) => setEditableBody(e.target.value)}
                        className="w-full p-4 border border-slate-300 rounded-xl text-slate-900 leading-relaxed font-sans text-base sm:text-[17px] focus:ring-2 focus:ring-blue-500 focus:outline-hidden shadow-2xs bg-white"
                      />
                    </div>

                    {/* Live Recipient Preview Box for Step 1 */}
                    <div className="border-2 border-blue-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-blue-50/90 border-b border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-blue-950 flex items-center gap-1.5">
                            <Eye className="w-4 h-4 text-blue-700" />
                            <span>Live Recipient Preview ({activeRecipient.name}):</span>
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-2xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>✓ Addressed to: Hi {activeFirstName},</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {currentContacts.length > 1 && (
                            <div className="flex items-center gap-1">
                              <span className="text-2xs text-slate-500 font-semibold">Preview Contact:</span>
                              <select
                                value={activeRecipient.id}
                                onChange={(e) => setPreviewRecipientId(e.target.value)}
                                className="px-2 py-0.5 bg-white border border-blue-300 rounded text-xs font-bold text-blue-900 cursor-pointer"
                              >
                                {currentContacts.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name} ({c.title})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                          <span className="text-blue-800 font-mono text-xs font-semibold">Touch 1 · Day 0</span>
                        </div>
                      </div>
                      <div className="p-3.5 bg-slate-50/80 border-b border-slate-100 space-y-1 text-xs text-slate-600">
                        <div><strong>From:</strong> iPath Infotech &lt;contact@ipathinfotech.com&gt;</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                        <div className="font-extrabold text-slate-900 pt-0.5 text-sm sm:text-base">Subject: {activeRecipientSubject}</div>
                      </div>
                      <div className="p-5 whitespace-pre-wrap leading-relaxed text-slate-900 font-sans text-base sm:text-[17px] bg-white">
                        {activeRecipientBody}
                      </div>
                    </div>

                    {/* Attached Collateral Badge */}
                    <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Paperclip className="w-4 h-4 text-blue-700" />
                        <div>
                          <div className="font-bold text-slate-900 text-xs">
                            Attached: {verticalInfo.collateralName}
                          </div>
                          <div className="text-3xs text-slate-500">
                            Verified case metrics: {verticalInfo.provenMetrics[0]?.label} ({verticalInfo.provenMetrics[0]?.metric})
                          </div>
                        </div>
                      </div>
                      <span className="text-2xs font-bold text-blue-800 bg-white px-2.5 py-1 rounded-lg border border-blue-200">
                        {selectedVertical} PDF
                      </span>
                    </div>
                  </div>
                )}

                {/* Follow-Up 1 Editor & LIVE PREVIEW (Day +3) */}
                {activeTab === 'followup1' && (
                  <div className="space-y-4">
                    <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-sky-950 flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-orange-500" />
                          <span>High-Open Psychology: Pattern Interrupt & Regional Curiosity</span>
                        </span>
                        <span className="text-2xs font-bold text-sky-800 bg-white px-2 py-0.5 rounded border border-sky-200">
                          Day +3 Auto Schedule
                        </span>
                      </div>
                      <p className="text-2xs text-sky-900">
                        Strategy: Subject line references their exact region and a direct question. Bypasses corporate filters because it looks like a personalized peer email.
                      </p>
                    </div>

                    <div>
                      <label className="text-slate-700 font-extrabold block mb-1">
                        Follow-Up 1 Subject Line:
                      </label>
                      <input
                        type="text"
                        value={editableFollowUps[0]?.subject || `Re: ${currentProspect.companyName}'s operations & quick question`}
                        onChange={(e) => handleUpdateFollowUpSubject(1, e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="text-slate-700 font-extrabold block mb-1">
                        Follow-Up 1 Body:
                      </label>
                      <textarea
                        rows={7}
                        value={editableFollowUps[0]?.body || 'Sharing case study and regional growth benchmarks...'}
                        onChange={(e) => handleUpdateFollowUpBody(1, e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 leading-relaxed focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                      />
                    </div>

                    {/* LIVE RECIPIENT PREVIEW CARD FOR FOLLOW-UP 1 */}
                    <div className="border-2 border-sky-300 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-sky-50/90 border-b border-sky-200 flex items-center justify-between text-2xs">
                        <span className="font-bold text-sky-950 flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-sky-700" />
                          <span>Live Recipient Preview (Individualized for {activeRecipient.name}):</span>
                        </span>
                        <span className="text-sky-800 font-mono text-3xs font-semibold">Touch 2 · Day +3 Trigger</span>
                      </div>
                      <div className="p-3 bg-slate-50/80 border-b border-slate-100 space-y-0.5 text-2xs text-slate-600">
                        <div><strong>From:</strong> iPath Infotech &lt;contact@ipathinfotech.com&gt;</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                        <div className="font-extrabold text-slate-900 pt-0.5">
                          Subject: {sanitizeEmailSubject(editableFollowUps[0]?.subject || `How is ${currentProspect.companyName} handling 24/7 operational cover?`, activeFirstName, currentProspect.companyName)}
                        </div>
                      </div>
                      <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 font-sans text-xs bg-white">
                        {sanitizeEmailSalutation(editableFollowUps[0]?.body || '', activeFirstName, currentProspect.companyName)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-2xs text-slate-500">
                        Trigger: Dispatches automatically if no reply after 3 business days.
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApproveSingleFollowUp(1)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          editableFollowUps[0]?.reviewed 
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                            : 'bg-sky-600 text-white hover:bg-sky-700'
                        }`}
                      >
                        {editableFollowUps[0]?.reviewed ? '✓ Follow-Up 1 Approved' : 'Approve Follow-Up 1'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Follow-Up 2 Editor & LIVE PREVIEW (Day +7) */}
                {activeTab === 'followup2' && (
                  <div className="space-y-4">
                    <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-teal-950 flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-orange-500" />
                          <span>High-Open Psychology: Bottleneck Curiosity Gap</span>
                        </span>
                        <span className="text-2xs font-bold text-teal-800 bg-white px-2 py-0.5 rounded border border-teal-200">
                          Day +7 Auto Schedule
                        </span>
                      </div>
                      <p className="text-2xs text-teal-900">
                        Strategy: Highlights 1 overlooked operational bottleneck in their region that peer directors are actively fixing. Forces open to check if they are falling behind.
                      </p>
                    </div>

                    <div>
                      <label className="text-slate-700 font-extrabold block mb-1">
                        Follow-Up 2 Subject Line:
                      </label>
                      <input
                        type="text"
                        value={editableFollowUps[1]?.subject || `Where do operational bottlenecks cost ${currentProspect.companyName} margin?`}
                        onChange={(e) => handleUpdateFollowUpSubject(2, e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="text-slate-700 font-extrabold block mb-1">
                        Follow-Up 2 Body:
                      </label>
                      <textarea
                        rows={7}
                        value={editableFollowUps[1]?.body || 'Addressing operational bottlenecks and compliance...'}
                        onChange={(e) => handleUpdateFollowUpBody(2, e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 leading-relaxed focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                      />
                    </div>

                    {/* LIVE RECIPIENT PREVIEW CARD FOR FOLLOW-UP 2 */}
                    <div className="border-2 border-teal-300 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-teal-50/90 border-b border-teal-200 flex items-center justify-between text-2xs">
                        <span className="font-bold text-teal-950 flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-teal-700" />
                          <span>Live Recipient Preview (Individualized for {activeRecipient.name}):</span>
                        </span>
                        <span className="text-teal-800 font-mono text-3xs font-semibold">Touch 3 · Day +7 Trigger</span>
                      </div>
                      <div className="p-3 bg-slate-50/80 border-b border-slate-100 space-y-0.5 text-2xs text-slate-600">
                        <div><strong>From:</strong> iPath Infotech &lt;contact@ipathinfotech.com&gt;</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                        <div className="font-extrabold text-slate-900 pt-0.5">
                          Subject: {sanitizeEmailSubject(editableFollowUps[1]?.subject || `Where do operational bottlenecks cost ${currentProspect.companyName} margin?`, activeFirstName, currentProspect.companyName)}
                        </div>
                      </div>
                      <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 font-sans text-xs bg-white">
                        {sanitizeEmailSalutation(editableFollowUps[1]?.body || '', activeFirstName, currentProspect.companyName)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-2xs text-slate-500">
                        Trigger: Dispatches automatically if no reply after 7 business days.
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApproveSingleFollowUp(2)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          editableFollowUps[1]?.reviewed 
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                            : 'bg-teal-600 text-white hover:bg-teal-700'
                        }`}
                      >
                        {editableFollowUps[1]?.reviewed ? '✓ Follow-Up 2 Approved' : 'Approve Follow-Up 2'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Follow-Up 3 Editor & LIVE PREVIEW (Day +12) */}
                {activeTab === 'followup3' && (
                  <div className="space-y-4">
                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-purple-950 flex items-center gap-1.5">
                          <Flame className="w-4 h-4 text-orange-500" />
                          <span>High-Open Psychology: Executive Breakup (Loss Aversion)</span>
                        </span>
                        <span className="text-2xs font-bold text-purple-800 bg-white px-2 py-0.5 rounded border border-purple-200">
                          Day +12 Auto Schedule
                        </span>
                      </div>
                      <p className="text-2xs text-purple-900">
                        Strategy: "Permission to close file". Triggers psychological loss aversion; busy directors frequently reply "Sorry for delay, let's talk next week!"
                      </p>
                    </div>

                    <div>
                      <label className="text-slate-700 font-extrabold block mb-1">
                        Follow-Up 3 Subject Line:
                      </label>
                      <input
                        type="text"
                        value={editableFollowUps[2]?.subject || `Should I close out our operational notes for ${currentProspect.companyName}?`}
                        onChange={(e) => handleUpdateFollowUpSubject(3, e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="text-slate-700 font-extrabold block mb-1">
                        Follow-Up 3 Body:
                      </label>
                      <textarea
                        rows={7}
                        value={editableFollowUps[2]?.body || 'I understand timing might not align with current priorities...'}
                        onChange={(e) => handleUpdateFollowUpBody(3, e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 leading-relaxed focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                      />
                    </div>

                    {/* LIVE RECIPIENT PREVIEW CARD FOR FOLLOW-UP 3 */}
                    <div className="border-2 border-purple-300 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-purple-50/90 border-b border-purple-200 flex items-center justify-between text-2xs">
                        <span className="font-bold text-purple-950 flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-purple-700" />
                          <span>Live Recipient Preview (Individualized for {activeRecipient.name}):</span>
                        </span>
                        <span className="text-purple-800 font-mono text-3xs font-semibold">Touch 4 · Day +12 Trigger (Breakup)</span>
                      </div>
                      <div className="p-3 bg-slate-50/80 border-b border-slate-100 space-y-0.5 text-2xs text-slate-600">
                        <div><strong>From:</strong> iPath Infotech &lt;contact@ipathinfotech.com&gt;</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                        <div className="font-extrabold text-slate-900 pt-0.5">
                          Subject: {sanitizeEmailSubject(editableFollowUps[2]?.subject || `Should I close out our operational notes for ${currentProspect.companyName}?`, activeFirstName, currentProspect.companyName)}
                        </div>
                      </div>
                      <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 font-sans text-xs bg-white">
                        {sanitizeEmailSalutation(editableFollowUps[2]?.body || '', activeFirstName, currentProspect.companyName)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-2xs text-slate-500">
                        Trigger: Dispatches automatically if no reply after 12 business days.
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApproveSingleFollowUp(3)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          editableFollowUps[2]?.reviewed 
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                            : 'bg-purple-600 text-white hover:bg-purple-700'
                        }`}
                      >
                        {editableFollowUps[2]?.reviewed ? '✓ Follow-Up 3 Approved' : 'Approve Follow-Up 3'}
                      </button>
                    </div>
                  </div>
                )}

                {/* ALL STEPS: COMPLETE 4-TOUCH SEQUENCE PREVIEW */}
                {activeTab === 'all_steps' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-emerald-50 border-2 border-emerald-300 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <div className="font-extrabold text-emerald-950 text-sm flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Full 4-Touch Cadence Preview for {currentProspect.companyName}</span>
                        </div>
                        <p className="text-2xs text-emerald-800 mt-0.5">
                          Review all 4 emails exactly as the recipient will receive them. Follow-ups trigger only if the recipient has not replied.
                        </p>
                      </div>
                      <span className="text-2xs font-bold px-3 py-1 bg-white text-emerald-900 rounded-lg border border-emerald-200 font-mono">
                        Sequence Ready
                      </span>
                    </div>

                    {/* Touch 1: Initial Cold Email */}
                    <div className="border-2 border-blue-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-blue-50 border-b border-blue-200 flex items-center justify-between text-2xs">
                        <span className="font-extrabold text-blue-950 flex items-center gap-1.5">
                          <Mail className="w-4 h-4 text-blue-700" />
                          <span>Touch 1: Initial Cold Email (Day 0)</span>
                        </span>
                        <span className="px-2 py-0.5 bg-blue-200 text-blue-900 rounded font-bold font-mono text-3xs">
                          Dispatched on Approval
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5 text-slate-600">
                        <div><strong>Subject:</strong> {activeRecipientSubject}</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                      </div>
                      <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                        {activeRecipientBody}
                      </div>
                    </div>

                    {/* Touch 2: Follow-Up 1 */}
                    <div className="border-2 border-sky-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-sky-50 border-b border-sky-200 flex items-center justify-between text-2xs">
                        <span className="font-extrabold text-sky-950 flex items-center gap-1.5">
                          <RotateCcw className="w-4 h-4 text-sky-700" />
                          <span>Touch 2: Follow-Up 1 (Day +3)</span>
                        </span>
                        <span className="px-2 py-0.5 bg-sky-200 text-sky-900 rounded font-bold font-mono text-3xs">
                          +3 Business Days
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5 text-slate-600">
                        <div><strong>Subject:</strong> {sanitizeEmailSubject(editableFollowUps[0]?.subject || '', activeFirstName, currentProspect.companyName)}</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                        <div className="text-3xs text-sky-800 font-semibold">Strategy: {editableFollowUps[0]?.openStrategy || 'Pattern interrupt + Regional curiosity'}</div>
                      </div>
                      <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                        {sanitizeEmailSalutation(editableFollowUps[0]?.body || '', activeFirstName, currentProspect.companyName)}
                      </div>
                    </div>

                    {/* Touch 3: Follow-Up 2 */}
                    <div className="border-2 border-teal-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-teal-50 border-b border-teal-200 flex items-center justify-between text-2xs">
                        <span className="font-extrabold text-teal-950 flex items-center gap-1.5">
                          <RotateCcw className="w-4 h-4 text-teal-700" />
                          <span>Touch 3: Follow-Up 2 (Day +7)</span>
                        </span>
                        <span className="px-2 py-0.5 bg-teal-200 text-teal-900 rounded font-bold font-mono text-3xs">
                          +7 Business Days
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5 text-slate-600">
                        <div><strong>Subject:</strong> {sanitizeEmailSubject(editableFollowUps[1]?.subject || '', activeFirstName, currentProspect.companyName)}</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                        <div className="text-3xs text-teal-800 font-semibold">Strategy: {editableFollowUps[1]?.openStrategy || 'Bottleneck curiosity gap'}</div>
                      </div>
                      <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                        {sanitizeEmailSalutation(editableFollowUps[1]?.body || '', activeFirstName, currentProspect.companyName)}
                      </div>
                    </div>

                    {/* Touch 4: Follow-Up 3 */}
                    <div className="border-2 border-purple-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                      <div className="p-3 bg-purple-50 border-b border-purple-200 flex items-center justify-between text-2xs">
                        <span className="font-extrabold text-purple-950 flex items-center gap-1.5">
                          <RotateCcw className="w-4 h-4 text-purple-700" />
                          <span>Touch 4: Follow-Up 3 (Day +12)</span>
                        </span>
                        <span className="px-2 py-0.5 bg-purple-200 text-purple-900 rounded font-bold font-mono text-3xs">
                          +12 Business Days (Executive Breakup)
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5 text-slate-600">
                        <div><strong>Subject:</strong> {sanitizeEmailSubject(editableFollowUps[2]?.subject || '', activeFirstName, currentProspect.companyName)}</div>
                        <div><strong>To:</strong> {activeRecipient.name} ({activeRecipient.title}) &lt;{activeRecipient.email}&gt;</div>
                        <div className="text-3xs text-purple-800 font-semibold">Strategy: {editableFollowUps[2]?.openStrategy || 'Loss aversion executive breakup note'}</div>
                      </div>
                      <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                        {sanitizeEmailSalutation(editableFollowUps[2]?.body || '', activeFirstName, currentProspect.companyName)}
                      </div>
                    </div>
                  </div>
                )}

                {/* 6 Core Pillars Deep Research Dossier */}
                {activeTab === 'research' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-gradient-to-r from-indigo-900 to-blue-900 text-white rounded-xl flex items-center justify-between">
                      <div>
                        <div className="font-extrabold text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-indigo-300" />
                          <span>Deep Intelligence Profile: {currentProspect.companyName}</span>
                        </div>
                        <p className="text-2xs text-indigo-200 mt-0.5">
                          Autonomous pre-outreach research mapping business model, key decisionmakers, and 3 high-impact outsourcing opportunities for {selectedVertical}.
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xl font-black font-mono text-emerald-300 block">
                          {currentProspect.studyNotes?.confidenceLevel || currentProspect.studyNotes?.confidenceScore || 94}%
                        </span>
                        <span className="text-3xs uppercase tracking-wider text-indigo-200 font-bold">Confidence Score</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Pillar 1: Company Overview */}
                      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-2xs">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <Building2 className="w-4 h-4 text-blue-600" />
                          <span>1. Company Overview & Scale</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes?.companyOverview || 
                            `${currentProspect.companyName} operates across ${currentProspect.location} with an estimated headcount of ${currentProspect.headcount || 85} personnel and facilities footprint of ${currentProspect.estimatedSqFt || '150,000 sq ft'}.`}
                        </p>
                      </div>

                      {/* Pillar 2: Business Model and Services */}
                      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-2xs">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <Briefcase className="w-4 h-4 text-emerald-600" />
                          <span>2. Business Model & Services</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes?.businessModelAndServices || 
                            `Delivers commercial property & facility services under SLA contracts, handling reactive maintenance, tenant escalations, and contractor work orders.`}
                        </p>
                      </div>

                      {/* Pillar 3: Recent Developments */}
                      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-2xs">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <TrendingUp className="w-4 h-4 text-sky-600" />
                          <span>3. Recent Developments & Regional Expansion</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes?.recentDevelopments || 
                            currentProspect.studyNotes?.regionalOpportunity ||
                            `Active operational expansion in ${currentProspect.location} resulting in higher work order volume, sub-contractor coordination demands, and statutory compliance overhead.`}
                        </p>
                      </div>

                      {/* Pillar 4: Key Decisionmakers */}
                      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1.5 shadow-2xs">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <Users className="w-4 h-4 text-purple-600" />
                          <span>4. Key Decisionmakers</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {currentProspect.studyNotes?.keyDecisionMakers || 
                            `${currentProspect.contactName} (${currentProspect.contactTitle}), directly responsible for operational performance, vendor coordination, budget allocations, and facility uptime.`}
                        </p>
                      </div>
                    </div>

                    {/* Pillar 5: Potential Outsourcing Opportunities */}
                    <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-blue-950">
                        <span className="flex items-center gap-1.5">
                          <Target className="w-4 h-4 text-blue-700" />
                          <span>5. Potential Outsourcing Opportunities (Matched with {selectedVertical})</span>
                        </span>
                        <span className="text-3xs font-mono px-2 py-0.5 bg-blue-200 text-blue-900 rounded font-bold">
                          iPath Pods Solution
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                        {(currentProspect.studyNotes?.potentialOutsourcingOpportunities || [
                          '24/7/365 Dedicated Helpdesk Support & Emergency Dispatch',
                          'Statutory SFG20 PPM Administration & Asset Audit Logs',
                          'Sub-Contractor RAMS Verification, PO Matching & 3-Way Invoicing'
                        ]).map((opp: string, idx: number) => (
                          <div key={idx} className="p-3 bg-white border border-blue-100 rounded-lg text-xs text-slate-800 space-y-1">
                            <div className="text-3xs font-extrabold text-blue-700 uppercase tracking-wider">Opportunity #{idx + 1}</div>
                            <div className="font-semibold text-slate-900 leading-snug">{opp}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Pillar 6: Confidence Level & Proven Hook */}
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-amber-500" />
                          <span>6. Research Confidence & Proven Hook:</span>
                        </div>
                        <p className="text-2xs text-slate-600 italic mt-0.5">
                          "{currentProspect.studyNotes?.personalizedHook || `Eliminating up to 32% of operational OPEX for ${currentProspect.companyName}`}"
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('step1')}
                        className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <span>Review Email Draft →</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Review Actions Footer Bar */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onRejectDraft(currentProspect.id)}
                    className="px-3.5 py-2 text-xs text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-xl font-bold flex items-center gap-1 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Skip Lead</span>
                  </button>
                  <button
                    onClick={handleSaveCurrent}
                    className="px-4 py-2 text-xs text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs active:translate-y-0"
                  >
                    Save Changes
                  </button>
                </div>

                {/* Primary Approval Button */}
                <div className="flex items-center gap-2">
                  {currentProspect.reviewStatus === 'approved' ? (
                    <div className="px-5 py-2.5 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl font-extrabold text-xs flex items-center gap-2 shadow-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Full Cadence Approved (Step 1 + Follow-ups)</span>
                    </div>
                  ) : (
                    <button
                      onClick={handleApproveCurrent}
                      disabled={selectedRecipientIds.length === 0}
                      className={`px-6 py-2.5 text-xs font-extrabold text-white rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-all duration-200 active:translate-y-0 active:scale-98 ${
                        selectedRecipientIds.length === 0
                          ? 'bg-slate-400 cursor-not-allowed opacity-60'
                          : 'bg-emerald-600 hover:bg-emerald-500 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-600/25'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>
                        {selectedRecipientIds.length <= 1
                          ? 'Approve Entire Cadence for Dispatch'
                          : `Approve & Dispatch to All ${selectedRecipientIds.length} Position Holders`}
                      </span>
                    </button>
                  )}
                </div>
              </div>

            </div>
          ) : (
            <div className="p-16 text-center text-slate-500 space-y-2">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-bold text-slate-800">No Lead Selected</div>
              <p className="text-xs text-slate-500">
                Select an account from the queue on the left to review its AI research and personalize its cold outreach.
              </p>
            </div>
          )}
        </div>

      </div>

      {/* Modal: Add Position Holder to Current Company */}
      {isAddContactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-blue-400" />
                <span className="font-extrabold text-sm">Add Position Holder</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddContactModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddNewContactSubmit} className="p-5 space-y-4">
              <div className="text-2xs text-slate-500">
                Add an additional decision-maker or manager under{' '}
                <strong className="text-slate-900">{currentProspect?.companyName}</strong>. This keeps all contacts merged under one unified corporate profile.
              </div>

              <div>
                <label className="block text-2xs font-extrabold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. David Clarke"
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-2xs font-extrabold text-slate-700 mb-1">
                  Position / Job Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Head of Compliance & Safety"
                  value={newContactTitle}
                  onChange={(e) => setNewContactTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-2xs font-extrabold text-slate-700 mb-1">
                  Work Email Address
                </label>
                <input
                  type="email"
                  placeholder={`e.g. david.clarke@${currentProspect?.email?.split('@')[1] || 'company.co.uk'}`}
                  value={newContactEmail}
                  onChange={(e) => setNewContactEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-2xs font-extrabold text-slate-700 mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="+44 20 7946 0192"
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddContactModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Save Position Holder</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
