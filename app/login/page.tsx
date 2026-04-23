'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PigAgentLogo } from '@/components/PigAgentLogo';
import { PiggyBank, Lock, User, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const [visaType, setVisaType] = useState('partner');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      if (res.ok) {
        // Save the selected visa workspace to localStorage so the app knows which mode to run in
        if (typeof window !== 'undefined') {
          localStorage.setItem('workspace_visa_type', visaType);
        }
        
        toast.success(`Đăng nhập hệ thống: ${visaType === 'partner' ? 'Visa Vợ Chồng' : visaType === 'student' ? 'Visa Du Học (500)' : 'Visa Du Lịch (600)'}`);
        router.push('/');
        router.refresh();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Đăng nhập thất bại');
      }
    } catch (error) {
      toast.error('Có lỗi xảy ra khi kết nối');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center flex-col items-center">
          <PigAgentLogo className="w-20 h-20 transition-transform duration-300 hover:scale-110 drop-shadow-[0_0_20px_rgba(59,130,246,0.3)]" />
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-slate-900 drop-shadow-sm font-heading">
            Piggy Legal IMMI
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            Hệ thống quản lý nội bộ dành cho Luật sư
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white/60 backdrop-blur-xl py-8 px-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:rounded-[2.5rem] sm:px-10 border border-white">
          <form className="space-y-6" onSubmit={handleLogin}>
            
            {/* Vùng chọn Không Gian Trực Thuộc (Visa Type) */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-3 text-center uppercase tracking-wider font-heading">
                Chọn không gian làm việc
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setVisaType('partner')}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all duration-200 ${
                    visaType === 'partner' 
                      ? 'border-pink-300 bg-gradient-to-b from-pink-50 to-white shadow-md shadow-pink-100/50 text-pink-700' 
                      : 'border-slate-100 bg-white/50 hover:border-pink-200 hover:bg-pink-50/30'
                  }`}
                >
                  <span className={`text-[11px] font-bold uppercase tracking-wider mt-1 ${visaType === 'partner' ? 'text-pink-600' : 'text-slate-500'}`}>Partners</span>
                  <span className={`text-sm font-bold ${visaType === 'partner' ? 'text-pink-700' : 'text-slate-700'}`}>820/309</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisaType('student')}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all duration-200 ${
                    visaType === 'student' 
                      ? 'border-blue-300 bg-gradient-to-b from-blue-50 to-white shadow-md shadow-blue-100/50 text-blue-700' 
                      : 'border-slate-100 bg-white/50 hover:border-blue-200 hover:bg-blue-50/30'
                  }`}
                >
                  <span className={`text-[11px] font-bold uppercase tracking-wider mt-1 ${visaType === 'student' ? 'text-blue-600' : 'text-slate-500'}`}>Students</span>
                  <span className={`text-sm font-bold ${visaType === 'student' ? 'text-blue-700' : 'text-slate-700'}`}>500</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisaType('visitor')}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all duration-200 ${
                    visaType === 'visitor' 
                      ? 'border-slate-300 bg-gradient-to-b from-slate-100 to-white shadow-md shadow-slate-200/50 text-slate-800' 
                      : 'border-slate-100 bg-white/50 hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-[11px] font-bold uppercase tracking-wider mt-1 ${visaType === 'visitor' ? 'text-slate-600' : 'text-slate-500'}`}>Visitors</span>
                  <span className={`text-sm font-bold ${visaType === 'visitor' ? 'text-slate-800' : 'text-slate-700'}`}>600</span>
                </button>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200/60"></div>
              </div>
              <div className="relative flex justify-center text-sm font-medium">
                <span className="px-3 py-1 bg-white border border-slate-100 rounded-full text-slate-500 shadow-sm font-semibold tracking-tight">Đăng nhập hệ thống</span>
              </div>
            </div>

            <div>
              <label htmlFor="username" className="block text-[13px] font-bold text-slate-700 mb-1.5 ml-1">
                Tài khoản (Username)
              </label>
              <div className="relative rounded-2xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-blue-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-10 px-4 py-3.5 bg-white border-slate-200 border text-slate-900 rounded-2xl focus:ring-blue-400 focus:border-blue-400 sm:text-sm transition-all focus:shadow-md focus:shadow-blue-100/50 outline-none"
                  placeholder="Nhập tên đăng nhập"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-[13px] font-bold text-slate-700 mb-1.5 ml-1">
                Mật khẩu (Password)
              </label>
              <div className="relative rounded-2xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-pink-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 px-4 py-3.5 bg-white border-slate-200 border text-slate-900 rounded-2xl focus:ring-pink-400 focus:border-pink-400 sm:text-sm transition-all focus:shadow-md focus:shadow-pink-100/50 outline-none"
                  placeholder="Nhập mật khẩu"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-4 px-4 border border-transparent rounded-2xl shadow-lg shadow-blue-200/50 text-[15px] font-bold text-white bg-gradient-to-r from-blue-500 to-pink-500 hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400 disabled:opacity-70 disabled:cursor-not-allowed transition-all active:scale-[0.98] group font-heading tracking-tight"
              >
                {isLoading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Đang đăng nhập...
                  </span>
                ) : (
                  <span className="flex items-center">
                    Đăng nhập hệ thống
                    <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
                  </span>
                )}
              </button>
            </div>
            
            <div className="mt-4 text-center">
              <p className="text-[12px] text-slate-500 font-medium">
                Tài khoản được cấp quyền nội bộ. Không hỗ trợ đăng ký từ bên ngoài.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
