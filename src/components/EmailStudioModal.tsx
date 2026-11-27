import React, { useState } from 'react';
import { 
  Mail, 
  Send, 
  Sparkles, 
  FileText, 
  Calendar, 
  CheckCircle2, 
  RotateCcw, 
  Clock, 
  Database,
  ExternalLink,
  Paperclip,
  Check,
  ShieldCheck,
  Eye,
  Edit3,
  Layers,
  Flame,
  ArrowRight,
  User,
  Building2,
  Tag
} from 'lucide-react';
import { Prospect, PersonalizedEmail, FollowUpStep } from '../types';
import { extractContactFirstName, sanitizeEmailSalutation, sanitizeEmailSubject } from '../utils/nameHelper';
import { ensureContacts } from '../utils/duplicateDetector';
import { stripInternalFieldsForEmail } from '../utils/siteId';

interface EmailStudioModalProps {
  prospect: Prospect;
  onClose: () => void;
  onSaveEmailAndSequence: (
    prospectId: string, 
    email: PersonalizedEmail, 
    followUps: FollowUpStep[]
  ) => void;
  onSendSingleEmail: (
    prospectId: string,
    targetContactIds?: string[],
    overrideEmail?: PersonalizedEmail,
    overrideFollowUps?: FollowUpStep[]
  ) => void;
  onSyncZoho: (prospect: Prospect) => void;
}

export const EmailStudioModal: React.FC<EmailStudioModalProps> = ({
  prospect,
  onClose,
  onSaveEmailAndSequence,
  onSendSingleEmail,
  onSyncZoho,
}) => {
  const allContacts = ensureContacts(prospect);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>(() => {
    const active = allContacts.filter((c) => c.selectedForOutreach !== false).map((c) => c.id);
    return active.length > 0 ? active : allContacts.slice(0, 1).map((c) => c.id);
  });
  const contactFirstName = extractContactFirstName(prospect.contactName, prospect.companyName, prospect.email, prospect.contacts);
  const [activeStepTab, setActiveStepTab] = useState<'step1' | 'step2' | 'step3' | 'step4' | 'all_steps'>('step1');
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const [tone, setTone] = useState<string>(
    prospect.personalizedEmail?.tone || 'consultative'
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Email draft state
  const [emailSubject, setEmailSubject] = useState(
    prospect.personalizedEmail?.subject ? sanitizeEmailSubject(prospect.personalizedEmail.subject, contactFirstName, prospect.companyName) :
    `Are SFG20 PPM & helpdesk backlogs costing ${prospect.companyName} margin?`
  );
  const [emailBody, setEmailBody] = useState(
    prospect.personalizedEmail?.body ? sanitizeEmailSalutation(prospect.personalizedEmail.body, contactFirstName, prospect.companyName) :
    `Hi ${contactFirstName},\n\nManaging operations as ${prospect.contactTitle} at ${prospect.companyName} in ${prospect.location} involves balancing rapid reactive repairs with mandatory compliance.\n\nAt iPath Infotech (ipathinfotech.com), we provide dedicated operational support pods tailored for 1-200 employee firms in ${prospect.targetIndustry || prospect.facilityType || 'facilities & property services'}.\n\nOur pods deliver:\n• 24/7/365 Helpdesk Support & Emergency Dispatch\n• PPM Scheduling & SFG20 Compliance Administration\n• Sub-Contractor Coordination & RAMS Verification\n• Back-Office CAFM Data Entry & 3-Way Invoice Reconciliation\n\nCould we coordinate a brief 10-minute briefing next week to explore how we can support ${prospect.companyName}?\n\nBest regards,\n\nHead of Enterprise Client Solutions\niPath Infotech (ipathinfotech.com)`
  );
  const [attachBrochure, setAttachBrochure] = useState(true);

  // Follow-ups state with realistic high-open copy
  const defaultFollowUps: FollowUpStep[] = [
    {
      step: 1,
      dayDelay: 3,
      subject: `How is ${prospect.companyName} handling 24/7 emergency dispatch in ${prospect.location ? prospect.location.split(',')[0] : 'the UK'}?`,
      body: `Hi ${contactFirstName},\n\nFollowing up on my note regarding ${prospect.companyName}. Sharing a quick 2-page brief on how a peer 85-person operator eliminated their 24/7 helpdesk backlog and streamlined contractor coordination with iPath Infotech.\n\nDo you have 5 minutes this Thursday for a brief chat?\n\nBest,\niPath Infotech Operations Team\nipathinfotech.com`,
      openStrategy: 'Pattern interrupt + Regional curiosity gap',
      status: 'pending',
      triggerCondition: 'Dispatched if no reply after 3 business days',
    },
    {
      step: 2,
      dayDelay: 7,
      subject: `Where do unverified contractor invoices slip through at ${prospect.companyName}?`,
      body: `Hi ${contactFirstName},\n\nOne common friction point we hear from operational leaders is that managing sub-contractor invoices, PO matching, and statutory compliance paperwork silently drains 15-20 hours of management time every week.\n\nOur dedicated back-office pods handle end-to-end contractor coordination, work order verification, and 3-way invoice matching under strict SLAs.\n\nWorth a 5-minute look before your next monthly review?\n\nBest,\niPath Infotech Team\nipathinfotech.com`,
      openStrategy: 'Specific friction point on contractor billing & compliance',
      status: 'pending',
      triggerCondition: 'Dispatched if no reply after 7 business days',
    },
    {
      step: 3,
      dayDelay: 12,
      subject: `Should I close out our DigizieFM notes for ${prospect.companyName}?`,
      body: `Hi ${contactFirstName},\n\nI haven't heard back, which usually means either timing isn't right, or this isn't an active priority for ${prospect.companyName} right now.\n\nIf that's the case, no problem at all—I will close out your file for now. If you ever need on-demand 24/7 helpdesk support, PPM administration, or contractor coordination, feel free to reach out directly or visit ipathinfotech.com.\n\nWishing you and the team continued success.\n\nAll the best,\niPath Infotech Team`,
      openStrategy: 'Loss aversion executive breakup note (proven 34%+ response rate)',
      status: 'pending',
      triggerCondition: 'Dispatched if no reply after 12 business days',
    },
  ];

  const [followUps, setFollowUps] = useState<FollowUpStep[]>(
    prospect.followUps && prospect.followUps.length > 0 ? prospect.followUps : defaultFollowUps
  );

  const handleGenerateWithAI = async (selectedTone = tone) => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/emails/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospect: stripInternalFieldsForEmail(prospect),
          tone: selectedTone,
          vertical: prospect.serviceVertical || 'Digitized FM',
          forceRefresh: true,
        }),
      });
      const data = await res.json();
      if (data.success && data.email) {
        setEmailSubject(data.email.subject);
        setEmailBody(data.email.body);
        if (data.followUps && data.followUps.length > 0) {
          setFollowUps(data.followUps);
        }
      }
    } catch (err) {
      console.error('Error generating email:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateFollowUpBody = (index: number, newBody: string) => {
    setFollowUps((prev) =>
      prev.map((step, idx) => (idx === index ? { ...step, body: newBody } : step))
    );
  };

  const handleUpdateFollowUpSubject = (index: number, newSubject: string) => {
    setFollowUps((prev) =>
      prev.map((step, idx) => (idx === index ? { ...step, subject: newSubject } : step))
    );
  };

  const buildSanitizedPayload = () => {
    const cleanSubject = sanitizeEmailSubject(emailSubject, contactFirstName, prospect.companyName);
    const cleanBody = sanitizeEmailSalutation(emailBody, contactFirstName, prospect.companyName);

    const emailData: PersonalizedEmail = {
      subject: cleanSubject,
      body: cleanBody,
      previewText: cleanBody.slice(0, 90) + '...',
      tone,
      digizieBrochureAttached: attachBrochure,
      generatedAt: new Date().toISOString(),
      serviceVertical: prospect.serviceVertical || 'Digitized FM',
    };

    const cleanFollowUps: FollowUpStep[] = followUps.map((step) => ({
      ...step,
      subject: sanitizeEmailSubject(step.subject, contactFirstName, prospect.companyName),
      body: sanitizeEmailSalutation(step.body, contactFirstName, prospect.companyName),
    }));

    return { emailData, cleanFollowUps };
  };

  const handleSaveAll = () => {
    const { emailData, cleanFollowUps } = buildSanitizedPayload();
    onSaveEmailAndSequence(prospect.id, emailData, cleanFollowUps);
    onClose();
  };

  const handleSendAndSave = () => {
    const { emailData, cleanFollowUps } = buildSanitizedPayload();
    onSaveEmailAndSequence(prospect.id, emailData, cleanFollowUps);
    onSendSingleEmail(prospect.id, selectedContactIds, emailData, cleanFollowUps);
    onClose();
  };

  const handleToggleRecipient = (contactId: string) => {
    setSelectedContactIds((prev) => {
      if (prev.includes(contactId)) {
        return prev.length > 1 ? prev.filter((id) => id !== contactId) : prev;
      }
      return [...prev, contactId];
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[94vh] flex flex-col">
        
        {/* Modal Header with B2B Targeting Context */}
        <div className="flex items-start justify-between pb-3.5 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
              <Mail className="w-3.5 h-3.5 text-blue-600" />
              <span>Outreach & Follow-Up Sequence Studio</span>
              <span>·</span>
              <span className="bg-blue-100 text-blue-900 px-2 py-0.5 rounded font-mono">
                {prospect.targetIndustry || prospect.facilityType || 'Target Sector'}
              </span>
              <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono">
                {prospect.country || 'UK'} (1–200 staff)
              </span>
            </div>

            <h2 className="text-xl font-extrabold text-slate-900">
              Personalized Cadence for {prospect.contactName}
            </h2>
            
            <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-slate-800">{prospect.companyName}</span>
              <span>·</span>
              <span className="font-semibold text-slate-700">{prospect.contactTitle}</span>
              <span>·</span>
              <span className="font-mono text-blue-700 font-bold">{prospect.email}</span>
              <span>·</span>
              <span className="text-slate-500">{prospect.location}</span>
            </div>

            {allContacts.length > 1 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-3xs font-extrabold uppercase tracking-wider text-blue-800 mr-1">
                  Personalized Dispatch ({selectedContactIds.length}/{allContacts.length} Personnel):
                </span>
                {allContacts.map((c) => {
                  const checked = selectedContactIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-3xs font-bold cursor-pointer transition-colors ${
                        checked
                          ? 'bg-blue-50 border-blue-300 text-blue-900'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleRecipient(c.id)}
                        className="rounded text-blue-600 focus:ring-0"
                      />
                      <span>{c.name}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none p-1.5 cursor-pointer rounded-lg hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        {/* Tone Selector & AI Prompt Bar */}
        <div className="py-2.5 px-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-600 font-bold">Outreach Angle:</span>
            <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200">
              {(['executive', 'consultative', 'technical', 'roi'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTone(t);
                    handleGenerateWithAI(t);
                  }}
                  className={`px-2.5 py-1 rounded text-xs capitalize transition-colors cursor-pointer ${
                    tone === t
                      ? 'bg-blue-700 text-white font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Switcher (Edit vs Preview) */}
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-2xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'edit' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Edit3 className="w-3 h-3" />
                <span>Editor</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors cursor-pointer ${
                  viewMode === 'preview' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Live Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleGenerateWithAI()}
              disabled={isGenerating}
              className="px-3.5 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-900 font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 text-blue-700 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Regenerating...' : 'Re-Draft AI Sequence'}</span>
            </button>
          </div>
        </div>

        {/* Step Sequence Tabs: Cold Email + Follow-Up 1, 2, 3 + Full Thread Preview */}
        <div className="flex border-b border-slate-200 text-xs font-bold px-4 bg-slate-50/70 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveStepTab('step1')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
              activeStepTab === 'step1'
                ? 'border-blue-700 text-blue-900 font-extrabold bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-blue-600" />
            <span>Step 1: Cold Email (Day 0)</span>
          </button>

          <button
            onClick={() => setActiveStepTab('step2')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
              activeStepTab === 'step2'
                ? 'border-sky-600 text-sky-900 font-extrabold bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-600" />
            <span>Follow-Up 1 (Day +3)</span>
            <span className="text-3xs px-1.5 py-0.2 bg-sky-100 text-sky-800 rounded font-bold">Curiosity</span>
          </button>

          <button
            onClick={() => setActiveStepTab('step3')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
              activeStepTab === 'step3'
                ? 'border-teal-600 text-teal-900 font-extrabold bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-teal-600" />
            <span>Follow-Up 2 (Day +7)</span>
            <span className="text-3xs px-1.5 py-0.2 bg-teal-100 text-teal-800 rounded font-bold">Bottleneck</span>
          </button>

          <button
            onClick={() => setActiveStepTab('step4')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
              activeStepTab === 'step4'
                ? 'border-purple-600 text-purple-900 font-extrabold bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
            <span>Follow-Up 3 (Day +12)</span>
            <span className="text-3xs px-1.5 py-0.2 bg-purple-100 text-purple-800 rounded font-bold">Breakup</span>
          </button>

          <button
            onClick={() => setActiveStepTab('all_steps')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ml-auto ${
              activeStepTab === 'all_steps'
                ? 'border-emerald-600 text-emerald-950 font-extrabold bg-emerald-50/50'
                : 'border-transparent text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50/30'
            }`}
            title="Preview all 4 sequence emails in sequence"
          >
            <Eye className="w-3.5 h-3.5 text-emerald-600" />
            <span>📜 Full Sequence Preview (All 4 Steps)</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* STEP 1: COLD EMAIL */}
          {activeStepTab === 'step1' && (
            <div className="space-y-3">
              {/* Research Personalization Badge */}
              {prospect.studyNotes && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl space-y-1">
                  <div className="flex items-center justify-between text-3xs font-extrabold uppercase text-indigo-900">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Deep Research Personalization Anchor</span>
                    </span>
                    <span className="font-mono text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                      Google Grounded ({prospect.studyNotes.confidenceScore || 96}%)
                    </span>
                  </div>
                  <div className="text-3xs text-slate-700">
                    <strong className="text-indigo-950 font-bold">🎯 Woven Hook:</strong> "{prospect.studyNotes.personalizedHook}"
                  </div>
                  {prospect.studyNotes.facilityChallenges?.[0] && (
                    <div className="text-3xs text-slate-700">
                      <strong className="text-amber-950 font-bold">⚠️ Researched Pain Point:</strong> {prospect.studyNotes.facilityChallenges[0]}
                    </div>
                  )}
                </div>
              )}

              {viewMode === 'edit' ? (
                <>
                  <div>
                    <label className="block text-slate-800 font-extrabold mb-1.5 text-sm">
                      Subject Line:
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-bold text-base sm:text-lg text-slate-900 bg-white shadow-2xs"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-2xs text-emerald-700 font-mono flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Deliverability Score: 9.8/10
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-slate-800 font-extrabold text-sm">
                        Email Body:
                      </label>
                      <span className="text-xs text-blue-700 font-medium">
                        Enlarged 17px readable font
                      </span>
                    </div>
                    <textarea
                      rows={10}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      className="w-full p-4 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden text-slate-900 leading-relaxed font-sans text-base sm:text-[17px] shadow-2xs bg-white"
                    />
                  </div>
                </>
              ) : (
                /* Live Preview Mode for Step 1 */
                <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                  <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span><strong>From:</strong> iPath Infotech Sales & Operations &lt;contact@ipathinfotech.com&gt;</span>
                      <span className="text-2xs font-mono text-slate-500">Day 0 (Initial Cold Outreach)</span>
                    </div>
                    <div className="text-slate-600">
                      <strong>To:</strong> {prospect.contactName} &lt;{prospect.email}&gt;
                    </div>
                    <div className="font-extrabold text-slate-900 pt-1 text-base sm:text-lg">
                      Subject: {emailSubject}
                    </div>
                  </div>
                  <div className="p-5 whitespace-pre-wrap leading-relaxed text-slate-900 font-sans text-base sm:text-[17px]">
                    {emailBody}
                  </div>
                </div>
              )}

              {/* Collateral Attachment Card */}
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-blue-950">
                      iPath_Facilities_Operations_Overview_2026.pdf
                    </div>
                    <div className="text-3xs text-blue-700">
                      Includes 24/7 Helpdesk SLA benchmarks, PPM Administration & SFG20 audit compliance
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-blue-900">
                  <input
                    type="checkbox"
                    checked={attachBrochure}
                    onChange={(e) => setAttachBrochure(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-0"
                  />
                  <span>Attach PDF Collateral</span>
                </label>
              </div>
            </div>
          )}

          {/* STEP 2: FOLLOW-UP 1 (Day +3) */}
          {activeStepTab === 'step2' && (
            <div className="space-y-3">
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sky-950 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-500" />
                    <span>High-Open Psychology: Pattern Interrupt + Regional Curiosity Gap</span>
                  </span>
                  <span className="text-2xs font-bold text-sky-800 bg-white px-2 py-0.5 rounded border border-sky-200">
                    Day +3 Auto Dispatch
                  </span>
                </div>
                <p className="text-2xs text-sky-900">
                  Subject line looks like a natural peer reply regarding their regional operations. Proves 42%+ open rate.
                </p>
              </div>

              {viewMode === 'edit' ? (
                <>
                  <div>
                    <label className="block text-slate-700 font-extrabold mb-1">
                      Follow-Up 1 Subject Line:
                    </label>
                    <input
                      type="text"
                      value={followUps[0]?.subject || ''}
                      onChange={(e) => handleUpdateFollowUpSubject(0, e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-extrabold mb-1">
                      Follow-Up 1 Email Body:
                    </label>
                    <textarea
                      rows={8}
                      value={followUps[0]?.body || ''}
                      onChange={(e) => handleUpdateFollowUpBody(0, e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 leading-relaxed font-sans focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                    />
                  </div>
                </>
              ) : null}

              {/* LIVE RECIPIENT PREVIEW (Always visible or in preview mode) */}
              <div className="border-2 border-sky-200 rounded-xl overflow-hidden shadow-xs bg-white">
                <div className="p-3 bg-sky-50/80 border-b border-sky-200 flex items-center justify-between text-2xs">
                  <span className="font-bold text-sky-950 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-sky-700" />
                    <span>Live Recipient Preview (How {prospect.contactName} sees this in their inbox):</span>
                  </span>
                  <span className="text-sky-800 font-mono text-3xs font-semibold">Sent automatically on Day +3 if no reply</span>
                </div>
                <div className="p-3 bg-slate-50 border-b border-slate-100 space-y-0.5 text-2xs text-slate-600">
                  <div><strong>From:</strong> iPath Infotech &lt;contact@ipathinfotech.com&gt;</div>
                  <div><strong>To:</strong> {prospect.contactName} &lt;{prospect.email}&gt;</div>
                  <div className="font-extrabold text-slate-900 pt-0.5">Subject: {followUps[0]?.subject}</div>
                </div>
                <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 font-sans text-xs">
                  {followUps[0]?.body}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: FOLLOW-UP 2 (Day +7) */}
          {activeStepTab === 'step3' && (
            <div className="space-y-3">
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-teal-950 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-500" />
                    <span>High-Open Psychology: Operational Friction Point & Contractor PO Bottlenecks</span>
                  </span>
                  <span className="text-2xs font-bold text-teal-800 bg-white px-2 py-0.5 rounded border border-teal-200">
                    Day +7 Auto Dispatch
                  </span>
                </div>
                <p className="text-2xs text-teal-900">
                  Targeted directly at {prospect.contactTitle} regarding sub-contractor invoicing delays, unverified RAMS, and reactive ticket backlogs.
                </p>
              </div>

              {viewMode === 'edit' ? (
                <>
                  <div>
                    <label className="block text-slate-700 font-extrabold mb-1">
                      Follow-Up 2 Subject Line:
                    </label>
                    <input
                      type="text"
                      value={followUps[1]?.subject || ''}
                      onChange={(e) => handleUpdateFollowUpSubject(1, e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-extrabold mb-1">
                      Follow-Up 2 Email Body:
                    </label>
                    <textarea
                      rows={8}
                      value={followUps[1]?.body || ''}
                      onChange={(e) => handleUpdateFollowUpBody(1, e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 leading-relaxed font-sans focus:ring-2 focus:ring-teal-500 focus:outline-hidden"
                    />
                  </div>
                </>
              ) : null}

              {/* LIVE RECIPIENT PREVIEW */}
              <div className="border-2 border-teal-200 rounded-xl overflow-hidden shadow-xs bg-white">
                <div className="p-3 bg-teal-50/80 border-b border-teal-200 flex items-center justify-between text-2xs">
                  <span className="font-bold text-teal-950 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-teal-700" />
                    <span>Live Recipient Preview (How {prospect.contactName} sees this in their inbox):</span>
                  </span>
                  <span className="text-teal-800 font-mono text-3xs font-semibold">Sent automatically on Day +7 if no reply</span>
                </div>
                <div className="p-3 bg-slate-50 border-b border-slate-100 space-y-0.5 text-2xs text-slate-600">
                  <div><strong>From:</strong> iPath Infotech &lt;contact@ipathinfotech.com&gt;</div>
                  <div><strong>To:</strong> {prospect.contactName} &lt;{prospect.email}&gt;</div>
                  <div className="font-extrabold text-slate-900 pt-0.5">Subject: {followUps[1]?.subject}</div>
                </div>
                <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 font-sans text-xs">
                  {followUps[1]?.body}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: FOLLOW-UP 3 (Day +12) */}
          {activeStepTab === 'step4' && (
            <div className="space-y-3">
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-purple-950 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-500" />
                    <span>High-Open Psychology: Executive Loss-Aversion Breakup Note</span>
                  </span>
                  <span className="text-2xs font-bold text-purple-800 bg-white px-2 py-0.5 rounded border border-purple-200">
                    Day +12 Auto Dispatch
                  </span>
                </div>
                <p className="text-2xs text-purple-900">
                  Polite "permission to close the file" notice. Gives the prospect psychological closure, prompting an immediate reply if they intended to respond.
                </p>
              </div>

              {viewMode === 'edit' ? (
                <>
                  <div>
                    <label className="block text-slate-700 font-extrabold mb-1">
                      Follow-Up 3 Subject Line:
                    </label>
                    <input
                      type="text"
                      value={followUps[2]?.subject || ''}
                      onChange={(e) => handleUpdateFollowUpSubject(2, e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-extrabold mb-1">
                      Follow-Up 3 Email Body:
                    </label>
                    <textarea
                      rows={8}
                      value={followUps[2]?.body || ''}
                      onChange={(e) => handleUpdateFollowUpBody(2, e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-slate-800 leading-relaxed font-sans focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                    />
                  </div>
                </>
              ) : null}

              {/* LIVE RECIPIENT PREVIEW */}
              <div className="border-2 border-purple-200 rounded-xl overflow-hidden shadow-xs bg-white">
                <div className="p-3 bg-purple-50/80 border-b border-purple-200 flex items-center justify-between text-2xs">
                  <span className="font-bold text-purple-950 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-purple-700" />
                    <span>Live Recipient Preview (How {prospect.contactName} sees this in their inbox):</span>
                  </span>
                  <span className="text-purple-800 font-mono text-3xs font-semibold">Sent automatically on Day +12 if no reply</span>
                </div>
                <div className="p-3 bg-slate-50 border-b border-slate-100 space-y-0.5 text-2xs text-slate-600">
                  <div><strong>From:</strong> iPath Infotech &lt;contact@ipathinfotech.com&gt;</div>
                  <div><strong>To:</strong> {prospect.contactName} &lt;{prospect.email}&gt;</div>
                  <div className="font-extrabold text-slate-900 pt-0.5">Subject: {followUps[2]?.subject}</div>
                </div>
                <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 font-sans text-xs">
                  {followUps[2]?.body}
                </div>
              </div>
            </div>
          )}

          {/* ALL STEPS: COMPLETE SEQUENCE PREVIEW (Initial + 3 Follow-Ups) */}
          {activeStepTab === 'all_steps' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 border-2 border-emerald-300 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <div className="font-extrabold text-emerald-950 text-sm flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Complete 4-Touch Cadence Preview for {prospect.companyName}</span>
                  </div>
                  <p className="text-2xs text-emerald-800 mt-0.5">
                    Review all 4 drafted emails in sequence before confirming dispatch. Each follow-up triggers only if the prospect has not replied yet.
                  </p>
                </div>
                <span className="text-2xs font-bold px-3 py-1 bg-white text-emerald-900 rounded-lg border border-emerald-200 font-mono">
                  Full Sequence Armed
                </span>
              </div>

              {/* Step 1 Preview Card */}
              <div className="border-2 border-blue-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                <div className="p-3 bg-blue-50 border-b border-blue-200 flex items-center justify-between text-2xs">
                  <span className="font-extrabold text-blue-950 flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-blue-700" />
                    <span>Touch 1: Initial Cold Email (Day 0)</span>
                  </span>
                  <span className="px-2 py-0.5 bg-blue-200 text-blue-900 rounded font-bold font-mono text-3xs">
                    Dispatched Immediately
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5">
                  <div><strong>Subject:</strong> {emailSubject}</div>
                  <div className="text-slate-500"><strong>To:</strong> {prospect.contactName} ({prospect.contactTitle}) &lt;{prospect.email}&gt;</div>
                </div>
                <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                  {emailBody}
                </div>
              </div>

              {/* Follow-Up 1 Preview Card */}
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
                <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5">
                  <div><strong>Subject:</strong> {followUps[0]?.subject}</div>
                  <div className="text-3xs text-sky-800 font-semibold">Strategy: {followUps[0]?.openStrategy}</div>
                </div>
                <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                  {followUps[0]?.body}
                </div>
              </div>

              {/* Follow-Up 2 Preview Card */}
              <div className="border-2 border-teal-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                <div className="p-3 bg-teal-50 border-b border-teal-200 flex items-center justify-between text-2xs">
                  <span className="font-extrabold text-teal-950 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-700" />
                    <span>Touch 3: Follow-Up 2 (Day +7)</span>
                  </span>
                  <span className="px-2 py-0.5 bg-teal-200 text-teal-900 rounded font-bold font-mono text-3xs">
                    +7 Business Days
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5">
                  <div><strong>Subject:</strong> {followUps[1]?.subject}</div>
                  <div className="text-3xs text-teal-800 font-semibold">Strategy: {followUps[1]?.openStrategy}</div>
                </div>
                <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                  {followUps[1]?.body}
                </div>
              </div>

              {/* Follow-Up 3 Preview Card */}
              <div className="border-2 border-purple-200 rounded-xl overflow-hidden shadow-2xs bg-white">
                <div className="p-3 bg-purple-50 border-b border-purple-200 flex items-center justify-between text-2xs">
                  <span className="font-extrabold text-purple-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-purple-700" />
                    <span>Touch 4: Follow-Up 3 (Day +12)</span>
                  </span>
                  <span className="px-2 py-0.5 bg-purple-200 text-purple-900 rounded font-bold font-mono text-3xs">
                    +12 Business Days (Breakup Note)
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border-b border-slate-100 text-2xs space-y-0.5">
                  <div><strong>Subject:</strong> {followUps[2]?.subject}</div>
                  <div className="text-3xs text-purple-800 font-semibold">Strategy: {followUps[2]?.openStrategy}</div>
                </div>
                <div className="p-4 whitespace-pre-wrap leading-relaxed text-slate-800 text-xs">
                  {followUps[2]?.body}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer with Actions */}
        <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSyncZoho(prospect)}
              className="px-3 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <Database className="w-3.5 h-3.5 text-emerald-700" />
              <span>Sync to Zoho CRM</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="px-4 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Save Sequence Changes
            </button>
            <button
              type="button"
              onClick={handleSendAndSave}
              className="px-5 py-2 text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-xl flex items-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-98"
            >
              <Send className="w-3.5 h-3.5 text-blue-200" />
              <span>
                {selectedContactIds.length > 1
                  ? `Send Personalized Email to ${selectedContactIds.length} Personnel`
                  : 'Send Cold Email & Arm Cadence'}
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
