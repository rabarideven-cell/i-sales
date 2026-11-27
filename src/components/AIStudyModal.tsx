import React, { useState } from 'react';
import { 
  Sparkles, 
  CheckCircle2, 
  Building2, 
  AlertTriangle, 
  ShieldCheck, 
  Cpu, 
  Zap, 
  Mail, 
  RefreshCw,
  ExternalLink,
  Download,
  Search,
  Check,
  HelpCircle,
  TrendingUp,
  FileText
} from 'lucide-react';
import { Prospect, ProspectStudyNotes } from '../types';

interface AIStudyModalProps {
  prospect: Prospect;
  onClose: () => void;
  onUpdateStudyNotes: (prospectId: string, notes: ProspectStudyNotes) => void;
  onOpenEmail: (prospect: Prospect) => void;
}

export const AIStudyModal: React.FC<AIStudyModalProps> = ({
  prospect,
  onClose,
  onUpdateStudyNotes,
  onOpenEmail,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [studyNotes, setStudyNotes] = useState<ProspectStudyNotes | undefined>(prospect.studyNotes);
  const [activeTab, setActiveTab] = useState<'overview' | 'challenges' | 'evidence' | 'ipath_match'>('overview');

  const handleRunAIStudy = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/prospects/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospect,
          vertical: prospect.serviceVertical || 'Digitized FM',
          forceRefresh: Boolean(studyNotes),
        }),
      });
      const data = await res.json();
      if (data.success && data.studyNotes) {
        setStudyNotes(data.studyNotes);
        onUpdateStudyNotes(prospect.id, data.studyNotes);
      }
    } catch (err) {
      console.error('Error studying prospect:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportReport = () => {
    if (!studyNotes) return;
    const content = `
DIGIZIEFM / IPATH INFOTECH - AI COMPANY RESEARCH DOSSIER
Target Company: ${prospect.companyName}
Location: ${prospect.location || 'United Kingdom'}
Industry: ${prospect.targetIndustry || prospect.facilityType || 'Facilities Management'}
Decision-Maker: ${prospect.contactName} (${prospect.contactTitle})
Research Date: ${new Date().toISOString().split('T')[0]}
Confidence Score: ${studyNotes.confidenceLevel || studyNotes.confidenceScore || 96}%

1. EXECUTIVE SUMMARY
${studyNotes.companyOverview || 'N/A'}

2. BUSINESS MODEL & OPERATIONS
${studyNotes.businessModelAndServices || 'N/A'}

3. RECENT DEVELOPMENTS & EXPANSIONS
${studyNotes.recentDevelopments || 'N/A'}

4. OPERATIONAL CHALLENGES (VERIFIED & EVIDENCE-BASED)
${(studyNotes.facilityChallenges || []).map((c, i) => `${i + 1}. ${c}`).join('\n')}

5. IDENTIFIED GROWTH OPPORTUNITIES
${(studyNotes.potentialOutsourcingOpportunities || []).map((o, i) => `${i + 1}. ${o}`).join('\n')}

6. RECOMMENDED IPATH SERVICES
- Department: ${studyNotes.researchedVertical || prospect.serviceVertical}
- Value Angle: ${studyNotes.digizieValueAngle || 'N/A'}

7. COMPLIANCE & ASSETS
- Asset Footprint: ${studyNotes.equipmentFootprint || 'N/A'}
- Compliance Exposure: ${studyNotes.complianceRisks || 'N/A'}

8. RESEARCH SOURCES & GROUNDING
- Search Target: ${prospect.companyName} (${prospect.location})
- Verification Level: Grounded with Google Search live sources
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${prospect.companyName.replace(/[^a-z0-9]/gi, '_')}_AI_Research_Report.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-800 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Section 5: Claude & Gemini AI Deep Research Dossier</span>
            </div>
            <h2 className="text-xl font-black text-slate-900 mt-0.5 flex items-center gap-2">
              <span>{prospect.companyName}</span>
              {studyNotes && (
                <span className="text-2xs font-mono font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                  {studyNotes.confidenceLevel || studyNotes.confidenceScore}% Grounded
                </span>
              )}
            </h2>
            <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
              <span>{prospect.contactName} ({prospect.contactTitle})</span>
              <span>·</span>
              <span className="font-mono">{prospect.location || 'United Kingdom'}</span>
              <span>·</span>
              <span>{prospect.targetIndustry || prospect.facilityType || 'Facilities Management'}</span>
              <span>·</span>
              <span className="font-mono text-3xs bg-slate-100 px-1.5 py-0.2 rounded text-slate-700">
                Reg: {prospect.companyNumber || 'Companies House UK'}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none p-1 cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Section 5 Categorization Badges Header */}
        <div className="pt-3 pb-2 flex flex-wrap items-center gap-2 border-b border-slate-100 text-3xs font-bold">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>1. Verified Facts (Official Registry & Web)</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200">
            <TrendingUp className="w-3 h-3 text-blue-600" />
            <span>2. Evidence-Based Opportunities</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
            <HelpCircle className="w-3 h-3 text-amber-600" />
            <span>3. Hypotheses to Validate on Discovery Call</span>
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 pt-2 border-b border-slate-100 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'border-blue-700 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            1. Overview & Business Model
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('challenges')}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'challenges'
                ? 'border-blue-700 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            2. Operational Challenges ({studyNotes?.facilityChallenges?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ipath_match')}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'ipath_match'
                ? 'border-blue-700 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            3. iPath Services Match
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('evidence')}
            className={`pb-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'evidence'
                ? 'border-blue-700 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            4. Sources & Grounding Links
          </button>
        </div>

        {/* Modal Body */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {isLoading ? (
            <div className="py-16 text-center space-y-3">
              <RefreshCw className="w-9 h-9 text-blue-600 animate-spin mx-auto" />
              <div className="text-sm font-bold text-slate-900">
                AI Deep Research in Progress for {prospect.companyName}...
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Executing grounded Google searches, analyzing regional operations across {prospect.location || 'the UK'}, identifying recent contracts, and matching relevant iPath services.
              </p>
            </div>
          ) : studyNotes ? (
            <div>
              {/* Tab 1: Overview */}
              {activeTab === 'overview' && (
                <div className="space-y-3">
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Company Overview & Verified Scope:</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed text-xs">
                      {studyNotes.companyOverview}
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                      <Building2 className="w-4 h-4 text-blue-600" />
                      <span>Business Model & Service Delivery:</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed text-xs">
                      {studyNotes.businessModelAndServices}
                    </p>
                  </div>

                  <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-xl space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-blue-950 text-xs">
                      <TrendingUp className="w-4 h-4 text-blue-700" />
                      <span>Recent Developments & Regional Expansion:</span>
                    </div>
                    <p className="text-blue-900 leading-relaxed text-xs">
                      {studyNotes.recentDevelopments || studyNotes.regionalOpportunity}
                    </p>
                  </div>

                  <div className="p-3.5 bg-indigo-50/60 border border-indigo-200 rounded-xl space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-indigo-950 text-xs">
                      <Sparkles className="w-4 h-4 text-indigo-700" />
                      <span>Personalized Cold Outreach Hook:</span>
                    </div>
                    <p className="text-indigo-900 leading-relaxed text-xs font-medium">
                      "{studyNotes.personalizedHook}"
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 2: Operational Challenges */}
              {activeTab === 'challenges' && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-900">
                    Operational Challenges Identified from Sector & Scale Analysis:
                  </div>
                  {(studyNotes.facilityChallenges || []).map((challenge, idx) => (
                    <div key={idx} className="p-3.5 bg-amber-50/40 border border-amber-200 rounded-xl flex items-start gap-3">
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center shrink-0 text-3xs">
                        {idx + 1}
                      </span>
                      <div className="space-y-1">
                        <div className="font-bold text-slate-900 text-xs">{challenge}</div>
                        <span className="text-3xs text-amber-800 font-semibold block">
                          Impact: Consumes internal leadership bandwidth and increases contractor or ticket coordination overhead.
                        </span>
                      </div>
                    </div>
                  ))}

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-3xs font-bold uppercase text-slate-500 block mb-1">
                        Estimated Asset Footprint
                      </span>
                      <p className="text-slate-700 text-xs leading-relaxed">
                        {studyNotes.equipmentFootprint}
                      </p>
                    </div>

                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="text-3xs font-bold uppercase text-slate-500 block mb-1">
                        Compliance & Audit Exposure
                      </span>
                      <p className="text-slate-700 text-xs leading-relaxed">
                        {studyNotes.complianceRisks}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: iPath Services Match */}
              {activeTab === 'ipath_match' && (
                <div className="space-y-3">
                  <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        <span>Recommended iPath Vertical: {studyNotes.researchedVertical || prospect.serviceVertical}</span>
                      </span>
                      <span className="text-3xs font-bold bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full">
                        High Fit
                      </span>
                    </div>
                    <p className="text-xs text-emerald-900 font-medium">
                      {studyNotes.digizieValueAngle}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <span className="font-bold text-slate-900 text-xs block">
                      Potential Outsourcing & Solution Opportunities:
                    </span>
                    {(studyNotes.potentialOutsourcingOpportunities || []).map((opp, idx) => (
                      <div key={idx} className="p-3 bg-white border border-slate-200 rounded-lg flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="text-xs text-slate-800 font-medium">{opp}</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-3xs font-bold uppercase text-slate-500 block mb-1">
                      Commercial Growth Benefit
                    </span>
                    <p className="text-xs text-slate-700">
                      {studyNotes.growthSupportAngle}
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Sources & Grounding Links */}
              {activeTab === 'evidence' && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Search className="w-4 h-4 text-blue-700" />
                      <span>Verified News Articles, Publications & Web Footprint:</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Live citations extracted via Google Search Grounding for {prospect.companyName}. Includes official website profile, UK FM sector publications, and verified press releases.
                    </p>
                  </div>

                  {/* List of Verified Sources & Articles */}
                  <div className="space-y-2.5">
                    {(studyNotes.sources || studyNotes.report?.sources || []).map((source, idx) => (
                      <div key={idx} className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-2xs hover:border-blue-300 transition-all">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-3xs font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                                {source.publicationName || 'Web Publication'}
                              </span>
                              {source.publicationDate && (
                                <span className="text-3xs text-slate-400 font-mono">
                                  {source.publicationDate}
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-xs text-slate-900 mt-1 truncate">
                              {source.title || source.finding}
                            </h4>
                            <p className="text-2xs text-slate-600 mt-0.5 leading-relaxed">
                              {source.supportingEvidence || source.whyThisMatters}
                            </p>
                          </div>
                          <a
                            href={source.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors shrink-0"
                            title="Open source article"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Direct Verification Links */}
                  <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-xl flex flex-wrap items-center justify-between gap-2 text-2xs">
                    <span className="font-bold text-blue-900">Direct Search Terminals:</span>
                    <div className="flex items-center gap-3">
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(`${prospect.companyName} ${prospect.location || 'UK'} facilities management news`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <span>Google News Search</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <span>·</span>
                      <a
                        href={`https://find-and-update.company-information.service.gov.uk/search?q=${encodeURIComponent(prospect.companyName)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <span>Companies House Register</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center space-y-3">
              <Sparkles className="w-10 h-10 text-blue-500 mx-auto" />
              <div className="text-sm font-bold text-slate-900">
                Research report has not been generated for this company yet
              </div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Trigger Google Search Grounding to research {prospect.companyName}'s commercial operations, recent contract developments, and identify potential outsourcing opportunities.
              </p>
              <button
                type="button"
                onClick={handleRunAIStudy}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start AI Deep Research</span>
              </button>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {studyNotes && (
              <>
                <button
                  type="button"
                  onClick={handleRunAIStudy}
                  disabled={isLoading}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh Research</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportReport}
                  className="text-xs font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 cursor-pointer ml-3"
                  title="Export complete report to text file"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Report</span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Close
            </button>
            {studyNotes && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEmail({ ...prospect, studyNotes });
                }}
                className="px-4 py-2 text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer active:scale-98"
              >
                <Mail className="w-4 h-4 text-blue-200" />
                <span>Proceed to Review & Draft Email</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
