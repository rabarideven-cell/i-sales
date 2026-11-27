import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  Trash2, 
  Edit3, 
  ShieldCheck, 
  Check, 
  X, 
  Building2, 
  CheckCircle2, 
  AlertCircle,
  Briefcase,
  Layers,
  Sparkles
} from 'lucide-react';
import { SalesRep, ServiceVertical } from '../types';

interface TeamManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  salesTeam: SalesRep[];
  activeRep: SalesRep;
  onAddRep: (newRep: Omit<SalesRep, 'id' | 'assignedCount' | 'approvedCount' | 'meetingsBooked'>) => void;
  onUpdateRep: (repId: string, updates: Partial<SalesRep>) => void;
  onDeleteRep: (repId: string) => void;
}

const ALL_VERTICALS: { id: ServiceVertical; label: string; color: string; desc: string }[] = [
  { id: 'Healthcare Recruitment', label: 'Healthcare & Recruitment Process', color: 'bg-rose-100 text-rose-800 border-rose-200', desc: 'Clinical carers, NHS/CQC compliance vetting, 40% lower agency markup' },
  { id: 'IT Services', label: 'IT Projects - Software & Cloud', color: 'bg-indigo-100 text-indigo-800 border-indigo-200', desc: 'Custom .NET/React software, cloud migrations (AWS/Azure), ERP integrations' },
  { id: 'Digitized FM', label: 'Digitize FM Concept (DigizieFM)', color: 'bg-blue-100 text-blue-800 border-blue-200', desc: 'CAFM work orders, SFG20 statutory audits, IoT machine telemetry' },
  { id: 'Offshore Work', label: 'Offshore Engineering Pods', color: 'bg-sky-100 text-sky-800 border-sky-200', desc: 'Dedicated agile pods, 60% operational savings, UK governance' },
];

export const TeamManagementModal: React.FC<TeamManagementModalProps> = ({
  isOpen,
  onClose,
  salesTeam,
  activeRep,
  onAddRep,
  onUpdateRep,
  onDeleteRep,
}) => {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingRepId, setEditingRepId] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [isHead, setIsHead] = useState(false);
  const [selectedVerticals, setSelectedVerticals] = useState<ServiceVertical[]>(['Digitized FM']);

  if (!isOpen) return null;

  const handleToggleVertical = (vert: ServiceVertical) => {
    setSelectedVerticals((prev) => 
      prev.includes(vert) ? prev.filter((v) => v !== vert) : [...prev, vert]
    );
  };

  const handleSaveNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    const initials = name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const colors = [
      'bg-indigo-700 text-white',
      'bg-teal-700 text-white',
      'bg-purple-700 text-white',
      'bg-amber-700 text-white',
      'bg-sky-700 text-white',
    ];
    const avatarColor = colors[salesTeam.length % colors.length];

    onAddRep({
      name: name.trim(),
      role: role.trim() || (isHead ? 'Head of Sales' : 'Sales Specialist'),
      email: email.trim(),
      initials,
      avatarColor,
      isHeadOfSales: isHead,
      assignedVerticals: isHead 
        ? ['Digitized FM', 'IT Services', 'Offshore Work', 'Healthcare Recruitment'] 
        : selectedVerticals.length > 0 ? selectedVerticals : ['Digitized FM'],
    });

    // Reset Form
    setName('');
    setRole('');
    setEmail('');
    setIsHead(false);
    setSelectedVerticals(['Digitized FM']);
    setIsAddingNew(false);
  };

  const handleStartEdit = (rep: SalesRep) => {
    setEditingRepId(rep.id);
    setName(rep.name);
    setRole(rep.role);
    setEmail(rep.email);
    setIsHead(rep.isHeadOfSales);
    setSelectedVerticals(rep.assignedVerticals || []);
  };

  const handleSaveEdit = (repId: string) => {
    onUpdateRep(repId, {
      name,
      role,
      email,
      isHeadOfSales: isHead,
      assignedVerticals: isHead 
        ? ['Digitized FM', 'IT Services', 'Offshore Work', 'Healthcare Recruitment'] 
        : selectedVerticals,
    });
    setEditingRepId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider mb-1">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Team & Territory Architecture</span>
              <span>·</span>
              <span>1 Head of Sales + Specialists</span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Sales Team & Vertical Assignment Manager
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure specialist areas. Head of Sales has oversight over all leads, while specialists only see accounts in their assigned sectors.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto py-5 space-y-4">
          
          {/* Active Sales Structure Overview Banner */}
          <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs">
            <span className="font-extrabold text-blue-950 block mb-1">
              Role Routing Policy:
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-2xs text-blue-900">
              <div className="p-2.5 bg-white/90 rounded-lg border border-blue-100">
                <strong className="block text-blue-950">👑 Head of Sales</strong>
                Sees all 4 sectors, manages review queues, and assigns accounts.
              </div>
              <div className="p-2.5 bg-white/90 rounded-lg border border-blue-100">
                <strong className="block text-rose-900">🩺 Sales Person 1</strong>
                Dedicated solely to <strong>Healthcare & Recruitment</strong> leads.
              </div>
              <div className="p-2.5 bg-white/90 rounded-lg border border-blue-100">
                <strong className="block text-emerald-950">💻 Sales Person 2</strong>
                Dedicated to <strong>IT Projects - Software & Digitize FM</strong>.
              </div>
            </div>
          </div>

          {/* Current Team Members Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                Current Sales Team ({salesTeam.length} Members)
              </h3>
              {!isAddingNew && (
                <button
                  onClick={() => setIsAddingNew(true)}
                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Team Member</span>
                </button>
              )}
            </div>

            {/* Rep Cards */}
            {salesTeam.map((rep) => {
              const isEditing = editingRepId === rep.id;

              return (
                <div
                  key={rep.id}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    rep.isHeadOfSales 
                      ? 'bg-blue-50/40 border-blue-300' 
                      : 'bg-white border-slate-200'
                  }`}
                >
                  {isEditing ? (
                    /* Edit Mode Form */
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div>
                          <label className="text-3xs font-bold text-slate-600 uppercase block mb-1">Name</label>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-bold"
                          />
                        </div>
                        <div>
                          <label className="text-3xs font-bold text-slate-600 uppercase block mb-1">Role Title</label>
                          <input
                            type="text"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-3xs font-bold text-slate-600 uppercase block mb-1">Email</label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-3xs font-bold text-slate-600 uppercase block mb-1.5">
                          Assigned Territory / Service Lines:
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {ALL_VERTICALS.map((vert) => {
                            const isChecked = selectedVerticals.includes(vert.id);
                            return (
                              <button
                                key={vert.id}
                                type="button"
                                onClick={() => handleToggleVertical(vert.id)}
                                className={`px-2.5 py-1 rounded-lg text-2xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                                  isChecked 
                                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs' 
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                <span>{isChecked ? '✓' : '+'}</span>
                                <span>{vert.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setEditingRepId(null)}
                          className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg font-bold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(rep.id)}
                          className="px-3 py-1.5 bg-blue-700 text-white rounded-lg font-bold"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Display Mode */
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 shadow-xs ${rep.avatarColor}`}>
                          {rep.initials}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">{rep.name}</span>
                            {rep.isHeadOfSales ? (
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-900 text-3xs font-extrabold rounded-full border border-blue-200">
                                👑 Head of Sales (All Areas)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-3xs font-bold rounded-full">
                                Sales Specialist
                              </span>
                            )}
                          </div>
                          <div className="text-2xs text-slate-500 mt-0.5">
                            {rep.role} · <span className="font-mono">{rep.email}</span>
                          </div>

                          {/* Assigned Verticals Tags */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            {rep.isHeadOfSales ? (
                              <span className="text-2xs font-semibold text-blue-800 bg-blue-100/60 px-2 py-0.5 rounded border border-blue-200">
                                Full Oversight: Healthcare, IT Projects, Digitize FM & Offshore
                              </span>
                            ) : (
                              rep.assignedVerticals?.map((vert) => (
                                <span 
                                  key={vert} 
                                  className="text-2xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200"
                                >
                                  {vert}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Rep Actions */}
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          onClick={() => handleStartEdit(rep)}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="Edit Rep & Assigned Areas"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {!rep.isHeadOfSales && salesTeam.length > 2 && (
                          <button
                            onClick={() => {
                              if (confirm(`Are you sure you want to remove ${rep.name}? Their assigned leads will be routed to Head of Sales.`)) {
                                onDeleteRep(rep.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remove Rep"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add New Sales Rep Inline Form */}
          {isAddingNew && (
            <form onSubmit={handleSaveNew} className="p-4 rounded-xl border-2 border-blue-300 bg-blue-50/40 space-y-3 text-xs animate-in fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-blue-200">
                <span className="font-bold text-blue-950 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-blue-700" />
                  <span>Add New Sales Team Member</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-3xs font-bold text-slate-700 uppercase block mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. David Vance"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="text-3xs font-bold text-slate-700 uppercase block mb-1">Role Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Healthcare AE"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-3xs font-bold text-slate-700 uppercase block mb-1">Company Email</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. d.vance@ipathinfotech.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              {/* Area Selection */}
              <div>
                <label className="text-3xs font-bold text-slate-700 uppercase block mb-1.5">
                  Select Areas of Responsibility (Service Lines):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_VERTICALS.map((vert) => {
                    const isChecked = selectedVerticals.includes(vert.id);
                    return (
                      <div
                        key={vert.id}
                        onClick={() => handleToggleVertical(vert.id)}
                        className={`p-2.5 rounded-lg border-2 cursor-pointer transition-all flex items-start gap-2.5 ${
                          isChecked 
                            ? 'bg-blue-100/70 border-blue-500 text-blue-950 shadow-2xs' 
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="mt-0.5 rounded text-blue-600 focus:ring-0"
                        />
                        <div>
                          <div className="font-bold text-xs">{vert.label}</div>
                          <div className="text-3xs opacity-80 mt-0.5">{vert.desc}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-blue-200">
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="px-3.5 py-1.5 bg-white border border-slate-300 text-slate-700 rounded-lg font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold shadow-xs"
                >
                  Confirm & Add Rep
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Modal Footer */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>{salesTeam.length} Active Sales Profiles</span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold cursor-pointer transition-colors"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
