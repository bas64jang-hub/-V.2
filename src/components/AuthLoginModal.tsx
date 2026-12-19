import React, { useState, useEffect } from 'react';
import { useTransformers } from '../context/TransformerContext';
import {
  X,
  Lock,
  UserCheck,
  ShieldCheck,
  Key,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';

interface AuthLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRole?: 'admin' | 'superadmin';
  onSuccess?: () => void;
}

export const AuthLoginModal: React.FC<AuthLoginModalProps> = ({
  isOpen,
  onClose,
  initialRole = 'admin',
  onSuccess,
}) => {
  const { login, loginWithGoogle, switchRole, setActiveTab, showToast } = useTransformers();

  const [selectedRole, setSelectedRole] = useState<'admin' | 'superadmin'>(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setSelectedRole(initialRole);
    setUsername('');
    setPassword('');
    setShowPassword(false);
  }, [initialRole, isOpen]);

  if (!isOpen) return null;

  const handleSelectRole = (role: 'admin' | 'superadmin') => {
    setSelectedRole(role);
    setUsername('');
    setPassword('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = login(username, password);
      if (res.success) {
        showToast(
          `เข้าสู่ระบบในฐานะ${selectedRole === 'superadmin' ? 'ซูเปอร์แอดมิน' : 'ผู้ดูแลระบบ'}สำเร็จ`,
          'LOGIN_SUCCESS',
          'success'
        );
        onSuccess?.();
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickLogin = (role: 'admin' | 'superadmin') => {
    switchRole(role);
    showToast(
      `เข้าสู่ระบบในฐานะ${role === 'superadmin' ? 'ซูเปอร์แอดมิน' : 'ผู้ดูแลระบบ'}เรียบร้อย`,
      'LOGIN_SUCCESS',
      'success'
    );
    onSuccess?.();
    onClose();
  };

  const handleGoogleLogin = () => {
    loginWithGoogle('admin.pea@pea.co.th', 'วิศวกร กฟภ. (Admin SSO)');
    showToast('เข้าสู่ระบบด้วยบัญชี Google สำเร็จ', 'LOGIN_SUCCESS', 'success');
    onSuccess?.();
    onClose();
  };

  const handleGoToAdminTab = () => {
    setActiveTab('admin');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-90 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="bg-white px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#006948] shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                เข้าสู่ระบบผู้ดูแลระบบ
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                กฟภ.บ้านโฮ่ง จังหวัดลำพูน
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่างเข้าสู่ระบบ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-5">
          {/* Role Mode Selector */}
          <div>
            <label className="text-sm font-semibold text-slate-700 block mb-2">
              เลือกบทบาทผู้ใช้งาน
            </label>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => handleSelectRole('admin')}
                className={`py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[42px] ${
                  selectedRole === 'admin'
                    ? 'bg-white text-[#006948] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>แอดมิน</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectRole('superadmin')}
                className={`py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[42px] ${
                  selectedRole === 'superadmin'
                    ? 'bg-slate-900 text-amber-300 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>ซูเปอร์แอดมิน</span>
              </button>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 block">
                ชื่อผู้ใช้งาน
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ระบุชื่อผู้ใช้งานหรือรหัสพนักงาน"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 block">
                รหัสผ่าน
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer rounded-lg"
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-[#006948] hover:bg-[#005238] text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px] mt-1"
            >
              <Lock className="w-4 h-4" />
              <span>เข้าสู่ระบบ</span>
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 w-full" />
            <span className="bg-white px-3 text-xs text-slate-500 absolute">
              หรือเข้าสู่ระบบด่วน
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleQuickLogin('admin')}
              className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#006948]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>แอดมิน</span>
              </div>
              <span className="text-xs text-slate-600 block mt-0.5">เข้าใช้งานทันที</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('superadmin')}
              className="p-3 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>ซูเปอร์แอดมิน</span>
              </div>
              <span className="text-xs text-slate-300 block mt-0.5">เข้าใช้งานทันที</span>
            </button>
          </div>

          {/* Google SSO Login */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-2.5 px-4 border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-xl text-sm font-medium flex items-center justify-center gap-2.5 transition-colors cursor-pointer min-h-[44px]"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>เข้าสู่ระบบด้วยบัญชี Google</span>
          </button>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleGoToAdminTab}
            className="text-sm font-medium text-[#006948] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>ไปที่หน้าขอสิทธิ์เข้าใช้งาน</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-semibold text-sm cursor-pointer"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};
