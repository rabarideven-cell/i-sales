import React, { useState } from 'react';
import { 
  Building2, 
  Cpu, 
  ShieldCheck, 
  Zap, 
  Users, 
  ExternalLink, 
  CheckCircle2, 
  FileText,
  TrendingDown,
  Layers,
  ArrowRight,
  Sparkles,
  HeartPulse,
  Code
} from 'lucide-react';
import { IPATH_SERVICES, DFM_SERVICES_IPATH } from '../data/mockProspects';
import { ServiceVertical } from '../types';

export const DigizieFmSolutionsView: React.FC = () => {
  const [selectedVertical, setSelectedVertical] = useState<ServiceVertical>('Digitized FM');

  const currentVerticalData = IPATH_SERVICES.verticals[selectedVertical];

  return (
    <div className="space-y-6">
      
      {/* Hero Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider">
              <span>iPath Infotech Commercial Offerings</span>
              <span>·</span>
              <span>Ground Truth for AI Outreach</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Enterprise Service Lines & DigizieFM Suite
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Explore the four core business pillars of <a href="https://ipathinfotech.com/" target="_blank" rel="noreferrer" className="text-blue-700 font-semibold underline">iPath Infotech</a>. Gemini AI extracts value propositions, case studies, and compliance statistics directly from these service profiles to compose highly targeted outreach for each prospect.
            </p>
          </div>

          <div className="shrink-0">
            <a
              href="https://ipathinfotech.com/"
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Visit Official Website (ipathinfotech.com)</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* 4 Vertical Switcher Tabs */}
        <div className="pt-6">
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <button
              onClick={() => setSelectedVertical('Digitized FM')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                selectedVertical === 'Digitized FM'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Building2 className="w-4 h-4 text-blue-300" />
              <span>1. Digitized FM (DigizieFM)</span>
            </button>
            <button
              onClick={() => setSelectedVertical('IT Services')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                selectedVertical === 'IT Services'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Code className="w-4 h-4 text-blue-300" />
              <span>2. IT Services & Cloud</span>
            </button>
            <button
              onClick={() => setSelectedVertical('Offshore Work')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                selectedVertical === 'Offshore Work'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Users className="w-4 h-4 text-blue-300" />
              <span>3. Offshore Engineering Pods</span>
            </button>
            <button
              onClick={() => setSelectedVertical('Healthcare Recruitment')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
                selectedVertical === 'Healthcare Recruitment'
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <HeartPulse className="w-4 h-4 text-blue-300" />
              <span>4. Healthcare Recruitment</span>
            </button>
          </div>
        </div>

        {/* Selected Vertical Detail Card */}
        <div className="mt-5 p-5 bg-blue-50/50 border border-blue-100 rounded-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <div>
              <span className="text-2xs font-bold uppercase tracking-wider text-blue-700">
                Active Service Line Focus
              </span>
              <h2 className="text-lg font-bold text-slate-900">{currentVerticalData.title}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{currentVerticalData.tagline}</p>
            </div>
            <div className="text-xs bg-white border border-blue-200 rounded-lg px-3 py-1.5 text-blue-900 font-mono font-medium flex items-center gap-1.5 shrink-0">
              <FileText className="w-3.5 h-3.5 text-blue-700" />
              <span>{currentVerticalData.collateralName}</span>
            </div>
          </div>

          {/* Quantified Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {currentVerticalData.provenMetrics.map((item: { metric: string; label: string }, idx: number) => (
              <div key={idx} className="p-3 bg-white border border-blue-100 rounded-lg">
                <div className="text-xl font-bold font-mono text-blue-950 tabular-nums">
                  {item.metric}
                </div>
                <div className="text-2xs text-blue-900 font-medium mt-0.5 leading-snug">
                  {item.label}
                </div>
              </div>
            ))}
          </div>

          {/* Core Capabilities & Target Roles */}
          <div className="mt-4 pt-4 border-t border-blue-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="font-bold text-slate-800 block mb-2">Core Capabilities Injected in Emails:</span>
              <ul className="space-y-1.5 text-slate-700">
                {currentVerticalData.coreCapabilities.map((cap: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{cap}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <span className="font-bold text-slate-800 block mb-2">Target Buyer Decision-Maker Personas:</span>
              <div className="flex flex-wrap gap-1.5">
                {currentVerticalData.targetRoles.map((role: string, idx: number) => (
                  <span key={idx} className="px-2 py-1 bg-white border border-slate-200 rounded text-2xs font-medium text-slate-700">
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 9 Core iPath Infotech Service Offerings */}
      <div className="bg-white border-2 border-blue-200 rounded-2xl p-6 shadow-xs">
        <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-blue-700 uppercase tracking-wider mb-0.5">
              <span>9 Core Operational Offerings</span>
              <span>·</span>
              <span>Target Headcount: 1–200 Staff</span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              iPath Infotech Operational Support Services
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              These 9 operational services are dynamically pitched to directors across our 7 target industries in the UK (primary) and US (secondary).
            </p>
          </div>
          <span className="text-2xs font-bold px-3 py-1 bg-blue-50 text-blue-900 border border-blue-200 rounded-lg shrink-0">
            Automated in AI Sequences
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-5">
          {[
            { num: '01', name: 'PPM Administration', desc: 'SFG20 planned preventative maintenance scheduling, asset register auditing, and statutory logbook tracking.' },
            { num: '02', name: 'Reactive Maintenance Coordination', desc: 'Real-time emergency triage, engineer SLA dispatch, and work order tracking through CAFM.' },
            { num: '03', name: '24/7/365 Helpdesk Support', desc: 'Round-the-clock call answering, emergency escalation protocols, and out-of-hours coverage.' },
            { num: '04', name: 'Compliance Administration', desc: 'Sub-contractor RAMS verification, statutory audits (fire dampers, water hygiene, gas safety).' },
            { num: '05', name: 'Contractor Coordination', desc: 'Third-party supplier vetting, work order verification, job sign-offs, and SLA tracking.' },
            { num: '06', name: 'Procurement & Supply Chain Support', desc: 'M&E parts sourcing, contractor pricing negotiation, and purchase order tracking.' },
            { num: '07', name: 'Finance & Accounts Support', desc: '3-way invoice matching between sub-contractor bills, POs, and completed CAFM work orders.' },
            { num: '08', name: 'Scheduling & Workforce Coordination', desc: 'Engineer shift rosters, last-minute sickness cover, GPS dispatch, and travel optimization.' },
            { num: '09', name: 'Back-Office Administration', desc: 'CAFM system data hygiene, client portal ticket maintenance, and weekly SLA executive reporting.' },
          ].map((srv) => (
            <div key={srv.num} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 flex flex-col justify-between hover:border-blue-300 transition-colors">
              <div>
                <div className="flex items-center gap-2 text-xs font-extrabold text-blue-900">
                  <span className="font-mono text-blue-600 text-sm">{srv.num}.</span>
                  <span>{srv.name}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {srv.desc}
                </p>
              </div>

              <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-3xs font-semibold text-emerald-800">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Ground truth in AI generator
                </span>
                <span className="font-mono text-slate-400">iPath Pod</span>
              </div>
            </div>
          ))}
        </div>

        {/* Target Profile Matrix: 7 Industries & 8 Job Titles */}
        <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl">
            <span className="font-extrabold text-blue-950 block mb-2">🎯 7 Target Industries:</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Facilities Services / FM',
                'Real Estate',
                'Construction',
                'Property Management',
                'Environmental Services',
                'Security Services',
                'Cleaning Services',
              ].map((ind) => (
                <span key={ind} className="px-2.5 py-1 bg-white border border-blue-200 text-blue-900 font-bold rounded-lg text-2xs">
                  {ind}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-xl">
            <span className="font-extrabold text-indigo-950 block mb-2">👤 8 Target Job Titles (1–200 Headcount):</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'CEO / CXO / Managing Director',
                'Operations Director / Manager',
                'Facilities Manager',
                'Helpdesk Manager',
                'Property Manager',
                'Contract Manager',
                'Maintenance Manager',
                'Service Desk Manager',
              ].map((title) => (
                <span key={title} className="px-2.5 py-1 bg-white border border-indigo-200 text-indigo-900 font-bold rounded-lg text-2xs">
                  {title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Collateral & Brochure Download Preview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
            <FileText className="w-4 h-4" />
            <span>Digital Asset Library</span>
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Official iPath Infotech & DigizieFM Collateral Packs
          </h3>
          <p className="text-xs text-slate-600 max-w-xl">
            Automatically attached to Step 1 cold outreach emails. Highlights iPath Infotech's 15+ years of enterprise IT engineering, ISO 27001 certified cloud infrastructure, and verified customer benchmarks.
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-3">
          <a
            href="https://ipathinfotech.com/"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Learn About iPath Services</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

    </div>
  );
};
