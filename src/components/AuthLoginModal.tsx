import React, { useState, useEffect } from 'react';
import { useTransformers } from '../context/TransformerContext';
import {
  X,
  Lock,
  UserCheck,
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
  onSuccess,
}) => {
  const { login, logout, userRole, setActiveTab, showToast } = useTransformers();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setErrorMessage('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setErrorMessage('กรุณากรอกชื่อผู้ใช้งานและรหัสผ่านให้ครบถ้วน');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const res = login(cleanUser, password);
      if (res.success) {
        const isSuper =
          cleanUser.toLowerCase() === 'super9955' ||
          res.account?.role === 'Super Administrator';
        showToast(
          `เข้าสู่ระบบในฐานะ${isSuper ? 'ซูเปอร์แอดมิน' : 'ผู้ดูแลระบบ'}สำเร็จ`,
          'LOGIN_SUCCESS',
          'success'
        );
        onSuccess?.();
        onClose();
      } else {
        setErrorMessage(res.message || 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    setUsername('');
    setPassword('');
    setErrorMessage('');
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
        className="bg-white w-full max-w-md max-h-[92dvh] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="bg-white px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#006948] shrink-0">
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
        <div className="p-5 sm:p-6 flex flex-col gap-5 overflow-y-auto">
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
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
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
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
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

            {errorMessage && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-medium text-rose-700"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !username.trim() || !password}
              className="w-full py-2.5 px-4 bg-[#006948] hover:bg-[#005238] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[44px] mt-1"
            >
              <Lock className="w-4 h-4" />
              <span>เข้าสู่ระบบ</span>
            </button>
          </form>

          {userRole !== 'guest' && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2.5 px-4 border border-rose-200 bg-rose-50/70 hover:bg-rose-50 text-rose-700 rounded-xl text-sm font-semibold transition-colors cursor-pointer min-h-[42px]"
            >
              ออกจากระบบ
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-5 sm:px-6 py-3.5 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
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
