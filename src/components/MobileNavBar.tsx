import React from 'react';
import { useTransformers } from '../context/TransformerContext';
import { NavTab } from '../types';
import {
  Home,
  Shield,
  MapPin,
  ShieldAlert,
  Calculator,
} from 'lucide-react';

export const MobileNavBar: React.FC = () => {
  const { activeTab, setActiveTab } = useTransformers();

  const items: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'landing', label: 'หน้าแรก', icon: <Home className="w-5 h-5" /> },
    { id: 'dashboard', label: 'อุปกรณ์', icon: <Shield className="w-5 h-5" /> },
    { id: 'detail', label: 'แผนที่', icon: <MapPin className="w-5 h-5" /> },
    { id: 'incidents', label: 'ไฟดับ', icon: <ShieldAlert className="w-5 h-5" /> },
    { id: 'calculator', label: 'คำนวณ', icon: <Calculator className="w-5 h-5" /> },
  ];

  return (
    <nav
      aria-label="เมนูหลักบนมือถือ"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] px-1.5 grid grid-cols-5 items-center shadow-[0_-1px_8px_rgba(15,23,42,0.04)]"
    >
      {items.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center justify-center py-1 px-0.5 rounded-lg transition-colors min-h-[46px] cursor-pointer whitespace-nowrap ${
              isActive
                ? 'text-[#006948] font-semibold'
                : 'text-slate-500 hover:text-slate-900 font-medium'
            }`}
          >
            <div
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                isActive ? 'bg-emerald-50 text-[#006948]' : 'text-slate-500'
              }`}
            >
              {item.icon}
            </div>
            <span className="text-[11px] mt-0.5 leading-tight">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};


