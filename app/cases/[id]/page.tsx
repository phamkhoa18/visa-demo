'use client';

import { useState, use, useRef, useEffect, memo, useMemo, useCallback } from 'react';
import { 
  CheckSquare, Clock, Image as ImageIcon, MessageSquare, AlertTriangle, MapPin,
  PiggyBank, ChevronRight, FileText, Users, Home, HeartHandshake, Upload,
  Plus, ArrowLeft, Search, Bell, Calendar, Menu, X, Trash2, Download, Folder, Save, Edit3, LogOut,
  CheckCircle2, UploadCloud, UserCircle, FileIcon, Sparkles, LayoutDashboard, CloudDownload
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, differenceInMonths, parseISO } from 'date-fns';
import Image from 'next/image';
import Link from 'next/link';
import { PigAgentLogo } from '@/components/PigAgentLogo';
import { useIsMobile } from '@/hooks/use-mobile';
import localforage from 'localforage';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { motion } from 'motion/react';
import { saveAs } from 'file-saver';
import { GoogleGenAI } from '@google/genai';
import { toast } from 'sonner';
import { processEvidenceClient } from '@/app/utils/process-evidence';
import { analyzeDHALetter } from '@/app/actions/analyze-dha-letter';
import Loading from './loading';

function usePersistedState<T>(key: string, defaultValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(defaultValue);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    localforage.getItem<T>(key).then((val) => {
      if (val !== null) {
        setState(val);
      }
      setIsLoaded(true);
    });
  }, [key]);

  useEffect(() => {
    if (isLoaded) {
      const timer = setTimeout(() => {
        localforage.setItem(key, state).catch((err) => {
          console.error(`Error saving state for ${key}:`, err);
        });
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [key, state, isLoaded]);

  return [state, setState];
}

type Tab = 'overview' | 'checklist' | 'timeline' | 'evidence' | 'messages' | 'documents' | 'filenotes' | 'application' | 'notifications';

export default function CaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const isMobile = useIsMobile();
  
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  const [notifications] = useState([
    { id: 1, title: 'Báo động Red Team', message: 'Phát hiện mâu thuẫn trong timeline của Hồ sơ Nguyễn Văn A.', time: '10 phút trước', type: 'error' },
    { id: 2, title: 'Hạn chót sắp tới', message: 'AFP của khách hàng sẽ hết hạn trong 30 ngày tới.', time: '2 giờ trước', type: 'warning' },
    { id: 3, title: 'Tài liệu mới', message: 'Hồ sơ đã được cập nhật thêm bằng chứng Tài chính.', time: '5 giờ trước', type: 'info' },
  ]);

  if (!isMounted) {
    return <Loading />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F7F6] text-[#2F3640] font-sans relative">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen} 
        isMobile={isMobile} 
        notifications={notifications}
      />
      <MainContent 
        activeTab={activeTab} 
        isMobile={isMobile} 
        setIsSidebarOpen={setIsSidebarOpen} 
        caseId={id}
        notifications={notifications}
      />
    </div>
  );
}

function Sidebar({ 
  activeTab, 
  setActiveTab, 
  isOpen, 
  setIsOpen, 
  isMobile,
  notifications
}: { 
  activeTab: Tab, 
  setActiveTab: (t: Tab) => void, 
  isOpen: boolean, 
  setIsOpen: (o: boolean) => void, 
  isMobile: boolean,
  notifications: any[]
}) {
  const { t } = useLanguage();
  const [workspaceVisaType, setWorkspaceVisaType] = useState<'partner' | 'student' | 'visitor'>('partner');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('workspace_visa_type') as 'partner' | 'student' | 'visitor';
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) setWorkspaceVisaType(stored);
    }
  }, []);

  return (
    <>
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/10 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside className={cn(
        "bg-white/60 backdrop-blur-2xl border-r border-slate-100/80 text-slate-800 flex flex-col py-6 transition-all duration-300",
        isMobile ? "fixed inset-y-0 left-0 w-[260px] z-50" : "w-[220px] z-20",
        isMobile && !isOpen && "-translate-x-full"
      )}>
        <div className="flex items-center justify-between px-6 pb-6">
          <div className="flex items-center gap-2.5">
            <PigAgentLogo className="w-8 h-8 transition-transform duration-300 hover:scale-110 opacity-80" />
            <span className="text-[15px] font-bold tracking-tight text-slate-800 font-heading">PIGGY LEGAL</span>
          </div>
          {isMobile && (
            <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-slate-100 rounded text-slate-400">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="px-6 pb-4 mb-4 border-b border-slate-50">
          <Link href="/" className="flex items-center gap-2 text-[12px] text-slate-400 hover:text-pink-500 transition-colors font-medium">
            <ArrowLeft className="w-3.5 h-3.5" /> {t('common.backToList')}
          </Link>
        </div>
        <nav className="flex-1 flex flex-col overflow-y-auto space-y-1 mt-2">
          <NavItem 
            icon={<LayoutDashboard className="w-4.5 h-4.5" />}
            label={t('case.overview')} 
            isActive={activeTab === 'overview'} 
            onClick={() => { setActiveTab('overview'); if(isMobile) setIsOpen(false); }} 
          />
          <NavItem 
            icon={<Folder className="w-4.5 h-4.5" />}
            label="Application Form" 
            isActive={activeTab === 'application'} 
            onClick={() => { setActiveTab('application'); if(isMobile) setIsOpen(false); }} 
          />
          <NavItem 
            icon={<CheckSquare className="w-4.5 h-4.5" />}
            label={t('case.checklist')} 
            isActive={activeTab === 'checklist'} 
            onClick={() => { setActiveTab('checklist'); if(isMobile) setIsOpen(false); }} 
          />
          <NavItem 
            icon={<Edit3 className="w-4.5 h-4.5" />}
            label="File Note" 
            isActive={activeTab === 'filenotes'} 
            onClick={() => { setActiveTab('filenotes'); if(isMobile) setIsOpen(false); }} 
          />
          
          {workspaceVisaType === 'partner' && (
            <NavItem 
              icon={<Calendar className="w-4.5 h-4.5" />}
              label={t('case.timeline')} 
              isActive={activeTab === 'timeline'} 
              onClick={() => { setActiveTab('timeline'); if(isMobile) setIsOpen(false); }} 
            />
          )}
          
          <NavItem 
            icon={<Search className="w-4.5 h-4.5" />}
            label={t('case.evidence')} 
            isActive={activeTab === 'evidence'} 
            onClick={() => { setActiveTab('evidence'); if(isMobile) setIsOpen(false); }} 
          />
          
          {workspaceVisaType === 'partner' && (
            <NavItem 
              icon={<Users className="w-4.5 h-4.5" />}
              label="Form 888" 
              isActive={activeTab === 'messages'} 
              onClick={() => { setActiveTab('messages'); if (isMobile) setIsOpen(false); }} 
            />
          )}

          <NavItem 
            icon={
              <div className="relative">
                <Bell className="w-4.5 h-4.5" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-pink-500 rounded-full ring-2 ring-white animate-pulse"></span>
              </div>
            }
            label="Thông báo" 
            isActive={activeTab === 'notifications'} 
            onClick={() => { setActiveTab('notifications'); if(isMobile) setIsOpen(false); }} 
          />
        </nav>
        <div className="px-6 mt-auto pb-4 space-y-3 pt-4 border-t border-slate-50">
          <div 
            className="flex items-center gap-3 py-2 text-[13px] text-slate-400 hover:text-rose-500 cursor-pointer transition-colors font-medium"
            onClick={async () => {
              try {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.href = '/login';
              } catch (err) {}
            }}
          >
            <LogOut className="w-3.5 h-3.5" />
            {t('nav.logout')}
          </div>
        </div>
      </aside>
    </>
  );
}

function NavItem({ label, icon, isActive, onClick }: { label: string, icon?: React.ReactNode, isActive: boolean, onClick: () => void }) {
  return (
    <div onClick={onClick} className={cn(
      "px-6 py-2.5 text-[13px] cursor-pointer flex items-center gap-3 transition-all font-semibold rounded-xl mx-2 group border border-transparent", 
      isActive 
        ? "bg-gradient-to-r from-blue-50/80 to-white text-blue-800 border-l-4 border-l-blue-400 border-y-blue-50/30 border-r-transparent shadow-sm" 
        : "text-slate-500 hover:bg-gradient-to-r hover:from-pink-50/50 hover:to-white hover:text-pink-700 hover:border-pink-50/50"
    )}>
      <div className={cn("transition-all duration-300", isActive ? "text-blue-500" : "text-slate-400 group-hover:text-pink-500")}>
        {icon}
      </div>
      {label}
    </div>
  );
}

function MainContent({ 
  activeTab, 
  isMobile, 
  setIsSidebarOpen,
  caseId,
  notifications
}: { 
  activeTab: Tab, 
  isMobile: boolean, 
  setIsSidebarOpen: (o: boolean) => void,
  caseId: string,
  notifications: any[]
}) {
  const { t } = useLanguage();
  const [workspaceVisaType, setWorkspaceVisaType] = useState<'partner' | 'student' | 'visitor'>('partner');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('workspace_visa_type') as 'partner' | 'student' | 'visitor';
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (stored) setWorkspaceVisaType(stored);
    }
  }, []);
  const [assignedStaff, setAssignedStaff] = usePersistedState<string[]>(`case_${caseId}_staff`, ['Trần Minh Thảo']);
  const [isStaffPopupOpen, setIsStaffPopupOpen] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');

  const handleAddStaff = () => {
    if (newStaffName.trim() && !assignedStaff.includes(newStaffName.trim())) {
      setAssignedStaff([...assignedStaff, newStaffName.trim()]);
      setNewStaffName('');
    }
  };

  const handleRemoveStaff = (nameToRemove: string) => {
    setAssignedStaff(assignedStaff.filter(name => name !== nameToRemove));
  };

  return (
    <main className="flex-1 flex flex-col h-full overflow-hidden bg-white relative z-30">
      <header className="h-auto min-h-[70px] bg-white sticky top-0 z-[100] border-b border-slate-100 flex flex-col xl:flex-row items-start xl:items-center justify-between px-4 md:px-8 py-4 shrink-0 gap-4 transition-all duration-300">
        <div className="flex items-center gap-4 w-full xl:w-auto">
          {isMobile && (
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2.5 bg-white/50 hover:bg-white shadow-sm border border-slate-100 rounded-2xl transition-all active:scale-95"
            >
              <Menu className="w-5 h-5 text-slate-600" />
            </button>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[17px] md:text-[20px] font-bold text-slate-800 tracking-tight font-heading">Nguyễn Văn A {workspaceVisaType === 'partner' ? '& Jane Smith' : ''}</h2>
            <div className="flex items-center gap-1.5">
              <span className={cn("px-3 py-1 rounded-full text-[10px] md:text-[11px] font-bold tracking-wider", 
                workspaceVisaType === 'partner' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 
                workspaceVisaType === 'student' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' : 
                'bg-emerald-50 text-emerald-600 border border-emerald-100'
              )}>
                {workspaceVisaType === 'partner' ? 'VISA 820/801' : 
                 workspaceVisaType === 'student' ? 'VISA 500' : 'VISA 600'}
              </span>
              <span className="bg-rose-50 text-rose-600 px-3 py-1 rounded-full text-[10px] md:text-[11px] font-bold border border-rose-100 tracking-wider">S56 RFI</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between xl:justify-end gap-5 w-full xl:w-auto border-t xl:border-t-0 pt-3 xl:pt-0 border-slate-100/50">
          <div className="flex items-center gap-5">
            <div className="relative border-l border-slate-100 pl-5">
              <div 
                className="flex items-center gap-2.5 cursor-pointer hover:bg-slate-50 py-2 px-3 rounded-2xl transition-all border border-transparent hover:border-slate-100 shadow-sm md:shadow-none"
                onClick={() => setIsStaffPopupOpen(!isStaffPopupOpen)}
              >
                <div className="text-[12px] md:text-[13px] text-slate-400 font-medium">
                  <span className="hidden sm:inline font-bold uppercase tracking-wider text-[10px] mr-2 text-slate-400">{t('common.lawyer')}: </span>
                  <span className="text-slate-700 font-bold">
                    {assignedStaff.length > 0 ? (
                      assignedStaff.length > 1 ? `${assignedStaff[0]} +${assignedStaff.length - 1}` : assignedStaff[0]
                    ) : 'Chưa phân công'}
                  </span>
                </div>
                <Users className="w-4 h-4 text-indigo-500 transition-colors" />
              </div>
              
              {isStaffPopupOpen && (
                <div className="absolute right-0 top-full mt-3 w-72 bg-white/90 backdrop-blur-2xl rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-white/60 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Người phụ trách hồ sơ</span>
                    <button onClick={() => setIsStaffPopupOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-4 max-h-56 overflow-y-auto space-y-2">
                    {assignedStaff.length === 0 ? (
                      <div className="text-[12px] text-slate-400 italic text-center py-4">Chưa có ai được phân công</div>
                    ) : (
                      assignedStaff.map(staff => (
                        <div key={staff} className="flex justify-between items-center text-[13px] p-3 hover:bg-slate-50 rounded-2xl group transition-colors border border-transparent hover:border-slate-100">
                          <span className="text-slate-700 font-medium">{staff}</span>
                          <button onClick={() => handleRemoveStaff(staff)} className="p-1.5 text-rose-400 opacity-0 group-hover:opacity-100 hover:bg-rose-50 rounded-lg transition-all">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-4 border-t border-slate-50 bg-slate-50/30">
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={newStaffName}
                        onChange={(e) => setNewStaffName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddStaff()}
                        placeholder="Thêm nhân viên..."
                        className="flex-1 text-[12px] px-3 py-2.5 bg-white border border-slate-100 rounded-xl outline-none focus:border-pink-300 transition-all font-medium"
                      />
                      <button onClick={handleAddStaff} className="bg-slate-900 text-white p-2.5 rounded-xl hover:bg-black transition-all shadow-md active:scale-90">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <div className="flex-1 overflow-y-auto p-4 md:p-6" onClick={() => isStaffPopupOpen && setIsStaffPopupOpen(false)}>
        <div className="flex flex-col gap-5">
          {activeTab === 'overview' && <OverviewTab caseId={caseId} workspaceVisaType={workspaceVisaType} />}
          {activeTab === 'application' && <ApplicationTab caseId={caseId} workspaceVisaType={workspaceVisaType} />}
          {activeTab === 'checklist' && <ChecklistTab caseId={caseId} workspaceVisaType={workspaceVisaType} />}
          {activeTab === 'filenotes' && <FileNotesTab caseId={caseId} />}
          {activeTab === 'timeline' && <TimelineTab caseId={caseId} workspaceVisaType={workspaceVisaType} />}
          {activeTab === 'evidence' && <EvidenceTab caseId={caseId} workspaceVisaType={workspaceVisaType} />}
          {activeTab === 'documents' && <DocumentsTab caseId={caseId} workspaceVisaType={workspaceVisaType} />}
          {activeTab === 'messages' && <Form888ManagerTab caseId={caseId} />}
          {activeTab === 'notifications' && <NotificationsTab notifications={notifications} caseId={caseId} workspaceVisaType={workspaceVisaType} />}
        </div>
      </div>
    </main>
  );
}

import { runCaseAudit, extractTasksLocal, extractTimelineLocal, type AuditFinding, type CaseData } from '@/lib/audit-engine';

function RedTeamSidebar({ workspaceVisaType, caseId }: { workspaceVisaType?: 'partner' | 'student' | 'visitor', caseId: string }) {
  const { t } = useLanguage();
  
  // Load data for auditing locally without AI
  const [events] = usePersistedState<any[]>(`case_${caseId}_timeline_events`, []);
  const [items] = usePersistedState<any[]>(`case_${caseId}_evidence_items_${workspaceVisaType}`, []);
  const [appDocs] = usePersistedState<any[]>(`case_${caseId}_applicant_docs`, []);
  const [spDocs] = usePersistedState<any[]>(`case_${caseId}_sponsor_docs`, []);

  const auditFindings = useMemo(() => {
    const data: CaseData = {
      visaType: workspaceVisaType || 'partner',
      milestones: events.map(e => ({ date: e.date, type: e.title })),
      evidence: items.map(i => ({ category: i.categoryId, date: i.files?.[0]?.uploadDate })),
      documents: [
        ...appDocs.map(d => ({ type: d.label, status: d.status })),
        ...spDocs.map(d => ({ type: d.label, status: d.status }))
      ] as any
    };
    return runCaseAudit(data);
  }, [workspaceVisaType, events, items, appDocs, spDocs]);

  const riskFindings = auditFindings.filter(f => f.type === 'risk');
  const warningFindings = auditFindings.filter(f => f.type === 'warning');

  return (
    <div className="bg-slate-50 border border-slate-200 shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-4 rounded-[1.5rem] flex flex-col h-full relative overflow-hidden group">
      <div className="flex items-center justify-between mb-4 relative z-10">
        <div className="flex items-center gap-2">
          <label className="text-sm">🐷</label>
          <span className="text-[12px] font-bold text-slate-700 tracking-tight font-heading uppercase">Audit Engine</span>
        </div>
        <div className="px-2 py-0.5 bg-emerald-100/50 text-emerald-700 rounded-full text-[8px] font-bold border border-emerald-200 uppercase">
          Local
        </div>
      </div>
      
      <div className="space-y-2 relative z-10 flex-1 overflow-y-auto pr-1 scrollbar-hide">
        {auditFindings.length === 0 ? (
          <div className="bg-white border border-emerald-100 p-4 rounded-xl text-center">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
            <p className="text-[12px] font-bold text-emerald-700">Chưa phát hiện rủi ro!</p>
            <p className="text-[10px] text-emerald-600 mt-1">Thuật toán không thấy điểm mâu thuẫn.</p>
          </div>
        ) : (
          auditFindings.map((finding, idx) => (
            <div 
              key={idx}
              className={cn(
                "p-3.5 rounded-xl text-[11px] leading-snug shadow-sm border transition-all",
                finding.type === 'risk' ? "bg-white border-rose-200 text-slate-700" : 
                finding.type === 'warning' ? "bg-white border-amber-200 text-slate-700" :
                "bg-white border-blue-200 text-slate-700"
              )}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <div className={cn("w-1.5 h-1.5 rounded-full", 
                  finding.type === 'risk' ? "bg-rose-500" : 
                  finding.type === 'warning' ? "bg-amber-500" : "bg-blue-500"
                )} />
                <strong className={cn("uppercase tracking-widest text-[8px] font-bold",
                  finding.type === 'risk' ? "text-rose-500" : 
                  finding.type === 'warning' ? "text-amber-500" : "text-blue-500"
                )}>
                  {finding.type === 'risk' ? 'Rủi ro' : finding.type === 'warning' ? 'Cảnh báo' : 'Thông tin'}
                </strong> 
              </div>
              <p className="font-bold text-slate-900 mb-0.5 leading-tight">{finding.message}</p>
              <p className="text-slate-500 text-[10px]">{finding.suggestion}</p>
            </div>
          ))
        )}
      </div>

      <div className={cn("mt-4 p-3 rounded-xl border relative z-10 shadow-sm transition-colors", 
        riskFindings.length > 0 ? "bg-rose-100/30 border-rose-200 text-rose-800" : 
        warningFindings.length > 0 ? "bg-amber-100/30 border-amber-200 text-amber-800" : 
        "bg-emerald-100/30 border-emerald-200 text-emerald-800"
      )}>
        <p className="text-[10px] leading-relaxed font-bold">
          {riskFindings.length > 0 
            ? "Ưu tiên xử lý các điểm đỏ trước khi nộp đơn." 
            : "Hồ sơ đang ở trạng thái tốt. Duy trì cập nhật."}
        </p>
      </div>
    </div>
  );
}

function NotificationsTab({ notifications, caseId, workspaceVisaType }: { notifications: any[], caseId: string, workspaceVisaType: string }) {
  const { t } = useLanguage();
  
  // Use existing audit findings for suggestions
  const [events] = usePersistedState<any[]>(`case_${caseId}_timeline_events`, []);
  const [items] = usePersistedState<any[]>(`case_${caseId}_evidence_items_${workspaceVisaType}`, []);
  const [appDocs] = usePersistedState<any[]>(`case_${caseId}_applicant_docs`, []);
  const [spDocs] = usePersistedState<any[]>(`case_${caseId}_sponsor_docs`, []);

  const auditFindings = useMemo(() => {
    const data: CaseData = {
      visaType: (workspaceVisaType as any) || 'partner',
      milestones: events.map(e => ({ date: e.date, type: e.title })),
      evidence: items.map(i => ({ category: i.categoryId, date: i.files?.[0]?.uploadDate })),
      documents: [
        ...appDocs.map(d => ({ type: d.label, status: d.status })),
        ...spDocs.map(d => ({ type: d.label, status: d.status }))
      ] as any
    };
    return runCaseAudit(data);
  }, [workspaceVisaType, events, items, appDocs, spDocs]);

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-100 pb-8">
        <div>
          <h2 className="text-[28px] md:text-[32px] font-bold text-slate-800 mb-2 font-heading tracking-tight">Trung tâm Thông báo & Gợi ý</h2>
          <p className="text-[15px] text-slate-500 max-w-xl leading-relaxed">
            Nơi tổng hợp các cảnh báo rủi ro từ <span className="font-bold text-slate-900 underline decoration-slate-200">Red Team</span> và các gợi ý thông minh giúp tối ưu hóa hồ sơ di trú.
          </p>
        </div>
        <div className="flex items-center gap-3">
           <button className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-2xl text-[13px] font-bold transition-all border border-slate-200 shadow-sm font-heading tracking-tight">Đánh dấu đã đọc / Mark as read</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left column: Notifications Feed */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-[17px] font-bold text-slate-800 flex items-center gap-2.5 font-heading">
              <div className="p-2 bg-slate-100 rounded-xl">
                <Bell className="w-5 h-5 text-slate-600" />
              </div>
              Bảng tin cập nhật
            </h3>
            <span className="px-2.5 py-1 bg-slate-900 text-white text-[10px] font-bold rounded-full uppercase tracking-wider font-heading">Mới nhất / Newest</span>
          </div>
          
          <div className="space-y-4">
            {notifications.map(n => (
              <div key={n.id} className="p-6 rounded-[2rem] bg-white border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-xl hover:shadow-slate-100/50 transition-all group border-l-4 border-l-transparent hover:border-l-slate-900 relative overflow-hidden">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className={cn("w-2.5 h-2.5 rounded-full",
                        n.type === 'error' ? "bg-slate-900" : 
                        n.type === 'warning' ? "bg-slate-400" : 
                        "bg-slate-200"
                      )} />
                      <span className="text-[15px] font-bold text-slate-800 group-hover:text-slate-900 transition-all font-heading tracking-tight">{n.title}</span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest font-heading">{n.time}</span>
                  </div>
                  <p className="text-[14px] text-slate-600 leading-relaxed mb-4">{n.message}</p>
                  <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                     <div className="flex -space-x-2">
                        {[1,2,3].map(i => (
                          <div key={i} className="w-7 h-7 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 font-heading">
                             {String.fromCharCode(65 + i)}
                          </div>
                        ))}
                     </div>
                     <button className="text-[12px] font-bold text-slate-900 hover:bg-slate-50 px-4 py-2 rounded-xl transition-all border border-slate-200 font-heading tracking-tight">Xử lý ngay / Process</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Smart Suggestions (Logic from Audit) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-[17px] font-bold text-slate-800 flex items-center gap-2.5 font-heading">
              <div className="p-2 bg-slate-50 rounded-xl">
                <Sparkles className="w-5 h-5 text-slate-400" />
              </div>
              Gợi ý từ Pig Red Team
            </h3>
          </div>

          <div className="space-y-4">
            {auditFindings.map((finding, idx) => (
              <div key={idx} className="p-6 rounded-[2rem] bg-slate-50/50 border border-slate-100 shadow-sm transition-all hover:bg-white hover:shadow-xl group">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <AlertTriangle className={cn("w-6 h-6", finding.type === 'risk' ? "text-slate-900" : "text-slate-400")} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-[14px] font-bold text-slate-800 mb-2 leading-tight group-hover:text-slate-900 transition-colors uppercase tracking-tight font-heading">{finding.message}</h4>
                    <p className="text-[13px] text-slate-500 leading-relaxed mb-4 italic p-3 bg-white/60 rounded-2xl border border-slate-100">&quot;{finding.suggestion}&quot;</p>
                    <div className="flex flex-wrap gap-2">
                       <button className="text-[11px] font-bold bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-2xl hover:bg-slate-50 transition-all flex items-center gap-2 font-heading tracking-tight">
                         <Save className="w-3 h-3" /> Lưu ghi chú
                       </button>
                       <button className="text-[11px] font-bold bg-slate-900 text-white px-4 py-2 rounded-2xl hover:bg-slate-800 shadow-md border border-slate-900 transition-all font-heading tracking-tight">Chi tiết mâu thuẫn</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {auditFindings.length === 0 && (
               <div className="p-10 rounded-[3rem] bg-slate-50/40 border border-dashed border-slate-200 text-center relative overflow-hidden group">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-slate-50 shadow-xl relative z-10">
                     <CheckCircle2 className="w-10 h-10 text-slate-900" />
                  </div>
                  <h4 className="text-[18px] font-bold text-slate-900 mb-2 relative z-10 font-heading tracking-tight">Hồ sơ Lý tưởng! / Perfect!</h4>
                  <p className="text-[13px] text-slate-500 px-6 relative z-10 leading-relaxed">PIG Audit Engine chưa tìm thấy sơ hở nào. Hồ sơ của anh/chị đang cực kỳ sắc bén.</p>
               </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ caseId, workspaceVisaType = 'partner' }: { caseId: string, workspaceVisaType?: 'partner' | 'student' | 'visitor' }) {
  const { t } = useLanguage();
  
  const defaultTasks = workspaceVisaType === 'student' ? [
    { id: 1, title: 'Bổ sung OSHC (Bảo hiểm y tế du học)', deadline: 'Hạn chót / Deadline: 08/05/2026', completed: false, isUrgent: true },
    { id: 2, title: 'Khách hàng đi khám sức khỏe (Bupa eMedical)', deadline: 'Đã đặt lịch / Booked: 20/04/2026', completed: false, isUrgent: false },
    { id: 3, title: 'Giải trình gap 6 tháng trong GS Statement', deadline: 'Piggy Legal IMMI đề xuất / AI suggestion', completed: false, isUrgent: false },
  ] : workspaceVisaType === 'visitor' ? [
    { id: 1, title: 'Xin thư mời từ người bảo lãnh', deadline: 'Hạn chót / Deadline: 08/05/2026', completed: false, isUrgent: true },
    { id: 2, title: 'Dịch thuật Căn cước công dân', deadline: 'Đang chờ xử lý / Pending', completed: false, isUrgent: false },
    { id: 3, title: 'Kiểm tra logic Lịch trình du lịch khớp với Thư xin nghỉ phép', deadline: 'Piggy Legal IMMI đề xuất / AI suggestion', completed: false, isUrgent: false },
  ] : [
    { id: 1, title: 'Bổ sung Cảnh sát liên bang Úc (AFP) cho Sponsor / Add AFP for Sponsor', deadline: 'Hạn chót / Deadline: 08/05/2026 (Yêu cầu S56)', completed: false, isUrgent: true },
    { id: 2, title: 'Khách hàng đi khám sức khỏe (Bupa) / Client medical exam (Bupa)', deadline: 'Đã đặt lịch / Booked: 20/04/2026', completed: false, isUrgent: false },
    { id: 3, title: 'Giải trình khoảng trống (gap) 5 tháng trong timeline / Explain 5-month gap in timeline', deadline: 'Piggy Legal IMMI đề xuất / AI suggestion', completed: false, isUrgent: false },
  ];
  
  const [tasks, setTasks] = usePersistedState(`case_${caseId}_tasks_${workspaceVisaType}`, defaultTasks);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDeadline, setNewTaskDeadline] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiGeneratedTasks, setAiGeneratedTasks] = useState<any[]>([]);
  const [selectedAiTasks, setSelectedAiTasks] = useState<Set<number>>(new Set());
  const [isTextModalOpen, setIsTextModalOpen] = useState(false);
  const [textAnalysisInput, setTextAnalysisInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleTask = (id: number) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const handleManualAdd = () => {
    if (newTaskTitle) {
      setTasks([...tasks, { 
        id: Date.now(), 
        title: newTaskTitle, 
        deadline: newTaskDeadline ? `${t('common.deadline')}: ${format(new Date(newTaskDeadline), 'dd/MM/yyyy')}` : t('common.noDeadline'), 
        completed: false, 
        isUrgent: false 
      }]);
      setNewTaskTitle('');
      setNewTaskDeadline('');
      setIsModalOpen(false);
    }
  };

  const handlePasteTextAnalysis = () => {
    setIsTextModalOpen(true);
  };

  const processTextAnalysis = () => {
    if (!textAnalysisInput.trim()) {
      toast.error('Vui lòng nhập nội dung cần trích xuất.');
      return;
    }

    const localTasks = extractTasksLocal(textAnalysisInput);
    if (localTasks.length > 0) {
      const formattedTasks = localTasks.map(task => ({
        id: Date.now() + Math.random(),
        title: task.task,
        deadline: task.deadline ? `${t('common.deadline')}: ${task.deadline}` : t('common.unknownDeadline'),
        completed: false,
        isUrgent: true,
        source: 'Local Engine'
      }));
      setAiGeneratedTasks(formattedTasks);
      setSelectedAiTasks(new Set(formattedTasks.map(t => t.id)));
      toast.success(`Đã trích xuất ${formattedTasks.length} task bằng thuật toán nội bộ!`);
      setTextAnalysisInput('');
      setIsTextModalOpen(false);
      setIsModalOpen(true); // Open the modal to show extracted tasks
    } else {
      toast.info('Không tìm thấy task tiêu chuẩn qua thuật toán nội bộ. Hãy thử phân tích bằng AI quét ảnh/pdf.');
    }
  };

  const processFiles = async (files: File[]) => {
    setIsAnalyzing(true);
    const allNewTasks: any[] = [];
    
    try {
      for (const file of files) {
        const base64String = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
        });

        try {
          const userApiKey = await localforage.getItem<string>('user_gemini_api_key') || undefined;
          const aiTasks = await analyzeDHALetter(base64String, file.type, userApiKey);
          if (aiTasks && aiTasks.length > 0) {
            const formattedTasks = aiTasks.map((task: any, _idx: number) => ({
              id: Date.now() + Math.random(),
              title: task.title,
              deadline: task.deadline ? `${t('common.deadline')}: ${format(new Date(task.deadline), 'dd/MM/yyyy')} (Đã trừ hao 7 ngày / 7 days buffer added)` : t('common.unknownDeadline'),
              completed: false,
              isUrgent: task.isUrgent !== undefined ? task.isUrgent : true
            }));
            allNewTasks.push(...formattedTasks);
          }
        } catch (error: any) {
          console.error(`Error processing file ${file.name}:`, error);
          toast.error(t('case.aiProcessingError').replace('{name}', file.name).replace('{error}', error.message || 'Error'));
        }
      }

      if (allNewTasks.length > 0) {
        setAiGeneratedTasks(allNewTasks);
        setSelectedAiTasks(new Set(allNewTasks.map(t => t.id))); 
      } else if (files.length > 0) {
        toast.info(t('case.aiNoTasksFound'));
      }
    } catch (error) {
      console.error(error);
      toast.error('Có lỗi xảy ra khi xử lý tài liệu.');
    } finally {
      setIsAnalyzing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (isAnalyzing) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleSaveAiTasks = () => {
    const tasksToSave = aiGeneratedTasks.filter(t => selectedAiTasks.has(t.id));
    if (tasksToSave.length > 0) {
      setTasks(prev => [...prev, ...tasksToSave]);
    }
    setAiGeneratedTasks([]);
    setSelectedAiTasks(new Set());
    setIsModalOpen(false);
  };

  const toggleAiTaskSelection = (id: number) => {
    const newSelected = new Set(selectedAiTasks);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedAiTasks(newSelected);
  };

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6">
        <div className="space-y-6">
        {/* Top Stats - Deluxe Bento Box */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 bg-white border border-slate-100 p-6 rounded-[2rem] shadow-sm relative overflow-hidden group">
            <div className="relative z-10 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-slate-900 flex items-center justify-center text-white shadow-lg">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <span className="px-3 py-1 bg-slate-100 text-slate-900 rounded-full text-[9px] font-bold uppercase tracking-widest border border-slate-200 font-heading tracking-tight">Priority Status</span>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-heading tracking-widest">{t('dashboard.status')}</div>
                <div className="text-[24px] md:text-[28px] font-bold text-slate-900 tracking-tight leading-none mb-4 font-heading">S56 Request <br/>for Information</div>
                <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-400">
                  <Calendar className="w-3.5 h-3.5 opacity-60" />
                  {t('dashboard.receivedDate')}: 10/04/2026
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-3 bg-white border border-slate-100 p-6 rounded-[2rem] shadow-sm relative overflow-hidden group">
            <div className="relative z-10 flex flex-col justify-between h-full">
              <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-100 mb-4">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 font-heading tracking-widest">{t('common.deadline')} S56</div>
                <div className="text-[26px] md:text-[30px] font-bold text-slate-900 tracking-tighter leading-none mb-3 font-heading">08/05/2026</div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-900 rounded-full text-[10px] font-bold border border-slate-200 font-heading tracking-tight">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-900 animate-pulse"></span>
                  {t('case.daysLeft').replace('{count}', '23')}
                </div>
              </div>
            </div>
          </div>

          <div className="md:col-span-4 bg-white border border-slate-100 p-6 rounded-[2rem] shadow-sm relative overflow-hidden group">
            <div className="relative z-10 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-100">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="text-[22px] md:text-[26px] font-bold text-slate-900 tracking-tight font-heading">85%</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2.5 font-heading tracking-widest">{t('cases.progress')}</div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-slate-900 h-full rounded-full transition-all duration-1000" 
                    style={{ width: '85%' }}
                  />
                </div>
                <div className="mt-2.5 text-[9px] font-bold text-slate-400 flex justify-between tracking-widest uppercase font-heading">
                  <span>PREPARING</span>
                  <span>SUBMITTED</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modern Action Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-lg shadow-slate-200">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[16px] md:text-[17px] font-bold text-slate-900 tracking-tight">{t('case.smartTasks')}</h2>
              <p className="text-[11px] text-slate-400 font-medium tracking-tight">Thuật toán thông minh tối ưu hồ sơ (Local & AI hybrid)</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button 
              onClick={() => setIsModalOpen(true)} 
              className="group flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-pink-500 hover:opacity-90 text-white text-[12px] font-bold rounded-xl transition-all shadow-md active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform" />
              {t('common.addTask')}
            </button>
            <button 
              onClick={handlePasteTextAnalysis}
              className="group flex items-center gap-2 px-4 py-2.5 bg-white border border-blue-100/50 rounded-xl hover:bg-blue-50/30 transition-all shadow-sm shadow-blue-100/20 active:scale-95"
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-blue-100 to-pink-100 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <span className="text-[12px] font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-pink-600">Phân Tích Text Nhanh</span>
            </button>
          </div>
        </div>

        {/* Task Grid - Bento Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map(task => (
            <div 
              key={task.id} 
              className={cn(
                "group p-4 rounded-3xl border transition-all duration-300 relative overflow-hidden",
                task.completed ? "bg-slate-50/50 border-slate-100 grayscale opacity-60" : "bg-white border-white shadow-[0_10px_30px_rgba(0,0,0,0.02)] hover:shadow-xl hover:border-indigo-100",
                task.isUrgent && !task.completed && "border-rose-100 shadow-rose-100/10"
              )}
            >
              {task.isUrgent && !task.completed && (
                <div className="absolute top-0 left-0 w-1 h-full bg-rose-500" />
              )}
              
              <div className="flex items-start gap-4">
                <button 
                  onClick={() => toggleTask(task.id)}
                  className={cn(
                    "mt-0.5 w-6 h-6 rounded-xl flex items-center justify-center shrink-0 border-2 transition-all duration-300",
                    task.completed 
                      ? "bg-slate-900 border-slate-900 text-white" 
                      : "bg-white border-slate-200 text-transparent hover:border-indigo-500"
                  )}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                </button>

                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h3 className={cn(
                      "text-[14px] md:text-[15px] font-bold leading-tight tracking-tight transition-all",
                      task.completed ? "text-slate-400 line-through" : "text-slate-800"
                    )}>
                      {task.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className={cn(
                      "inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border",
                      task.isUrgent && !task.completed ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-slate-50 text-slate-500 border-slate-100"
                    )}>
                      {task.isUrgent ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {task.deadline}
                    </div>
                    {task.isUrgent && !task.completed && (
                      <span className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Urgent</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="hidden xl:block">
        <RedTeamSidebar workspaceVisaType={workspaceVisaType} caseId={caseId} />
      </div>
    </div>

    {isTextModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-[600px] max-w-full overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-white">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/50 to-pink-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-pink-100 flex items-center justify-center text-blue-600 shadow-sm border border-white">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[18px] font-bold text-slate-900 tracking-tight">Phân Tích Text Nhanh</h2>
                  <p className="text-[12px] text-slate-500 font-medium">Dán thư s56 của DHA hoặc lịch sử trao đổi để trích xuất Task tự động</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setIsTextModalOpen(false);
                  setTextAnalysisInput('');
                }} 
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-white transition-all shadow-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
               <textarea
                 value={textAnalysisInput}
                 onChange={(e) => setTextAnalysisInput(e.target.value)}
                 className="w-full h-[200px] p-4 border border-slate-200 rounded-xl text-[13px] focus:outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-100/50 resize-none"
                 placeholder="Dán nội dung vào đây... VD: Cần bổ sung phiếu lý lịch tư pháp (police check) và đi khám sức khỏe."
               />
               <p className="text-[11px] text-slate-500 mt-3 font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <span className="font-bold text-indigo-500">Mẹo:</span> Trích xuất Local sẽ tiết kiệm Token AI. Hỗ trợ nhận diện các từ khóa tiếng Việt (như: lý lịch tư pháp, khám sức khỏe, căn cước...) và tiếng Anh chuẩn của DHA.
               </p>
            </div>
            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
              <button 
                onClick={() => setIsTextModalOpen(false)} 
                className="px-6 py-2.5 text-[13px] font-bold text-slate-500 hover:text-slate-900 transition-colors"
              >
                Hủy
              </button>
              <button 
                onClick={processTextAnalysis} 
                className="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-pink-500 text-white text-[13px] font-bold rounded-xl hover:opacity-90 transition-all shadow-md active:scale-95 flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                Tiến Hành Phân Tích
              </button>
            </div>
          </div>
        </div>
      )}

    {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-[500px] max-w-full overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 border border-white">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-lg">
                  <Plus className="w-5 h-5" />
                </div>
                <h2 className="text-[18px] font-bold text-slate-900 tracking-tight">{t('common.addTask')}</h2>
              </div>
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  setAiGeneratedTasks([]);
                  setSelectedAiTasks(new Set());
                }} 
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-white transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh] custom-scrollbar">
              {aiGeneratedTasks.length > 0 ? (
                <div className="space-y-6">
                  <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl -mr-8 -mt-8" />
                    <div className="relative z-10">
                      <div className="flex items-center gap-2 mb-2 font-bold text-indigo-900 text-[14px]">
                        <Sparkles className="w-4 h-4" />
                        {t('case.aiFoundTasks').replace('{count}', aiGeneratedTasks.length.toString())}
                      </div>
                      <p className="text-[12px] text-indigo-700/80 font-medium leading-relaxed">{t('case.aiFoundTasksDesc')}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    {aiGeneratedTasks.map(task => (
                      <div 
                        key={task.id} 
                        onClick={() => toggleAiTaskSelection(task.id)}
                        className={cn(
                          "flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer group",
                          selectedAiTasks.has(task.id) ? "bg-indigo-50 border-indigo-200" : "bg-white border-slate-100 hover:border-slate-200"
                        )}
                      >
                        <div className={cn(
                          "mt-1 w-5 h-5 rounded-lg flex items-center justify-center border-2 transition-all",
                          selectedAiTasks.has(task.id) ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-200 text-transparent"
                        )}>
                          <CheckSquare className="w-3 h-3" />
                        </div>
                        <div className="flex-1">
                          <div className="text-[14px] font-bold text-slate-800">{task.title}</div>
                          <div className={cn("text-[11px] mt-1 font-bold flex items-center gap-1.5", task.isUrgent ? "text-rose-500" : "text-slate-400")}>
                            {task.isUrgent ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {task.deadline}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Option 1: AI Upload */}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*,application/pdf"
                    multiple
                    onChange={handleFileChange}
                  />
                  
                  <div 
                    className={cn(
                      "border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center transition-all cursor-pointer group relative overflow-hidden",
                      isAnalyzing ? "border-indigo-400 bg-indigo-50/50" : "border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-400"
                    )} 
                    onClick={() => !isAnalyzing && fileInputRef.current?.click()}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                  >
                    {isAnalyzing ? (
                      <div className="py-2">
                        <div className="relative mb-4 flex justify-center">
                           <div className="w-12 h-12 border-4 border-indigo-100 rounded-full"></div>
                           <div className="absolute top-0 w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                           <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-indigo-600" />
                        </div>
                        <p className="font-bold text-slate-900 text-[16px] tracking-tight">{t('checklist.analyzing')}</p>
                        <p className="text-[13px] text-slate-500 mt-1 px-8 font-medium">{t('checklist.analyzingDesc')}</p>
                      </div>
                    ) : (
                      <>
                        <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center shadow-sm mb-3 border border-slate-100 group-hover:scale-105 transition-all">
                          <Upload className="w-6 h-6 text-indigo-500" />
                        </div>
                        <p className="font-bold text-slate-900 text-[16px] tracking-tight">{t('case.aiUploadPrompt')}</p>
                        <p className="text-[12px] text-slate-500 mt-1 px-8 font-medium">
                          {t('case.aiUploadDesc')}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                    <div className="relative flex justify-center"><span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">OR</span></div>
                  </div>

                  {/* Option 2: Manual */}
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{t('case.taskTitle')}</label>
                      <input 
                        type="text" 
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-[14px] font-bold focus:outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                        placeholder="VD: Nhắc khách hàng nộp sao kê ngân hàng" 
                        disabled={isAnalyzing}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{t('case.taskDeadline')}</label>
                      <div className="relative">
                        <input 
                          type="date" 
                          value={newTaskDeadline}
                          onChange={(e) => setNewTaskDeadline(e.target.value)}
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-[14px] font-bold focus:outline-none focus:bg-white focus:border-indigo-500 transition-all" 
                          disabled={isAnalyzing}
                        />
                        <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-end gap-3">
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  setAiGeneratedTasks([]);
                  setSelectedAiTasks(new Set());
                }} 
                disabled={isAnalyzing} 
                className="flex-1 sm:flex-none px-6 py-3 text-[13px] font-bold text-slate-500 hover:text-slate-900 transition-colors disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
              {aiGeneratedTasks.length > 0 ? (
                <button 
                  onClick={handleSaveAiTasks} 
                  disabled={selectedAiTasks.size === 0}
                  className="flex-1 sm:flex-none px-6 py-3 bg-indigo-600 text-white text-[13px] font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md active:scale-95 disabled:opacity-50"
                >
                  {t('checklist.confirmSave')} ({selectedAiTasks.size})
                </button>
              ) : (
                <button 
                  onClick={handleManualAdd} 
                  disabled={!newTaskTitle.trim() || isAnalyzing} 
                  className="flex-1 sm:flex-none px-6 py-3 bg-gradient-to-r from-blue-500 to-pink-500 text-white text-[13px] font-bold rounded-xl hover:opacity-90 transition-all shadow-md active:scale-95 disabled:opacity-50"
                >
                  <Plus className="w-5 h-5 inline-block mr-2" />
                  {t('common.addTask')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
type CoveragePeriod = { startDate: string; endDate: string };
type UploadedFile = { id: string; name: string; url: string; uploadDate: string; coveragePeriod?: CoveragePeriod };
type EvidenceStatus = 'missing' | 'partial' | 'done';
type EvidenceItem = {
  id: string;
  categoryId: string;
  label: string;
  status: EvidenceStatus;
  files: UploadedFile[];
  requiredMonths?: number;
  recentlyUpdated?: boolean;
  uploadedToImmi?: boolean;
};

function calculateCoverageMonths(files: UploadedFile[]): number {
  const periods = files
    .filter(f => f.coveragePeriod?.startDate && f.coveragePeriod?.endDate)
    .map(f => ({
      start: new Date(f.coveragePeriod!.startDate),
      end: new Date(f.coveragePeriod!.endDate)
    }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  if (periods.length === 0) return 0;

  let totalDays = 0;
  let currentStart = periods[0].start;
  let currentEnd = periods[0].end;

  for (let i = 1; i < periods.length; i++) {
    if (periods[i].start <= currentEnd) {
      if (periods[i].end > currentEnd) {
        currentEnd = periods[i].end;
      }
    } else {
      totalDays += (currentEnd.getTime() - currentStart.getTime()) / (1000 * 60 * 60 * 24);
      currentStart = periods[i].start;
      currentEnd = periods[i].end;
    }
  }
  totalDays += (currentEnd.getTime() - currentStart.getTime()) / (1000 * 60 * 60 * 24);
  return totalDays / 30; // approximate months
}

function determineStatus(files: UploadedFile[], requiredMonths?: number): EvidenceStatus {
  if (files.length === 0) return 'missing';
  if (!requiredMonths) return 'done';
  
  const coverage = calculateCoverageMonths(files);
  if (coverage >= requiredMonths) return 'done';
  return 'partial';
}

function ChecklistTab({ caseId, workspaceVisaType = 'partner' }: { caseId: string, workspaceVisaType?: 'partner' | 'student' | 'visitor' }) {
  const { t } = useLanguage();
  
  const defaultPartnerCats = [
    { id: 'identity', label: 'Giấy tờ cá nhân (Personal Documents)' },
    { id: 'financial', label: 'Tài chính (Financial)' },
    { id: 'household', label: 'Hộ gia đình (Household)' },
    { id: 'social', label: 'Xã hội (Social)' },
    { id: 'commitment', label: 'Cam kết (Commitment)' }
  ];
  
  const defaultStudentCats = [
    { id: 'identity', label: 'Giấy tờ tùy thân (Identity)' },
    { id: 'education', label: 'Hồ sơ học tập (Education & CoE)' },
    { id: 'financial', label: 'Chứng minh tài chính (Financial Capacity)' },
    { id: 'gte', label: 'Mục đích học tập (GS/GTE Requirement)' }
  ];

  const defaultVisitorCats = [
    { id: 'identity', label: 'Giấy tờ tùy thân (Identity)' },
    { id: 'financial', label: 'Tài chính (Financial & Employment)' },
    { id: 'itinerary', label: 'Lịch trình (Itinerary & Invitation)' }
  ];

  const initialCats = workspaceVisaType === 'student' ? defaultStudentCats : workspaceVisaType === 'visitor' ? defaultVisitorCats : defaultPartnerCats;

  const [mainCategories, setMainCategories] = usePersistedState<{id: string, label: string}[]>(`case_${caseId}_main_cats_${workspaceVisaType}`, initialCats);

  const defaultPartnerItems: EvidenceItem[] = [
    { id: 'id1', categoryId: 'identity', label: "Applicant: Passport, Birth Certificate & National ID", status: "missing", files: [] },
    { id: 'id2', categoryId: 'identity', label: "Applicant: Police Clearance (All countries lived > 12m)", status: "missing", files: [] },
    { id: 'id3', categoryId: 'identity', label: "Applicant: Medical Examination", status: "missing", files: [] },
    { id: 'id4', categoryId: 'identity', label: "Sponsor: Evidence of Citizenship/PR (Passport, Birth Cert)", status: "missing", files: [] },
    { id: 'id5', categoryId: 'identity', label: "Sponsor: AFP Police Check", status: "missing", files: [] },
    { id: 'f1', categoryId: 'financial', label: "Joint bank account statements (min 12 months)", status: "missing", files: [], requiredMonths: 12 },
    { id: 'f2', categoryId: 'financial', label: "Shared bills (electricity, water, internet)", status: "missing", files: [], requiredMonths: 12 },
    { id: 'f3', categoryId: 'financial', label: "Joint assets (car, property)", status: "missing", files: [] },
    { id: 'h1', categoryId: 'household', label: "Joint lease agreement or property deed", status: "missing", files: [] },
    { id: 'h2', categoryId: 'household', label: "Correspondence to same address", status: "missing", files: [] },
    { id: 'h3', categoryId: 'household', label: "Statement on shared housework", status: "missing", files: [] },
    { id: 's1', categoryId: 'social', label: "Photos with family and friends", status: "missing", files: [] },
    { id: 's2', categoryId: 'social', label: "Joint travel evidence (flight tickets, hotels)", status: "missing", files: [] },
    { id: 's3', categoryId: 'social', label: "Joint invitations to events", status: "missing", files: [] },
    { id: 'c1', categoryId: 'commitment', label: "Relationship statements (Applicant & Sponsor)", status: "missing", files: [] },
    { id: 'c2', categoryId: 'commitment', label: "Superannuation beneficiary naming", status: "missing", files: [] },
    { id: 'c3', categoryId: 'commitment', label: "Wills naming each other", status: "missing", files: [] },
  ];

  const defaultStudentItems: EvidenceItem[] = [
    { id: 'id1', categoryId: 'identity', label: "Passport & National ID", status: "missing", files: [] },
    { id: 'id2', categoryId: 'identity', label: "OSHC (Overseas Student Health Cover)", status: "missing", files: [] },
    { id: 'e1', categoryId: 'education', label: "Confirmation of Enrolment (CoE)", status: "missing", files: [] },
    { id: 'e2', categoryId: 'education', label: "Academic Transcripts & Certificates", status: "missing", files: [] },
    { id: 'e3', categoryId: 'education', label: "IELTS/PTE English Test Results", status: "missing", files: [] },
    { id: 'f1', categoryId: 'financial', label: "Bank Statements (min 3 months)", status: "missing", files: [] },
    { id: 'f2', categoryId: 'financial', label: "Proof of Income (Sponsor/Parent)", status: "missing", files: [] },
    { id: 'g1', categoryId: 'gte', label: "Genuine Student (GS) Statement", status: "missing", files: [] },
  ];

  const defaultVisitorItems: EvidenceItem[] = [
    { id: 'id1', categoryId: 'identity', label: "Passport (All pages)", status: "missing", files: [] },
    { id: 'id2', categoryId: 'identity', label: "National ID and Household Registration", status: "missing", files: [] },
    { id: 'f1', categoryId: 'financial', label: "Bank Statements & Savings Account", status: "missing", files: [] },
    { id: 'f2', categoryId: 'financial', label: "Employment Contract & Leave Letter", status: "missing", files: [] },
    { id: 'i1', categoryId: 'itinerary', label: "Travel Itinerary in Australia", status: "missing", files: [] },
    { id: 'i2', categoryId: 'itinerary', label: "Invitation Letter from Australian Resident", status: "missing", files: [] },
    { id: 'i3', categoryId: 'itinerary', label: "Inviter's Passport / PR Evidence", status: "missing", files: [] },
  ];

  const initialItems = workspaceVisaType === 'student' ? defaultStudentItems : workspaceVisaType === 'visitor' ? defaultVisitorItems : defaultPartnerItems;

  const [items, setItems] = usePersistedState<EvidenceItem[]>(`case_${caseId}_evidence_items_${workspaceVisaType}`, initialItems);

  const [selectedItem, setSelectedItem] = useState<EvidenceItem | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadStartDate, setUploadStartDate] = useState('');
  const [uploadEndDate, setUploadEndDate] = useState('');
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const [applicantDocs, setApplicantDocs] = usePersistedState<{id: string, label: string, status: 'done'|'partial'|'missing'}[]>(`case_${caseId}_applicant_docs`, [
    { id: 'a1', label: "Passport (All pages)", status: "done" },
    { id: 'a2', label: "National Police Check (Vietnam)", status: "missing" },
    { id: 'a3', label: "Australian Federal Police (AFP) Check", status: "done" },
    { id: 'a4', label: "Health Examination", status: "missing" },
  ]);

  const [sponsorDocs, setSponsorDocs] = usePersistedState<{id: string, label: string, status: 'done'|'partial'|'missing'}[]>(`case_${caseId}_sponsor_docs`, [
    { id: 'sp1', label: "Australian Passport / Citizenship Cert", status: "done" },
    { id: 'sp2', label: "Australian Federal Police (AFP) Check", status: "missing" },
    { id: 'sp3', label: "Employment Evidence (Payslips, NOA)", status: "partial" },
  ]);

  const toggleStatus = (currentStatus: 'done' | 'partial' | 'missing') => {
    if (currentStatus === 'missing') return 'partial';
    if (currentStatus === 'partial') return 'done';
    return 'missing';
  };

  const [isSmartUploading, setIsSmartUploading] = useState(false);
  const smartUploadRef = useRef<HTMLInputElement>(null);

  const handleSmartUpload = async (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>) => {
    let files: File[] = [];
    if ('dataTransfer' in e) {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        files = Array.from(e.dataTransfer.files);
      }
    } else {
      if (e.target.files && e.target.files.length > 0) {
        files = Array.from(e.target.files);
      }
    }

    if (files.length === 0) return;

    setIsSmartUploading(true);
    try {
      const fileData = await Promise.all(files.map(async (file) => {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = reject;
        });
        return {
          base64,
          type: file.type,
          name: file.name
        };
      }));

      const userApiKey = await localforage.getItem<string>('user_gemini_api_key') || undefined;

      const evidenceItems = items.map(i => ({id: i.id, label: i.label}));
      const data = await processEvidenceClient(fileData, evidenceItems, userApiKey);
      
      if (data.success && data.metadata && data.metadata.categoryId) {
        const newFile: UploadedFile = {
          id: Date.now().toString(),
          name: data.file.name,
          url: `data:application/pdf;base64,${data.file.base64}`,
          uploadDate: new Date().toISOString(),
          coveragePeriod: (data.metadata.startDate && data.metadata.endDate) ? {
            startDate: data.metadata.startDate,
            endDate: data.metadata.endDate
          } : undefined
        };

        setItems(prevItems => prevItems.map(item => {
          if (item.id === data.metadata.categoryId) {
            const updatedFiles = [...item.files, newFile];
            return {
              ...item,
              files: updatedFiles,
              status: determineStatus(updatedFiles, item.requiredMonths),
              recentlyUpdated: true
            };
          }
          return item;
        }));

        setTimeout(() => {
          setItems(prevItems => prevItems.map(item =>
            item.id === data.metadata.categoryId ? { ...item, recentlyUpdated: false } : item
          ));
        }, 5000);
        
        toast.success(`Đã xử lý và lưu file vào mục: ${items.find(i => i.id === data.metadata.categoryId)?.label || data.metadata.categoryId}`);
      } else {
        toast.error('Không thể nhận diện được loại tài liệu.');
      }

    } catch (error: any) {
      console.error(error);
      toast.error(error.message || 'Có lỗi xảy ra khi xử lý tài liệu.');
    } finally {
      setIsSmartUploading(false);
      if (smartUploadRef.current) smartUploadRef.current.value = '';
    }
  };

  const handleDocToggle = (isApplicant: boolean, id: string) => {
    if (isApplicant) {
      setApplicantDocs(prev => prev.map(item => item.id === id ? { ...item, status: toggleStatus(item.status) } : item));
    } else {
      setSponsorDocs(prev => prev.map(item => item.id === id ? { ...item, status: toggleStatus(item.status) } : item));
    }
  };

  const calculateProgress = (categoryItems: EvidenceItem[]) => {
    if (categoryItems.length === 0) return 0;
    const total = categoryItems.length;
    const done = categoryItems.filter(i => i.status === 'done').length;
    const partial = categoryItems.filter(i => i.status === 'partial').length;
    return Math.round(((done * 1) + (partial * 0.5)) / total * 100);
  };

  const categoryProgress = mainCategories.map(cat => {
    const catItems = items.filter(i => i.categoryId === cat.id);
    return {
      ...cat,
      progress: calculateProgress(catItems)
    };
  });
  
  const overallProgress = categoryProgress.length > 0 
    ? Math.round(categoryProgress.reduce((sum, cat) => sum + cat.progress, 0) / categoryProgress.length)
    : 0;

  const handleExportZip = async () => {
    try {
      const JSZip = (await import('jszip')).default;
      const { saveAs } = await import('file-saver');
      const zip = new JSZip();

      mainCategories.forEach(mainCat => {
        const catFolder = zip.folder(mainCat.label);
        if (!catFolder) return;
        
        const subItems = items.filter(i => i.categoryId === mainCat.id);
        subItems.forEach(subItem => {
          const subFolder = catFolder.folder(subItem.label);
          if (!subFolder) return;
          
          subItem.files.forEach(file => {
            const base64Data = file.url.split(',')[1];
            subFolder.file(file.name, base64Data, {base64: true});
          });
        });
      });

      const applicantFolder = zip.folder('Applicant Documents');
      const sponsorFolder = zip.folder('Sponsor Documents');

      const content = await zip.generateAsync({type: 'blob'});
      saveAs(content, `Evidence_${caseId}.zip`);
    } catch (e) {
      console.error(e);
      toast.error('Tạo file ZIP thất bại / Failed to create ZIP file');
    }
  };

  const handleAddMainCategory = () => {
    const name = window.prompt(t('checklist.newMainCategoryPrompt') || "Nhập tên mục chính mới (VD: Bằng chứng khác):");
    if (name && name.trim() !== '') {
      setMainCategories([...mainCategories, { id: 'cat_' + Date.now(), label: name.trim() }]);
    }
  };

  const handleAddSubCategory = (categoryId: string) => {
    const name = window.prompt(t('checklist.newSubCategoryPrompt') || "Nhập tên mục phụ mới (VD: Vé xem phim):");
    if (name && name.trim() !== '') {
      setItems([...items, { 
        // eslint-disable-next-line react-hooks/purity
        id: 'sub_' + Date.now(), 
        categoryId, 
        label: name.trim(), 
        status: 'missing', 
        files: [] 
      }]);
    }
  };

  const handleMoveFile = (file: UploadedFile, fromItemId: string, toItemId: string) => {
    setItems(prevItems => prevItems.map(item => {
      if (item.id === fromItemId) {
        return { ...item, files: item.files.filter(f => f.id !== file.id) };
      }
      if (item.id === toItemId) {
        return { ...item, files: [...item.files, file] };
      }
      return item;
    }));
    
    setSelectedItem(prev => {
      if (prev && prev.id === fromItemId) {
        return { ...prev, files: prev.files.filter(f => f.id !== file.id) };
      }
      return prev;
    });
  };

  const handleItemClick = (item: EvidenceItem) => {
    setSelectedItem(item);
    setIsUploadModalOpen(true);
  };

  const handleConfirmUpload = async () => {
    if (!selectedItem || !uploadStartDate || !uploadEndDate) return;

    const newFiles: UploadedFile[] = await Promise.all(pendingFiles.map(async file => {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });

      return {
        id: Date.now() + Math.random().toString(),
        name: file.name,
        url: base64,
        uploadDate: new Date().toISOString(),
        coveragePeriod: {
          startDate: uploadStartDate,
          endDate: uploadEndDate
        }
      };
    }));

    setItems(prevItems => prevItems.map(item => {
      if (item.id === selectedItem.id) {
        const updatedFiles = [...item.files, ...newFiles];
        return {
          ...item,
          files: updatedFiles,
          status: determineStatus(updatedFiles, item.requiredMonths)
        };
      }
      return item;
    }));

    setSelectedItem(prev => {
      if (!prev) return null;
      const updatedFiles = [...prev.files, ...newFiles];
      return {
        ...prev,
        files: updatedFiles,
        status: determineStatus(updatedFiles, prev.requiredMonths)
      };
    });

    setPendingFiles([]);
    setUploadStartDate('');
    setUploadEndDate('');
    setIsUploadModalOpen(false);
  };

  const handleDeleteFile = (itemId: string, fileId: string) => {
    setItems(prevItems => prevItems.map(item => {
      if (item.id === itemId) {
        const updatedFiles = item.files.filter(f => f.id !== fileId);
        return {
          ...item,
          files: updatedFiles,
          status: determineStatus(updatedFiles, item.requiredMonths)
        };
      }
      return item;
    }));

    setSelectedItem(prev => {
      if (!prev) return null;
      const updatedFiles = prev.files.filter(f => f.id !== fileId);
      return {
        ...prev,
        files: updatedFiles,
        status: determineStatus(updatedFiles, prev.requiredMonths)
      };
    });
  };

  const handleToggleImmiSync = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setItems(prevItems => prevItems.map(item => 
      item.id === id ? { ...item, uploadedToImmi: !item.uploadedToImmi } : item
    ));
  };

  return (
    <div className="space-y-6">
      {/* Smart Upload Zone */}
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-[16px] md:text-[18px] font-bold text-slate-800 font-heading tracking-tight">{t('checklist.smartUpload')}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] md:text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-100">
                <AlertTriangle className="w-3 h-3" />
                {t('checklist.uploadWarning')}
              </span>
              <span className="text-[12px] text-slate-500 font-medium">
                * {t('checklist.uploadNote')}
              </span>
            </div>
          </div>
        </div>
        
        <input 
          type="file" 
          ref={smartUploadRef} 
          className="hidden" 
          accept="image/*,application/pdf"
          multiple
          onChange={handleSmartUpload}
        />
        <div 
          className={cn(
            "border-2 border-dashed rounded-2xl p-8 md:p-10 flex flex-col items-center justify-center text-center transition-all duration-300 cursor-pointer",
            isSmartUploading ? "border-blue-300 bg-blue-50/50" : "border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300"
          )} 
          onClick={() => !isSmartUploading && smartUploadRef.current?.click()}
          onDrop={handleSmartUpload}
          onDragOver={(e) => e.preventDefault()}
        >
          {isSmartUploading ? (
            <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
              <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mb-4 relative">
                <div className="absolute inset-0 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <div className="absolute inset-2 border-2 border-blue-300 border-b-transparent rounded-full animate-spin-reverse delay-150"></div>
                <div className="w-8 h-8 bg-blue-500 rounded-full animate-pulse"></div>
              </div>
              <p className="font-bold text-blue-700 text-[15px]">{t('checklist.analyzing')}</p>
              <p className="text-[12px] text-blue-500/80 mt-1 font-medium">{t('checklist.analyzingDesc')}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center group">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4 border border-slate-100 group-hover:scale-110 transition-transform duration-300 ring-4 ring-slate-50">
                <Upload className="w-6 h-6 text-slate-600" />
              </div>
              <p className="font-bold text-slate-800 text-[15px] md:text-[16px]">{t('checklist.dropzoneTitle')}</p>
              <p className="text-[12px] md:text-[13px] text-slate-500 mt-1.5 max-w-sm">
                {t('checklist.dropzoneDesc')}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden">
        {/* Progress Background Accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-emerald-400/10 to-teal-400/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 relative z-10">
          <div>
            <span className="text-[14px] md:text-[15px] font-bold tracking-tight text-slate-800 font-heading block">{t('checklist.pillarsTitle') || 'TIẾN ĐỘ THU THẬP BẰNG CHỨNG (EVIDENCE VAULT)'}</span>
            <span className="text-[12px] text-slate-500 mt-0.5 block">Nhắc nhở khách hàng nếu tiến độ dưới 50%</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center justify-center px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg text-[13px] font-bold border border-emerald-100 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
              {overallProgress}% {t('checklist.completed')}
            </span>
            <button 
              onClick={() => toast.success("Đã mở trình soạn email nhắc khách hàng")}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-b from-rose-500 to-rose-600 text-white text-[12px] md:text-[13px] font-bold rounded-xl hover:from-rose-600 hover:to-rose-700 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5"
            >
              <FileIcon className="w-3.5 h-3.5" />
              Nhắc KH nộp (Remind)
            </button>
            <button 
              onClick={handleExportZip}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-500 to-pink-500 text-white text-[12px] md:text-[13px] font-bold rounded-xl hover:opacity-90 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất ZIP (Export)
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 relative z-10">
          {categoryProgress.map(cat => (
            <div key={cat.id} className="p-4 rounded-xl bg-slate-50/50 border border-slate-100">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[12px] md:text-[13px] font-bold text-slate-700 line-clamp-1" title={cat.label}>{cat.label}</span>
                <span className="text-[10px] md:text-[11px] font-bold text-slate-500 bg-white px-1.5 py-0.5 rounded shadow-sm border border-slate-100">{cat.progress}%</span>
              </div>
              <div className="h-2 md:h-2.5 bg-slate-200/60 rounded-full overflow-hidden shadow-inner">
                <div 
                  className={cn("h-full transition-all duration-1000", cat.progress === 100 ? "bg-emerald-500" : cat.progress > 50 ? "bg-blue-500" : "bg-rose-400")} 
                  style={{ width: `${cat.progress}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 mt-6">
        {mainCategories.map(cat => (
          <PillarCard 
            key={cat.id}
            categoryId={cat.id}
            title={cat.label} 
            icon={<Folder className="w-4 h-4 text-slate-500" />}
            items={items.filter(i => i.categoryId === cat.id)}
            onItemClick={handleItemClick}
            onToggleImmiSync={handleToggleImmiSync}
            onAddSubCategory={() => handleAddSubCategory(cat.id)}
          />
        ))}
        <div 
          onClick={handleAddMainCategory}
          className="bg-white/40 border-2 border-dashed border-slate-200 rounded-2xl md:rounded-3xl p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50/80 hover:border-slate-300 transition-all duration-300 min-h-[200px] group"
        >
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-3 border border-slate-100 group-hover:scale-110 transition-transform duration-300">
            <Plus className="w-5 h-5 text-slate-400 group-hover:text-slate-600 transition-colors" />
          </div>
          <span className="text-[13px] md:text-[14px] font-bold text-slate-500 group-hover:text-slate-800 transition-colors">Thêm mục chính / Add Category</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-6 mt-6">
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-5 md:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center text-blue-600 shadow-sm border border-white">
              <UserCircle className="w-5 h-5" />
            </div>
            <span className="text-[15px] font-bold uppercase tracking-tight text-slate-800 font-heading">{t('checklist.applicantDocs')}</span>
          </div>
          <div className="space-y-3">
            {applicantDocs.map(doc => (
              <DocItem key={doc.id} label={(t(`checklist.item.${doc.id}` as any) !== `checklist.item.${doc.id}`) ? t(`checklist.item.${doc.id}` as any) : doc.label} status={doc.status} onClick={() => handleDocToggle(true, doc.id)} />
            ))}
          </div>
        </div>

        {workspaceVisaType === 'partner' && (
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-5 md:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-50 to-rose-50 flex items-center justify-center text-rose-600 shadow-sm border border-white">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[15px] font-bold uppercase tracking-tight text-slate-800 font-heading">{t('checklist.sponsorDocs')}</span>
            </div>
            <div className="space-y-3">
              {sponsorDocs.map(doc => (
                <DocItem key={doc.id} label={(t(`checklist.item.${doc.id}` as any) !== `checklist.item.${doc.id}`) ? t(`checklist.item.${doc.id}` as any) : doc.label} status={doc.status} onClick={() => handleDocToggle(false, doc.id)} />
              ))}
            </div>
          </div>
        )}
      </div>

      {isUploadModalOpen && selectedItem && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-[600px] max-w-[90vw] max-h-[90vh] overflow-y-auto flex flex-col">
            <div className="p-5 border-b border-[#DCDDE1] flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-[18px] font-bold text-[#2C3E50]">{(t(`checklist.item.${selectedItem.id}` as any) !== `checklist.item.${selectedItem.id}`) ? t(`checklist.item.${selectedItem.id}` as any) : selectedItem.label}</h2>
              <button onClick={() => { setIsUploadModalOpen(false); setPendingFiles([]); }} className="text-[#7F8C8D] hover:text-[#2F3640]">✕</button>
            </div>
            <div className="p-6 space-y-6">
              {/* Uploaded Files List */}
              {selectedItem.files.length > 0 && (
                <div>
                  <h3 className="text-[14px] font-bold text-[#2F3640] mb-3">{t('checklist.uploadedFiles')}</h3>
                  <div className="space-y-2">
                    {selectedItem.files.map(file => (
                      <div key={file.id} className="flex items-center justify-between p-3 bg-[#F9FAFB] border border-[#EDEDED] rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-[#3498DB]" />
                          <div>
                            <div className="text-[13px] font-semibold text-[#2F3640]">{file.name}</div>
                            {file.coveragePeriod && (
                              <div className="text-[11px] text-[#7F8C8D]">
                                {t('checklist.coverage')}: {format(new Date(file.coveragePeriod.startDate), 'dd/MM/yyyy')} - {format(new Date(file.coveragePeriod.endDate), 'dd/MM/yyyy')}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            className="text-[11px] border border-[#DCDDE1] rounded px-1 py-1 max-w-[100px] focus:outline-none"
                            value={selectedItem.id}
                            onChange={(e) => handleMoveFile(file, selectedItem.id, e.target.value)}
                            title="Di chuyển sang mục khác / Move to another item"
                          >
                            {items.map(subItem => (
                              <option key={subItem.id} value={subItem.id}>
                                {subItem.label.substring(0, 20)}{subItem.label.length > 20 ? '...' : ''}
                              </option>
                            ))}
                          </select>
                          <a 
                            href={file.url} 
                            download={file.name}
                            className="text-[#3498DB] hover:text-[#2980B9] p-1"
                            title="Tải xuống file"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button onClick={() => handleDeleteFile(selectedItem.id, file.id)} className="text-[#E74C3C] hover:text-[#C0392B] p-1" title="Xóa file">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {selectedItem.requiredMonths && (
                    <div className="mt-3 text-[12px] font-medium text-[#2F3640]">
                      {t('checklist.coverage')}: <span className="text-[#27AE60]">{Math.round(calculateCoverageMonths(selectedItem.files) * 10) / 10} tháng / months</span> / {selectedItem.requiredMonths} {t('common.deadline')}
                    </div>
                  )}
                </div>
              )}

              {/* Dropzone */}
              {pendingFiles.length === 0 ? (
                <div 
                  className="border-2 border-dashed border-[#DCDDE1] bg-[#F9FAFB] hover:bg-[#F4F7F6] rounded-xl p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer"
                  onClick={() => document.getElementById('evidence-upload')?.click()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      setPendingFiles(Array.from(e.dataTransfer.files));
                    }
                  }}
                  onDragOver={(e) => e.preventDefault()}
                >
                  <input 
                    id="evidence-upload"
                    type="file" 
                    className="hidden" 
                    multiple
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        setPendingFiles(Array.from(e.target.files));
                      }
                    }}
                  />
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm mb-3 border border-[#DCDDE1]">
                    <Upload className="w-4 h-4 text-[#7F8C8D]" />
                  </div>
                  <p className="font-bold text-[#2F3640] text-[14px]">{t('checklist.dropzoneTitle')}</p>
                  <p className="text-[11px] text-[#7F8C8D] mt-1 px-6">
                    {t('checklist.dropzoneDesc')}
                  </p>
                </div>
              ) : (
                <div className="bg-[#F4F7F6] p-4 rounded-xl border border-[#DCDDE1] space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[13px] font-bold text-[#2F3640]">Đang chuẩn bị tải lên {pendingFiles.length} file / Preparing to upload {pendingFiles.length} files</span>
                    <button onClick={() => setPendingFiles([])} className="text-[12px] text-[#E74C3C] hover:underline">Hủy / Cancel</button>
                  </div>
                  <div className="space-y-2">
                    {pendingFiles.map((f, i) => (
                      <div key={i} className="text-[12px] text-[#7F8C8D] truncate">{f.name}</div>
                    ))}
                  </div>
                  
                  <div className="pt-3 border-t border-[#DCDDE1] space-y-3">
                    <p className="text-[13px] font-bold text-[#2F3640]">{t('checklist.coverage')}</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[#7F8C8D] uppercase mb-1">{t('checklist.from')}</label>
                        <input 
                          type="date" 
                          value={uploadStartDate}
                          onChange={(e) => setUploadStartDate(e.target.value)}
                          className="w-full px-3 py-2 border border-[#DCDDE1] rounded-lg text-[13px] focus:outline-none focus:border-[#2C3E50]" 
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#7F8C8D] uppercase mb-1">{t('checklist.to')}</label>
                        <input 
                          type="date" 
                          value={uploadEndDate}
                          onChange={(e) => setUploadEndDate(e.target.value)}
                          className="w-full px-3 py-2 border border-[#DCDDE1] rounded-lg text-[13px] focus:outline-none focus:border-[#2C3E50]" 
                        />
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={handleConfirmUpload}
                    disabled={!uploadStartDate || !uploadEndDate}
                    className="w-full py-2 bg-[#2C3E50] text-white text-[13px] font-bold rounded-lg hover:bg-[#1a252f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {t('checklist.confirmSave')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PillarCard({ categoryId, title, icon, items, onItemClick, onToggleImmiSync, onAddSubCategory }: { categoryId: string, title: string, icon: React.ReactNode, items: EvidenceItem[], onItemClick: (item: EvidenceItem) => void, onToggleImmiSync: (e: React.MouseEvent, id: string) => void, onAddSubCategory: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-200/60 p-5 shadow-sm flex flex-col h-full hover:shadow-md transition-all duration-300 relative group overflow-hidden">
      <div className="flex items-center justify-between mb-4 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shadow-sm border border-white">
            {icon}
          </div>
          <span className="text-[13px] md:text-[14px] font-bold tracking-tight text-slate-800 font-heading">{title}</span>
        </div>
      </div>
      <div className="space-y-2 flex-1 flex flex-col relative z-10">
        {items.map((item) => (
          <EvidenceDocItem key={item.id} item={{...item, label: (t(`checklist.item.${item.id}` as any) !== `checklist.item.${item.id}`) ? t(`checklist.item.${item.id}` as any) : item.label}} onClick={() => onItemClick(item)} onToggleImmiSync={onToggleImmiSync} />
        ))}
        {items.length === 0 && (
          <div className="text-center py-4 text-slate-400 text-[11px] md:text-[12px] border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">Không có mục phụ. / No sub-items.</div>
        )}
        <div className="mt-auto pt-3">
          <button 
            onClick={onAddSubCategory}
            className="w-full flex justify-center items-center gap-2 py-2 px-3 border border-dashed border-slate-200 text-slate-500 text-[11px] md:text-[12px] font-semibold rounded-lg hover:bg-slate-50 hover:text-slate-800 hover:border-slate-300 transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Thêm mục phụ / Add Sub Category
          </button>
        </div>
      </div>
    </div>
  );
}

function EvidenceDocItem({ item, onClick, onToggleImmiSync }: { item: EvidenceItem, onClick?: () => void, onToggleImmiSync?: (e: React.MouseEvent, id: string) => void }) {
  const { t } = useLanguage();
  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex flex-col gap-3 text-[13px] p-3.5 md:p-4 rounded-xl border transition-all duration-300 relative overflow-hidden group",
        onClick ? "cursor-pointer hover:shadow-md hover:-translate-y-0.5" : "",
        item.recentlyUpdated ? "bg-emerald-50/80 border-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500" :
        item.status === 'done' ? "bg-slate-50/50 border-slate-100 hover:bg-white hover:border-slate-200" : 
        item.status === 'partial' ? "bg-amber-50/30 border-amber-100 hover:bg-amber-50/60" : 
        "bg-rose-50/30 border-rose-100/60 hover:bg-rose-50/60"
      )}
    >
      {/* Decorative side accent for missing status */}
      {item.status === 'missing' && !item.recentlyUpdated && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-400 rounded-l-xl opacity-50" />
      )}
      {item.status === 'partial' && !item.recentlyUpdated && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400 rounded-l-xl opacity-50" />
      )}
      {item.status === 'done' && !item.recentlyUpdated && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-400 rounded-l-xl opacity-0 group-hover:opacity-100 transition-opacity" />
      )}

      <div className="flex items-start justify-between gap-4">
        <span className={cn(
          "font-semibold leading-relaxed tracking-tight text-[13px] md:text-[14px]", 
          item.status === 'done' ? "text-slate-400 line-through decoration-slate-300" : "text-slate-800"
        )}>
          {item.label}
          {item.recentlyUpdated && <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500 text-white animate-pulse shadow-sm"><span className="w-1 h-1 rounded-full bg-white"></span>{t('checklist.newlyUpdated')}</span>}
        </span>
        
        {/* Status Badges */}
        {item.status === 'done' && (
          <span className="px-2.5 py-1 rounded-md text-[10px] md:text-[11px] font-bold bg-emerald-100 text-emerald-700 shrink-0 border border-emerald-200">
            {t('checklist.statusDone')}
          </span>
        )}
        {item.status === 'partial' && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] md:text-[11px] font-bold bg-amber-100 text-amber-700 shrink-0 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            {t('checklist.statusPartial')}
          </span>
        )}
        {item.status === 'missing' && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] md:text-[11px] font-bold bg-rose-100 text-rose-700 shrink-0 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
            {t('checklist.statusMissing')}
          </span>
        )}
      </div>

      {item.files.length > 0 && (
        <div className="flex items-center gap-2 mt-1">
          <div className="flex -space-x-2">
            {[...Array(Math.min(item.files.length, 3))].map((_, i) => (
              <div key={i} className="w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm z-10 relative">
                <FileText className="w-3 h-3 text-slate-400" />
              </div>
            ))}
            {item.files.length > 3 && (
              <div className="w-6 h-6 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center shadow-sm z-0 relative text-[9px] font-bold text-slate-500">
                +{item.files.length - 3}
              </div>
            )}
          </div>
          <span className="text-[11px] md:text-[12px] text-slate-500 ml-1 font-medium">
            {item.files.length} file{item.files.length > 1 ? 's' : ''} uploaded
          </span>
          {item.requiredMonths && (
            <span className="ml-2 text-[11px] md:text-[12px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
              {Math.round(calculateCoverageMonths(item.files) * 10) / 10}/{item.requiredMonths} mos
            </span>
          )}
        </div>
      )}

      {item.status === 'done' && onToggleImmiSync && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] md:text-[12px] font-semibold text-slate-400 uppercase tracking-wider">{t('checklist.immiSync')}</span>
          <button
            onClick={(e) => onToggleImmiSync(e, item.id)}
            className={cn(
              "text-[10px] md:text-[11px] px-3 py-1.5 rounded-md font-bold transition-all shadow-sm border", 
              item.uploadedToImmi ? "bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
            )}
          >
            {item.uploadedToImmi ? (
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3 h-3" /> {t('checklist.synced')}</span>
            ) : (
              <span className="flex items-center gap-1.5"><UploadCloud className="w-3 h-3" /> {t('checklist.notSynced')}</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function DocItem({ label, status, onClick }: { label: string, status: 'done' | 'partial' | 'missing', onClick?: () => void }) {
  const { t } = useLanguage();
  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex flex-col gap-3 text-[13px] p-3.5 md:p-4 rounded-xl border transition-all duration-300 relative overflow-hidden group",
        onClick ? "cursor-pointer hover:shadow-md hover:-translate-y-0.5" : "",
        status === 'done' ? "bg-slate-50/50 border-slate-100 hover:bg-white hover:border-slate-200" : 
        status === 'partial' ? "bg-amber-50/30 border-amber-100 hover:bg-amber-50/60" : 
        "bg-rose-50/30 border-rose-100/60 hover:bg-rose-50/60"
      )}
    >
      {/* Decorative side accent */}
      {status === 'missing' && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-400 rounded-l-xl opacity-50" />
      )}
      {status === 'partial' && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400 rounded-l-xl opacity-50" />
      )}
      {status === 'done' && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-400 rounded-l-xl opacity-0 group-hover:opacity-100 transition-opacity" />
      )}

      <div className="flex items-start justify-between gap-4">
        <span className={cn(
          "font-semibold leading-relaxed tracking-tight text-[13px] md:text-[14px]", 
          status === 'done' ? "text-slate-400 line-through decoration-slate-300" : "text-slate-800"
        )}>
          {label}
        </span>
        
        {/* Status Badges */}
        {status === 'done' && (
          <span className="px-2.5 py-1 rounded-md text-[10px] md:text-[11px] font-bold bg-emerald-100 text-emerald-700 shrink-0 border border-emerald-200">
            {t('checklist.statusDone')}
          </span>
        )}
        {status === 'partial' && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] md:text-[11px] font-bold bg-amber-100 text-amber-700 shrink-0 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            {t('checklist.statusPartial')}
          </span>
        )}
        {status === 'missing' && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] md:text-[11px] font-bold bg-rose-100 text-rose-700 shrink-0 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
            {t('checklist.statusMissing')}
          </span>
        )}
      </div>
    </div>
  );
}
function TimelineTab({ caseId, workspaceVisaType = 'partner' }: { caseId: string, workspaceVisaType?: 'partner' | 'student' | 'visitor' }) {
  const { t } = useLanguage();
  const [events, setEvents] = usePersistedState(`case_${caseId}_timeline_events`, [
    { id: 1, date: '2021-05-15', title: 'First Met', desc: 'Met at a mutual friend\'s birthday party in Melbourne.', type: 'milestone' },
    { id: 2, date: '2021-08-20', title: 'Officially Dating', desc: 'Started exclusive relationship.', type: 'milestone' },
    { id: 3, date: '2022-01-10', title: 'Moved in together', desc: 'Signed lease for apartment in Richmond.', type: 'milestone' },
    { id: 4, date: '2022-01-15', title: 'Gap Detected', desc: 'No photos or financial evidence from Jan 2022 to Jun 2022.', type: 'gap' },
    { id: 5, date: '2022-06-05', title: 'Joint Bank Account', desc: 'Opened CBA joint account.', type: 'evidence' },
    { id: 6, date: '2023-02-14', title: 'Proposed', desc: 'Engaged during trip to Tasmania.', type: 'milestone' },
  ]);

  const [isExtractingTimeline, setIsExtractingTimeline] = useState(false);

  const handleLocalExtractTimeline = () => {
    const rawText = prompt('Dán nội dung lời kể của khách hàng vào đây để trích xuất bằng Regex ($0 AI Token):');
    if (!rawText) return;
    
    setIsExtractingTimeline(true);
    try {
      const extractedEvents = extractTimelineLocal(rawText);
      if (extractedEvents && extractedEvents.length > 0) {
        const mapped = extractedEvents.map(ev => ({
          ...ev,
          id: Date.now() + Math.random()
        }));
        
        const saferSort = (a: any, b: any) => {
          const da = new Date(a.date).getTime();
          const db = new Date(b.date).getTime();
          return (isNaN(da) ? 0 : da) - (isNaN(db) ? 0 : db);
        };
        const merged = [...events, ...mapped].sort(saferSort);
        setEvents(merged);
        toast.success(`Đã trích xuất ${mapped.length} sự kiện bằng thuật toán Local!`);
      } else {
        toast.info('Không tìm thấy ngày tháng hoặc sự kiện nào bằng thuật toán Local. Vui lòng thử dùng AI Timeline Extract.');
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Lỗi khi phân tích local: ' + err.message);
    } finally {
      setIsExtractingTimeline(false);
    }
  };

  const addEvent = () => {
    const title = prompt('Tên sự kiện / Event Title:');
    const date = prompt('Ngày / Date (YYYY-MM-DD):', '2023-05-01');
    const desc = prompt('Mô tả / Description:');
    
    if (title && date && desc) {
      const newEvents = [...events, { id: Date.now(), title, date, desc, type: 'milestone' }];
      // Sort by date
      newEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setEvents(newEvents);
    }
  };

  const removeEvent = (id: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa sự kiện này? / Are you sure you want to delete this event?')) {
      setEvents(events.filter(e => e.id !== id));
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 p-6 md:p-8 shadow-sm relative overflow-hidden group">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8 relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-lg shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-[20px] md:text-[22px] font-bold text-slate-900 tracking-tight leading-tight">{t('timeline.title')}</h2>
            <p className="text-[13px] text-slate-500 font-medium tracking-tight mt-0.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              {t('timeline.subtitle') || 'Nhật ký mối quan hệ & AI Detective'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={handleLocalExtractTimeline} 
            disabled={isExtractingTimeline} 
            className="group relative bg-gradient-to-r from-blue-500 to-pink-500 text-white px-4 py-2.5 rounded-xl font-bold text-[12px] hover:opacity-90 transition-all shadow-md active:scale-95 flex items-center gap-2"
          >
            {isExtractingTimeline ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            Phân Tích Timeline (Nội Bộ)
          </button>
          <button 
            onClick={addEvent} 
            className="bg-white text-slate-800 border border-slate-200 px-4 py-2.5 rounded-xl font-bold text-[12px] hover:bg-slate-50 transition-all shadow-sm active:scale-95 flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-500" />
            {t('timeline.addEvent')}
          </button>
        </div>
      </div>

      <div className="relative mt-2 space-y-8 z-10">
        <div className="absolute left-[23px] md:left-[23px] top-4 bottom-4 w-0.5 bg-slate-100 rounded-full" />

        {events.length === 0 && (
          <div className="text-center py-16 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-white text-slate-300 rounded-xl flex items-center justify-center shadow-sm">
              <Calendar className="w-8 h-8" />
            </div>
            <div className="max-w-xs px-4">
              <p className="text-[16px] font-bold text-slate-800 tracking-tight">Chưa có mốc thời gian nào</p>
              <p className="text-[13px] text-slate-500 mt-1 font-medium leading-relaxed">Hãy để AI giúp bạn trích xuất lộ trình từ lời kể khách hàng nhé!</p>
            </div>
          </div>
        )}
        
        {events.map((event, i) => (
          <div key={event.id} className="relative pl-12 md:pl-16 group/item">
            <div className={cn(
              "absolute left-[18px] md:left-[18px] top-5 w-2.5 h-2.5 rounded-full border-2 z-20 transition-all",
              event.type === 'milestone' ? "bg-white border-indigo-500 " : 
              event.type === 'gap' ? "bg-rose-500 border-white shadow-lg shadow-rose-200 animate-pulse" :
              "bg-white border-emerald-500"
            )} />
            
            <div className="flex flex-col md:flex-row md:items-center gap-2 mb-1">
               <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase order-2 md:order-1">
                 {(() => {
                   try {
                     return format(parseISO(event.date), 'dd MMM yyyy');
                   } catch {
                     return event.date;
                   }
                 })()}
               </span>
               {event.type === 'gap' && (
                 <span className="px-2 py-0.5 bg-rose-500 text-white rounded text-[8px] font-bold uppercase tracking-widest order-1 md:order-2 self-start md:self-auto shadow-sm">Warning Hole</span>
               )}
            </div>

            <div className={cn(
              "p-5 rounded-2xl border transition-all duration-300 relative",
              event.type === 'gap' ? "bg-rose-50/30 border-rose-100" : 
              "bg-white border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100"
            )}>
              <div className="flex justify-between items-start gap-4">
                <div className="space-y-1">
                  <h3 className={cn(
                    "text-[15px] md:text-[16px] font-bold tracking-tight",
                    event.type === 'gap' ? "text-rose-700" : "text-slate-900"
                  )}>{event.title}</h3>
                  <p className="text-[13px] text-slate-500 font-medium leading-relaxed max-w-xl">{event.desc}</p>
                </div>
                <button 
                  onClick={() => removeEvent(event.id)}
                  className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-500 flex items-center justify-center transition-all opacity-0 group-hover/item:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              
              {event.type === 'gap' && (
                <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-white/50 rounded-xl border border-rose-100/50">
                    <p className="text-[12px] font-bold text-rose-600 flex items-center gap-2">
                       <Search className="w-3.5 h-3.5" />
                       Tìm kiếm bằng chứng bù đắp giai đoạn này
                    </p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
function EvidenceTab({ caseId, workspaceVisaType = 'partner' }: { caseId: string, workspaceVisaType?: 'partner' | 'student' | 'visitor' }) {
  const { t } = useLanguage();
  const [photos, setPhotos] = usePersistedState<any[]>(`case_${caseId}_photos`, [
    {
      id: 1,
      src: "https://picsum.photos/seed/couple1/400/400",
      date: "Dec 25, 2022",
      people: "Applicant, Sponsor, Sponsor's Parents",
      event: "Christmas Dinner",
      location: "Sponsor's family home, Sydney",
      status: "approved",
      isScreenshot: false,
      batchId: null
    },
    {
      id: 2,
      src: "https://picsum.photos/seed/couple2/400/400",
      date: "",
      people: "Just us two",
      event: "",
      location: "Great Ocean Road",
      status: "missing",
      isScreenshot: false,
      batchId: null
    }
  ]);
  const [pdfBatches, setPdfBatches] = usePersistedState<any[]>(`case_${caseId}_pdf_batches`, []);
  const [imagesPerPage, setImagesPerPage] = useState<number>(4);
  const [editingPhotoIds, setEditingPhotoIds] = useState<number[]>([]);
  const [selectedPhotoIds, setSelectedPhotoIds] = useState<number[]>([]);
  const [editFormData, setEditFormData] = useState({ date: '', people: '', event: '', location: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Auto-deduplicate any existing photos with identical IDs from previous sessions
  useEffect(() => {
    if (!photos || photos.length === 0) return;
    const ids = new Set();
    let hasDuplicates = false;
    for (const p of photos) {
      if (ids.has(p.id)) {
        hasDuplicates = true;
        break;
      }
      ids.add(p.id);
    }
    if (hasDuplicates) {
      const generatedIds = new Set();
      const newPhotos = photos.map((p, index) => {
        if (generatedIds.has(p.id)) {
          let newId = p.id + index + Math.floor(Math.random() * 1000000);
          while (generatedIds.has(newId)) {
            newId += Math.floor(Math.random() * 10);
          }
          generatedIds.add(newId);
          return { ...p, id: newId };
        } else {
          generatedIds.add(p.id);
          return p;
        }
      });
      setPhotos(newPhotos);
    }
  }, [photos, setPhotos]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, isScreenshot: boolean = false) => {
    const files = e.target.files;
    if (!files) return;
    
    // Capture a base timestamp outside the async map to prevent race condition overlaps
    const baseId = Date.now();
    
    const newPhotos = await Promise.all(Array.from(files).map(async (file, index) => {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });
      
      return {
        id: baseId + index + Math.floor(Math.random() * 100000),
        src: base64,
        date: isScreenshot ? "Chat Log" : "",
        people: isScreenshot ? "Ap & Sp" : "",
        event: isScreenshot ? "Daily Chat" : "",
        location: isScreenshot ? "Digital" : "",
        status: isScreenshot ? "approved" as const : "missing" as const,
        isScreenshot
      };
    }));
    
    setPhotos([...newPhotos, ...photos]);
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleApprove = (id: number) => {
    setPhotos(photos.map(p => p.id === id ? { ...p, status: 'approved' } : p));
  };

  const handleEdit = (ids: number[]) => {
    if (ids.length === 1) {
      const photo = photos.find(p => p.id === ids[0]);
      if (!photo) return;
      setEditFormData({ 
        date: photo.date || '', 
        people: photo.people || '', 
        event: photo.event || '', 
        location: photo.location || '' 
      });
    } else {
      setEditFormData({ date: '', people: '', event: '', location: '' });
    }
    setEditingPhotoIds(ids);
  };

  const handleUpdatePhoto = () => {
    if (editingPhotoIds.length === 0) return;
    
    setPhotos(photos.map(p => editingPhotoIds.includes(p.id) ? {
      ...p,
      ...editFormData,
      status: (!editFormData.date || !editFormData.people || !editFormData.event || !editFormData.location) ? 'missing' : 'approved'
    } : p));
    setEditingPhotoIds([]);
    setSelectedPhotoIds([]); // Clear selection after updating
  };

  const toggleSelect = (id: number) => {
    setSelectedPhotoIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  
  const handleSelectAllPending = () => {
    const pendingPhotos = photos.filter(p => !p.batchId);
    if (selectedPhotoIds.length === pendingPhotos.length) {
      setSelectedPhotoIds([]);
    } else {
      setSelectedPhotoIds(pendingPhotos.map(p => p.id));
    }
  };

  const filteredPhotos = photos.filter(photo => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const searchable = `${photo.date} ${photo.people} ${photo.event} ${photo.location} ${photo.status}`.toLowerCase();
    return searchable.includes(q);
  });

  const handleRequestInfo = (id: number) => {
    toast.success('Đã gửi yêu cầu bổ sung thông tin cho khách hàng qua email/app. / Request for missing information has been sent to the client via email/app.');
  };

  const generatePdfHelper = async (photosToExport: any[], layout: number, filename: string) => {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    
    let cols = 2;
    let rows = Math.ceil(layout / 2);
    
    if (layout === 4) { cols = 2; rows = 2; }
    else if (layout === 6) { cols = 2; rows = 3; }
    else if (layout === 8) { cols = 2; rows = 4; }
    else if (layout === 10) { cols = 2; rows = 5; }

    const cellWidth = (pageWidth - (margin * (cols + 1))) / cols;
    const cellHeight = (pageHeight - (margin * (rows + 1)) - 20) / rows; // -20 for header

    const getBase64ImageFromUrl = async (imageUrl: string): Promise<string> => {
      return new Promise((resolve) => {
        const img = new window.Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          } else {
            resolve(imageUrl);
          }
        };
        img.onerror = () => resolve(imageUrl);
        img.src = imageUrl;
      });
    };

    let currentPhotoIdx = 0;
    
    while (currentPhotoIdx < photosToExport.length) {
      if (currentPhotoIdx > 0) doc.addPage();
      
      // Header
      doc.setFontSize(16);
      doc.setTextColor(44, 62, 80);
      doc.text("EVIDENCE OF GENUINE RELATIONSHIP", pageWidth / 2, 15, { align: 'center' });
      doc.setFontSize(8);
      doc.text(`Page ${doc.getNumberOfPages()}`, pageWidth - 20, 10);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (currentPhotoIdx >= photosToExport.length) break;
          
          const photo = photosToExport[currentPhotoIdx];
          const x = margin + c * (cellWidth + margin);
          const y = 25 + r * (cellHeight + margin);

          try {
            // Guarantee JPEG base64 to avoid jsPDF throw warnings for unhandled types or CORS
            const imgData = await getBase64ImageFromUrl(photo.src);
            doc.addImage(imgData, 'JPEG', x, y, cellWidth, cellHeight * 0.7);
            
            // Draw metadata
            doc.setFontSize(layout > 6 ? 7 : 9);
            doc.setTextColor(52, 73, 94);
            const textY = y + (cellHeight * 0.7) + 5;
            doc.setFont("helvetica", "bold");
            doc.text(`Date: ${photo.date || 'N/A'}`, x, textY);
            doc.setFont("helvetica", "normal");
            doc.text(`People: ${photo.people || 'N/A'}`, x, textY + 4);
            doc.text(`Event: ${photo.event || 'N/A'}`, x, textY + 8);
            doc.text(`Location: ${photo.location || 'N/A'}`, x, textY + 12);
            
          } catch (err) {
            console.error("Error adding image to PDF:", err);
          }
          currentPhotoIdx++;
        }
      }
    }

    doc.save(filename);
  };

  const handleGenerateEvidencePdf = async () => {
    // Only pick approved photos that haven't been exported yet
    const newApprovedPhotos = photos.filter(p => p.status === 'approved' && !p.batchId);
    if (newApprovedPhotos.length === 0) {
      toast.error('Không có ảnh mới nào đã được phê duyệt để xuất. Vui lòng duyệt ảnh mới! / No new approved photos to export.');
      return;
    }

    const batchId = Date.now().toString();
    const createdAt = new Date().toISOString();

    await generatePdfHelper(newApprovedPhotos, imagesPerPage, `evidence_photos_${caseId}_new.pdf`);

    // Add batch and update photos
    setPdfBatches([{ id: batchId, createdAt, size: newApprovedPhotos.length, layout: imagesPerPage }, ...pdfBatches]);
    setPhotos(photos.map(p => (p.status === 'approved' && !p.batchId) ? { ...p, batchId } : p));
  };

  const handleReDownloadBatch = async (batchId: string, layout: number) => {
    const batchPhotos = photos.filter(p => p.batchId === batchId);
    if (batchPhotos.length === 0) return;
    await generatePdfHelper(batchPhotos, layout, `evidence_photos_${caseId}_${batchId}.pdf`);
  };

  const handleScreenshotUploadClick = () => {
    document.getElementById('screenshot-upload')?.click();
  };

  return (
    <div className="space-y-6">
      {/* Stats row - Bento boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-lg transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-400/20 to-orange-400/20 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none group-hover:scale-150 transition-transform duration-700" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-500 border border-amber-100">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="text-[11px] md:text-[12px] font-bold text-slate-400 uppercase tracking-wider">Chờ duyệt</div>
              </div>
              <div className="text-[20px] md:text-[22px] font-bold text-amber-600">{photos.filter(p => !p.batchId && p.status === 'missing').length}</div>
            </div>
            <div className="text-[12px] md:text-[13px] text-slate-500 mt-5 font-medium">Bằng chứng cần thêm mô tả</div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-lg transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-emerald-400/20 to-teal-400/20 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none group-hover:scale-150 transition-transform duration-700" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-500 border border-emerald-100">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="text-[11px] md:text-[12px] font-bold text-slate-400 uppercase tracking-wider">Sẵn sàng</div>
              </div>
              <div className="text-[20px] md:text-[22px] font-bold text-emerald-600">{photos.filter(p => !p.batchId && p.status === 'approved').length}</div>
            </div>
            <div className="text-[12px] md:text-[13px] text-slate-500 mt-5 font-medium">Đã duyệt & có thể xuất PDF</div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-lg transition-all duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none group-hover:scale-150 transition-transform duration-700" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-500 border border-blue-100">
                  <Folder className="w-4 h-4" />
                </div>
                <div className="text-[11px] md:text-[12px] font-bold text-slate-400 uppercase tracking-wider">Lịch sử xuất</div>
              </div>
              <div className="text-[20px] md:text-[22px] font-bold text-blue-600">{pdfBatches.length}</div>
            </div>
            <div className="text-[12px] md:text-[13px] text-slate-500 mt-5 font-medium">Files PDF đã tạo</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
        {/* Upload Column */}
        <div className="md:col-span-1 space-y-5 lg:space-y-6">
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center text-indigo-500 shadow-sm border border-white">
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[16px] md:text-[18px] font-bold tracking-tight text-slate-800 font-heading block uppercase">{t('evidence.title')}</span>
              </div>
            </div>
            <p className="text-slate-500 text-[13px] mb-6 leading-relaxed">
              {t('evidence.desc')}
            </p>

            <div className="space-y-4">
              <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                <label className="text-[11px] font-bold text-slate-500 mb-2 block tracking-wider uppercase">Tùy chọn hiển thị PDF</label>
                <div className="flex flex-wrap gap-2">
                  {[4, 6, 8, 10].map(n => (
                    <button 
                      key={n}
                      onClick={() => setImagesPerPage(n)}
                      className={cn("px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all border shadow-sm", imagesPerPage === n ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50")}
                    >
                      {n} ảnh/trang
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-3 italic">* Chế độ 8 hoặc 10 ảnh phù hợp cho Ảnh chụp màn hình tin nhắn (Chat Logs) để tiết kiệm số trang.</p>
              </div>

              <div 
                onClick={() => handleScreenshotUploadClick()}
                className="group border border-rose-200 rounded-2xl p-5 flex flex-col items-center justify-center text-center bg-rose-50/50 hover:bg-rose-50 transition-all cursor-pointer shadow-sm hover:shadow"
              >
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-3 border border-rose-100 group-hover:scale-110 transition-transform">
                  <MessageSquare className="w-5 h-5 text-rose-500" />
                </div>
                <p className="font-bold text-rose-600 text-[14px]">Upload Chat Logs</p>
                <p className="text-[11px] text-rose-500/80 mt-1 max-w-[200px]">Tự động gắn thẻ &quot;Chat Log&quot; và được phê duyệt ngay.</p>
              </div>

              <input 
                type="file" 
                ref={photoInputRef} 
                className="hidden" 
                accept="image/*" 
                multiple 
                onChange={(e) => handlePhotoUpload(e, false)} 
              />
              
              <input 
                type="file" 
                id="screenshot-upload"
                className="hidden" 
                accept="image/*" 
                multiple 
                onChange={(e) => handlePhotoUpload(e, true)} 
              />

              <div 
                onClick={() => photoInputRef.current?.click()}
                className="border-2 border-dashed border-indigo-200/50 rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-indigo-50/20 hover:bg-indigo-50/50 transition-colors cursor-pointer group"
              >
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-3 border border-indigo-50 leading-none group-hover:scale-110 transition-transform">
                  <Upload className="w-5 h-5 text-indigo-400" />
                </div>
                <p className="font-bold text-indigo-900 text-[14px]">{t('evidence.upload')}</p>
                <p className="text-[11px] text-indigo-400 mt-1 max-w-[200px]">Hỗ trợ JPG, PNG. Có thể chọn nhiều ảnh cùng lúc.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Edit/Review Column */}
        <div className="md:col-span-2 space-y-5 lg:space-y-6">
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div className="flex items-center gap-4 w-full">
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-500 border border-orange-100">
                    <Clock className="w-4 h-4" />
                  </div>
                  <h3 className="text-[15px] font-bold text-slate-800 uppercase tracking-tight font-heading">
                    Chờ duyệt & Xuất
                  </h3>
                </div>
                
                <div className="relative flex-1 max-w-sm ml-auto">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo metadata, địa điểm..."
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-[13px] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-slate-50/50"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>
              
              {filteredPhotos.filter(p => !p.batchId).length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button 
                    onClick={handleSelectAllPending}
                    className="text-[12px] font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm transition-all hover:border-slate-300"
                  >
                    {selectedPhotoIds.length === filteredPhotos.filter(p => !p.batchId).length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                  </button>
                  {selectedPhotoIds.length > 0 && (
                    <button 
                      onClick={() => handleEdit(selectedPhotoIds)}
                      className="text-[12px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg shadow-sm transition-all flex items-center gap-1.5 border border-indigo-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Sửa ({selectedPhotoIds.length})
                    </button>
                  )}
                  <button 
                    onClick={handleGenerateEvidencePdf} 
                    className={cn(
                      "text-[12px] font-bold px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1.5 transition-all",
                      photos.some(p => p.status === 'approved' && !p.batchId) ? "bg-emerald-500 hover:bg-emerald-600 text-white border border-emerald-600" : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                    )}
                    disabled={!photos.some(p => p.status === 'approved' && !p.batchId)}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Xuất PDF ({photos.filter(p => !p.batchId && p.status === 'approved').length})
                  </button>
                </div>
              )}
            </div>

            {filteredPhotos.filter(p => !p.batchId).length === 0 ? (
              <div className="py-12 border-2 border-dashed border-indigo-100/50 bg-indigo-50/20 rounded-2xl flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-3 border border-indigo-50">
                  <ImageIcon className="w-6 h-6 text-indigo-300" />
                </div>
                <p className="font-bold text-slate-700 text-[14px]">Trống (Empty)</p>
                <p className="text-[12px] text-slate-500 mt-1 max-w-[250px]">
                  {searchQuery ? 'Không tìm thấy bằng chứng phù hợp với từ khóa.' : 'Hãy tải ảnh lên để AI trích xuất thông tin hoặc tạo file PDF để quản lý dễ hơn.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                {filteredPhotos.filter(p => !p.batchId).map(photo => (
                  <div key={photo.id} className={cn(
                    "bg-white rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 relative transition-all group hover:shadow-sm",
                    photo.status === 'missing' ? "border-amber-200/60 bg-amber-50/20" : "border-slate-100 hover:border-slate-300", 
                    selectedPhotoIds.includes(photo.id) ? "ring-2 ring-indigo-500 border-indigo-500" : ""
                  )}>
                    
                    {/* Select Checkbox */}
                    <div 
                      className="absolute top-4 left-4 z-[10] bg-white rounded-md flex items-center justify-center p-1 shadow-sm border border-slate-200 cursor-pointer hover:bg-slate-50 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.stopPropagation(); toggleSelect(photo.id); }}
                    >
                      <input 
                        type="checkbox" 
                        checked={selectedPhotoIds.includes(photo.id)}
                        onChange={() => {}}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer pointer-events-none"
                      />
                    </div>
                    {selectedPhotoIds.includes(photo.id) && ( // keep visible if selected
                      <div 
                        className="absolute top-4 left-4 z-[10] bg-white rounded-md flex items-center justify-center p-1 shadow-sm border border-slate-200 cursor-pointer"
                        onClick={(e) => { e.stopPropagation(); toggleSelect(photo.id); }}
                      >
                         <input 
                          type="checkbox" 
                          checked={true}
                          readOnly
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                        />
                      </div>
                    )}

                    <div 
                      className="w-full sm:w-[140px] h-[140px] bg-slate-100 rounded-xl relative shrink-0 cursor-pointer overflow-hidden border border-slate-200"
                      onClick={() => toggleSelect(photo.id)}
                    >
                      <Image src={photo.src} alt="Evidence" fill className="object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex-1 flex flex-col">
                      <div className="flex justify-between items-start mb-3 gap-2">
                        <div className="space-y-2 w-full">
                          <div className="grid grid-cols-[80px_1fr] gap-2 items-start">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5"><Calendar className="w-3 h-3 inline pb-0.5"/> Ngày</span>
                            <span className={cn("text-[13px] font-medium leading-snug", !photo.date ? "text-amber-500" : "text-slate-800")}>{photo.date || "Chưa có"}</span>
                          </div>
                          <div className="grid grid-cols-[80px_1fr] gap-2 items-start">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5"><Users className="w-3 h-3 inline pb-0.5"/> Người</span>
                            <span className={cn("text-[13px] font-medium leading-snug", !photo.people ? "text-amber-500" : "text-slate-800")}>{photo.people || "Chưa có"}</span>
                          </div>
                          <div className="grid grid-cols-[80px_1fr] gap-2 items-start">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5"><MessageSquare className="w-3 h-3 inline pb-0.5"/> Sự kiện</span>
                            <span className={cn("text-[13px] font-medium leading-snug", !photo.event ? "text-amber-500" : "text-slate-800")}>{photo.event || "Chưa có"}</span>
                          </div>
                          <div className="grid grid-cols-[80px_1fr] gap-2 items-start">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5"><MapPin className="w-3 h-3 inline pb-0.5"/> Địa điểm</span>
                            <span className={cn("text-[13px] font-medium leading-snug", !photo.location ? "text-amber-500" : "text-slate-800")}>{photo.location || "Chưa có"}</span>
                          </div>
                        </div>
                        {photo.isScreenshot && (
                          <div className="px-2 py-1 bg-rose-100 text-rose-600 text-[9px] font-bold rounded-md uppercase tracking-wide border border-rose-200 shrink-0 mt-1 whitespace-nowrap">Chat Log</div>
                        )}
                        {photo.status === 'approved' && !photo.isScreenshot && (
                          <div className="px-2 py-1 bg-emerald-100 text-emerald-600 text-[9px] font-bold rounded-md uppercase tracking-wide border border-emerald-200 shrink-0 mt-1 whitespace-nowrap flex items-center gap-1"><CheckCircle2 className="w-3 h-3"/> Đã Duyệt</div>
                        )}
                      </div>
                      <div className="mt-auto pt-3 border-t border-slate-100 flex justify-end gap-2">
                        {photo.status === 'missing' ? (
                          <>
                            <button onClick={() => handleEdit([photo.id])} className="text-[11px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors">Edit</button>
                            <button onClick={() => handleRequestInfo(photo.id)} className="text-[11px] font-bold px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg border border-rose-100 hover:bg-rose-100 transition-colors flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3"/> {t('evidence.missingInfo')}
                            </button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => handleEdit([photo.id])} className="text-[11px] font-bold text-slate-500 bg-slate-50 border border-slate-200 hover:bg-slate-100 px-3 py-1.5 rounded-lg transition-colors">Edit</button>
                            {/* If approved, we don't need highly visible approve button again, maybe just a smaller green check indicating readiness */}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {pdfBatches.length > 0 && (
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center text-blue-600 shadow-sm border border-white">
              <Folder className="w-5 h-5" />
            </div>
            <div>
               <span className="text-[15px] font-bold uppercase tracking-tight text-slate-800 font-heading block">Lịch sử xuất PDF</span>
               <span className="text-[12px] text-slate-500 font-medium">Processed Batches</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pdfBatches.map((batch, index) => {
               const batchPhotos = photos.filter(p => p.batchId === batch.id);
               return (
                 <div key={batch.id} className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow group">
                   <div className="bg-slate-50/50 p-4 border-b border-slate-100 flex justify-between items-start gap-4">
                     <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-sm">
                         <CheckSquare className="w-5 h-5" />
                       </div>
                       <div>
                         <div className="font-bold text-[14px] text-slate-800 tracking-tight">Batch #{pdfBatches.length - index}</div>
                         <div className="text-[11px] font-medium text-slate-500 mt-0.5 flex items-center gap-1.5">
                           <Calendar className="w-3 h-3" /> {(() => { try { return format(new Date(batch.createdAt), 'dd/MM/yyyy HH:mm'); } catch { return batch.createdAt; } })()}
                           <span className="mx-1">•</span>
                           {batch.size || batchPhotos.length} ảnh ({batch.layout} ô)
                         </div>
                       </div>
                     </div>
                     <button onClick={() => handleReDownloadBatch(batch.id, batch.layout)} className="p-2 bg-white text-indigo-600 border border-indigo-100 rounded-xl hover:bg-indigo-50 transition-colors shadow-sm group-hover:scale-105 active:scale-95" title="Tải xuống PDF">
                       <Download className="w-4 h-4" />
                     </button>
                   </div>
                   <div className="p-4 grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {batchPhotos.map(photo => (
                        <div key={photo.id} className="relative aspect-square bg-slate-100 rounded-lg overflow-hidden border border-slate-200">
                          <Image src={photo.src} alt="Evidence" fill className="object-cover" referrerPolicy="no-referrer" />
                        </div>
                      ))}
                      {batchPhotos.length === 0 && <div className="col-span-full text-[11px] text-slate-400 italic text-center py-2">Ảnh đã bị xoá.</div>}
                   </div>
                 </div>
               );
            })}
          </div>
        </div>
      )}

      {editingPhotoIds.length > 0 && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-white/20"
          >
            <div className="bg-slate-900 border-b p-5 text-white flex justify-between items-center px-6">
              <h3 className="font-bold text-[15px] uppercase tracking-wider font-heading flex items-center gap-2"><Edit3 className="w-4 h-4" /> Cập nhật hình ảnh</h3>
              <button onClick={() => setEditingPhotoIds([])} className="p-1.5 hover:bg-white/10 rounded-full transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 md:p-8 space-y-6 bg-slate-50/50">
              <div className="flex gap-4 items-center p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-20 h-20 bg-slate-100 rounded-xl overflow-hidden relative shrink-0 border border-slate-200">
                  <Image src={photos.find(p => p.id === editingPhotoIds[0])?.src || ''} alt="Preview" fill className="object-cover" referrerPolicy="no-referrer" />
                  {editingPhotoIds.length > 1 && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center text-white font-bold text-[15px]">
                      +{editingPhotoIds.length - 1}
                    </div>
                  )}
                </div>
                <div>
                   <p className="text-[15px] font-bold text-slate-800 tracking-tight">Cập nhật {editingPhotoIds.length > 1 ? `hàng loạt (${editingPhotoIds.length} ảnh)` : 'chi tiết'}</p>
                   <p className="text-[12px] text-slate-500 mt-1 leading-relaxed">Cần điền đầy đủ 4 trường bên dưới để ảnh chuyển sang trạng thái Sẵn sàng.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <Field label="Ngày chụp (Date)" value={editFormData.date} onChange={v => setEditFormData({...editFormData, date: v})} />
                <Field label="Nhân vật (People)" value={editFormData.people} onChange={v => setEditFormData({...editFormData, people: v})} />
                <Field label="Sự kiện (Event)" value={editFormData.event} onChange={v => setEditFormData({...editFormData, event: v})} />
                <Field label="Địa điểm (Location)" value={editFormData.location} onChange={v => setEditFormData({...editFormData, location: v})} />
              </div>

              <div className="flex gap-3 pt-4 mt-2">
                <button 
                  onClick={() => setEditingPhotoIds([])}
                  className="flex-1 px-4 py-3 border border-slate-200 bg-white rounded-xl font-bold text-[13px] text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all shadow-sm"
                >
                  Hủy
                </button>
                <button 
                  onClick={handleUpdatePhoto}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl font-bold text-[13px] shadow-sm hover:shadow-md hover:bg-indigo-700 transition-all hover:-translate-y-0.5"
                >
                  Lưu thay đổi
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
function DocumentsTab({ caseId, workspaceVisaType = 'partner' }: { caseId: string, workspaceVisaType?: 'partner' | 'student' | 'visitor' }) {
  const { t } = useLanguage();
  const [documents, setDocuments] = usePersistedState(`case_${caseId}_documents`, [
    { id: 1, name: 's56_Request_for_More_Information.pdf', date: '10/04/2026', deadline: '08/05/2026', type: 's56' },
    { id: 2, name: 'IMMI_Acknowledgement_of_Application.pdf', date: '15/01/2026', type: 'ack' }
  ]);
  const docInputRef = useRef<HTMLInputElement>(null);

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    const newDocs = Array.from(files).map((file, index) => {
      const name = file.name;
      const isS56 = name.toLowerCase().includes('s56');
      const isS57 = name.toLowerCase().includes('s57');
      
      return {
        id: Date.now() + index,
        name,
        date: format(new Date(), 'dd/MM/yyyy'),
        deadline: (isS56 || isS57) ? 'Cần phân tích / Needs analysis' : undefined,
        type: isS56 ? 's56' : isS57 ? 's57' : 'other'
      };
    });
    
    setDocuments([...newDocs, ...documents]);
    if (docInputRef.current) docInputRef.current.value = '';
    
    toast.success('Đã tải lên tài liệu! AI đang quét file tìm Tasks mới...');
  };

  const handleView = (name: string) => {
    toast.info(`Đang mở file: ${name} / Opening file: ${name}`);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none group-hover:scale-125 transition-transform duration-700" />
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 relative z-10">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-600 shadow-sm border border-white">
                <Folder className="w-5 h-5" />
             </div>
             <div>
                <span className="text-[16px] md:text-[18px] font-bold uppercase tracking-tight text-slate-800 font-heading block">{t('docs.title')}</span>
                <span className="text-[12px] text-slate-500 font-medium">Quản lý Thư từ/Quyết định từ Bộ Di Trú (DHA)</span>
             </div>
          </div>
          <button 
            onClick={() => docInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-bold text-[13px] rounded-xl hover:bg-indigo-700 transition-all shadow-sm hover:shadow hover:-translate-y-0.5"
          >
            <Upload className="w-4 h-4" />
            Tải lên tài liệu
          </button>
        </div>
        
        <input 
          type="file" 
          ref={docInputRef} 
          className="hidden" 
          accept="application/pdf,image/*" 
          multiple 
          onChange={handleDocUpload} 
        />
        
        <div 
          onClick={() => docInputRef.current?.click()}
          className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center text-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer mb-8 relative z-10 hover:border-slate-300"
        >
          <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-4 border border-slate-100">
            <UploadCloud className="w-5 h-5 text-slate-400" />
          </div>
          <p className="font-bold text-slate-700 text-[14px]">Kéo thả file S56 / Quyết định vào đây</p>
          <p className="text-[12px] text-slate-500 mt-1 max-w-[300px]">Hệ thống sẽ tự động quét bằng AI và tạo danh sách việc cần làm (Task Checklist).</p>
        </div>

        <div className="space-y-4 relative z-10">
          <h3 className="text-[13px] font-bold text-slate-400 uppercase tracking-wider mb-2">Tài liệu đã nhận</h3>
          {documents.map(doc => (
            <div key={doc.id} className={cn("flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl border transition-all hover:shadow-sm group", (doc.type === 's56' || doc.type === 's57') ? "bg-rose-50/30 border-rose-100 hover:border-rose-200" : "bg-white border-slate-100 hover:border-slate-300")}>
              <div className="flex items-start sm:items-center gap-4">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-sm", (doc.type === 's56' || doc.type === 's57') ? "bg-white border-rose-100 text-rose-500" : "bg-white border-slate-100 text-slate-500")}>
                   <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className={cn("text-[14px] font-bold tracking-tight mb-1", (doc.type === 's56' || doc.type === 's57') ? "text-rose-700" : "text-slate-800")}>{doc.name}</div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500">
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Ngày nhận: {doc.date}</span>
                    {doc.deadline && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span className={cn("flex items-center gap-1", (doc.type === 's56' || doc.type === 's57') ? "text-rose-600" : "")}><Clock className="w-3 h-3" /> Hạn chót: {doc.deadline}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button 
                onClick={() => handleView(doc.name)} 
                className="mt-3 sm:mt-0 text-[12px] font-bold px-4 py-2 rounded-lg transition-colors border shadow-sm shrink-0 w-full sm:w-auto text-center"
                style={{ 
                  backgroundColor: (doc.type === 's56' || doc.type === 's57') ? '#fff' : '#f8fafc',
                  borderColor: (doc.type === 's56' || doc.type === 's57') ? '#ffe4e6' : '#f1f5f9',
                  color: (doc.type === 's56' || doc.type === 's57') ? '#e11d48' : '#64748b'
                }}
              >
                Xem chi tiết
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function Form888ManagerTab({ caseId }: { caseId: string }) {
  const { t } = useLanguage();
  const [appData, setAppData] = usePersistedState<ApplicationData>(`case_${caseId}_appdata`, {
    applicant: { ...defaultPerson },
    sponsor: { ...defaultPerson },
    dependants: [],
    relationshipInfo: { ...defaultRelationship }
  });
  const [generatingFor, setGeneratingFor] = useState<number | null>(null);
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

  const handleManualSave = () => {
    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 3000);
  };

  const handleCopyLink = (index: number) => {
    const link = `${window.location.origin}/form888/${caseId}?witnessIdx=${index}`;
    navigator.clipboard.writeText(link);
    toast.success('Đã copy link gửi cho nhân chứng! / Witness link copied!');
  };

  const handleGenerateAI = async (idx: number, witness: WitnessRecord) => {
    if (!witness.q_howKnownApplicant && !witness.q_howKnownSponsor) {
      toast.error('Nhân chứng chưa điền thông tin thô. / Witness has not provided raw info.');
      return;
    }

    setGeneratingFor(idx);
    try {
      const aiApiKey = localStorage.getItem('gemini_api_key') || process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';
      if (!aiApiKey) throw new Error('API Key missing');

      const ai = new GoogleGenAI({ apiKey: aiApiKey });
      const prompt = `Bạn là trợ lý di trú Úc chuyên nghiệp. Hãy dựa trên các câu trả lời thô (có thể bằng tiếng Việt) của nhân chứng sau đây để biên soạn thành 3 đoạn văn trả lời chuẩn xác cho Form 888 (Question 3, 4, 5) bằng TIẾNG ANH chuyên nghiệp, logic và đầy đủ.

THÔNG TIN NHÂN CHỨNG:
- Tên: ${witness.fullName}
- Quan hệ: ${witness.relationship}

CÁC CÂU TRẢ LỜI THÔ:
- Quen Applicant: ${witness.q_howKnownApplicant}
- Quen Sponsor: ${witness.q_howKnownSponsor}
- Tần suất liên lạc: ${witness.q_frequencyContact}
- Hoạt động chung: ${witness.q_jointActivities}
- Tại sao tin mqh thật: ${witness.q_whyGenuine}
- Bổ sung: ${witness.q_otherMatters}

Yêu cầu output dưới dạng JSON:
{
 "q3": "Câu trả lời cho Q3: How you know them & contact frequency (Tiếng Anh chuyên nghiệp)",
 "q4": "Câu trả lời cho Q4: Why you believe the relationship is genuine and continuing (Tiếng Anh chuyên nghiệp)",
 "q5": "Câu trả lời cho Q5: Other matters (Tiếng Anh chuyên nghiệp)"
}
Chỉ trả về JSON.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [prompt]
      });

      const text = response.text || '';
      const cleanJson = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanJson);
      
      const nm = [...(appData.relationshipInfo?.witnesses || [])];
      nm[idx] = { ...nm[idx], aiDraftQ3: parsed.q3, aiDraftQ4: parsed.q4, aiDraftQ5: parsed.q5 };
      setAppData({ ...appData, relationshipInfo: { ...appData.relationshipInfo, witnesses: nm } });

      toast.success('AI đã tạo bản nháp thành công! / AI Draft generated successfully!');
    } catch (e: any) {
      console.error(e);
      toast.error('Lỗi AI: ' + e.message);
    } finally {
      setGeneratingFor(null);
    }
  };

  const handleExport888Docx = async (witness: WitnessRecord) => {
    const { Document, Packer, Paragraph, TextRun, AlignmentType, HeadingLevel } = await import('docx');
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({ text: "FORM 888 DRAFT REPORT", heading: HeadingLevel.HEADING_1, spacing: { after: 200 } }),
          new Paragraph({ text: `Witness: ${witness.fullName}`, heading: HeadingLevel.HEADING_2 }),
          new Paragraph({ text: `Relationship: ${witness.relationship}`, spacing: { after: 300 } }),
          new Paragraph({ text: ``, spacing: { after: 200 } }),
          new Paragraph({ text: "Question 3: State how you know the applicant and sponsor, and indicate how often you have been in contact with them.", heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 100 } }),
          new Paragraph({ text: witness.aiDraftQ3 || witness.q_howKnownApplicant || 'N/A' }),
          new Paragraph({ text: "Question 4: State whether you believe the relationship between the applicant and the sponsor to be genuine and continuing, and give your reasons for your belief.", heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 100 } }),
          new Paragraph({ text: witness.aiDraftQ4 || witness.q_whyGenuine || 'N/A' }),
          new Paragraph({ text: "Question 5: State any other matters you wish to add to support the visa application.", heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 100 } }),
          new Paragraph({ text: witness.aiDraftQ5 || witness.q_otherMatters || 'N/A' })
        ]
      }]
    });

    try {
      const blob = await Packer.toBlob(doc);
      saveAs(blob, `form888_draft_${witness.fullName?.replace(/\s+/g, '_')}.docx`);
    } catch(e) {
      console.error(e);
      toast.error('Lỗi tạo file DOCX. (Error creating DOCX)');
    }
  };

  const witnesses = appData.relationshipInfo?.witnesses || [];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCDDE1] shadow-sm">
        <h3 className="font-bold text-[16px] text-[#2C3E50] mb-2 uppercase tracking-wide">Quản lý mẫu đơn Form 888 (Form 888 Management)</h3>
        <p className="text-[#7F8C8D] text-[13px] mb-4">
          Tại đây bạn có thể quản lý câu trả lời của nhân chứng. Bạn có thể nhập thủ công các câu trả lời thô hoặc gửi link để nhân chứng tự điền. AI sẽ giúp bạn biên soạn thành văn bản tiếng Anh chuyên nghiệp.
        </p>

        {witnesses.length === 0 ? (
          <div className="text-center p-8 border-2 border-dashed border-pink-200 bg-white rounded-2xl flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 bg-pink-50 text-pink-400 rounded-full flex justify-center items-center">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-slate-700 font-bold text-[14px]">Chưa có nhân chứng nào</p>
              <p className="text-slate-500 text-[12px] mt-1">Vui lòng thêm nhân chứng tại mục <b>Application Form {">"} Quan hệ (Relationship)</b>.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {witnesses.map((witness: WitnessRecord, idx: number) => (
              <div key={idx} className="border border-[#DCDDE1] rounded-xl overflow-hidden shadow-sm bg-white">
                <div className="bg-[#F9FAFB] p-5 border-b border-[#DCDDE1] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#1967D2] text-white flex items-center justify-center font-bold text-[18px]">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="font-bold text-[16px] text-[#2C3E50]">{witness.fullName || 'Nhân chứng chưa cập nhật tên'}</div>
                      <div className="text-[13px] text-[#7F8C8D] uppercase tracking-wider font-medium">{witness.relationship} • {witness.occupation}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button 
                      onClick={handleManualSave}
                      className="px-4 py-2 bg-white text-[#27AE60] border border-[#27AE60] rounded-lg shadow-sm text-[12px] font-bold hover:bg-[#E8F8F0] flex items-center gap-1.5 transition-colors"
                    >
                      <CheckSquare className="w-4 h-4" /> Lưu lại (Save)
                    </button>
                    <button onClick={() => handleCopyLink(idx)} className="px-4 py-2 bg-white text-[#2C3E50] border border-[#DCDDE1] rounded-lg shadow-sm text-[12px] font-bold hover:bg-[#F4F7F6] flex items-center gap-1.5 transition-colors">
                      <Plus className="w-4 h-4" /> 1. Gửi Link
                    </button>
                    <button onClick={() => handleGenerateAI(idx, witness)} disabled={generatingFor === idx} className="px-4 py-2 bg-rose-600 text-white rounded-lg shadow-sm text-[12px] font-bold hover:bg-rose-700 disabled:opacity-50 flex items-center gap-1.5 transition-colors">
                      {generatingFor === idx ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <PiggyBank className="w-4 h-4" />}
                      2. AI Soạn Draft
                    </button>
                    <button onClick={() => handleExport888Docx(witness)} className="px-4 py-2 bg-[#2C3E50] text-white rounded-lg shadow-sm text-[12px] font-bold hover:bg-[#1A252F] flex items-center gap-1.5 transition-colors">
                      <Download className="w-4 h-4" /> 3. Xuất Word
                    </button>
                  </div>
                </div>
                
                <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-8">
                  {/* Cột 1: Thông tin thô (Nhập thủ công) */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-dashed border-[#DCDDE1] pb-2">
                      <h4 className="font-bold text-[13px] text-[#3498DB] uppercase">Nhập Câu Trả Lời Gốc (Raw Input)</h4>
                      <span className="text-[10px] bg-[#EBF5FB] text-[#3498DB] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">Song ngữ / Bilingual OK</span>
                    </div>
                    
                    <div className="grid gap-4">
                      <TextAreaField 
                        label="1. Bạn và đương đơn gặp nhau lần đầu như thế nào? (How you know applicant?)" 
                        value={witness.q_howKnownApplicant || ''} 
                        onChange={v => { const nm = [...witnesses]; nm[idx].q_howKnownApplicant = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                      <TextAreaField 
                        label="2. Bạn và người bảo lãnh gặp nhau lần đầu như thế nào? (How you know sponsor?)" 
                        value={witness.q_howKnownSponsor || ''} 
                        onChange={v => { const nm = [...witnesses]; nm[idx].q_howKnownSponsor = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                      <TextAreaField 
                        label="3. Mức độ liên lạc giữa bạn và họ thường xuyên không? (Frequency of contact?)" 
                        value={witness.q_frequencyContact || ''} 
                        onChange={v => { const nm = [...witnesses]; nm[idx].q_frequencyContact = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                      <TextAreaField 
                        label="4. Kể về các hoạt động đi chơi, tiệc tùng hoặc gặp gỡ chung (Joint activities?)" 
                        value={witness.q_jointActivities || ''} 
                        onChange={v => { const nm = [...witnesses]; nm[idx].q_jointActivities = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                      <TextAreaField 
                        label="5. Tại sao bạn tin mối quan hệ này là thật và lâu dài? (Why genuine belief?)" 
                        value={witness.q_whyGenuine || ''} 
                        onChange={v => { const nm = [...witnesses]; nm[idx].q_whyGenuine = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                      <TextAreaField 
                        label="6. Các vấn đề khác bạn muốn bổ sung (Other matters to add?)" 
                        value={witness.q_otherMatters || ''} 
                        onChange={v => { const nm = [...witnesses]; nm[idx].q_otherMatters = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                    </div>
                  </div>

                  {/* Cột 2: Bản nháp AI (Chỉnh sửa được) */}
                  <div className="space-y-4">
                     <div className="flex items-center justify-between border-b border-dashed border-[#DCDDE1] pb-2">
                        <h4 className="font-bold text-[13px] text-[#27AE60] uppercase tracking-wide">AI Professional Draft (Tiếng Anh 888)</h4>
                        <div className="flex gap-1">
                          <div className="w-2 h-2 rounded-full bg-[#27AE60] animate-pulse"></div>
                          <span className="text-[10px] text-[#27AE60] font-bold uppercase">Ready for export</span>
                        </div>
                     </div>
                     <div className="grid gap-4">
                      <TextAreaField 
                          label="Q3: How you know them & contact frequency (Professional English):" 
                          value={witness.aiDraftQ3 || ''} 
                          onChange={v => { const nm = [...witnesses]; nm[idx].aiDraftQ3 = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                      <TextAreaField 
                          label="Q4: Genuine belief & reasons (Professional English):" 
                          value={witness.aiDraftQ4 || ''} 
                          onChange={v => { const nm = [...witnesses]; nm[idx].aiDraftQ4 = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                      <TextAreaField 
                          label="Q5: Other matters to add (Professional English):" 
                          value={witness.aiDraftQ5 || ''} 
                          onChange={v => { const nm = [...witnesses]; nm[idx].aiDraftQ5 = v; setAppData({...appData, relationshipInfo: {...appData.relationshipInfo, witnesses: nm}}); }} 
                      />
                     </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-2 text-[12px] text-slate-500 font-medium">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_0_4px_rgba(16,185,129,0.1)]"></div>
            <span>Dữ liệu được bảo vệ và lưu tự động (Real-time protected)</span>
          </div>
          <button 
            onClick={handleManualSave}
            className={cn(
              "flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-[14px] transition-all shadow-sm focus:ring-2 focus:ring-offset-2",
              showSavedFeedback ? "bg-emerald-500 text-white focus:ring-emerald-500/50" : "bg-slate-900 text-white hover:bg-slate-800 focus:ring-slate-900/50 hover:shadow-md hover:-translate-y-0.5"
            )}
          >
            {showSavedFeedback ? (
              <>
                <CheckSquare className="w-5 h-5" /> Đã lưu an toàn!
              </>
            ) : (
              <>
                <Save className="w-5 h-5" /> Lưu vào hệ thống
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

type FileNote = {
  id: number;
  date: string;
  content: string;
  timestamp: string;
};

function FileNotesTab({ caseId }: { caseId: string }) {
  const { t } = useLanguage();
  const [notes, setNotes] = usePersistedState<FileNote[]>(`case_${caseId}_filenotes`, []);
  const [content, setContent] = useState('');
  const [noteDate, setNoteDate] = useState(() => format(new Date(), "yyyy-MM-dd'T'HH:mm"));

  const handleAddNote = () => {
    if (!content.trim()) return;
    const newNote: FileNote = {
      id: Date.now(),
      date: noteDate,
      content: content.trim(),
      timestamp: new Date().toISOString()
    };
    setNotes([newNote, ...notes]);
    setContent('');
  };

  const handleDeleteNote = (id: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa ghi chú này? / Are you sure you want to delete this note?')) {
      setNotes(notes.filter(n => n.id !== id));
    }
  };

  const handleExportDocx = async () => {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');
    if (notes.length === 0) {
      toast.error('Không có ghi chú nào để xuất. / No notes to export.');
      return;
    }

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: `File Notes - Hồ sơ: ${caseId}`,
              heading: HeadingLevel.HEADING_1,
            }),
            ...notes.flatMap(note => {
              const parsedDate = new Date(note.date);
              const formattedDate = isNaN(parsedDate.getTime()) ? note.date : format(parsedDate, "dd/MM/yyyy HH:mm");
              return [
                new Paragraph({
                  children: [
                    new TextRun({ text: `Date: ${formattedDate}`, bold: true }),
                  ],
                  spacing: { before: 200, after: 100 }
                }),
                new Paragraph({
                  children: [
                    new TextRun(note.content),
                  ],
                })
              ];
            }),
          ],
        },
      ],
    });

    try {
      const blob = await Packer.toBlob(doc);
      saveAs(blob, `file_notes_${caseId}.docx`);
    } catch (e) {
      console.error(e);
      toast.error('Đã xảy ra lỗi khi tạo file. / Error generating file.');
    }
  };

  return (
    <div className="space-y-10">
      {/* Input Bento Box */}
      <div className="bg-white/90 backdrop-blur-2xl rounded-[2.5rem] border border-white p-8 md:p-10 shadow-[0_30px_60px_rgba(0,0,0,0.06)] relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-[80px] -mr-32 -mt-32 pointer-events-none group-hover:scale-110 transition-transform duration-1000" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-10 relative z-10">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-[1.5rem] bg-emerald-600 flex items-center justify-center text-white shadow-2xl shadow-emerald-100 shrink-0 rotate-3 group-hover:rotate-0 transition-transform">
              <FileText className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-[24px] md:text-[28px] font-black text-slate-900 tracking-tight leading-tight">Thêm File Note</h2>
              <p className="text-[15px] text-slate-500 font-medium tracking-tight mt-1">Ghi lại tóm tắt nội dung trao đổi, tư vấn khách hàng</p>
            </div>
          </div>
          <button 
            onClick={handleExportDocx} 
            className="group bg-gradient-to-r from-blue-500 to-pink-500 text-white px-6 py-4 rounded-[1.25rem] font-bold text-[14px] hover:opacity-90 transition-all shadow-xl shadow-pink-200/50 hover:-translate-y-1 active:scale-95 flex items-center gap-3"
          >
            <Download className="w-4 h-4 text-white group-hover:scale-110 transition-transform" />
            Xuất DOCX
          </button>
        </div>
        
        <div className="space-y-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1 space-y-3">
               <label className="text-[13px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-2 px-1">
                 <Calendar className="w-4 h-4" /> 
                 Thời gian
               </label>
               <input 
                 type="datetime-local" 
                 value={noteDate}
                 onChange={(e) => setNoteDate(e.target.value)}
                 className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl p-4 text-[14px] font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 focus:bg-white shadow-sm transition-all"
               />
            </div>
            
            <div className="lg:col-span-3 space-y-3">
               <label className="text-[13px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2 px-1">
                 <MessageSquare className="w-4 h-4" /> 
                 Nội dung trao đổi
               </label>
               <textarea 
                 value={content}
                 onChange={(e) => setContent(e.target.value)}
                 placeholder="Sau khi tư vấn kỹ với A&B, khách hàng đồng ý nộp hồ sơ diện 820/801..."
                 className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl p-5 text-[15px] font-medium leading-relaxed text-slate-800 min-h-[160px] focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 focus:bg-white shadow-sm transition-all resize-none"
               ></textarea>
            </div>
          </div>
          
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button 
              onClick={handleAddNote} 
              className="bg-emerald-600 text-white px-8 py-5 rounded-[1.5rem] font-black text-[15px] hover:bg-emerald-700 transition-all shadow-2xl shadow-emerald-200 hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-3 lg:w-[280px]"
            >
              <Plus className="w-5 h-5" />
              Lưu ghi chú 🐷✨
            </button>
          </div>
        </div>
      </div>

      {/* Notes Feed */}
      <div className="space-y-6">
        {notes.length === 0 ? (
          <div className="text-center py-20 bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-200 flex flex-col items-center gap-6">
            <div className="w-24 h-24 bg-white text-slate-300 rounded-[2rem] flex items-center justify-center shadow-xl">
              <FileIcon className="w-12 h-12" />
            </div>
            <div className="max-w-md">
              <p className="text-[20px] font-black text-slate-800 tracking-tight">Chưa có ghi chú nào</p>
              <p className="text-[15px] text-slate-500 mt-2 font-medium">Mọi nội dung tư vấn quan trọng nên được lưu lại để phục vụ việc soạn thảo hồ sơ sau này.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {notes.map((note) => (
              <div key={note.id} className="group/note bg-white rounded-[2rem] border border-slate-100 p-8 shadow-[0_15px_40_rgba(0,0,0,0.02)] hover:shadow-[0_25px_60px_rgba(0,0,0,0.06)] hover:border-emerald-100 transition-all duration-500 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500 opacity-0 group-hover/note:opacity-100 transition-opacity" />
                
                <div className="flex justify-between items-start mb-6">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <div className="flex items-center gap-2 text-indigo-500 font-black text-[12px] uppercase tracking-widest bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100">
                      <Calendar className="w-3.5 h-3.5" />
                      {(() => {
                        try {
                          return format(parseISO(note.date), 'dd/MM/yyyy HH:mm');
                        } catch {
                          return note.date;
                        }
                      })()}
                    </div>
                    <div className="text-slate-400 font-bold text-[11px] uppercase tracking-[0.2em] hidden sm:block">
                      Created: {format(new Date(note.timestamp), 'HH:mm')}
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteNote(note.id)}
                    className="w-10 h-10 rounded-xl bg-slate-50 text-slate-300 hover:bg-rose-50 hover:text-rose-500 flex items-center justify-center transition-all opacity-0 group-hover/note:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="prose prose-slate max-w-none">
                  <p className="text-[16px] text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">
                    {note.content}
                  </p>
                </div>
                
                <div className="mt-8 pt-6 border-t border-slate-50 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-black text-slate-400">PA</div>
                  <span className="text-[12px] text-slate-400 font-bold">Ghi nhận bởi Piggy Legal Assistant</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

type InAustraliaRecord = { arrivalDate: string; visaName: string; visaExpiryDate: string; conditionOrNotes: string; };
type AddressHistoryRecord = { address: string; dateFrom: string; dateTo: string; };
type FamilyMemberRecord = { relationship: string; fullName: string; dateOfBirth: string; countryOfBirth: string; maritalStatus: string; };
type PreviousRelationshipRecord = { fullName: string; dateOfBirth: string; startDate: string; endDate: string; howAndWhyEnded: string; numberOfChildren: string; wasSponsoredOrSponsoring: string; sponsorshipType: string; sponsorshipLodgedLocation: string; sponsorshipLodgedDate: string; visaGrantDate: string; };
type TravelRecord = { country: string; dateFrom: string; dateTo: string; reason: string; };
type VisaRefusalRecord = { country: string; visaType: string; date: string; reason: string; };
type WitnessRecord = { 
  fullName: string; dateOfBirth: string; relationship: string; occupation: string; yearsKnown: string; address: string; phone: string; email: string; 
  q_isCitizenOrPr?: string;
  q_howKnownApplicant?: string;
  q_howKnownSponsor?: string;
  q_frequencyContact?: string;
  q_jointActivities?: string;
  q_whyGenuine?: string;
  q_otherMatters?: string;
  aiDraftQ3?: string;
  aiDraftQ4?: string;
  aiDraftQ5?: string;
};

type PersonDetails = {
  familyName: string;
  givenNames: string;
  otherNames: string;
  sex: string;
  dateOfBirth: string;
  placeOfBirth: string;
  occupation: string;
  address: string;
  temporaryAddress: string;
  mobile: string;
  email: string;
  passportNumber: string;
  passportIssueDate: string;
  passportExpiryDate: string;
  passportIssuePlace: string;
  nationalId: string;
  nationalIdIssueDate: string;
  nationalIdIssuePlace: string;
  driverLicenseNumber?: string;
  driverLicenseState?: string;
  driverLicenseExpiry?: string;
  medicareNumber?: string;
  medicareReferenceNumber?: string;
  medicareExpiry?: string;
  inAustraliaDetails: InAustraliaRecord[];
  previousAddresses: AddressHistoryRecord[];
  fatherDetails: FamilyMemberRecord;
  motherDetails: FamilyMemberRecord;
  siblingsDetails: FamilyMemberRecord[];
  childrenDetails: FamilyMemberRecord[];
  previousRelationships: PreviousRelationshipRecord[];
  travelHistory: TravelRecord[];
  visaRefusals: VisaRefusalRecord[];
  criminalOffences: string;
  healthIssues: string;
  lodgementLocation?: string;
};

type RelationshipInfo = {
  firstMetDate: string;
  firstMetLocation: string;
  engagementDate: string;
  engagementLocation: string;
  marriageRegistrationDate: string;
  marriageRegistrationLocation: string;
  weddingCelebrationDate: string;
  weddingCelebrationLocation: string;
  witnesses: WitnessRecord[];
};

type ApplicationData = {
  applicant: PersonDetails;
  sponsor: PersonDetails;
  dependants: PersonDetails[];
  relationshipInfo: RelationshipInfo;
};

const defaultPerson: PersonDetails = {
  familyName: '', givenNames: '', otherNames: '', sex: '', dateOfBirth: '', placeOfBirth: '', occupation: '',
  address: '', temporaryAddress: '', mobile: '', email: '',
  passportNumber: '', passportIssueDate: '', passportExpiryDate: '', passportIssuePlace: '',
  nationalId: '', nationalIdIssueDate: '', nationalIdIssuePlace: '',
  driverLicenseNumber: '', driverLicenseState: '', driverLicenseExpiry: '',
  medicareNumber: '', medicareReferenceNumber: '', medicareExpiry: '',
  inAustraliaDetails: [], 
  previousAddresses: [], 
  fatherDetails: { relationship: 'Father', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: '' }, 
  motherDetails: { relationship: 'Mother', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: '' }, 
  siblingsDetails: [], 
  childrenDetails: [],
  previousRelationships: [], travelHistory: [], visaRefusals: [], 
  criminalOffences: '', healthIssues: ''
};

const defaultRelationship: RelationshipInfo = {
  firstMetDate: '', firstMetLocation: '', engagementDate: '', engagementLocation: '',
  marriageRegistrationDate: '', marriageRegistrationLocation: '',
  weddingCelebrationDate: '', weddingCelebrationLocation: '', witnesses: []
};

const Field = memo(({ label, value, onChange, hint }: { label: string, value: string, onChange: (v: string) => void, hint?: string }) => {
  return (
    <div className="space-y-1">
      <label className="text-[12px] font-semibold text-[#2F3640] block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#7F8C8D] mt-0.5">{hint}</span>}
      </label>
      <input type="text" value={value || ''} onChange={e => onChange(e.target.value)} className="w-full border border-[#DCDDE1] rounded-lg p-2 text-sm focus:outline-none focus:border-[#3498DB] bg-[#F9FAFB] transition-colors" />
    </div>
  )
});
Field.displayName = 'Field';

const TextAreaField = memo(({ label, value, onChange, placeholder, hint }: { label: string, value: string, onChange: (v: string) => void, placeholder?: string, hint?: string }) => {
  return (
    <div className="space-y-1 col-span-1 md:col-span-2">
      <label className="text-[12px] font-semibold text-[#2F3640] block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#7F8C8D] mt-0.5">{hint}</span>}
      </label>
      <textarea value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full border border-[#DCDDE1] rounded-lg p-2 text-sm focus:outline-none focus:border-[#3498DB] bg-[#F9FAFB] transition-colors min-h-[80px]" />
    </div>
  )
});
TextAreaField.displayName = 'TextAreaField';

const SelectField = memo(({ label, value, onChange, options, hint }: { label: string, value: string, onChange: (v: string) => void, options: {label: string, value: string}[], hint?: string }) => {
  return (
    <div className="space-y-1">
      <label className="text-[12px] font-semibold text-[#2F3640] block">
        {label}
        {hint && <span className="block text-[11px] font-normal text-[#7F8C8D] mt-0.5">{hint}</span>}
      </label>
      <select 
        value={value || ''} 
        onChange={e => onChange(e.target.value)} 
        className="w-full border border-[#DCDDE1] rounded-lg p-2 text-sm focus:outline-none focus:border-[#3498DB] bg-[#F9FAFB] transition-colors"
      >
        <option value="" disabled>-- Vui lòng chọn (Please select) --</option>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
});
SelectField.displayName = 'SelectField';

function DynamicList<T>({ 
  title, description, items, defaultItem, renderRow, onChange, addLabel 
}: { 
  title: string; description?: string; items: T[]; defaultItem: T; renderRow: (item: T, update: (newItem: T) => void) => React.ReactNode; onChange: (items: T[]) => void; addLabel?: string;
}) {
  const currentItems = useMemo(() => Array.isArray(items) ? items : [], [items]);
  
  return (
    <div className="space-y-3 p-4 border border-[#E2E8F0] bg-[#F8FAFC] rounded-lg col-span-1 md:col-span-2 shadow-sm">
       <div>
         <h5 className="font-semibold text-[13px] text-[#34495E] flex items-center gap-2">
           {title}
         </h5>
         {description && <p className="text-[11px] text-[#7F8C8D] mt-1">{description}</p>}
       </div>
       {currentItems.map((item, idx) => (
         <div key={idx} className="relative bg-white p-4 border border-[#DCDDE1] rounded-lg pr-12 animate-in fade-in slide-in-from-top-2">
            <button 
              onClick={() => onChange(currentItems.filter((_, i) => i !== idx))} 
              className="absolute top-3 right-3 text-[#E74C3C] p-1.5 hover:bg-red-50 rounded transition-colors"
              title="Xoá mục này / Delete item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {renderRow(item, (newItem) => { 
                const newArr = [...currentItems]; 
                newArr[idx] = newItem; 
                onChange(newArr); 
              })}
            </div>
         </div>
       ))}
       <button onClick={() => onChange([...currentItems, defaultItem])} className="text-[13px] font-bold text-[#3498DB] flex items-center gap-1.5 hover:text-[#2980B9] bg-white border border-[#DCDDE1] px-3 py-1.5 rounded shadow-sm w-fit transition-colors">
         <Plus className="w-4 h-4" /> {addLabel || 'Thêm mục mới (Add new item)'}
       </button>
    </div>
  );
}

const PersonForm = memo(({ data, onChange, title, type }: { data: PersonDetails, onChange: (d: PersonDetails) => void, title: string, type?: 'applicant' | 'sponsor' | 'dependant' }) => {
  const update = useCallback((key: keyof PersonDetails, val: any) => {
    onChange({ ...data, [key]: val });
  }, [data, onChange]);
  return (
    <div className="bg-[#FFFFFF] rounded-xl border border-[#DCDDE1] p-5 shadow-[0_2px_4px_rgba(0,0,0,0.02)] space-y-6">
      <div className="font-bold text-[14px] text-[#2C3E50] border-b border-[#DCDDE1] pb-2 uppercase tracking-wide">{title}</div>
      
      {/* 1. Basic Details */}
      <div className="space-y-3">
        <h4 className="text-[13px] font-bold text-[#E67E22]">1. Thông tin cá nhân (Personal Details)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Family Name (Họ)" value={data.familyName} onChange={v => update('familyName', v)} />
          <Field label="Given Names (Tên đệm & Tên)" value={data.givenNames} onChange={v => update('givenNames', v)} />
          <Field label="Other Names (Tên gọi khác)" value={data.otherNames} onChange={v => update('otherNames', v)} />
          <Field label="Sex (Giới tính)" value={data.sex} onChange={v => update('sex', v)} />
          <Field label="Date of Birth (Ngày sinh)" value={data.dateOfBirth} onChange={v => update('dateOfBirth', v)} />
          <Field label="Place of Birth (Nơi sinh: City, State, Country)" value={data.placeOfBirth} onChange={v => update('placeOfBirth', v)} />
          <Field label="Occupation (Nghề nghiệp)" value={data.occupation} onChange={v => update('occupation', v)} />
        </div>
      </div>

      {/* 2. Contact Details */}
      <div className="space-y-3 border-t border-[#F2F4F4] pt-4">
        <h4 className="text-[13px] font-bold text-[#3498DB]">2. Liên hệ (Contact Details)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Mobile (Điện thoại)" value={data.mobile} onChange={v => update('mobile', v)} />
          <Field label="Email" value={data.email} onChange={v => update('email', v)} />
          <Field label="Current Residential Address (Địa chỉ thường trú)" value={data.address} onChange={v => update('address', v)} />
          <Field label="Temporary Address (Địa chỉ tạm trú)" value={data.temporaryAddress} onChange={v => update('temporaryAddress', v)} />
        </div>
      </div>

      {/* 3. Identity Documents */}
      <div className="space-y-3 border-t border-[#F2F4F4] pt-4">
        <h4 className="text-[13px] font-bold text-[#9B59B6]">3. Giấy tờ tuỳ thân (Identity Documents)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {type !== 'sponsor' && (
            <>
              <Field label="National ID (Số CMND/CCCD)" value={data.nationalId} onChange={v => update('nationalId', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Field label="Issue Date (Ngày cấp)" value={data.nationalIdIssueDate} onChange={v => update('nationalIdIssueDate', v)} />
                <Field label="Place (Nơi cấp)" value={data.nationalIdIssuePlace} onChange={v => update('nationalIdIssuePlace', v)} />
              </div>
            </>
          )}
          {type === 'sponsor' && (
            <>
              <Field label="Driver License (Bằng lái xe)" hint="Số bằng lái" value={data.driverLicenseNumber || ''} onChange={v => update('driverLicenseNumber', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Field label="State (Bang cấp)" value={data.driverLicenseState || ''} onChange={v => update('driverLicenseState', v)} />
                <Field label="Expiry (Ngày hết hạn)" value={data.driverLicenseExpiry || ''} onChange={v => update('driverLicenseExpiry', v)} />
              </div>
              <Field label="Medicare Number (Số thẻ medicare)" value={data.medicareNumber || ''} onChange={v => update('medicareNumber', v)} />
              <div className="grid grid-cols-2 gap-2">
                <Field label="Ref Number (Số thứ tự trên thẻ)" value={data.medicareReferenceNumber || ''} onChange={v => update('medicareReferenceNumber', v)} />
                <Field label="Expiry Date (Ngày hết hạn)" value={data.medicareExpiry || ''} onChange={v => update('medicareExpiry', v)} />
              </div>
            </>
          )}
          <Field label="Passport Number (Số hộ chiếu)" value={data.passportNumber} onChange={v => update('passportNumber', v)} />
          <div className="grid grid-cols-3 gap-2">
            <Field label="Issue Date" value={data.passportIssueDate} onChange={v => update('passportIssueDate', v)} />
            <Field label="Expiry Date" value={data.passportExpiryDate} onChange={v => update('passportExpiryDate', v)} />
            <Field label="Issue Place" value={data.passportIssuePlace} onChange={v => update('passportIssuePlace', v)} />
          </div>
        </div>
      </div>

      {/* 4. History and Background */}
      <div className="space-y-4 border-t border-[#F2F4F4] pt-4">
        <h4 className="text-[13px] font-bold text-[#E74C3C]">4. Lịch sử & Khai báo (History & Declarations)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {type === 'sponsor' && (
            <SelectField 
              label="Nơi nộp hồ sơ (Lodgement Location)" 
              hint="Bạn nộp hồ sơ bảo lãnh ở đâu?"
              value={data.lodgementLocation || ''} 
              onChange={v => update('lodgementLocation', v)} 
              options={[{label: 'Việt Nam (Vietnam)', value: 'Vietnam'}, {label: 'Úc (Australia)', value: 'Australia'}, {label: 'Khác (Other)', value: 'Other'}]}
            />
          )}
          
          {type !== 'sponsor' && (
            <DynamicList 
              title="In Australia Details (Chi tiết nếu đang ở Úc)" 
              description="Khai báo thông tin các visa/lịch sử lưu trú nếu bạn đang ở Úc (điền từng dòng visa mà bạn đã trải qua)"
              addLabel="Thêm lịch sử/Visa ở Úc"
              items={data.inAustraliaDetails} 
              defaultItem={{arrivalDate: '', visaName: '', visaExpiryDate: '', conditionOrNotes: ''}} 
              onChange={v => update('inAustraliaDetails', v as any)} 
              renderRow={(item, act) => (
              <>
                <Field label="Arrival Date (Ngày đến Úc)" value={item.arrivalDate} onChange={v => act({...item, arrivalDate: v})} />
                <Field label="Visa Name (Tên visa)" value={item.visaName} onChange={v => act({...item, visaName: v})} />
                <Field label="Visa Expiry Date (Ngày hết hạn visa)" value={item.visaExpiryDate} onChange={v => act({...item, visaExpiryDate: v})} />
                <div className="col-span-1 lg:col-span-3">
                   <Field label="Conditions/Notes (Ghi chú ra vào/Điều kiện)" value={item.conditionOrNotes} onChange={v => act({...item, conditionOrNotes: v})} />
                </div>
              </>
            )} />
          )}
          
          <DynamicList 
            title="Previous Addresses (Lịch sử cư trú 10 năm qua)" 
            description="Kê khai toàn bộ địa chỉ bạn từng sống trong 10 năm gần nhất. Cứ mỗi địa chỉ lại bấm thêm mới."
            addLabel="Thêm địa chỉ từng sống"
            items={data.previousAddresses} 
            defaultItem={{address: '', dateFrom: '', dateTo: ''}} 
            onChange={v => update('previousAddresses', v as any)} 
            renderRow={(item, act) => (
            <>
              <div className="col-span-1 lg:col-span-3">
                 <Field label="Address (Địa chỉ)" value={item.address} onChange={v => act({...item, address: v})} />
              </div>
              <Field label="Date From (Từ ngày)" value={item.dateFrom} onChange={v => act({...item, dateFrom: v})} />
              <Field label="Date To (Đến ngày)" value={item.dateTo} onChange={v => act({...item, dateTo: v})} />
            </>
          )} />

          <div className="space-y-3 p-4 border border-[#E2E8F0] bg-[#F8FAFC] rounded-lg col-span-1 lg:col-span-2 shadow-sm">
             <div>
               <h5 className="font-semibold text-[13px] text-[#34495E] flex items-center gap-2">
                 Father & Mother Details (Thông tin Cha & Mẹ)
               </h5>
               <p className="text-[11px] text-[#7F8C8D] mt-1">Khai báo thông tin chi tiết về cha và mẹ của bạn.</p>
             </div>
             <div className="bg-white p-4 border border-[#DCDDE1] rounded-lg mb-4">
                <h6 className="font-bold text-[12px] text-[#2F3640] mb-3">Thông tin Cha (Father)</h6>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="col-span-1 lg:col-span-2">
                       <Field label="Full Name (Họ và Tên)" value={data.fatherDetails?.fullName ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), fullName: v, relationship: 'Father'} as any)} />
                    </div>
                    <Field label="Date of Birth (Ngày sinh)" value={data.fatherDetails?.dateOfBirth ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), dateOfBirth: v} as any)} />
                    <Field label="Country of Birth (Quốc gia sinh)" value={data.fatherDetails?.countryOfBirth ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), countryOfBirth: v} as any)} />
                    <Field label="Marital Status (Tình trạng hôn nhân)" hint="Married, Widowed, Divorced..." value={data.fatherDetails?.maritalStatus ?? ''} onChange={v => update('fatherDetails', {...(data.fatherDetails||{}), maritalStatus: v} as any)} />
                </div>
             </div>
             <div className="bg-white p-4 border border-[#DCDDE1] rounded-lg">
                <h6 className="font-bold text-[12px] text-[#2F3640] mb-3">Thông tin Mẹ (Mother)</h6>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="col-span-1 lg:col-span-2">
                       <Field label="Full Name (Họ và Tên)" value={data.motherDetails?.fullName ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), fullName: v, relationship: 'Mother'} as any)} />
                    </div>
                    <Field label="Date of Birth (Ngày sinh)" value={data.motherDetails?.dateOfBirth ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), dateOfBirth: v} as any)} />
                    <Field label="Country of Birth (Quốc gia sinh)" value={data.motherDetails?.countryOfBirth ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), countryOfBirth: v} as any)} />
                    <Field label="Marital Status (Tình trạng hôn nhân)" hint="Married, Widowed, Divorced..." value={data.motherDetails?.maritalStatus ?? ''} onChange={v => update('motherDetails', {...(data.motherDetails||{}), maritalStatus: v} as any)} />
                </div>
             </div>
          </div>

          <DynamicList 
            title="Siblings Details (Thông tin Anh Chị Em ruột)"
            description="Thêm thân nhân là anh/chị/em ruột thịt của bạn."
            addLabel="Thêm Anh/Chị/Em"
            items={data.siblingsDetails} 
            defaultItem={{relationship: '', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: ''}} 
            onChange={v => update('siblingsDetails', v as any)} 
            renderRow={(item, act) => (
            <>
              <Field label="Relationship (Anh/Chị/Em)" hint="Brother / Sister" value={item.relationship} onChange={v => act({...item, relationship: v})} />
              <div className="col-span-1 lg:col-span-2">
                 <Field label="Full Name (Họ và Tên)" value={item.fullName} onChange={v => act({...item, fullName: v})} />
              </div>
              <Field label="Date of Birth (Ngày sinh)" value={item.dateOfBirth} onChange={v => act({...item, dateOfBirth: v})} />
              <Field label="Country of Birth (Quốc gia sinh)" value={item.countryOfBirth} onChange={v => act({...item, countryOfBirth: v})} />
              <Field label="Marital Status (Tình trạng hôn nhân)" value={item.maritalStatus} onChange={v => act({...item, maritalStatus: v})} />
            </>
          )} />

          <DynamicList 
            title="Children's Details (Con riêng / Con chung / Con nuôi)"
            description="Thêm thông tin của các con (kể cả con riêng hoặc con nuôi của bạn)."
            addLabel="Thêm con (Add Child)"
            items={data.childrenDetails || []} 
            defaultItem={{relationship: 'Child', fullName: '', dateOfBirth: '', countryOfBirth: '', maritalStatus: ''}} 
            onChange={v => update('childrenDetails', v as any)} 
            renderRow={(item, act) => (
            <>
              <div className="col-span-1 lg:col-span-2">
                 <Field label="Full Name (Họ và Tên)" value={item.fullName} onChange={v => act({...item, fullName: v})} />
              </div>
              <Field label="Date of Birth (Ngày sinh)" value={item.dateOfBirth} onChange={v => act({...item, dateOfBirth: v})} />
              <Field label="Country of Birth (Quốc gia sinh)" value={item.countryOfBirth} onChange={v => act({...item, countryOfBirth: v})} />
              <Field label="Marital Status (Tình trạng hôn nhân)" value={item.maritalStatus} onChange={v => act({...item, maritalStatus: v})} />
            </>
          )} />

          <DynamicList 
            title="Previous Relationships (Mối quan hệ trước đây)" 
            description="Kê khai vợ/chồng cũ (nếu có - bao gồm cả bảo lãnh người khác hoặc được người khác bảo lãnh)."
            addLabel="Thêm người cũ"
            items={data.previousRelationships} 
            defaultItem={{fullName: '', dateOfBirth: '', startDate: '', endDate: '', howAndWhyEnded: '', numberOfChildren: '', wasSponsoredOrSponsoring: '', sponsorshipType: '', sponsorshipLodgedLocation: '', sponsorshipLodgedDate: '', visaGrantDate: ''}} 
            onChange={v => update('previousRelationships', v as any)} 
            renderRow={(item, act) => (
            <>
              <div className="col-span-1 lg:col-span-2">
                 <Field label="Full Name (Tên người cũ)" value={item.fullName} onChange={v => act({...item, fullName: v})} />
              </div>
              <Field label="Date of Birth (Ngày sinh)" value={item.dateOfBirth} onChange={v => act({...item, dateOfBirth: v})} />
              <Field label="Start Date (Ngày bắt đầu mối quan hệ)" hint="Ngày chính thức yêu nhau/sống chung" value={item.startDate} onChange={v => act({...item, startDate: v})} />
              <Field label="End Date (Ngày kết thúc/Ly hôn)" hint="Ngày chính thức chia tay" value={item.endDate} onChange={v => act({...item, endDate: v})} />
              <Field label="Number of Children (Số con chung)" hint="Ghi số lượng con chung trong mối quan hệ này" value={item.numberOfChildren} onChange={v => act({...item, numberOfChildren: v})} />
              <div className="col-span-1 lg:col-span-3">
                <Field label="How & Why Ended (Lý do kết thúc)" hint="Ví dụ: Ly hôn, Không chung sống..." value={item.howAndWhyEnded} onChange={v => act({...item, howAndWhyEnded: v})} />
              </div>
              {type === 'sponsor' && (
                <>
                  <div className="col-span-1 lg:col-span-3">
                    <SelectField 
                      label="Từng có bảo lãnh visa vợ/chồng trong mqh này không?" 
                      hint="Did you sponsor them or were you sponsored by them?"
                      value={item.wasSponsoredOrSponsoring} 
                      onChange={v => act({...item, wasSponsoredOrSponsoring: v})}
                      options={[{label: 'Không (No)', value: 'No'}, {label: 'Có (Yes)', value: 'Yes'}]}
                    />
                  </div>
                  {item.wasSponsoredOrSponsoring === 'Yes' && (
                    <>
                      <SelectField 
                        label="Loại bảo lãnh (Sponsorship Type)" 
                        value={item.sponsorshipType} 
                        onChange={v => act({...item, sponsorshipType: v})}
                        options={[{label: 'Tôi bảo lãnh người đó (I sponsored them)', value: 'I sponsored them'}, {label: 'Người đó bảo lãnh tôi (They sponsored me)', value: 'They sponsored me'}]}
                      />
                      <SelectField 
                        label="Nơi nộp hồ sơ (Lodgement Location)" 
                        value={item.sponsorshipLodgedLocation} 
                        onChange={v => act({...item, sponsorshipLodgedLocation: v})}
                        options={[{label: 'Việt Nam (Vietnam)', value: 'Vietnam'}, {label: 'Úc (Australia)', value: 'Australia'}, {label: 'Khác (Other)', value: 'Other'}]}
                      />
                      <Field label="Sponsorship Lodged (Ngày nộp HS)" hint="Tháng/Năm" value={item.sponsorshipLodgedDate} onChange={v => act({...item, sponsorshipLodgedDate: v})} />
                      <Field label="Visa Grant Date (Ngày cấp visa)" hint="Tháng/Năm" value={item.visaGrantDate} onChange={v => act({...item, visaGrantDate: v})} />
                    </>
                  )}
                </>
              )}
            </>
          )} />
          
          <DynamicList 
            title="Travel History (Lịch sử các nước từng đi 10 năm qua)"
            description="Liệt kê mỗi quốc gia bạn từng đi đến (trừ quê hương) trong 10 năm qua."
            addLabel="Thêm chuyến đi nước ngoài"
            items={data.travelHistory} 
            defaultItem={{country: '', dateFrom: '', dateTo: '', reason: ''}} 
            onChange={v => update('travelHistory', v as any)} 
            renderRow={(item, act) => (
            <>
              <Field label="Country (Quốc gia)" value={item.country} onChange={v => act({...item, country: v})} />
              <Field label="Date From (Ngày đi)" value={item.dateFrom} onChange={v => act({...item, dateFrom: v})} />
              <Field label="Date To (Ngày về)" value={item.dateTo} onChange={v => act({...item, dateTo: v})} />
              <div className="col-span-1 lg:col-span-3">
                 <Field label="Reason (Lý do đến)" value={item.reason} onChange={v => act({...item, reason: v})} />
              </div>
            </>
          )} />
          
          <TextAreaField label="Criminal Offences (Khai báo tiền án, tiền sự, cảnh cáo...)" hint="Giải thích chi tiết nếu bạn từng dính líu pháp luật ở bất kì quốc gia nào." value={data.criminalOffences} onChange={v => update('criminalOffences', v)} />
          {type !== 'sponsor' && (
            <TextAreaField label="Health Issues (Các vấn đề sức khỏe tốn kém chi phí nếu có)" hint="Ví dụ: Bệnh truyền nhiễm, cần cấy ghép nội tạng..." value={data.healthIssues} onChange={v => update('healthIssues', v)} />
          )}
        </div>
      </div>
    </div>
  )
});
PersonForm.displayName = 'PersonForm';

const RelationshipForm = memo(({ data, onChange }: { data: RelationshipInfo, onChange: (d: RelationshipInfo) => void }) => {
  const update = useCallback((key: keyof RelationshipInfo, val: any) => {
    onChange({ ...data, [key]: val });
  }, [data, onChange]);
  return (
    <div className="bg-[#FFFFFF] rounded-xl border border-[#DCDDE1] p-5 shadow-[0_2px_4px_rgba(0,0,0,0.02)] space-y-4">
      <div className="font-bold text-[14px] text-[#2C3E50] border-b border-[#DCDDE1] pb-2 mb-2 uppercase tracking-wide">Relationship Details (Thông tin Mối Quan Hệ)</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="First Met Date (Ngày lần đầu gặp nhau)" value={data.firstMetDate} onChange={v => update('firstMetDate', v)} />
        <Field label="First Met Location (Địa điểm lần đầu gặp)" value={data.firstMetLocation} onChange={v => update('firstMetLocation', v)} />
        <Field label="Engagement Date (Ngày đính hôn / Đám hỏi)" value={data.engagementDate} onChange={v => update('engagementDate', v)} />
        <Field label="Engagement Location (Nơi đính hôn)" value={data.engagementLocation} onChange={v => update('engagementLocation', v)} />
        <Field label="Marriage Registration Date (Ngày ký giấy kết hôn)" value={data.marriageRegistrationDate} onChange={v => update('marriageRegistrationDate', v)} />
        <Field label="Marriage Registration Location (Nơi ký giấy kết hôn)" value={data.marriageRegistrationLocation} onChange={v => update('marriageRegistrationLocation', v)} />
        <Field label="Wedding Celebration Date (Ngày tổ chức tiệc cưới)" value={data.weddingCelebrationDate} onChange={v => update('weddingCelebrationDate', v)} />
        <Field label="Wedding Location (Nơi tổ chức tiệc cưới)" value={data.weddingCelebrationLocation} onChange={v => update('weddingCelebrationLocation', v)} />
      </div>
    </div>
  );
});
RelationshipForm.displayName = 'RelationshipForm';

// REMOVE FORM888MANAGER - logic moved to Form888ManagerTab
function ApplicationTab({ caseId, workspaceVisaType = 'partner' }: { caseId: string, workspaceVisaType?: 'partner' | 'student' | 'visitor' }) {
  const { t } = useLanguage();
  const [appData, setAppData] = usePersistedState<ApplicationData>(`case_${caseId}_appdata`, {
    applicant: { ...defaultPerson },
    sponsor: { ...defaultPerson },
    dependants: [],
    relationshipInfo: { ...defaultRelationship }
  });
  const [activePersonTab, setActivePersonTab] = useState<'applicant'|'sponsor'|'dependants'|'relationship'>('applicant');
  const [isProcessing, setIsProcessing] = useState(false);
  const [shareLinkModal, setShareLinkModal] = useState(false);
  const [formPassword, setFormPassword] = useState('');
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleManualSave = () => {
    setShowSavedFeedback(true);
    setTimeout(() => setShowSavedFeedback(false), 3000);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });
      
      const aiApiKey = localStorage.getItem('gemini_api_key') || process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';
      if (!aiApiKey) {
          throw new Error('API Key không tồn tại. Vui lòng thiết lập API key trong Settings.');
      }
      const ai = new GoogleGenAI({ apiKey: aiApiKey });

      const prompt = `Bạn là trợ lý pháp lý di trú úc chuyên nghiệp. Khách hàng đã điền tờ khai thông tin cá nhân.
Hãy đọc file/ảnh đính kèm và trích xuất tất cả thông tin thành cấu trúc JSON nghiêm ngặt để điền tự động vào hệ thống.
Rất quan trọng: Không được để sót thông tin! 

LƯU Ý ĐẶC BIỆT: Đối với các mục khai lịch sử (như quá trình cư trú, cha mẹ, anh chị em, lịch sử đi lại, từ chối visa...), BẮT BUỘC phải tách và trả về dưới dạng MẢNG CÁC OBJECT (Array of objects). Nếu không có thông tin, trả về mảng rỗng [].

Chỉ trả về JSON hợp lệ, không có markdown formatting (backticks). Cấu trúc:
{
  "applicant": {
    "familyName": "", "givenNames": "", "otherNames": "", "sex": "", "dateOfBirth": "", "placeOfBirth": "", "occupation": "",
    "address": "", "temporaryAddress": "", "mobile": "", "email": "",
    "passportNumber": "", "passportIssueDate": "", "passportExpiryDate": "", "passportIssuePlace": "",
    "nationalId": "", "nationalIdIssueDate": "", "nationalIdIssuePlace": "",
    "driverLicenseNumber": "", "driverLicenseState": "", "driverLicenseExpiry": "",
    "medicareNumber": "", "medicareReferenceNumber": "", "medicareExpiry": "",
    "inAustraliaDetails": [ { "arrivalDate": "", "visaName": "", "visaExpiryDate": "", "conditionOrNotes": "" } ],
    "previousAddresses": [ { "address": "", "dateFrom": "", "dateTo": "" } ],
    "fatherDetails": { "relationship": "Father", "fullName": "", "dateOfBirth": "", "countryOfBirth": "", "maritalStatus": "" },
    "motherDetails": { "relationship": "Mother", "fullName": "", "dateOfBirth": "", "countryOfBirth": "", "maritalStatus": "" },
    "siblingsDetails": [ { "relationship": "Brother/Sister", "fullName": "", "dateOfBirth": "", "countryOfBirth": "", "maritalStatus": "" } ],
    "childrenDetails": [ { "relationship": "Child", "fullName": "", "dateOfBirth": "", "countryOfBirth": "", "maritalStatus": "" } ],
    "previousRelationships": [ { "fullName": "", "dateOfBirth": "", "startDate": "", "endDate": "", "howAndWhyEnded": "", "numberOfChildren": "", "wasSponsoredOrSponsoring": "", "sponsorshipType": "", "sponsorshipLodgedLocation": "", "sponsorshipLodgedDate": "", "visaGrantDate": "" } ],
    "travelHistory": [ { "country": "", "dateFrom": "", "dateTo": "", "reason": "" } ],
    "visaRefusals": [ { "country": "", "visaType": "", "date": "", "reason": "" } ],
    "criminalOffences": "", "healthIssues": ""
  },
  "sponsor": { /* Tương tự applicant chứa các fields như trên */ },
  "dependants": [ /* Danh sách nếu có, cấu trúc tương tự applicant */ ],
  "relationshipInfo": {
    "firstMetDate": "", "firstMetLocation": "", "engagementDate": "", "engagementLocation": "",
    "marriageRegistrationDate": "", "marriageRegistrationLocation": "", "weddingCelebrationDate": "", "weddingCelebrationLocation": "", 
    "witnesses": [ { "fullName": "", "dateOfBirth": "", "relationship": "", "occupation": "", "yearsKnown": "", "address": "", "phone": "", "email": "" } ]
  }
}
Cố gắng tách riêng họ và tên một cách chính xác. Định dạng ngày tháng 'DD MMM YYYY'.`;
    
      const base64Parts = base64.split(',');
      if (base64Parts.length < 2) throw new Error("Invalid file content");
      
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: [
          prompt,
          {
            inlineData: {
              data: base64Parts[1],
              mimeType: file.type
            }
          }
        ]
      });

      const text = response.text || '';
      const cleanJson = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsedData = JSON.parse(cleanJson);
      
      setAppData(prev => ({
        applicant: { ...prev.applicant, ...(parsedData.applicant || {}) },
        sponsor: { ...prev.sponsor, ...(parsedData.sponsor || {}) },
        dependants: parsedData.dependants || prev.dependants,
        relationshipInfo: { ...prev.relationshipInfo, ...(parsedData.relationshipInfo || {}) }
      }));
      toast.success('Đã trích xuất thông tin thành công! / Data extracted successfully!');
      
      if(e.target) e.target.value = '';

    } catch (err: any) {
      console.error(err);
      toast.error('Lỗi xử lý file (Check API Key hoặc định dạng file): ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportDocx = async () => {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } = await import('docx');
    const formatArr = (arr: any[], mapper: (item: any) => string) => {
      if (!arr || arr.length === 0) return 'None / N/A';
      return arr.map(mapper).join(' | ');
    }

    const createPersonTable = (title: string, p: PersonDetails) => {
      const rows = [
        ['Family Name', p.familyName], ['Given Names', p.givenNames], ['Other Names', p.otherNames],
        ['Sex', p.sex], ['Date of Birth', p.dateOfBirth], ['Place of Birth', p.placeOfBirth], ['Occupation', p.occupation],
        ['Passport No', p.passportNumber], ['PP Issue Date', p.passportIssueDate], ['PP Expiry', p.passportExpiryDate], ['PP Place', p.passportIssuePlace],
        ['National ID', p.nationalId], ['ID Issue Date', p.nationalIdIssueDate], ['ID Place', p.nationalIdIssuePlace],
        ['Driver License', `${p.driverLicenseNumber} (${p.driverLicenseState} - Expires: ${p.driverLicenseExpiry})`],
        ['Medicare', `${p.medicareNumber} (Ref: ${p.medicareReferenceNumber} - Expires: ${p.medicareExpiry})`],
        ['Mobile', p.mobile], ['Email', p.email], ['Address', p.address], ['Temporary Address', p.temporaryAddress],
        ['In Australia Details', formatArr(p.inAustraliaDetails, a => `${a.visaName} (Arrived: ${a.arrivalDate}, Expires: ${a.visaExpiryDate}) - Notes: ${a.conditionOrNotes}`)], 
        ['Previous Addresses', formatArr(p.previousAddresses, a => `${a.address} (${a.dateFrom} - ${a.dateTo})`)],
        ['Father', `${p.fatherDetails?.fullName} (DOB: ${p.fatherDetails?.dateOfBirth}, ${p.fatherDetails?.countryOfBirth}, ${p.fatherDetails?.maritalStatus})`], 
        ['Mother', `${p.motherDetails?.fullName} (DOB: ${p.motherDetails?.dateOfBirth}, ${p.motherDetails?.countryOfBirth}, ${p.motherDetails?.maritalStatus})`], 
        ['Siblings', formatArr(p.siblingsDetails, a => `${a.relationship}: ${a.fullName} (DOB: ${a.dateOfBirth}, ${a.countryOfBirth}, ${a.maritalStatus})`)], 
        ['Children', formatArr(p.childrenDetails, a => `${a.fullName} (DOB: ${a.dateOfBirth}, ${a.countryOfBirth}, ${a.maritalStatus})`)], 
        ['Previous Relationships', formatArr(p.previousRelationships, a => `${a.fullName} (${a.startDate} to ${a.endDate} | Ended: ${a.howAndWhyEnded} | Children: ${a.numberOfChildren} | Sponsored/Sponsoring: ${a.wasSponsoredOrSponsoring} - ${a.sponsorshipType} - ${a.sponsorshipLodgedLocation} | Lodge: ${a.sponsorshipLodgedDate} | Grant: ${a.visaGrantDate})`)],
        ['Travel History', formatArr(p.travelHistory, a => `${a.country} (${a.dateFrom} - ${a.dateTo}) - ${a.reason}`)], 
        ['Visa Refusals', formatArr(p.visaRefusals, a => `${a.country} (${a.visaType}) on ${a.date}: ${a.reason}`)], 
        ['Health Issues', p.healthIssues], ['Criminal Offences', p.criminalOffences]
      ];
      
      return [
        new Paragraph({ text: title, heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 100 } }),
        ...rows.map(([label, val]) => 
          new Paragraph({ children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun({ text: val || ' ' })] })
        )
      ];
    };

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({ text: "Immigration Application Form Data", heading: HeadingLevel.HEADING_1, spacing: { after: 200 } }),
          ...createPersonTable("1. Primary Applicant (Người được bảo lãnh)", appData.applicant),
          ...createPersonTable("2. Sponsor (Người bảo lãnh)", appData.sponsor),
          ...(appData.dependants && appData.dependants.length > 0 
            ? appData.dependants.flatMap((d, i) => createPersonTable(`3.${i+1} Dependant`, d))
            : []),
          new Paragraph({ text: "4. Relationship Details", heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 100 } }),
          ...[
            ['First Met', `${appData.relationshipInfo?.firstMetDate} at ${appData.relationshipInfo?.firstMetLocation}`],
            ['Engagement', `${appData.relationshipInfo?.engagementDate} at ${appData.relationshipInfo?.engagementLocation}`],
            ['Marriage', `${appData.relationshipInfo?.marriageRegistrationDate} at ${appData.relationshipInfo?.marriageRegistrationLocation}`],
            ['Wedding Celebration', `${appData.relationshipInfo?.weddingCelebrationDate} at ${appData.relationshipInfo?.weddingCelebrationLocation}`],
            ['Witnesses', formatArr(appData.relationshipInfo?.witnesses, w => `${w.fullName} (${w.relationship}, ${w.occupation}) - DOB: ${w.dateOfBirth}, Ph: ${w.phone}, Email: ${w.email}, Addr: ${w.address}, Known: ${w.yearsKnown}`)]
          ].map(([label, val]) => new Paragraph({ children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun({ text: val || ' ' })] }))
        ]
      }]
    });

    try {
      const blob = await Packer.toBlob(doc);
      saveAs(blob, `application_form_${caseId}.docx`);
    } catch(e) {
      console.error(e);
      toast.error('Error creating DOCX');
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (parsed.applicant || parsed.sponsor) {
          setAppData(parsed);
          toast.success('Đã nạp thành công dữ liệu từ Khách hàng!');
        } else {
          toast.error('File JSON không hợp lệ / Invalid JSON file.');
        }
      } catch (err) {
        toast.error('Lỗi định dạng file JSON / JSON parsing error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSyncFromServer = async () => {
    try {
      setIsProcessing(true);
      const res = await fetch(`/api/forms/${caseId}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data && (json.data.applicant || json.data.sponsor)) {
          setAppData(json.data);
          toast.success("✅ Đã đồng bộ dữ liệu trực tiếp từ hệ thống Máy chủ!");
        } else {
          toast.info("Chưa có bản khai online nào từ khách hàng được ghi nhận trên máy chủ.");
        }
      } else {
        toast.info("Chưa có data từ Máy chủ / Khách chưa ấn Submit Online.");
      }
    } catch (e) {
      toast.error('Lỗi kết nối Máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateShareLink = () => {
    if(!formPassword) { toast.error('Vui lòng nhập mật khẩu / Please enter a password'); return; }
    try {
      const token = btoa(encodeURIComponent(formPassword));
      const link = `${window.location.origin}/form/${caseId}?token=${token}`;
      navigator.clipboard.writeText(link);
      toast.success(`Đã copy link! Mật khẩu: ${formPassword}`);
      setShareLinkModal(false);
    } catch (e) {
      toast.error('Lỗi mã hoá mật khẩu. Vui lòng thử mật khẩu khác không có dấu.');
    }
  };

  return (
    <div className="space-y-6 relative">
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/60 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none group-hover:scale-125 transition-transform duration-700" />
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 relative z-10">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 flex items-center justify-center text-indigo-600 shadow-sm border border-white">
                <FileText className="w-5 h-5" />
             </div>
             <div>
                <span className="text-[16px] md:text-[18px] font-bold uppercase tracking-tight text-slate-800 font-heading block">Tờ Khai Thông Tin (Application Form)</span>
                <span className="text-[12px] text-slate-500 font-medium">Dễ dàng sao chép để điền ImmiAccount hoặc Trích xuất bằng AI.</span>
             </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <input type="file" className="hidden" ref={fileInputRef} accept=".pdf,.doc,.docx,image/*" onChange={handleFileUpload} />
            <input type="file" className="hidden" id="import-json" accept=".json" onChange={handleImportJson} />
            
            <button onClick={handleUploadClick} disabled={isProcessing} className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-[13px] font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-sm focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50 hover:-translate-y-0.5">
              {isProcessing ? <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              {isProcessing ? 'Đang trích xuất AI...' : 'Tải Form Khách (AI)'}
            </button>
            <button onClick={() => document.getElementById('import-json')?.click()} className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 text-white text-[13px] font-bold rounded-xl hover:bg-amber-600 transition-all shadow-sm hover:-translate-y-0.5">
              <UploadCloud className="w-4 h-4" />
              Nạp File Offline
            </button>
            <button onClick={handleSyncFromServer} disabled={isProcessing} className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 text-white text-[13px] font-bold rounded-xl hover:bg-blue-600 transition-all shadow-sm focus:ring-2 focus:ring-blue-400/20 disabled:opacity-50 hover:-translate-y-0.5">
              <CloudDownload className="w-4 h-4" />
              {isProcessing ? 'Đang kéo...' : 'Đồng Bộ Server'}
            </button>
            <button onClick={() => setShareLinkModal(true)} className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-[13px] font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-sm focus:ring-2 focus:ring-indigo-500/20 hover:-translate-y-0.5">
              <Plus className="w-4 h-4" />
              Tạo Link Online
            </button>
            <button onClick={handleExportDocx} className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-[13px] font-bold rounded-xl hover:bg-slate-800 transition-all shadow-sm focus:ring-2 focus:ring-slate-900/20 hover:-translate-y-0.5">
              <Download className="w-4 h-4" />
              Xuất DOCX
            </button>
          </div>
        </div>

        {shareLinkModal && (
          <div className="absolute top-20 right-6 bg-white border border-slate-200 shadow-xl rounded-2xl p-5 z-20 w-80 animate-in fade-in slide-in-from-top-4">
            <h3 className="font-bold text-[14px] text-slate-800 mb-2">Tạo Link Gửi Khách Hàng</h3>
            <p className="text-[12px] text-slate-500 mb-4 leading-relaxed">Tạo đường dẫn bảo mật cho khách tự điền form mà không cần tải App. Sau khi khách ấn &quot;Tải File Offline (.json)&quot;, vui lòng thu lại file đó và dùng nút <b>Nạp File Offline</b> để nạp vào đây.</p>
            <input type="text" value={formPassword} onChange={e=>setFormPassword(e.target.value)} placeholder="Nhập mật mã tuỳ chọn cho khách..." className="w-full border border-slate-200 rounded-xl p-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 mb-4 transition-all" />
            <div className="flex gap-2">
              <button onClick={generateShareLink} className="flex-1 bg-indigo-600 text-white py-2 text-[13px] font-bold rounded-xl hover:bg-indigo-700 transition-colors">Tạo & Copy</button>
              <button onClick={() => setShareLinkModal(false)} className="flex-1 bg-slate-50 text-slate-700 py-2 text-[13px] font-bold rounded-xl hover:bg-slate-100 transition-colors border border-slate-200">Huỷ</button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap border-b border-slate-200 mb-6 gap-2 relative z-10 overflow-x-auto pb-1 hide-scrollbar">
          <button 
            className={cn("px-4 py-2.5 text-[13px] font-bold transition-all rounded-lg", activePersonTab==='applicant' ? "bg-indigo-50 text-indigo-600 border border-indigo-100" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50")}
            onClick={() => setActivePersonTab('applicant')}
          >
            Người được bảo lãnh (Applicant)
          </button>
          <button 
            className={cn("px-4 py-2.5 text-[13px] font-bold transition-all rounded-lg", activePersonTab==='sponsor' ? "bg-indigo-50 text-indigo-600 border border-indigo-100" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50")}
            onClick={() => setActivePersonTab('sponsor')}
          >
            Người bảo lãnh (Sponsor)
          </button>
          <button 
            className={cn("px-4 py-2.5 text-[13px] font-bold transition-all rounded-lg", activePersonTab==='dependants' ? "bg-indigo-50 text-indigo-600 border border-indigo-100" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50")}
            onClick={() => setActivePersonTab('dependants')}
          >
            Người phụ thuộc (Dependants)
          </button>
          <button 
            className={cn("px-4 py-2.5 text-[13px] font-bold transition-all rounded-lg", activePersonTab==='relationship' ? "bg-indigo-50 text-indigo-600 border border-indigo-100" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50")}
            onClick={() => setActivePersonTab('relationship')}
          >
            Quan hệ (Relationship)
          </button>
        </div>

        {activePersonTab === 'applicant' && <PersonForm type="applicant" title="Applicant Profile" data={appData.applicant} onChange={d => setAppData({...appData, applicant: d})} />}
        {activePersonTab === 'sponsor' && <PersonForm type="sponsor" title="Sponsor Profile" data={appData.sponsor} onChange={d => setAppData({...appData, sponsor: d})} />}
        {activePersonTab === 'relationship' && <RelationshipForm data={appData.relationshipInfo || defaultRelationship} onChange={d => setAppData({...appData, relationshipInfo: d})} />}
        {activePersonTab === 'dependants' && (
          <div className="space-y-4">
            {appData.dependants.map((dep, index) => (
              <div key={index} className="relative">
                <button 
                  onClick={() => setAppData({...appData, dependants: appData.dependants.filter((_, i) => i !== index)})}
                  className="absolute top-2 right-2 text-[#E74C3C] bg-red-50 p-1.5 rounded hover:bg-red-100 transition-colors z-10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <PersonForm type="dependant" title={`Dependant ${index + 1}`} data={dep} onChange={d => {
                  const newDeps = [...appData.dependants];
                  newDeps[index] = d;
                  setAppData({...appData, dependants: newDeps});
                }} />
              </div>
            ))}
            <button 
              onClick={() => setAppData({...appData, dependants: [...appData.dependants, {...defaultPerson}]})}
              className="w-full border-2 border-dashed border-[#DCDDE1] rounded-xl p-4 text-[#7F8C8D] font-bold text-[13px] hover:bg-[#F9FAFB] hover:border-[#3498DB] transition-all flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Thêm người phụ thuộc (Add Dependant)
            </button>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-2 text-[12px] text-slate-500 font-medium">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_0_4px_rgba(16,185,129,0.1)]"></div>
            <span>Hệ thống đang bảo vệ tự động (Auto-saving enabled)</span>
          </div>
          <button 
            onClick={handleManualSave}
            className={cn(
              "flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-[14px] transition-all shadow-sm focus:ring-2 focus:ring-offset-2",
              showSavedFeedback ? "bg-emerald-500 text-white focus:ring-emerald-500/50" : "bg-slate-900 text-white hover:bg-slate-800 focus:ring-slate-900/50 hover:shadow-md hover:-translate-y-0.5"
            )}
          >
            {showSavedFeedback ? (
              <>
                <CheckSquare className="w-5 h-5" />
                Đã lưu an toàn!
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Lưu vào hệ thống
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
