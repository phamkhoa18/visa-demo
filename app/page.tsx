'use client';

import { useState, useEffect } from 'react';
import { 
  Search, Plus, Filter, MoreVertical, FileText, Clock, AlertTriangle, CheckCircle2,
  LayoutDashboard, Users, Settings, LogOut, ChevronRight, Menu, X, Globe, Bell, Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { PigAgentLogo } from '@/components/PigAgentLogo';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useIsMobile } from '@/hooks/use-mobile';
import { useLanguage } from '@/app/contexts/LanguageContext';
import localforage from 'localforage';

function usePersistedState<T>(key: string, defaultValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(defaultValue);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    localforage.getItem<T>(key).then((value) => {
      if (active) {
        if (value !== null) {
          setState(value);
        }
        setIsLoaded(true);
      }
    }).catch((err) => {
      console.error(`Error loading state for ${key}:`, err);
      if (active) setIsLoaded(true);
    });
    return () => { active = false; };
  }, [key]);

  useEffect(() => {
    if (isLoaded) {
      const timer = setTimeout(() => {
        localforage.setItem(key, state).catch((err) => {
          console.error(`Error saving state for ${key}:`, err);
        });
      }, 500); // 500ms debounce
      return () => clearTimeout(timer);
    }
  }, [key, state, isLoaded]);

  return [state, setState];
}

type CaseStatus = 'Preparing' | 'Lodged' | 'S56 RFI' | 'Granted' | 'Refused';
type MainTab = 'dashboard' | 'cases' | 'settings' | 'notifications';

interface Case {
  id: string;
  applicant: string;
  sponsor?: string;
  subclass: string;
  visaType?: 'partner' | 'student' | 'visitor';
  status: CaseStatus;
  progress: number;
  deadline?: string;
  lawyer: string;
  lastUpdated: string;
}

const mockCases: Case[] = [
  {
    id: '1',
    applicant: 'Nguyễn Văn A',
    sponsor: 'Jane Smith',
    subclass: '820/801',
    visaType: 'partner',
    status: 'S56 RFI',
    progress: 85,
    deadline: '08/05/2026',
    lawyer: 'Trần Minh Thảo',
    lastUpdated: '2 giờ trước'
  },
  {
    id: '2',
    applicant: 'Trần Thị B',
    sponsor: 'John Doe',
    subclass: '309/100',
    visaType: 'partner',
    status: 'Preparing',
    progress: 40,
    lawyer: 'Lê Hoàng',
    lastUpdated: '1 ngày trước'
  },
  {
    id: '3',
    applicant: 'Lê Văn C',
    sponsor: 'Emily Brown',
    subclass: '300',
    visaType: 'partner',
    status: 'Lodged',
    progress: 100,
    lawyer: 'Trần Minh Thảo',
    lastUpdated: '3 ngày trước'
  },
  {
    id: '4',
    applicant: 'Phạm Thị D',
    sponsor: 'Michael Johnson',
    subclass: '820/801',
    visaType: 'partner',
    status: 'Granted',
    progress: 100,
    lawyer: 'Lê Hoàng',
    lastUpdated: '1 tuần trước'
  },
  {
    id: '5',
    applicant: 'Trương Tuấn E',
    subclass: '500',
    visaType: 'student',
    status: 'Preparing',
    progress: 10,
    lawyer: 'Trần Minh Thảo',
    lastUpdated: 'Hôm nay'
  }
];

export default function CaseDashboard() {
  const [activeTab, setActiveTab] = useState<MainTab>('cases');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [cases, setCases] = usePersistedState<Case[]>('global_cases', mockCases);
  const router = useRouter();
  const isMobile = useIsMobile();
  const { t, language, setLanguage } = useLanguage();
  
  const [workspaceVisaType, setWorkspaceVisaType] = useState<'partner' | 'student' | 'visitor'>('partner');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('workspace_visa_type') as 'partner' | 'student' | 'visitor';
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) setWorkspaceVisaType(stored);
    }
  }, []);

  const handleCreateCase = (newCase: Omit<Case, 'id' | 'progress' | 'lastUpdated' | 'status'>) => {
    const id = (cases.length + 1).toString();
    const caseToAdd: Case = {
      ...newCase,
      id,
      visaType: workspaceVisaType, // Lock to workspace type
      status: 'Preparing',
      progress: 0,
      lastUpdated: 'Vừa xong / Just now'
    };
    setCases([caseToAdd, ...cases]);
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
      toast.success('Đã đăng xuất');
    } catch {
      toast.error('Lỗi đăng xuất');
    }
  };

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications] = useState([
    { id: 1, title: 'Báo động Red Team', message: 'Phát hiện mâu thuẫn trong timeline của Hồ sơ Nguyễn Văn A.', time: '10 phút trước', type: 'error' },
    { id: 2, title: 'Hạn chót sắp tới', message: 'Hồ sơ Trần Thị B cần bổ sung AFP trong 3 ngày tới.', time: '2 giờ trước', type: 'warning' },
    { id: 3, title: 'Cập nhật hệ thống', message: 'Piggy Legal IMMI đã nâng cấp thuật toán Audit Engine mới.', time: '5 giờ trước', type: 'info' },
  ]);

  return (
    <div className="flex h-screen overflow-hidden bg-white text-slate-800 font-sans selection:bg-slate-100 selection:text-slate-900 relative">
      {/* Sidebar Overlay for Mobile */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "bg-white/80 backdrop-blur-xl border border-white flex flex-col py-6 shrink-0 transition-all duration-300 shadow-[0_8px_30px_rgb(0,0,0,0.04)]",
        isMobile ? "fixed inset-y-0 left-0 w-[280px] rounded-none z-[70]" : "w-[260px] rounded-2xl md:rounded-3xl z-20",
        isMobile && !isSidebarOpen && "-translate-x-full"
      )}>
        <div className="flex items-center justify-between px-6 pb-8">
          <div className="flex items-center gap-3 group cursor-pointer">
            <PigAgentLogo className="w-10 h-10 transition-transform duration-300 group-hover:scale-110 drop-shadow-[0_0_10px_rgba(244,114,182,0.4)] group-hover:drop-shadow-[0_0_15px_rgba(244,114,182,0.8)]" />
            <span className="text-[17px] font-bold tracking-tight text-slate-800 transition-colors group-hover:text-pink-600 font-heading">PIGGY LEGAL IMMI</span>
          </div>
          {isMobile && (
            <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-100 text-slate-500 rounded-xl">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 flex flex-col space-y-1.5 px-4 mt-2">
          <NavItem 
            icon={<LayoutDashboard className="w-4 h-4" />} 
            label={t('nav.dashboard')} 
            isActive={activeTab === 'dashboard'} 
            onClick={() => { setActiveTab('dashboard'); if(isMobile) setIsSidebarOpen(false); }}
          />
          <NavItem 
            icon={<Users className="w-4 h-4" />} 
            label={t('nav.cases')} 
            isActive={activeTab === 'cases'} 
            onClick={() => { setActiveTab('cases'); if(isMobile) setIsSidebarOpen(false); }}
          />
          <NavItem 
            icon={<Settings className="w-4 h-4" />} 
            label={t('nav.settings')} 
            isActive={activeTab === 'settings'} 
            onClick={() => { setActiveTab('settings'); if(isMobile) setIsSidebarOpen(false); }}
          />

          <NavItem 
            icon={
              <div className="relative">
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-1.5 h-1.5 bg-pink-500 rounded-full ring-2 ring-white animate-pulse"></span>
              </div>
            }
            label="Thông báo" 
            isActive={activeTab === 'notifications'} 
            onClick={() => { setActiveTab('notifications'); if(isMobile) setIsSidebarOpen(false); }} 
          />
        </nav>

        <div className="px-6 mb-8 mt-auto space-y-3">
          <div 
            className="flex items-center gap-3 py-2 px-3 rounded-xl text-[13px] font-semibold text-slate-500 hover:bg-white hover:text-slate-800 cursor-pointer transition-all border border-transparent hover:border-slate-100 hover:shadow-sm"
            onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
          >
            <Globe className="w-4 h-4" />
            {language === 'vi' ? 'English' : 'Tiếng Việt'}
          </div>
          <div 
            className="flex items-center gap-3 py-2 px-3 rounded-xl text-[13px] font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer transition-all border border-transparent hover:border-rose-100 hover:shadow-sm"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            {t('nav.logout')}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative z-30 shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white/70 backdrop-blur-xl border border-white md:rounded-3xl">
        <header className="h-[70px] bg-white/40 backdrop-blur-md border-b border-white/60 flex items-center justify-between px-4 md:px-8 shrink-0 z-[100]">
          <div className="flex items-center gap-4">
            {isMobile && (
              <button onClick={() => setIsSidebarOpen(true)} className="p-2 bg-white/80 hover:bg-white shadow-sm border border-slate-100 rounded-xl transition-colors">
                <Menu className="w-5 h-5 text-slate-600" />
              </button>
            )}
            <h1 className="text-[18px] md:text-[22px] font-bold text-slate-800 truncate font-heading tracking-tight">
              {activeTab === 'dashboard' && t('nav.dashboard')}
              {activeTab === 'cases' && t('nav.cases')}
              {activeTab === 'settings' && t('nav.settings')}
              {activeTab === 'notifications' && 'Thông báo'}
            </h1>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {activeTab === 'dashboard' && <DashboardTab workspaceVisaType={workspaceVisaType} cases={cases} />}
          {activeTab === 'cases' && <CasesTab cases={cases} workspaceVisaType={workspaceVisaType} onCreateCase={handleCreateCase} />}
          {activeTab === 'settings' && <SettingsTab />}
          {activeTab === 'notifications' && <NotificationsTab notifications={notifications} />}
        </div>
      </main>
    </div>
  );
}

function DashboardTab({ workspaceVisaType, cases }: { workspaceVisaType: 'partner' | 'student' | 'visitor', cases: Case[] }) {
  const { t } = useLanguage();
  
  const filteredCases = cases.filter(c => (c.visaType || 'partner') === workspaceVisaType);
  
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        <StatCard title={t('dashboard.totalCases')} value={filteredCases.length.toString()} icon={<FileText className="w-5 h-5" />} />
        <StatCard title={t('dashboard.preparing')} value={filteredCases.filter(c => c.status === 'Preparing').length.toString()} icon={<Clock className="w-5 h-5" />} />
        <StatCard title={t('dashboard.s56')} value={filteredCases.filter(c => c.status === 'S56 RFI').length.toString()} icon={<AlertTriangle className="w-5 h-5" />} />
        <StatCard title={t('dashboard.granted')} value={filteredCases.filter(c => c.status === 'Granted').length.toString()} icon={<CheckCircle2 className="w-5 h-5" />} />
      </div>
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-pink-100/50 p-6 shadow-sm shadow-pink-100/50">
        <h2 className="text-[16px] font-bold text-slate-800 mb-4">
          {t('dashboard.recentActivity')}
        </h2>
        <div className="text-[13px] text-[#7F8C8D]">
          {t('dashboard.noActivity')}
        </div>
      </div>
    </div>
  );
}

function CasesTab({ cases, workspaceVisaType, onCreateCase }: { cases: Case[], workspaceVisaType: 'partner' | 'student' | 'visitor', onCreateCase: (newCase: Omit<Case, 'id' | 'progress' | 'lastUpdated' | 'status'>) => void }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCaseData, setNewCaseData] = useState({
    applicant: '',
    sponsor: '',
    subclass: workspaceVisaType === 'partner' ? '820/801' : workspaceVisaType === 'student' ? '500' : '600',
    lawyer: 'Trần Minh Thảo'
  });
  const router = useRouter();
  const { t } = useLanguage();

  const filteredCases = cases.filter(c => {
    const matchesSearch = c.applicant.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (c.sponsor && c.sponsor.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          c.id.includes(searchQuery);
    
    // Default to partner if undefined for backwards compatibility
    const cVisaType = c.visaType || 'partner';
    return matchesSearch && cVisaType === workspaceVisaType;
  });

  const handleSubmit = () => {
    if (newCaseData.applicant && (workspaceVisaType !== 'partner' || newCaseData.sponsor)) {
      onCreateCase(newCaseData);
      setIsCreateModalOpen(false);
      setNewCaseData({
        applicant: '',
        sponsor: '',
        subclass: workspaceVisaType === 'partner' ? '820/801' : workspaceVisaType === 'student' ? '500' : '600',
        lawyer: 'Trần Minh Thảo'
      });
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="relative w-full sm:w-auto group">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-pink-500 transition-colors" />
          <input 
            type="text" 
            placeholder={t('common.search')} 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2.5 w-full sm:w-[320px] rounded-2xl border border-white/50 bg-white/60 focus:bg-white text-[13px] focus:outline-none focus:border-pink-300 focus:ring-4 focus:ring-pink-100/50 transition-all shadow-sm backdrop-blur-sm"
          />
        </div>
        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="relative overflow-hidden bg-gradient-to-r from-blue-500 to-pink-500 text-white px-6 py-2.5 rounded-2xl text-[13px] font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-[0_4px_15px_rgba(244,114,182,0.2)] hover:shadow-[0_6px_20px_rgba(244,114,182,0.3)] hover:-translate-y-0.5 shrink-0 group"
        >
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shimmer_1.5s_infinite]" />
          <Plus className="w-4 h-4 relative z-10" />
          <span className="relative z-10">{t('common.createNew')}</span>
        </button>
      </div>

      <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-pink-100/50 shadow-sm shadow-pink-100/50 overflow-hidden">
        <div className="flex items-center justify-between p-4 md:p-5 border-b border-slate-100">
          <h2 className="text-[14px] md:text-[16px] font-bold text-slate-800">{t('cases.list')}</h2>
          <button className="flex items-center gap-2 text-[12px] md:text-[13px] font-medium text-slate-500 hover:text-slate-800 transition-colors bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:shadow-sm">
            <Filter className="w-3.5 h-3.5" />
            {t('common.filter')}
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px] md:min-w-0">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] md:text-[12px] uppercase tracking-wider text-slate-500">
                <th className="p-4 font-semibold">{t('cases.id')}</th>
                <th className="p-4 font-semibold">{t('cases.client')}</th>
                <th className="p-4 font-semibold hidden md:table-cell">{t('cases.visaType')}</th>
                <th className="p-4 font-semibold">{t('cases.status')}</th>
                <th className="p-4 font-semibold hidden lg:table-cell">{t('cases.progress')}</th>
                <th className="p-4 font-semibold">{t('cases.deadline')}</th>
                <th className="p-4 font-semibold text-right"></th>
              </tr>
            </thead>
            <tbody className="text-[12px] md:text-[13px]">
              {filteredCases.map((c) => (
                <tr 
                  key={c.id} 
                  onClick={() => router.push(`/cases/${c.id}`)}
                  onMouseEnter={() => router.prefetch(`/cases/${c.id}`)}
                  className="border-b border-slate-50 bg-white hover:bg-white transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_4px_20px_-4px_rgba(244,114,182,0.15)] group cursor-pointer relative z-0 hover:z-10 rounded-xl"
                >
                  <td className="p-4 font-mono font-medium text-slate-400 text-xs">#{c.id.padStart(4, '0')}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-pink-100 to-rose-100 flex items-center justify-center text-rose-600 font-bold text-[10px] md:text-[12px] ring-2 ring-white shadow-sm flex-shrink-0">
                        {c.applicant.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 font-heading tracking-tight text-[13px] md:text-[14px]">{c.applicant}</div>
                        {c.sponsor && c.visaType !== 'student' && c.visaType !== 'visitor' && (
                          <div className="text-slate-500 text-[11px] md:text-[12px] mt-0.5">Sponsor: {c.sponsor}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 hidden md:table-cell">
                    <span className="bg-pink-50 text-pink-700 px-2.5 py-1 rounded-lg text-[10px] md:text-[11px] font-bold border border-pink-100">
                      {c.subclass}
                    </span>
                  </td>
                  <td className="p-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="p-4 hidden lg:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className={cn("h-full rounded-full transition-all", c.progress === 100 ? "bg-emerald-500" : "bg-gradient-to-r from-pink-400 to-rose-400")} 
                          style={{ width: `${c.progress}%` }}
                        ></div>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500">{c.progress}%</span>
                    </div>
                  </td>
                  <td className="p-4">
                    {c.deadline ? (
                      <div className="flex items-center gap-1.5 text-[#E74C3C] font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        {c.deadline}
                      </div>
                    ) : (
                      <span className="text-[#95A5A6]">-</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <ChevronRight className="w-4 h-4 text-[#7F8C8D] ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </td>
                </tr>
              ))}
              {filteredCases.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#7F8C8D] text-[13px]">
                    {t('common.noCasesFound')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal Overlay */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-[100] transition-all">
          <div className="bg-white/90 backdrop-blur-xl sm:rounded-3xl shadow-2xl w-full sm:w-[500px] max-h-[90vh] sm:max-h-[85vh] overflow-hidden flex flex-col rounded-t-3xl border border-white/50 animate-in slide-in-from-bottom-8 sm:slide-in-from-bottom-4 duration-300">
            {/* Mobile Drag Handle */}
            <div className="w-full h-1.5 flex justify-center mt-3 sm:hidden shrink-0">
              <div className="w-12 h-1.5 bg-slate-200 rounded-full" />
            </div>
            
            <div className="px-6 py-4 sm:p-6 border-b border-slate-100/50 flex items-center justify-between shrink-0">
              <h2 className="text-[18px] md:text-[20px] font-bold text-slate-800 font-heading tracking-tight">{t('common.createCase')}</h2>
              <button onClick={() => setIsCreateModalOpen(false)} className="bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 w-8 h-8 rounded-full flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 space-y-5 overflow-y-auto flex-1 custom-scrollbar">
              <div>
                <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                  {t('cases.applicantName')}
                </label>
                <input 
                  type="text" 
                  value={newCaseData.applicant}
                  onChange={(e) => setNewCaseData({ ...newCaseData, applicant: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 bg-slate-50/50 rounded-xl text-[13px] focus:outline-none focus:border-pink-300 focus:bg-white focus:ring-4 focus:ring-pink-100/50 transition-all" 
                  placeholder="VD: Nguyễn Văn A" 
                />
              </div>
              
              {workspaceVisaType === 'partner' && (
                <div>
                  <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                    {t('cases.sponsorName')}
                  </label>
                  <input 
                    type="text" 
                    value={newCaseData.sponsor}
                    onChange={(e) => setNewCaseData({ ...newCaseData, sponsor: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 bg-slate-50/50 rounded-xl text-[13px] focus:outline-none focus:border-pink-300 focus:bg-white focus:ring-4 focus:ring-pink-100/50 transition-all" 
                    placeholder="VD: Jane Smith" 
                  />
                </div>
              )}
              
              <div>
                <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                  {t('cases.visaTypeLabel')}
                </label>
                <div className="relative">
                  <select 
                    value={newCaseData.subclass}
                    onChange={(e) => setNewCaseData({ ...newCaseData, subclass: e.target.value })}
                    className="w-full px-4 py-3 pr-10 border border-slate-200 bg-slate-50/50 rounded-xl text-[13px] focus:outline-none focus:border-pink-300 focus:bg-white focus:ring-4 focus:ring-pink-100/50 transition-all appearance-none"
                  >
                    {workspaceVisaType === 'partner' && (
                      <>
                        <option>820/801</option>
                        <option>309/100</option>
                        <option>300</option>
                      </>
                    )}
                    {workspaceVisaType === 'student' && (
                      <>
                        <option>500 - Higher Education</option>
                        <option>500 - VET</option>
                        <option>500 - ELICOS</option>
                        <option>590 - Guardian</option>
                      </>
                    )}
                    {workspaceVisaType === 'visitor' && (
                      <>
                        <option>600 - Tourist Stream</option>
                        <option>600 - Sponsored Family</option>
                        <option>600 - Business Visitor</option>
                      </>
                    )}
                  </select>
                  <ChevronRight className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 rotate-90 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-bold text-slate-700 mb-1.5">
                  {t('cases.assignedLawyer')}
                </label>
                <input 
                  type="text"
                  value={newCaseData.lawyer}
                  onChange={(e) => setNewCaseData({ ...newCaseData, lawyer: e.target.value })}
                  placeholder="VD: Trần Minh Thảo"
                  className="w-full px-4 py-3 border border-slate-200 bg-slate-50/50 rounded-xl text-[13px] focus:outline-none focus:border-pink-300 focus:bg-white focus:ring-4 focus:ring-pink-100/50 transition-all"
                />
              </div>
            </div>
            
            <div className="p-5 sm:p-6 border-t border-slate-100/50 bg-slate-50/50 flex justify-end gap-3 shrink-0">
              <button 
                onClick={() => setIsCreateModalOpen(false)} 
                className="px-5 py-2.5 text-[13px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl min-w-[100px] transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button 
                onClick={handleSubmit} 
                className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-[13px] font-semibold hover:bg-slate-800 transition-all shadow-md min-w-[120px]"
              >
                {t('common.createNew')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function NotificationsTab({ notifications }: { notifications: any[] }) {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-100 pb-8">
        <div>
          <h2 className="text-[28px] md:text-[32px] font-bold text-slate-800 mb-2 font-heading tracking-tight">Trung tâm Thông báo</h2>
          <p className="text-[15px] text-slate-500 max-w-xl leading-relaxed">
            Danh sách tất cả các cập nhật từ hệ thống, các thay đổi hồ sơ quan trọng và cảnh báo từ <span className="font-bold text-slate-900 underline decoration-slate-200">Audit Engine</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
           <button className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-2xl text-[13px] font-bold transition-all border border-slate-200 shadow-sm font-heading tracking-tight">Đánh dấu đã đọc tất cả / Mark all as read</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="col-span-1 md:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-2 mb-4">
            <h3 className="text-[17px] font-bold text-slate-800 flex items-center gap-2.5 font-heading">
              <div className="p-2 bg-slate-100 rounded-xl">
                <Bell className="w-5 h-5 text-slate-600" />
              </div>
              Thông báo mới nhất
            </h3>
          </div>

          <div className="space-y-4">
            {notifications.map(n => (
              <div key={n.id} className="p-6 rounded-[2rem] bg-white border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-xl hover:shadow-slate-100/50 transition-all group border-l-4 border-l-transparent hover:border-l-slate-900">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-3 h-3 rounded-full mt-0.5",
                      n.type === 'error' ? "bg-pink-500" : 
                      n.type === 'warning' ? "bg-blue-400" : 
                      "bg-slate-200"
                    )} />
                    <div>
                      <h4 className="text-[16px] font-bold text-slate-800 group-hover:text-slate-900 transition-colors font-heading tracking-tight">{n.title}</h4>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 font-heading">{n.time}</div>
                    </div>
                  </div>
                  <button className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-slate-600 transition-all">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[14px] text-slate-600 leading-relaxed pl-6">{n.message}</p>
                <div className="flex items-center justify-end mt-4 pt-4 border-t border-slate-50 gap-3">
                  <button className="text-[12px] font-bold text-slate-500 hover:text-pink-600 px-4 py-2 rounded-xl transition-all font-heading tracking-tight">Bỏ qua / Ignore</button>
                  <button className="text-[12px] font-bold text-white bg-gradient-to-r from-blue-500 to-pink-500 hover:opacity-90 px-5 py-2.5 rounded-xl transition-all shadow-md font-heading tracking-tight">Xem chi tiết / View detail</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="p-8 rounded-[2.5rem] bg-slate-50 text-slate-900 border border-slate-200 shadow-sm relative overflow-hidden group">
            <div className="relative z-10">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mb-6 border border-slate-200 shadow-sm">
                <Sparkles className="w-6 h-6 text-slate-900" />
              </div>
              <h3 className="text-[20px] font-bold mb-3 font-heading leading-tight tracking-tight">Yêu cầu AI tư vấn chiến lược?</h3>
              <p className="text-slate-500 text-[13px] leading-relaxed mb-6 italic opacity-90 group-hover:opacity-100 transition-opacity">&quot;Piggy Legal IMMI giúp anh/chị tối ưu hóa hồ sơ và nhân sự thông qua phân tích dữ liệu chuyên sâu.&quot;</p>
              <button className="w-full py-3.5 bg-gradient-to-r from-blue-500 to-pink-500 hover:opacity-90 text-white rounded-2xl text-[14px] font-bold shadow-lg shadow-pink-200/50 transition-all hover:-translate-y-1 font-heading tracking-tight">Kích hoạt AI Scan</button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-[15px] font-bold text-slate-800 px-1 font-heading tracking-tight">Lọc thông báo / Filter</h3>
            <div className="space-y-2">
              {['Tất cả', 'Rủi ro hồ sơ', 'Hạn chót công tác', 'Cập nhật hệ thống'].map((cat, i) => (
                <div key={i} className={cn("flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all border font-heading", 
                  i === 0 ? "bg-gradient-to-r from-blue-500 to-pink-500 border-transparent text-white shadow-md shadow-pink-100/50" : "bg-white border-transparent hover:bg-slate-50 text-slate-600 hover:border-slate-100"
                )}>
                  <span className="text-[13px] font-bold">{cat}</span>
                  {i === 0 && <div className="w-5 h-5 bg-white text-pink-600 rounded-full flex items-center justify-center text-[10px] font-bold">3</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminUserManagement() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'lawyer'>('lawyer');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const authData = await res.json();
          if (authData.success && authData.user?.role === 'admin') {
            setIsAdmin(true);
            fetchUsers();
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (data.success) {
        setUsers(data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword || !newName) {
      toast.error('Vui lòng điền đầy đủ thông tin');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: newUsername, password: newPassword, name: newName, role: newRole })
      });
      const data = await res.json();
      
      if (data.success) {
        toast.success(data.message);
        setNewUsername('');
        setNewPassword('');
        setNewName('');
        setNewRole('lawyer');
        fetchUsers();
      } else {
        toast.error(data.error);
      }
    } catch (e) {
      toast.error('Lỗi khi tạo tài khoản');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <div className="text-sm text-slate-400">Đang kiểm tra quyền...</div>;
  if (!isAdmin) return null;

  return (
    <div className="bg-white rounded-xl border border-[#DCDDE1] p-6 shadow-[0_2px_4_rgba(0,0,0,0.02)] mt-6">
      <h2 className="text-[16px] font-bold text-[#2C3E50] mb-6 flex items-center gap-2">
        <Users className="w-5 h-5 text-indigo-500" />
        Quản lý Tài khoản (Admin)
      </h2>
      
      <div className="space-y-6">
        <div>
          <h3 className="text-[13px] font-bold text-slate-800 mb-3 border-b pb-2">Danh sách tài khoản nội bộ</h3>
          <ul className="space-y-2">
            {users.map((u, i) => (
              <li key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg text-[13px]">
                <div>
                  <span className="font-bold">{u.name}</span> <span className="text-slate-500">(@{u.username})</span>
                </div>
                <span className={cn("px-2 py-1 rounded text-[11px] font-bold", u.role === 'admin' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600")}>
                  {u.role === 'admin' ? 'Quản trị viên' : 'Nhân viên'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-4 border-t border-[#DCDDE1]">
          <h3 className="text-[13px] font-bold text-slate-800 mb-3">Tạo tài khoản mới</h3>
          <form onSubmit={handleCreateUser} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-bold text-slate-500 mb-1">Họ và tên</label>
                <input type="text" value={newName} onChange={e=>setNewName(e.target.value)} className="w-full border rounded-lg p-2 text-[13px]" placeholder="Nguyễn Văn A" />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-slate-500 mb-1">Tên đăng nhập</label>
                <input type="text" value={newUsername} onChange={e=>setNewUsername(e.target.value)} className="w-full border rounded-lg p-2 text-[13px]" placeholder="nguyenvana" />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-slate-500 mb-1">Mật khẩu</label>
                <input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} className="w-full border rounded-lg p-2 text-[13px]" placeholder="••••••••" />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-slate-500 mb-1">Phân quyền</label>
                <select value={newRole} onChange={(e) => setNewRole(e.target.value as any)} className="w-full border rounded-lg p-2 text-[13px]">
                  <option value="lawyer">Nhân viên / Luật sư</option>
                  <option value="admin">Quản trị viên (Admin)</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={isSubmitting} className="mt-3 bg-indigo-600 text-white px-4 py-2 rounded-lg text-[13px] font-bold hover:bg-indigo-700 transition-colors flex items-center gap-2">
              <Plus className="w-4 h-4" />
              {isSubmitting ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function SettingsTab() {
  const { t } = useLanguage();
  const [apiKey, setApiKey] = usePersistedState('user_gemini_api_key', '');
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="max-w-3xl">
      <div className="bg-white rounded-xl border border-[#DCDDE1] p-6 shadow-[0_2px_4_rgba(0,0,0,0.02)]">
        <h2 className="text-[16px] font-bold text-[#2C3E50] mb-6">{t('settings.title')}</h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-[13px] font-bold text-[#2F3640] mb-1.5">{t('settings.apiKey')}</label>
            <p className="text-[12px] text-[#7F8C8D] mb-3">{t('settings.apiKeyDesc')}</p>
            <input 
              type="password" 
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-3 py-2 border border-[#DCDDE1] rounded-lg text-[13px] focus:outline-none focus:border-[#2C3E50]" 
              placeholder="AIzaSy..." 
            />
          </div>

          <div className="pt-4 border-t border-[#DCDDE1] flex items-center gap-4">
            <button 
              onClick={handleSave}
              className="bg-[#2C3E50] text-white px-4 py-2 rounded-lg text-[13px] font-semibold hover:bg-[#1A252F] transition-colors shadow-sm"
            >
              {t('settings.save')}
            </button>
            {isSaved && <span className="text-[13px] text-[#27AE60] font-medium">{t('settings.saved')}</span>}
          </div>
        </div>
      </div>

      <AdminUserManagement />
    </div>
  );
}

function NavItem({ label, icon, isActive, onClick, color, activeBg }: { label: string, icon: React.ReactNode, isActive: boolean, onClick?: () => void, color?: string, activeBg?: string }) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "px-4 py-2.5 rounded-xl text-[13px] cursor-pointer flex items-center gap-3 transition-all group border border-transparent shadow-none",
        isActive 
          ? "bg-gradient-to-r from-blue-50/80 to-white text-blue-800 font-bold border-l-4 border-l-blue-400 border-y-blue-50/30 border-r-transparent shadow-sm" 
          : "text-slate-500 hover:bg-gradient-to-r hover:from-pink-50/50 hover:to-white hover:text-pink-700 hover:border-pink-50/50"
      )}
    >
      <div className={cn(
        "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-300 shadow-sm border border-transparent",
        isActive ? "bg-white text-blue-500 border-blue-100 shadow-[0_2px_10px_rgba(59,130,246,0.1)]" : "bg-white text-slate-400 group-hover:text-pink-500 group-hover:border-pink-100 group-hover:shadow-[0_2px_10px_rgba(244,114,182,0.1)]"
      )}>
        {icon}
      </div>
      {label}
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
  return (
    <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-blue-50/50 p-4 md:p-5 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex items-center gap-4 transition-all hover:shadow-lg hover:shadow-blue-100/30 group relative overflow-hidden">
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-50 to-pink-50 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 -mr-6 -mt-6" />
      <div className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm border border-blue-50 text-blue-400 transition-colors group-hover:text-pink-500 relative z-10 group-hover:shadow-pink-100/50">
        {icon}
      </div>
      <div className="relative z-10">
        <div className="text-[10px] md:text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-0.5 font-heading">{title}</div>
        <div className="text-[20px] md:text-[24px] font-bold text-slate-800 leading-none tracking-tight">{value}</div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: CaseStatus }) {
  const { t } = useLanguage();
  switch (status) {
    case 'Preparing':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          {t('status.preparing')}
        </span>
      );
    case 'Lodged':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          {t('status.lodged')}
        </span>
      );
    case 'S56 RFI':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-[0_0_10px_rgba(244,63,94,0.2)]">
          <span className="relative flex w-2 h-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full w-2 h-2 bg-rose-600"></span>
          </span>
          {t('status.s56')}
        </span>
      );
    case 'Granted':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          {t('status.granted')}
        </span>
      );
    case 'Refused':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
          {t('status.refused')}
        </span>
      );
    default:
      return null;
  }
}
