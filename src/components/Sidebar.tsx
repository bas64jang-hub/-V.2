import React, { useState } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { NavTab } from '../types';
import { QuickFieldLogModal } from './QuickFieldLogModal';
import {
  Home,
  MapPin,
  Calculator,
  ShieldCheck,
  Layers,
  Compass,
  ClipboardCheck,
  ClipboardPlus,
  ShieldAlert,
  Key,
  User,
  Lock,
  BarChart3,
} from 'lucide-react';

interface SidebarProps {
  mobileMenuOpen?: boolean;
  setMobileMenuOpen?: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileMenuOpen = false,
  setMobileMenuOpen = (_open: boolean) => {},
}) => {
  const {
    activeTab,
    setActiveTab,
    userRole,
    currentUser,
    auditLogs,
    transformers,
    lineCutouts,
    transformerIncidents,
    openNearbyModal,
    isLocating,
    openLoginModal,
  } = useTransformers();

  const [isQuickLoggerOpen, setIsQuickLoggerOpen] = useState(false);

  const handleNav = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleOpenQuickLogger = () => {
    setMobileMenuOpen(false);
    setIsQuickLoggerOpen(true);
  };

  const pendingFuseCount = transformerIncidents.filter(
    (inc) => inc.status === 'pending_standard_replacement' || !inc.isFuseMatchOriginal
  ).length;

  const navGroups: {
    heading: string;
    items: {
      id: string;
      tab?: NavTab;
      onClick?: () => void;
      label: string;
      icon: React.ReactNode;
      count?: string;
      highlight?: boolean;
    }[];
  }[] = [
    {
      heading: 'ภาพรวมและระบบป้องกัน',
      items: [
        {
          id: 'landing',
          tab: 'landing',
          label: 'หน้าแรก',
          icon: <Home className="w-4 h-4" />,
        },
        {
          id: 'dashboard',
          tab: 'dashboard',
          label: 'อุปกรณ์ป้องกันแรงสูง / ฟิวส์ตัดไลน์',
          icon: <ShieldCheck className="w-4 h-4" />,
          count: `${lineCutouts.length}`,
        },
        {
          id: 'detail',
          tab: 'detail',
          label: 'ข้อมูลหม้อแปลงและแผนที่',
          icon: <MapPin className="w-4 h-4" />,
          count: `${transformers.length}`,
        },
      ],
    },
    {
      heading: 'งานภาคสนามและบำรุงรักษา',
      items: [
        {
          id: 'quick-logger',
          onClick: handleOpenQuickLogger,
          label: 'บันทึกค่าพารามิเตอร์หน้างาน',
          icon: <ClipboardPlus className="w-4 h-4" />,
        },
        {
          id: 'incidents',
          tab: 'incidents',
          label: 'แจ้งเหตุแก้ไขหน้างาน',
          icon: <ShieldAlert className="w-4 h-4" />,
          count: pendingFuseCount > 0 ? `รอแก้ ${pendingFuseCount}` : `${transformerIncidents.length}`,
          highlight: pendingFuseCount > 0,
        },
        {
          id: 'reliability',
          tab: 'reliability',
          label: 'ไฟดับ SAIFI / SAIDI',
          icon: <BarChart3 className="w-4 h-4" />,
        },
        {
          id: 'inspection',
          tab: 'inspection',
          label: 'ตรวจและบำรุงรักษา',
          icon: <ClipboardCheck className="w-4 h-4" />,
        },
      ],
    },
    {
      heading: 'เครื่องมือและผู้ดูแลระบบ',
      items: [
        {
          id: 'calculator',
          tab: 'calculator',
          label: 'คำนวณขนาดฟิวส์ กฟภ.',
          icon: <Calculator className="w-4 h-4" />,
        },
        {
          id: 'admin',
          tab: 'admin',
          label: 'จัดการข้อมูลระบบ',
          icon: <Lock className="w-4 h-4" />,
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 lg:top-[80px] left-0 bottom-0 lg:bottom-auto z-50 lg:z-10 w-[276px] max-w-[85vw] lg:w-[236px] xl:w-[256px] shrink-0 bg-white lg:rounded-2xl border-r lg:border border-slate-200 flex flex-col overflow-y-auto transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full lg:translate-x-0'
        } h-[100dvh] lg:h-auto lg:max-h-[calc(100vh-96px)]`}
      >
        {/* Area Header */}
        <div className="px-4 py-4 border-b border-slate-100">
          <div className="text-sm font-display font-semibold text-slate-900 truncate">
            ตำบลป่าพลู · กฟภ.บ้านโฮ่ง
          </div>
          <div className="text-xs text-slate-500 mt-0.5 truncate">
            BGA02 · จ.ลำพูน
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 px-3 py-4 flex flex-col gap-5">
          {navGroups.map((group) => (
            <div key={group.heading} className="flex flex-col gap-1">
              <div className="px-2.5 pb-1 text-xs font-medium text-slate-500">
                {group.heading}
              </div>
              {group.items.map((item) => {
                const isActive = item.tab ? activeTab === item.tab : false;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (item.onClick ? item.onClick() : item.tab ? handleNav(item.tab) : undefined)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-lg text-sm transition-colors text-left cursor-pointer min-h-[40px] ${
                      isActive
                        ? 'bg-emerald-50 text-[#006948] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className={isActive ? 'text-[#006948]' : 'text-slate-400'}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count && (
                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 whitespace-nowrap ${
                          item.highlight
                            ? 'text-amber-700 font-semibold'
                            : isActive
                            ? 'text-[#006948] font-semibold'
                            : 'text-slate-400'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {/* Quick Nearby GPS Action */}
          <div className="px-1">
            <button
              type="button"
              onClick={() => {
                openNearbyModal();
                setMobileMenuOpen(false);
              }}
              className="w-full px-3 py-2.5 rounded-lg bg-[#006948] hover:bg-[#005238] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[40px]"
            >
              <Compass className={`w-4 h-4 shrink-0 ${isLocating ? 'animate-spin' : ''}`} />
              <span>ค้นหาหม้อแปลงใกล้ฉัน</span>
            </button>
          </div>
        </nav>

        {/* Quiet Recent Activity */}
        {auditLogs.length > 0 && (
          <div className="px-4 py-3.5 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-500 mb-2">
              กิจกรรมล่าสุด
            </div>
            <ul className="flex flex-col gap-2 text-xs text-slate-600">
              {auditLogs.slice(0, 3).map((item, idx) => (
                <li key={`${item.id}-${idx}`} className="leading-snug line-clamp-2">
                  {item.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Clean Account Footer */}
        <div className="p-4 border-t border-slate-100 flex flex-col gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              {userRole === 'guest' ? (
                <User className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#006948]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {userRole === 'superadmin'
                  ? currentUser?.name || 'ซูเปอร์แอดมิน'
                  : userRole === 'admin'
                  ? currentUser?.name || 'ผู้ดูแลระบบ'
                  : 'ผู้ใช้งานทั่วไป'}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {userRole === 'guest' ? 'สิทธิ์อ่านอย่างเดียว' : 'สิทธิ์จัดการและอนุมัติข้อมูล'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              openLoginModal(userRole === 'guest' ? 'admin' : userRole);
              setMobileMenuOpen(false);
            }}
            className="w-full py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[38px]"
          >
            <Key className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>{userRole === 'guest' ? 'เข้าสู่ระบบ' : 'สลับบัญชี / จัดการสิทธิ์'}</span>
          </button>
        </div>
      </aside>

      <QuickFieldLogModal
        isOpen={isQuickLoggerOpen}
        onClose={() => setIsQuickLoggerOpen(false)}
        initialTargetType="transformer"
      />
    </>
  );
};
