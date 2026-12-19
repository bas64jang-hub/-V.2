import React from 'react';
import { useTransformers } from '../context/TransformerContext';
import {
  ShieldCheck,
  Menu,
  X,
  RefreshCw,
  Compass,
  Key,
  RotateCcw,
} from 'lucide-react';

interface HeaderProps {
  mobileMenuOpen?: boolean;
  setMobileMenuOpen?: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  mobileMenuOpen = false,
  setMobileMenuOpen = (_open: boolean) => {},
}) => {
  const {
    setActiveTab,
    userRole,
    triggerSync,
    openNearbyModal,
    isLocating,
    openApprovalModal,
    pendingQuickFieldLogsCount,
    rejectedQuickFieldLogsCount,
    openLoginModal,
  } = useTransformers();

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="h-[56px] lg:h-[64px] w-full px-2.5 sm:px-5 lg:px-6 xl:px-8 flex items-center justify-between gap-2 sm:gap-4 max-w-[1440px] mx-auto">
        {/* Zone 1: Menu Trigger + Clean Brand Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="เปิดหรือปิดเมนูนำทาง"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('landing')}
            className="flex items-center gap-2 cursor-pointer min-w-0 text-left min-h-[40px]"
            title="ระบบตรวจสอบและแสดงตำแหน่งอุปกรณ์ป้องกันในระบบจำหน่ายไฟฟ้าผ่านเว็บไซต์ : กรณีศึกษาตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน"
          >
            <img
              src="/rmutl-logo.png"
              alt="มหาวิทยาลัยราชมงคลล้านนา ลำปาง (RMUTL)"
              className="h-8 sm:h-9 w-auto object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
          </button>
        </div>

        {/* Zone 2: Focused Action Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 lg:gap-2 shrink-0">
          <button
            type="button"
            onClick={openNearbyModal}
            className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-slate-700 hover:text-[#006948] hover:bg-slate-100 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] min-w-[40px]"
            title="ค้นหาหม้อแปลงใกล้ตำแหน่งปัจจุบัน"
            aria-label="ค้นหาหม้อแปลงใกล้ฉัน"
          >
            <Compass className={`w-4 h-4 text-[#006948] shrink-0 ${isLocating ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">ใกล้ฉัน</span>
          </button>

          <button
            type="button"
            onClick={() => openApprovalModal(undefined, 'pending')}
            className={`inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] min-w-[40px] ${
              pendingQuickFieldLogsCount > 0
                ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
            title="ศูนย์ตรวจสอบและอนุมัติค่าด่วนหน้างาน"
            aria-label="อนุมัติค่าด่วนหน้างาน"
          >
            <ShieldCheck className={`w-4 h-4 shrink-0 ${pendingQuickFieldLogsCount > 0 ? 'text-amber-700' : 'text-slate-500'}`} />
            <span className="hidden md:inline">
              อนุมัติ{pendingQuickFieldLogsCount > 0 ? ` (${pendingQuickFieldLogsCount})` : ''}
            </span>
            {pendingQuickFieldLogsCount > 0 && (
              <span className="md:hidden font-mono text-xs font-bold tabular-nums">
                {pendingQuickFieldLogsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => openApprovalModal(undefined, 'rejected')}
            className={`inline-flex items-center justify-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px] min-w-[40px] ${
              rejectedQuickFieldLogsCount > 0
                ? 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
            title="รายการคำสั่งที่ถูกส่งกลับมาแก้ไข"
            aria-label="ส่งกลับแก้ไข"
          >
            <RotateCcw className={`w-4 h-4 shrink-0 ${rejectedQuickFieldLogsCount > 0 ? 'text-rose-700' : 'text-slate-500'}`} />
            <span className="hidden md:inline">
              ส่งกลับแก้ไข{rejectedQuickFieldLogsCount > 0 ? ` (${rejectedQuickFieldLogsCount})` : ''}
            </span>
            {rejectedQuickFieldLogsCount > 0 && (
              <span className="md:hidden font-mono text-xs font-bold tabular-nums">
                {rejectedQuickFieldLogsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => triggerSync()}
            className="hidden sm:flex p-2 rounded-lg text-slate-600 hover:text-[#006948] hover:bg-slate-100 transition-colors cursor-pointer min-h-[40px] min-w-[40px] items-center justify-center shrink-0"
            title="รีเฟรชและซิงก์ข้อมูลล่าสุด"
            aria-label="ซิงก์ข้อมูล"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {userRole === 'guest' ? (
            <button
              type="button"
              onClick={() => openLoginModal('admin')}
              className="inline-flex items-center justify-center gap-1.5 bg-[#006948] hover:bg-[#005238] text-white px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px] shrink-0"
            >
              <Key className="w-3.5 h-3.5 shrink-0" />
              <span>เข้าสู่ระบบ</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openLoginModal(userRole)}
              className="inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[40px] shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden sm:inline">
                {userRole === 'superadmin' ? 'ซูเปอร์แอดมิน' : 'ผู้ดูแลระบบ'}
              </span>
              <span className="sm:hidden">บัญชี</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
