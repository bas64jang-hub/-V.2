import React, { useState, useMemo } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { NavTab } from '../types';
import { QuickFieldLogModal } from './QuickFieldLogModal';
import {
  Zap,
  FileText,
  LayoutDashboard,
  MapPin,
  Lock,
  ChevronRight,
  ShieldCheck,
  Layers,
  ClipboardCheck,
  Plus,
  Key,
  ShieldAlert,
  Calculator,
  Play,
  GraduationCap,
  Check,
  Activity,
  BarChart3,
} from 'lucide-react';

export const LandingView: React.FC = () => {
  const {
    setActiveTab,
    transformers,
    lineCutouts,
    userRole,
    quickFieldLogs,
    openApprovalModal,
    pendingQuickFieldLogsCount,
    openLoginModal,
    transformerIncidents,
    openIncidentModalForTransformer,
  } = useTransformers();

  const totalOutages = useMemo(() => {
    return transformerIncidents
      .filter((i) => i.isPowerOutage !== false)
      .reduce((acc, curr) => acc + (curr.outageCount || 1), 0);
  }, [transformerIncidents]);

  const totalOutageMinutes = useMemo(() => {
    return transformerIncidents
      .filter((i) => i.isPowerOutage !== false)
      .reduce((acc, curr) => acc + (curr.outageDurationMinutes || 0), 0);
  }, [transformerIncidents]);

  const [isLoggerOpen, setIsLoggerOpen] = useState(false);
  const [loggerTargetType, setLoggerTargetType] = useState<'transformer' | 'linecutout'>('transformer');

  const handleNavigate = (tab: NavTab) => {
    setActiveTab(tab);
  };

  const handleOpenLogger = (type: 'transformer' | 'linecutout' = 'transformer') => {
    setLoggerTargetType(type);
    setIsLoggerOpen(true);
  };

  const recentRecords = useMemo(() => {
    return (quickFieldLogs || []).slice(0, 3).map((l) => ({
      id: l.id,
      targetId: l.targetId,
      targetName: l.targetName,
      dateText: l.dateText || 'วันนี้',
      valueText: l.loadPercent ? `โหลด ${l.loadPercent}%` : l.loadKva ? `${l.loadKva} kVA` : 'ตรวจวัด',
      approvalStatus: l.approvalStatus || 'pending',
    }));
  }, [quickFieldLogs]);

  const moduleLinks: {
    id: NavTab;
    title: string;
    description: string;
    meta?: string;
    icon: React.ReactNode;
    accent: 'emerald' | 'amber' | 'slate';
    featured?: boolean;
  }[] = [
    {
      id: 'dashboard',
      title: 'อุปกรณ์ป้องกันแรงสูงและฟิวส์ตัดไลน์',
      description: 'ตรวจสอบพิกัดฟิวส์ตัดตอน รวมโหลดหม้อแปลง และประเมินขนาดฟิวส์สายสาขา',
      meta: `${lineCutouts.length} จุด`,
      icon: <LayoutDashboard className="w-5 h-5" />,
      accent: 'emerald',
      featured: true,
    },
    {
      id: 'detail',
      title: 'ข้อมูลหม้อแปลงและแผนที่ GPS',
      description: 'ค้นหาและดูหม้อแปลงทั้งหมด จำนวนผู้ใช้ไฟ พิกัดเสา และนำทาง Google Maps',
      meta: `${transformers.length} เครื่อง`,
      icon: <MapPin className="w-5 h-5" />,
      accent: 'emerald',
    },
    {
      id: 'inspection',
      title: 'แบบฟอร์มตรวจและบำรุงรักษา',
      description: 'บันทึกผลตรวจสอบมาตรฐาน กฟภ. ครบ 19 รายการ',
      icon: <ClipboardCheck className="w-5 h-5" />,
      accent: 'emerald',
    },
    {
      id: 'incidents',
      title: 'แจ้งประวัติเหตุการณ์แก้ไขหน้างาน',
      description: 'บันทึกการเข้าแก้ไขหน้างาน ฟิวส์ขาด และติดตามการปรับมาตรฐาน',
      meta: `${transformerIncidents.length} รายการ`,
      icon: <ShieldAlert className="w-5 h-5" />,
      accent: 'amber',
    },
    {
      id: 'reliability',
      title: 'ไฟดับ SAIFI / SAIDI',
      description: 'บันทึกช่วงเวลาไฟดับ คำนวณและเปรียบเทียบดัชนีรายเดือน/รายปี',
      meta: `${totalOutages} ครั้ง`,
      icon: <BarChart3 className="w-5 h-5" />,
      accent: 'emerald',
    },
    {
      id: 'calculator',
      title: 'คำนวณขนาดฟิวส์ กฟภ.',
      description: 'คำนวณกระแสเต็มพิกัดและแนะนำฟิวส์ Type K / T',
      icon: <Calculator className="w-5 h-5" />,
      accent: 'amber',
    },
    {
      id: 'admin',
      title: 'จัดการข้อมูลระบบ (ผู้ดูแลระบบ)',
      description: 'จัดการฐานข้อมูลหม้อแปลงและสิทธิ์ผู้ใช้งาน',
      icon: <Lock className="w-5 h-5" />,
      accent: 'slate',
    },
  ];

  const getStatusLabel = (status: string) => {
    if (status === 'approved') return { text: 'อนุมัติแล้ว', cls: 'text-[#006948]' };
    if (status === 'rejected') return { text: 'ส่งกลับแก้ไข', cls: 'text-rose-700' };
    return { text: 'รออนุมัติ', cls: 'text-amber-700' };
  };

  return (
    <div className="min-h-screen bg-[#f5faf8] text-slate-900 flex flex-col font-sans relative overflow-x-clip">
      {/* Subtle Background Photography Matching Reference */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="/0074548e-a930-4474-adc7-abd040964db6.png"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          alt="โครงสร้างหม้อแปลงไฟฟ้าและอุปกรณ์ป้องกันระบบจำหน่าย"
          className="w-full h-full object-cover object-center opacity-25"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-white/88 via-[#f7fbf9]/82 to-[#eef7f3]/86" />
      </div>

      {/* CLEAN TOP HEADER BAR */}
      <header className="w-full border-b border-emerald-100/90 bg-white/90 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto h-[58px] sm:h-[64px] px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          {/* Left: Brand Logo Container */}
          <button
            type="button"
            onClick={() => handleNavigate('landing')}
            className="flex items-center gap-3 shrink-0 whitespace-nowrap cursor-pointer text-left"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white border border-amber-300 shadow-2xs flex items-center justify-center p-1 shrink-0">
              <img
                src="/rmutl-logo.png"
                alt="มหาวิทยาลัยราชมงคลล้านนา ลำปาง"
                className="h-full w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          </button>

          {/* Right: Login / Role Pill Button (Amber Accent like Reference) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {userRole === 'guest' ? (
              <button
                type="button"
                onClick={() => openLoginModal('admin')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs min-h-[40px]"
              >
                <Key className="w-4 h-4 shrink-0 text-amber-600" />
                <span>เข้าสู่ระบบ</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLoginModal(userRole)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs min-h-[40px]"
              >
                <ShieldCheck className="w-4 h-4 shrink-0 text-amber-600" />
                <span>{userRole === 'superadmin' ? 'ซูเปอร์แอดมิน' : 'ผู้ดูแลระบบ'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT — Balanced 2-Column Hero for Phone & Laptop */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 z-10 flex items-start lg:items-center">
        <section className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* LEFT COLUMN: Title Card, Description, Quick Actions, Primary CTAs, KPI Strip */}
          <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5 lg:pt-2">
            {/* Project Title Card (No Duplicate Badge) */}
            <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-4 sm:p-5 flex items-start gap-3 shadow-2xs max-w-2xl">
              <div className="w-9 h-9 rounded-full bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-amber-900 leading-snug">
                  โครงงานนักศึกษาวิศวกรรมไฟฟ้า · มหาวิทยาลัยราชมงคลล้านนา ลำปาง
                </p>
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 mt-1 leading-snug">
                  ระบบตรวจสอบและแสดงตำแหน่งอุปกรณ์ป้องกันในระบบจำหน่ายไฟฟ้าผ่านเว็บไซต์
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  กรณีศึกษาตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน
                </p>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              ตรวจสอบพิกัดฟิวส์ตัดตอนแรงสูง ดูตำแหน่งหม้อแปลงจำหน่ายบนแผนที่ GPS บันทึกเหตุการณ์ไฟดับและผลการตรวจสอบบำรุงรักษา พร้อมเครื่องมือคำนวณขนาดฟิวส์ตามมาตรฐาน กฟภ.
            </p>

            {/* Two Utility Quick Buttons (1 neat row on mobile) */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => openIncidentModalForTransformer()}
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-xl bg-white/95 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-xs sm:text-sm font-semibold text-amber-800 transition-colors cursor-pointer shadow-2xs min-h-[42px] whitespace-nowrap"
              >
                <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                <span>บันทึกไฟดับ</span>
              </button>

              <button
                type="button"
                onClick={() => openApprovalModal()}
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-xl bg-white/95 hover:bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-semibold text-[#006948] transition-colors cursor-pointer shadow-2xs min-h-[42px] whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 text-[#006948] shrink-0" />
                <span>
                  อนุมัติค่าด่วน
                  {pendingQuickFieldLogsCount > 0 ? ` (${pendingQuickFieldLogsCount})` : ''}
                </span>
              </button>
            </div>

            {/* 3-Button Action Row (Compact on Mobile, Balanced 3 Columns on Laptop) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-0.5 max-w-2xl">
              <button
                type="button"
                onClick={() => handleNavigate('dashboard')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl sm:rounded-2xl bg-[#006948] hover:bg-[#005238] text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer shadow-sm shadow-emerald-900/15 min-h-[48px] whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>เข้าสู่หน้าจอหลัก</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenLogger('transformer')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl sm:rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm sm:text-base transition-colors cursor-pointer shadow-sm shadow-amber-500/20 min-h-[48px] whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>บันทึกค่าด่วน</span>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('calculator')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl sm:rounded-2xl bg-white hover:bg-emerald-50 text-[#006948] border border-emerald-200 font-semibold text-sm transition-colors cursor-pointer shadow-2xs min-h-[48px] whitespace-nowrap"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>คำนวณฟิวส์ กฟภ.</span>
              </button>
            </div>

            {/* Compact KPI Mini-Cards Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-1 max-w-2xl">
              <button
                type="button"
                onClick={() => handleNavigate('dashboard')}
                className="bg-white/95 rounded-2xl border border-slate-200 hover:border-emerald-300 p-3.5 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="text-[11px] font-medium text-slate-500 truncate">อุปกรณ์ป้องกันแรงสูง</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="font-mono text-xl sm:text-2xl font-bold text-[#006948] tabular-nums">
                    {lineCutouts.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">จุด</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">BGA02</div>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('detail')}
                className="bg-white/95 rounded-2xl border border-amber-200/90 hover:border-amber-300 p-3.5 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="text-[11px] font-medium text-slate-500 truncate">หม้อแปลงจำหน่าย</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="font-mono text-xl sm:text-2xl font-bold text-amber-600 tabular-nums">
                    {transformers.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">เครื่อง</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">กฟภ.บ้านโฮ่ง จ.ลำพูน</div>
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('reliability')}
                className="bg-white/95 rounded-2xl border border-amber-200/70 hover:border-amber-300 p-3.5 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="text-[11px] font-medium text-slate-500 truncate">เหตุการณ์ไฟดับสะสม</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="font-mono text-xl sm:text-2xl font-bold text-amber-700 tabular-nums">
                    {totalOutages}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">ครั้ง</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums truncate">
                  รวม {totalOutageMinutes.toLocaleString()} นาที
                </div>
              </button>

              <button
                type="button"
                onClick={() => openApprovalModal()}
                className="bg-white/95 rounded-2xl border border-emerald-200/80 hover:border-emerald-300 p-3.5 text-left shadow-xs transition-all cursor-pointer"
              >
                <div className="text-[11px] font-medium text-slate-500 truncate">บันทึกค่าด่วนรออนุมัติ</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="font-mono text-xl sm:text-2xl font-bold text-[#006948] tabular-nums">
                    {pendingQuickFieldLogsCount}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">รายการ</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">เปิดศูนย์ตรวจสอบและอนุมัติ</div>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Module Directory & Recent Records */}
          <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-5">
            {/* TOP CARD: Module Directory */}
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl sm:rounded-3xl border border-emerald-200/80 shadow-xl shadow-emerald-950/5 p-4 sm:p-5 flex flex-col gap-3">
              {/* Card Header */}
              <div className="pb-1 flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-sm sm:text-base text-slate-900">
                  เมนูหลักของระบบ
                </h2>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {moduleLinks.length} เมนู
                </span>
              </div>

              {/* Stacked Individual Module Cards */}
              <div className="flex flex-col gap-2">
                {moduleLinks.map((item) => {
                  if (item.featured) {
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleNavigate(item.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') handleNavigate(item.id);
                        }}
                        className="w-full text-left p-3 sm:p-3.5 rounded-2xl bg-amber-50/90 hover:bg-amber-50 border border-amber-300 shadow-2xs transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 group cursor-pointer"
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-900 flex items-center justify-center shrink-0 shadow-2xs">
                            {item.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-sm text-slate-900 leading-snug">
                              {item.title}
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenLogger('linecutout');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-amber-200/80 hover:bg-amber-300 text-amber-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap min-h-[34px]"
                          >
                            + บันทึกค่า
                          </button>
                          <ChevronRight className="w-4 h-4 text-amber-700 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    );
                  }

                  const iconStyle =
                    item.accent === 'amber'
                      ? 'bg-amber-50 border border-amber-200 text-amber-600'
                      : item.accent === 'slate'
                      ? 'bg-slate-50 border border-slate-200 text-slate-600'
                      : 'bg-emerald-50 border border-emerald-200 text-[#006948]';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className="w-full text-left p-3 sm:p-3.5 rounded-2xl bg-white hover:bg-emerald-50/40 border border-slate-200/90 hover:border-emerald-300 transition-colors flex items-center justify-between gap-2.5 group cursor-pointer"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}>
                          {item.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                            <span className="font-semibold text-sm text-slate-900 group-hover:text-[#006948] transition-colors leading-snug">
                              {item.title}
                            </span>
                            {item.meta && (
                              <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0 whitespace-nowrap">
                                · {item.meta}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#006948] group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>
                  );
                })}
              </div>

              {/* Card Bottom Footer */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Check className="w-3.5 h-3.5 text-[#006948]" />
                  <span>ระบบพร้อมใช้งาน</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleNavigate('dashboard')}
                  className="font-semibold text-[#006948] hover:underline cursor-pointer"
                >
                  เข้าสู่หน้าจอหลัก
                </button>
              </div>
            </div>

            {/* BOTTOM CARD: Recent Saved Field Records */}
            {recentRecords.length > 0 && (
              <div className="bg-white/95 backdrop-blur-sm rounded-3xl border border-emerald-200/80 shadow-xl shadow-emerald-950/5 p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#006948]" />
                    <span>บันทึกค่าภาคสนามล่าสุด</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleOpenLogger('transformer')}
                    className="text-xs font-semibold text-[#006948] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    + เพิ่มบันทึกใหม่
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {recentRecords.map((item) => {
                    const st = getStatusLabel(item.approvalStatus);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openApprovalModal(item.id)}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50/90 hover:bg-emerald-50/50 border border-slate-200/80 hover:border-emerald-200 transition-colors flex items-center justify-between gap-2.5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-[#006948] border border-emerald-200 shrink-0">
                            {item.targetId}
                          </span>
                          <span className="text-xs text-slate-800 font-medium truncate">
                            {item.targetName}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-slate-400 hidden sm:inline whitespace-nowrap">
                            {item.dateText}
                          </span>
                          <span className={`text-[11px] font-semibold hidden sm:inline whitespace-nowrap ${st.cls}`}>
                            {st.text}
                          </span>
                          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 whitespace-nowrap tabular-nums">
                            {item.valueText}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="w-full border-t border-emerald-100/90 bg-white/90 py-4 px-4 sm:px-8 text-xs text-slate-500 z-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-center sm:text-left">
            ระบบตรวจสอบและแสดงตำแหน่งอุปกรณ์ป้องกันในระบบจำหน่ายไฟฟ้าผ่านเว็บไซต์ : กรณีศึกษาตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน
          </span>
          <span className="shrink-0 whitespace-nowrap">มหาวิทยาลัยราชมงคลล้านนา ลำปาง (RMUTL)</span>
        </div>
      </footer>

      <QuickFieldLogModal
        isOpen={isLoggerOpen}
        onClose={() => setIsLoggerOpen(false)}
        initialTargetType={loggerTargetType}
      />
    </div>
  );
};
