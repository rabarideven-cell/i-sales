import React, { useState } from 'react';
import { 
  Building2, 
  Send, 
  FileSpreadsheet, 
  Columns3, 
  ShieldCheck, 
  LayoutDashboard,
  Users,
  Key,
  Trash2,
  Calendar,
  History,
  Settings,
  Activity,
  Brain,
  Menu,
  X,
  AlertTriangle,
  UserCog,
  LogOut
} from 'lucide-react';
import { TeamUser } from '../types';

export type AppTab = 
  | 'dashboard' 
  | 'companies' 
  | 'research' 
  | 'review' 
  | 'calendar' 
  | 'engagement' 
  | 'pipeline' 
  | 'history' 
  | 'integrations'
  | 'access'
  | 'settings';

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  pendingReviewCount: number;
  dueFollowUpsCount?: number;
  researchPendingCount?: number;
  onOpenBatchDispatch: () => void;
  onOpenApiSettings: () => void;
  onClearAllData?: () => void;
  onOpenCsvImport?: () => void;
  currentUser?: TeamUser | null;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  pendingReviewCount,
  dueFollowUpsCount = 0,
  researchPendingCount = 0,
  onOpenBatchDispatch,
  onOpenApiSettings,
  onClearAllData,
  onOpenCsvImport,
  currentUser,
  onLogout,
}) => {
  const isAdmin = currentUser?.role === 'admin';
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setIsMobileOpen(false);
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0b1120] text-slate-300 select-none border-r border-slate-800/80">
      
      {/* Brand Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-800/60">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm ring-1 ring-white/15 shrink-0">
            <img
              src="/assets/aistudio/IpathSales_Logo_6a62fa79.png"
              alt="i-Sales logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-black tracking-tight text-white leading-tight truncate">
              i-Sales
            </div>
            <div className="text-[11px] font-semibold tracking-wide text-teal-300/90 truncate">
              By iPath Infotech
            </div>
          </div>
        </div>

        {/* Mobile close */}
        <button
          type="button"
          onClick={() => setIsMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
        
        {/* Group 1: MAIN MENU */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Main Menu
          </div>
          <div className="space-y-1.5">
            
            {/* 1. Dashboard */}
            <button
              type="button"
              onClick={() => handleSelectTab('dashboard')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-white' : 'text-slate-400'}`} />
                <span>Dashboard</span>
              </div>
            </button>

            {/* 2. Companies & Leads */}
            <button
              type="button"
              onClick={() => handleSelectTab('companies')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'companies'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <Building2 className={`w-4 h-4 ${activeTab === 'companies' ? 'text-white' : 'text-slate-400'}`} />
                <span>Companies & Leads</span>
              </div>
            </button>

            {/* 3. AI Research */}
            <button
              type="button"
              onClick={() => handleSelectTab('research')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'research'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <Brain className={`w-4 h-4 ${activeTab === 'research' ? 'text-amber-300' : 'text-slate-400'}`} />
                <span>AI Research</span>
              </div>
              {researchPendingCount > 0 && (
                <span className={`px-2 py-0.5 text-[11px] font-mono font-bold rounded-full ${
                  activeTab === 'research'
                    ? 'bg-white/20 text-white border border-white/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}>
                  {researchPendingCount}
                </span>
              )}
            </button>

            {/* 4. Review Emails */}
            <button
              type="button"
              onClick={() => handleSelectTab('review')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'review'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className={`w-4 h-4 ${activeTab === 'review' ? 'text-emerald-300' : 'text-slate-400'}`} />
                <span>Review Emails</span>
              </div>
              {pendingReviewCount > 0 && (
                <span className={`px-2 py-0.5 text-[11px] font-mono font-bold rounded-full ${
                  activeTab === 'review'
                    ? 'bg-white/20 text-white border border-white/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}>
                  {pendingReviewCount}
                </span>
              )}
            </button>

            {/* 5. Sales Pipeline */}
            <button
              type="button"
              onClick={() => handleSelectTab('pipeline')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'pipeline'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <Columns3 className={`w-4 h-4 ${activeTab === 'pipeline' ? 'text-white' : 'text-slate-400'}`} />
                <span>Sales Pipeline</span>
              </div>
            </button>

            {/* 6. Follow-up Calendar */}
            <button
              type="button"
              onClick={() => handleSelectTab('calendar')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'calendar'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <Calendar className={`w-4 h-4 ${activeTab === 'calendar' ? 'text-sky-300' : 'text-slate-400'}`} />
                <span>Follow-up Calendar</span>
              </div>
              {dueFollowUpsCount > 0 && (
                <span className={`px-2 py-0.5 text-[11px] font-mono font-bold rounded-full ${
                  activeTab === 'calendar'
                    ? 'bg-white/20 text-white border border-white/30'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}>
                  {dueFollowUpsCount}
                </span>
              )}
            </button>

          </div>
        </div>

        {/* Group 2: SETTINGS & CONFIG */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
            Settings & Config
          </div>
          <div className="space-y-1.5">
            
            {/* 7. Leads & Engagement */}
            <button
              type="button"
              onClick={() => handleSelectTab('engagement')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'engagement'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <Activity className={`w-4 h-4 ${activeTab === 'engagement' ? 'text-white' : 'text-slate-400'}`} />
                <span>Leads & Engagement</span>
              </div>
            </button>

            {/* 8. Email History */}
            <button
              type="button"
              onClick={() => handleSelectTab('history')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <History className={`w-4 h-4 ${activeTab === 'history' ? 'text-white' : 'text-slate-400'}`} />
                <span>Email History</span>
              </div>
            </button>

            {/* 9. API & Integrations */}
            <button
              type="button"
              onClick={() => handleSelectTab('integrations')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'integrations'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <Key className={`w-4 h-4 ${activeTab === 'integrations' ? 'text-white' : 'text-slate-400'}`} />
                <span>API & Integrations</span>
              </div>
            </button>

            {/* 10. User Access (Admin Only) */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleSelectTab('access')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                  activeTab === 'access'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
                }`}
              >
                <div className="flex items-center gap-3">
                  <UserCog className={`w-4 h-4 ${activeTab === 'access' ? 'text-white' : 'text-blue-400'}`} />
                  <span>User Access</span>
                </div>
                <span className="text-[10px] font-bold text-blue-300">Admin</span>
              </button>
            )}

            {/* 11. Settings */}
            <button
              type="button"
              onClick={() => handleSelectTab('settings')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-[0_4px_18px_rgba(37,99,235,0.45)] border border-blue-400/50 -translate-y-0.5 scale-[1.02] animate-wobble-click'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 hover:translate-x-1 hover:shadow-2xs active:scale-95'
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings className={`w-4 h-4 ${activeTab === 'settings' ? 'text-white' : 'text-slate-400'}`} />
                <span>Settings</span>
              </div>
            </button>

          </div>
        </div>

      </div>

      {/* Bottom Signed-in User & Utility Bar */}
      <div className="p-3 border-t border-slate-800/60 bg-[#090e1a] space-y-2">
        {currentUser && (
          <div className="px-2.5 py-2 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
              <div className="text-[10px] text-slate-400 truncate">
                {currentUser.role === 'admin'
                  ? 'Main Admin · All Sectors'
                  : `Sales · ${currentUser.allowedSectors.length} Sector${currentUser.allowedSectors.length === 1 ? '' : 's'}`}
              </div>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {isAdmin && onClearAllData && (
          <button
            type="button"
            onClick={() => setShowClearConfirm(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-200 hover:bg-rose-950/40 rounded-xl transition-all cursor-pointer border border-rose-900/30 hover:border-rose-800/60"
            title="Wipe all uploaded leads, research, and drafts"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Data</span>
          </button>
        )}
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-30">
        {navContent}
      </aside>

      {/* Mobile Header Bar & Hamburger */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#0b1120] text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center shadow-sm shrink-0">
            <img
              src="/assets/aistudio/IpathSales_Logo_6a62fa79.png"
              alt="i-Sales logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-sm text-white block leading-tight truncate">i-Sales</span>
            <span className="text-[10px] text-teal-300/90 block font-semibold truncate">By iPath Infotech</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {navContent}
          </div>
        </div>
      )}

      {/* Clear All Data Safety Confirmation Modal */}
      {showClearConfirm && onClearAllData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Clear All Platform Data?</h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              This action will permanently delete all uploaded companies, contacts, AI deep research dossiers, email drafts, and follow-up schedules. The system will return to an empty state ready for fresh imports.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowClearConfirm(false);
                  onClearAllData();
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all shadow-sm cursor-pointer"
              >
                Yes, Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
