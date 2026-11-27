import React, { useState, useEffect, useMemo } from 'react';
import { X, Building2, Plus, Lock, StickyNote } from 'lucide-react';
import {
  ALL_SERVICE_VERTICALS,
  LeadSource,
  Prospect,
  ServiceVertical,
  TeamUser,
} from '../types';
import { generateUniqueSiteId } from '../utils/siteId';

interface AddLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: TeamUser;
  existingProspects: Prospect[];
  onAddLead: (newLead: Partial<Prospect>, initialNote?: string) => void;
}

const JOB_TITLES = [
  'Operations Director',
  'Facilities Manager',
  'Helpdesk Manager',
  'Property Manager',
  'Contract Manager',
  'Maintenance Manager',
  'Service Desk Manager',
  'CEO / CXO / Managing Director',
];

const TARGET_INDUSTRIES = [
  'Facilities Services / Facilities Management',
  'Real Estate',
  'Construction',
  'Property Management',
  'Environmental Services',
  'Security Services',
  'Cleaning Services',
];

export const AddLeadModal: React.FC<AddLeadModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  existingProspects,
  onAddLead,
}) => {
  const permittedSectors: ServiceVertical[] = useMemo(() => {
    if (currentUser.role === 'admin') return ALL_SERVICE_VERTICALS;
    return currentUser.allowedSectors.length > 0
      ? currentUser.allowedSectors
      : ['Digitized FM'];
  }, [currentUser]);

  const [companyName, setCompanyName] = useState('');
  const [serviceVertical, setServiceVertical] = useState<ServiceVertical>(permittedSectors[0]);
  const [contactName, setContactName] = useState('');
  const [contactTitle, setContactTitle] = useState('Operations Director');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+44 20 ');
  const [location, setLocation] = useState('London, UK');
  const [country, setCountry] = useState('United Kingdom');
  const [targetIndustry, setTargetIndustry] = useState('Facilities Services / Facilities Management');
  const [headcount, setHeadcount] = useState<number>(85);
  const [facilityType, setFacilityType] = useState('Commercial Corporate Estates & Facilities');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [source, setSource] = useState<LeadSource>('Manual');
  const [initialNote, setInitialNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (!permittedSectors.includes(serviceVertical)) {
        setServiceVertical(permittedSectors[0]);
      }
    }
  }, [isOpen, permittedSectors, serviceVertical]);

  const previewSiteId = useMemo(
    () => generateUniqueSiteId(serviceVertical, existingProspects),
    [serviceVertical, existingProspects]
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim() || !email.trim()) return;

    onAddLead(
      {
        companyName: companyName.trim(),
        serviceVertical,
        contactName: contactName.trim(),
        contactTitle: contactTitle.trim() || 'Operations Director',
        email: email.trim(),
        phone: phone.trim(),
        location: location.trim() || 'London, UK',
        country,
        targetIndustry,
        targetJobTitle: contactTitle.trim() || 'Operations Director',
        headcount: Number(headcount) || 85,
        facilityType: facilityType.trim() || 'Commercial Corporate Estates & Facilities',
        estimatedSqFt: '150,000 sq ft',
        linkedinUrl: linkedinUrl.trim() || 'https://linkedin.com',
        source,
        sicCode: '81100 - Combined facilities support activities',
        status: 'New Lead',
        zohoSynced: false,
      },
      initialNote.trim() || undefined
    );

    // Reset form
    setCompanyName('');
    setContactName('');
    setEmail('');
    setPhone('+44 20 ');
    setLinkedinUrl('');
    setInitialNote('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-extrabold text-slate-900">Add Lead Manually</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
              <span>Assigned Site ID:</span>
              <span className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md tabular-nums">
                {previewSiteId}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Lock className="w-3 h-3 text-slate-400" />
                <span>Internal reference only · Never included in emails</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4 text-xs">
          {/* Company & Sector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Company Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. British Precision Engineering Ltd"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Assigned Sector <span className="text-rose-600">*</span>
              </label>
              <select
                value={serviceVertical}
                onChange={(e) => setServiceVertical(e.target.value as ServiceVertical)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none bg-white font-semibold text-slate-900 cursor-pointer"
              >
                {permittedSectors.map((sector) => (
                  <option key={sector} value={sector}>
                    {sector}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary Contact & Job Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Contact Person Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Richard Thornton"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                Job Title <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                list="manual-lead-job-titles"
                required
                value={contactTitle}
                onChange={(e) => setContactTitle(e.target.value)}
                placeholder="e.g. Operations Director"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
              />
              <datalist id="manual-lead-job-titles">
                {JOB_TITLES.map((title) => (
                  <option key={title} value={title} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Email, Phone, Headcount */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-semibold mb-1">
                Work Email <span className="text-rose-600">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="r.thornton@company.co.uk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Direct Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+44 20 7946 0000"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
              />
            </div>
          </div>

          {/* Location, Market, Headcount */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Location / City</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="London, UK"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Market</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none bg-white text-slate-900 cursor-pointer"
              >
                <option value="United Kingdom">United Kingdom</option>
                <option value="United States">United States</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Headcount</label>
              <input
                type="number"
                min={1}
                max={10000}
                value={headcount}
                onChange={(e) => setHeadcount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900 font-mono tabular-nums"
              />
            </div>
          </div>

          {/* Industry, Facility, Source */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Target Industry</label>
              <select
                value={targetIndustry}
                onChange={(e) => setTargetIndustry(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none bg-white text-slate-900 cursor-pointer"
              >
                {TARGET_INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Estate / Facility Type</label>
              <input
                type="text"
                value={facilityType}
                onChange={(e) => setFacilityType(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">Lead Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none bg-white text-slate-900 cursor-pointer"
              >
                <option value="Manual">Manual</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Companies House">Companies House</option>
                <option value="Apollo.io">Apollo.io</option>
              </select>
            </div>
          </div>

          {/* Optional LinkedIn URL */}
          <div>
            <label className="block text-slate-700 font-semibold mb-1">LinkedIn Profile URL (Optional)</label>
            <input
              type="url"
              placeholder="https://linkedin.com/in/..."
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900"
            />
          </div>

          {/* Optional Initial Internal Note (Audit Trail) */}
          <div className="pt-1 border-t border-slate-100">
            <label className="flex items-center gap-1.5 text-slate-700 font-semibold mb-1">
              <StickyNote className="w-3.5 h-3.5 text-amber-600" />
              <span>Initial Internal Note (Optional)</span>
            </label>
            <textarea
              rows={2}
              value={initialNote}
              onChange={(e) => setInitialNote(e.target.value)}
              placeholder="Add call context, referral info, or qualification notes (recorded in the company audit trail with your name & timestamp)..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:outline-none text-slate-900 resize-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500">
              Added by <strong className="text-slate-700">{currentUser.name}</strong>
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Lead & Assign {previewSiteId}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
