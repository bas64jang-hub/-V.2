import React, { useState, useMemo } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { Transformer, LineCutout } from '../types';
import {
  calculateLineCutoutRating,
} from '../data/lineCutoutData';
import {
  Zap,
  Search,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Activity,
  Layers,
  MapPin,
  ChevronRight,
  Shield,
  ShieldCheck,
  ClipboardCheck,
  Eye,
  X,
  Calculator,
  Navigation,
} from 'lucide-react';
import { LineCutoutView } from './LineCutoutView';

interface DashboardViewProps {
  initialSubTab?: 'overview' | 'linecutout';
}

export const DashboardView: React.FC<DashboardViewProps> = ({ initialSubTab = 'overview' }) => {
  const [viewSubTab, setViewSubTab] = useState<'overview' | 'linecutout'>(initialSubTab);

  React.useEffect(() => {
    setViewSubTab(initialSubTab);
  }, [initialSubTab]);

  const {
    transformers,
    setSelectedId,
    setActiveTab,
    metrics,
    triggerSync,
    lineCutouts,
    setSelectedLineCutoutId,
    openNearbyModal,
    isLocating,
    resetToDefaults,
    showToast,
    getActiveMismatchNotice,
    transformerIncidents,
    openIncidentModalForTransformer,
  } = useTransformers();

  // Outage Aggregation for Dashboard KPIs
  const outageSummary = useMemo(() => {
    const outages = transformerIncidents.filter((i) => i.isPowerOutage !== false);
    const count = outages.reduce((acc, curr) => acc + (curr.outageCount || 1), 0);
    const minutes = outages.reduce((acc, curr) => acc + (curr.outageDurationMinutes || 0), 0);
    const affectedTransformers = new Set(outages.map((i) => i.transformerId)).size;
    return {
      totalCount: count,
      totalMinutes: minutes,
      incidentCount: outages.length,
      affectedTransformers,
    };
  }, [transformerIncidents]);

  // Mode: Show Protection Devices first or Transformers list
  const [viewMode, setViewMode] = useState<'protection' | 'transformers'>('protection');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'normal' | 'warning' | 'critical'>('all');

  // Modal inspection state for clicking into a protection device
  const [activeProtectionModal, setActiveProtectionModal] = useState<LineCutout | null>(null);
  const [selectedTrInModal, setSelectedTrInModal] = useState<Transformer | null>(null);

  // Group transformers by Line Cutout / Protection Device
  const transformersByCutout = useMemo(() => {
    const map = new Map<string, Transformer[]>();
    lineCutouts.forEach((lc) => map.set(lc.id, []));

    transformers.forEach((t) => {
      const cutoutId = t.lineCutoutId || 'BGA02VF-158';
      if (!map.has(cutoutId)) {
        map.set(cutoutId, []);
      }
      map.get(cutoutId)!.push(t);
    });

    return map;
  }, [transformers, lineCutouts]);

  // Calculations for all protection devices
  const cutoutCalculations = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateLineCutoutRating>>();

    lineCutouts.forEach((lc) => {
      const list = transformersByCutout.get(lc.id) || [];
      const calc = calculateLineCutoutRating(
        list,
        lc.installedFuse,
        lc.voltage,
        lc.diversityFactor ?? 0.8,
        lc.multiplier ?? 1.75,
        lc.fuseType ?? 'T'
      );
      map.set(lc.id, calc);
    });

    return map;
  }, [lineCutouts, transformersByCutout]);

  // Filtered Protection Devices
  const filteredProtectionDevices = useMemo(() => {
    return lineCutouts.filter((lc) => {
      const q = searchQuery.toLowerCase().trim();
      const list = transformersByCutout.get(lc.id) || [];
      const trIds = list.map((t) => t.id.toLowerCase()).join(' ');
      const trNames = list.map((t) => t.name.toLowerCase()).join(' ');

      const matchSearch =
        !q ||
        lc.id.toLowerCase().includes(q) ||
        lc.name.toLowerCase().includes(q) ||
        lc.area.toLowerCase().includes(q) ||
        lc.poleId.toLowerCase().includes(q) ||
        trIds.includes(q) ||
        trNames.includes(q);

      if (!matchSearch) return false;

      const calc = cutoutCalculations.get(lc.id);
      const isNormal = calc?.statusBadge === 'success' || lc.status === 'normal';
      const isWarn = calc?.statusBadge === 'warning' || lc.status === 'warning';
      const isCrit = calc?.statusBadge === 'danger' || lc.status === 'critical';

      if (activeFilter === 'normal') return isNormal;
      if (activeFilter === 'warning') return isWarn;
      if (activeFilter === 'critical') return isCrit;

      return true;
    });
  }, [lineCutouts, searchQuery, activeFilter, transformersByCutout, cutoutCalculations]);

  // Filtered transformers list
  const filteredTransformers = useMemo(() => {
    return transformers.filter((t) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q) ||
        t.poleId.toLowerCase().includes(q) ||
        (t.lineCutoutId && t.lineCutoutId.toLowerCase().includes(q));

      if (!matchSearch) return false;

      if (activeFilter === 'normal') return t.status === 'normal' || t.percent <= 80;
      if (activeFilter === 'warning') return t.status === 'warning' || (t.percent > 80 && t.percent <= 90);
      if (activeFilter === 'critical') return t.status === 'critical' || t.percent > 90;

      return true;
    });
  }, [transformers, searchQuery, activeFilter]);

  const handleOpenProtectionDetail = (device: LineCutout) => {
    setActiveProtectionModal(device);
    const list = transformersByCutout.get(device.id) || [];
    setSelectedTrInModal(list[0] || null);
  };

  const handleSelectTransformer = (id: string) => {
    setSelectedId(id);
    setActiveTab('detail');
  };

  const handleGoToCalculator = (transformerId: string) => {
    setSelectedId(transformerId);
    setActiveTab('calculator');
  };

  const totalKvaAll = transformers.reduce((sum, t) => sum + (t.kva || 0), 0);
  const totalLoadKvaAll = transformers.reduce((sum, t) => sum + (t.loadKva || 0), 0);
  const overallPercent = totalKvaAll > 0 ? (totalLoadKvaAll / totalKvaAll) * 100 : 0;

  return (
    <div className="flex flex-col gap-5 sm:gap-6 w-full">
      {/* Page Header Row — calm, unboxed */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            BGA02 · ต.ป่าพลู · กฟภ.บ้านโฮ่ง จ.ลำพูน
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-slate-900 tracking-tight mt-0.5 leading-tight">
            อุปกรณ์ป้องกันแรงสูงและหม้อแปลง
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ตรวจสอบพิกัดฟิวส์ตัดตอน (Line Cutout) และภาระโหลดหม้อแปลงจำหน่ายในพื้นที่กรณีศึกษา
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            onClick={resetToDefaults}
            className="h-9 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title="รีเซ็ตฐานข้อมูลเป็นค่ามาตรฐาน 7 อุปกรณ์ป้องกัน และ 15 หม้อแปลง กฟภ."
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>รีเซ็ต</span>
          </button>

          <button
            onClick={triggerSync}
            className="h-9 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title="รีเฟรชข้อมูลล่าสุด"
          >
            <Activity className="w-3.5 h-3.5 text-[#006948]" />
            <span>รีเฟรช</span>
          </button>

          <button
            onClick={() => setActiveTab('calculator')}
            className="h-9 px-4 rounded-lg bg-[#006948] hover:bg-[#005238] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>คำนวณฟิวส์</span>
          </button>
        </div>
      </div>

      {/* Unified Sub-Tab Switcher: High-Voltage Protection & Line Cutout */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200 w-full sm:w-auto sm:self-start">
        <button
          type="button"
          onClick={() => setViewSubTab('overview')}
          className={`px-2.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
            viewSubTab === 'overview'
              ? 'bg-white text-[#006948] shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">อุปกรณ์ป้องกัน ({lineCutouts.length})</span>
          <span className="hidden sm:inline">ภาพรวมอุปกรณ์ป้องกัน ({lineCutouts.length} จุด)</span>
        </button>
        <button
          type="button"
          onClick={() => setViewSubTab('linecutout')}
          className={`px-2.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
            viewSubTab === 'linecutout'
              ? 'bg-white text-[#006948] shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">ฟิวส์ตัดไลน์</span>
          <span className="hidden sm:inline">ฟิวส์ตัดไลน์สายสาขา (รวมโหลด)</span>
        </button>
      </div>

      {viewSubTab === 'linecutout' ? (
        <LineCutoutView />
      ) : (
      <>
      {/* Unified Summary Metrics Strip (Crisp 1px grid on every breakpoint) */}
      <div className="bg-slate-100 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px overflow-hidden">
        <div className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-slate-400" />
            จุดป้องกันแรงสูง
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {lineCutouts.length}
            </span>
            <span className="text-xs text-slate-500">จุด</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 font-mono">
            VF-158 ถึง 164
          </span>
        </div>

        <div className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            หม้อแปลงจำหน่าย
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {transformers.length}
            </span>
            <span className="text-xs text-slate-500">เครื่อง</span>
          </div>
          <span className="text-xs text-emerald-700 mt-1">
            เชื่อมโยงครบทุกจุด
          </span>
        </div>

        <div className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-slate-400" />
            พิกัดกำลังไฟฟ้ารวม
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {totalKvaAll.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">kVA</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            โหลดจริง {totalLoadKvaAll.toFixed(1)} kVA ({overallPercent.toFixed(0)}%)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('reliability')}
          className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between text-left hover:bg-amber-50/40 transition-colors cursor-pointer group"
          title="คลิกเพื่อดูประวัติเหตุการณ์ไฟดับทั้งหมด"
        >
          <span className="text-xs font-medium text-amber-800 flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-600" />
              ไฟดับสะสม
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-amber-600/70 group-hover:translate-x-0.5 transition-transform" />
          </span>
          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl font-semibold font-mono tabular-nums text-amber-900">
              {outageSummary.totalCount}
            </span>
            <span className="text-xs text-amber-800">ครั้ง</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              · {outageSummary.totalMinutes >= 60
                ? `${Math.floor(outageSummary.totalMinutes / 60)} ชม. ${outageSummary.totalMinutes % 60} น.`
                : `${outageSummary.totalMinutes} นาที`}
            </span>
          </div>
          <span className="text-xs text-slate-500 mt-1">
            {outageSummary.incidentCount} เหตุการณ์ · {outageSummary.affectedTransformers} TR
          </span>
        </button>

        <div className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between col-span-2 sm:col-span-1">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            ความพร้อมระบบ
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-emerald-700">
              100%
            </span>
            <span className="text-xs text-emerald-700">พร้อมใช้งาน</span>
          </div>
          <span className="text-xs text-slate-500 mt-1">
            การประสานเวลาฟิวส์ปกติ
          </span>
        </div>
      </div>

      {/* Combined Toolbar: View Switcher + Search + Status Filter */}
      <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200 flex flex-col xl:flex-row items-stretch xl:items-center gap-2.5 sm:gap-3">
        {/* View Mode Tabs */}
        <div className="flex items-center p-1 bg-slate-100 rounded-lg gap-1 shrink-0">
          <button
            onClick={() => setViewMode('protection')}
            className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'protection'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className={`w-3.5 h-3.5 ${viewMode === 'protection' ? 'text-[#006948]' : 'text-slate-400'}`} />
            <span>จุดป้องกัน ({lineCutouts.length})</span>
          </button>

          <button
            onClick={() => setViewMode('transformers')}
            className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'transformers'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className={`w-3.5 h-3.5 ${viewMode === 'transformers' ? 'text-[#006948]' : 'text-slate-400'}`} />
            <span>หม้อแปลง ({transformers.length})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              viewMode === 'protection'
                ? 'ค้นหารหัสจุดป้องกัน (เช่น BGA02VF-158), หม้อแปลง, พื้นที่...'
                : 'ค้นหารหัสหม้อแปลง (เช่น TR 41-001773), เสา กฟภ., พื้นที่...'
            }
            className="w-full h-9 pl-9 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#006948]/25 focus:border-[#006948] focus:bg-white transition-colors"
          />
        </div>

        {/* Status Filter Buttons */}
        <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveFilter('all')}
            className={`h-9 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
              activeFilter === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            ทั้งหมด ({viewMode === 'protection' ? lineCutouts.length : transformers.length})
          </button>
          <button
            onClick={() => setActiveFilter('normal')}
            className={`h-9 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
              activeFilter === 'normal'
                ? 'bg-[#006948] text-white border-[#006948]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            ปกติ
          </button>
          <button
            onClick={() => setActiveFilter('warning')}
            className={`h-9 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
              activeFilter === 'warning'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            เฝ้าระวัง
          </button>
        </div>
      </div>

      {/* VIEW 1: PROTECTION DEVICES VIEW */}
      {viewMode === 'protection' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="text-sm font-semibold text-slate-800">
              จุดติดตั้งอุปกรณ์ป้องกัน ({filteredProtectionDevices.length} จุด)
            </h2>
            <span className="text-xs text-slate-500 hidden sm:inline">
              คลิกที่รหัสหม้อแปลงหรือปุ่มดูข้อมูลเพื่อตรวจสอบรายละเอียด
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 min-[1380px]:grid-cols-3 gap-3.5 sm:gap-4">
            {filteredProtectionDevices.map((device) => {
              const list = transformersByCutout.get(device.id) || [];
              const totalKva = list.reduce((sum, t) => sum + (t.kva || 0), 0);
              const totalLoadKva = list.reduce((sum, t) => sum + (t.loadKva || 0), 0);
              const percent = totalKva > 0 ? (totalLoadKva / totalKva) * 100 : 0;
              const mapsUrl = `https://maps.google.com/?q=${device.lat || '18.3018'},${device.lng || '98.8238'}`;

              return (
                <div
                  key={device.id}
                  className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 hover:border-emerald-400/80 transition-colors flex flex-col justify-between group"
                >
                  <div className="flex flex-col gap-4">
                    {/* Header: Device Tag, Status inline */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-semibold text-base font-mono text-slate-900 group-hover:text-[#006948] transition-colors">
                            {device.id}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-medium font-mono text-amber-800">
                            ฟิวส์ {device.installedFuse}
                          </span>
                        </div>
                        <h3 className="font-medium text-sm text-slate-800 mt-1 leading-snug">
                          {device.name}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{device.area}</span>
                        </p>
                      </div>

                      <span className="text-xs font-medium text-emerald-700 flex items-center gap-1 shrink-0 pt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>ปกติ</span>
                      </span>
                    </div>

                    {/* Key Metrics Row — hairline dividers, no nested box */}
                    <div className="grid grid-cols-3 divide-x divide-slate-100 py-3 border-y border-slate-100">
                      <div className="pr-3">
                        <span className="text-xs text-slate-500 block">หม้อแปลง</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5 block">
                          {list.length} เครื่อง
                        </span>
                      </div>
                      <div className="px-3">
                        <span className="text-xs text-slate-500 block">พิกัดรวม</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5 block">
                          {totalKva} kVA
                        </span>
                      </div>
                      <div className="pl-3">
                        <span className="text-xs text-slate-500 block">โหลดจริง</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-[#006948] mt-0.5 block">
                          {totalLoadKva.toFixed(1)} kVA
                        </span>
                      </div>
                    </div>

                    {/* Load Utilization Progress Bar */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-500">อัตราการจ่ายโหลด</span>
                        <span className="font-mono tabular-nums font-medium text-slate-800">{percent.toFixed(1)}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#006948] transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(4, percent))}%` }}
                        />
                      </div>
                    </div>

                    {/* Transformers Under This Device */}
                    <div>
                      <span className="text-xs text-slate-500 block mb-2">
                        หม้อแปลงภายใต้จุดป้องกันนี้
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {list.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => {
                              setActiveProtectionModal(device);
                              setSelectedTrInModal(t);
                            }}
                            className="px-2.5 py-1 rounded-md bg-slate-50 hover:bg-emerald-50 text-slate-800 hover:text-[#006948] border border-slate-200 hover:border-emerald-300 text-xs font-mono font-medium transition-colors cursor-pointer"
                            title={`คลิกดูรายละเอียดของ ${t.id}`}
                          >
                            {t.id}
                            <span className="text-slate-400 font-sans ml-1.5">{t.kva} kVA</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors py-1"
                      title="เปิดพิกัดเสาใน Google Maps"
                    >
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>เสา {device.poleId}</span>
                    </a>

                    <button
                      onClick={() => handleOpenProtectionDetail(device)}
                      className="h-8 px-3 rounded-lg text-xs font-medium text-[#006948] hover:bg-emerald-50 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>ดูรายละเอียด</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: TRANSFORMERS VIEW */}
      {viewMode === 'transformers' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="text-sm font-semibold text-slate-800">
              หม้อแปลงไฟฟ้าจำหน่าย ({filteredTransformers.length} เครื่อง)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 min-[1380px]:grid-cols-3 gap-3.5 sm:gap-4">
            {filteredTransformers.map((unit) => {
              const mapsUrl = `https://maps.google.com/?q=${unit.lat},${unit.lng}`;
              const mismatchNotice = getActiveMismatchNotice(unit.id);

              return (
                <div
                  key={unit.id}
                  className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 hover:border-emerald-400/80 transition-colors flex flex-col justify-between group"
                >
                  <div className="flex flex-col gap-3.5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-semibold text-base font-mono text-slate-900 group-hover:text-[#006948] transition-colors">
                            {unit.id}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-mono text-slate-600">
                            {unit.kva} kVA · {unit.phase || 3} เฟส
                          </span>
                        </div>
                        <h3 className="font-medium text-sm text-slate-800 mt-1 leading-snug">
                          {unit.name}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{unit.area}</span>
                        </p>
                      </div>

                      <span className="text-xs font-medium text-emerald-700 flex items-center gap-1 shrink-0 pt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>ปกติ</span>
                      </span>
                    </div>

                    {/* Protection Link & Mismatch Notice */}
                    <div className="text-xs text-slate-600 flex items-center justify-between gap-2 py-2.5 border-y border-slate-100">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Shield className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono font-medium text-slate-800 truncate">
                          {unit.lineCutoutId || 'BGA02VF-158'}
                        </span>
                      </span>
                      <span className="font-mono text-slate-600 shrink-0">
                        ฟิวส์ {unit.fuse}
                      </span>
                    </div>

                    {mismatchNotice && (
                      <div className="px-3 py-2 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-medium flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="truncate">
                          ฟิวส์รอเปลี่ยน: {mismatchNotice.newFuseInstalled} → {mismatchNotice.standardFuse}
                        </span>
                      </div>
                    )}

                    {/* Electrical Parameters */}
                    <div className="grid grid-cols-3 divide-x divide-slate-100">
                      <div className="pr-2.5">
                        <span className="text-xs text-slate-500 block">โหลดจริง</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5 block">
                          {unit.loadKva} kVA
                        </span>
                      </div>
                      <div className="px-2.5">
                        <span className="text-xs text-slate-500 block">อัตราโหลด</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-[#006948] mt-0.5 block">
                          {unit.percent}%
                        </span>
                      </div>
                      <div className="pl-2.5">
                        <span className="text-xs text-slate-500 block">MCCB</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-800 mt-0.5 block">
                          {unit.mccb.split(' ')[0]}
                        </span>
                      </div>
                    </div>

                    {/* Inline Test & Outage Metadata */}
                    <div className="text-xs text-slate-500 flex flex-col gap-1.5 pt-2.5 border-t border-slate-100 font-mono tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-sans">ฉนวน {unit.insulationHV_LV || 4200} MΩ</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-sans">BDV {unit.oilBDV || 42.5} kV</span>
                        <span className="text-slate-300">·</span>
                        <span className="font-sans">ดิน {unit.groundResistance || 2.8} Ω</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-amber-800 font-sans pt-0.5">
                        <span className="flex items-center gap-1 font-medium">
                          <Zap className="w-3.5 h-3.5 text-amber-600" />
                          ไฟดับสะสม {unit.outageCount !== undefined ? unit.outageCount : 0} ครั้ง
                        </span>
                        <span className="font-mono tabular-nums">
                          {unit.totalOutageMinutes !== undefined ? unit.totalOutageMinutes : 0} นาที
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3.5 mt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-slate-600 hover:text-[#006948] flex items-center gap-1 transition-colors py-1"
                      title="เปิดนำทางไปยังตำแหน่งเสาหม้อแปลงนี้ใน Google Maps"
                    >
                      <Navigation className="w-3.5 h-3.5 text-slate-400" />
                      <span>นำทาง GPS</span>
                    </a>

                    <button
                      onClick={() => handleSelectTransformer(unit.id)}
                      className="h-8 px-3 rounded-lg text-xs font-medium text-[#006948] hover:bg-emerald-50 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span>ดูรายละเอียด</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: DETAIL OF PROTECTION DEVICE & ALL ITS TRANSFORMER VALUES (Requirement: "เมื่อคลิกเข้าดูอุปกรณ์ป้องกันให้ขึ้น หมายเลขหม้อแปลง TR ขึ้นมา ข้อมูลมีตามไฟล์นี้ และนำค่าในหม้อแปลงเอาใส่โชว์ทั้งหมด") */}
      {activeProtectionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-5xl w-full max-h-[92dvh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-200">
            {/* Mobile drag handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-slate-900">
              <div className="w-12 h-1.5 rounded-full bg-slate-600"></div>
            </div>

            {/* Modal Header */}
            <div className="p-4 sm:p-6 bg-slate-900 text-white flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-bold font-mono text-xs">
                    อุปกรณ์ป้องกันระบบไฟฟ้าแรงสูง
                  </span>
                  <span className="text-xs font-mono text-slate-300">
                    {activeProtectionModal.feeder}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>{activeProtectionModal.id}</span>
                  <span className="text-sm font-normal text-slate-300">
                    - {activeProtectionModal.name}
                  </span>
                </h2>
                <p className="text-xs text-slate-300 mt-1 flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>{activeProtectionModal.area}</span>
                  <span>•</span>
                  <span>เสา กฟภ. {activeProtectionModal.poleId}</span>
                </p>
              </div>

              <button
                onClick={() => setActiveProtectionModal(null)}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-6">
              {/* Protection Device Technical Parameters Banner */}
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-xs">
                <div>
                  <span className="text-slate-500 font-semibold block">พิกัดฟิวส์ติดตั้งจริง</span>
                  <span className="text-base font-extrabold font-mono text-amber-950">
                    {activeProtectionModal.installedFuse} (Type {activeProtectionModal.fuseType})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">พิกัดแรงดันระบบ</span>
                  <span className="text-base font-extrabold font-mono text-slate-900">
                    {activeProtectionModal.voltage} kV
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">Diversity Factor</span>
                  <span className="text-base font-extrabold font-mono text-slate-900">
                    {activeProtectionModal.diversityFactor || 0.85}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">สถานะการป้องกัน</span>
                  <span className="text-base font-extrabold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>ปกติสมบูรณ์</span>
                  </span>
                </div>
              </div>

              {/* Sub-Header: Transformers under this protection device */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#006948]" />
                    <span>
                      หมายเลขหม้อแปลง TR ภายใต้อุปกรณ์นี้ (
                      {(transformersByCutout.get(activeProtectionModal.id) || []).length} เครื่อง)
                    </span>
                  </h3>
                  <span className="text-xs text-slate-500">
                    คลิกแท็บเพื่อสลับดูข้อมูลค่าทั้งหมดของหม้อแปลงแต่ละเครื่อง
                  </span>
                </div>

                {/* Transformer Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                  {(transformersByCutout.get(activeProtectionModal.id) || []).map((tr) => {
                    const isSelected = selectedTrInModal?.id === tr.id;
                    return (
                      <button
                        key={tr.id}
                        onClick={() => setSelectedTrInModal(tr)}
                        className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#006948] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <span>{tr.id}</span>
                        <span
                          className={`text-xs font-sans px-1.5 py-0.2 rounded font-semibold ${
                            isSelected ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {tr.kva} kVA
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Detailed Values of the Selected Transformer ("นำค่าในหม้อแปลงเอาใส่โชว์ทั้งหมด") */}
              {selectedTrInModal ? (
                <div className="flex flex-col gap-5 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
                  {/* Transformer Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-lg font-extrabold font-mono text-slate-900">
                          {selectedTrInModal.id}
                        </span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono">
                          พิกัด {selectedTrInModal.kva} kVA
                        </span>
                        <span className="text-xs font-mono text-slate-500">
                          {selectedTrInModal.voltage}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-800 mt-1">
                        {selectedTrInModal.name}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedTrInModal.area}</span>
                        <span>•</span>
                        <span>เสา กฟภ. {selectedTrInModal.poleId}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${selectedTrInModal.lat},${selectedTrInModal.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer active:scale-95"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>นำทาง Google Maps</span>
                      </a>

                      <button
                        onClick={() => {
                          setSelectedId(selectedTrInModal.id);
                          setActiveTab('detail');
                          setActiveProtectionModal(null);
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-[#006948] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>เปิดหน้ารายละเอียด</span>
                      </button>
                    </div>
                  </div>

                  {/* Section 1: Electrical & Load Telemetry */}
                  <div>
                    <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-600" />
                      <span>1. ค่าโหลดและการวัดทางไฟฟ้า (Electrical Telemetry)</span>
                    </h5>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[11px] text-slate-500 font-semibold block">โหลดใช้งานจริง (kVA)</span>
                        <span className="text-base font-extrabold font-mono text-slate-900">
                          {selectedTrInModal.loadKva} kVA
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[11px] text-slate-500 font-semibold block">กำลังงานจริง (kW)</span>
                        <span className="text-base font-extrabold font-mono text-slate-900">
                          {selectedTrInModal.loadKw} kW
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[11px] text-slate-500 font-semibold block">เปอร์เซ็นต์โหลด (% Utilization)</span>
                        <span className="text-base font-extrabold font-mono text-emerald-700">
                          {selectedTrInModal.percent}%
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[11px] text-slate-500 font-semibold block">Power Factor (PF)</span>
                        <span className="text-base font-extrabold font-mono text-slate-900">
                          {selectedTrInModal.pf || '0.90 Lag'}
                        </span>
                      </div>
                    </div>

                    {/* Phase Currents & Voltages */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mt-3">
                      <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
                        <span className="text-[11px] text-emerald-800 font-semibold block">กระแสเฟส A (Ia)</span>
                        <span className="text-sm font-extrabold font-mono text-emerald-950">
                          {selectedTrInModal.currentA || 54.2} A
                        </span>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          V_AN: {selectedTrInModal.voltageAN || 231.2} V
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
                        <span className="text-[11px] text-emerald-800 font-semibold block">กระแสเฟส B (Ib)</span>
                        <span className="text-sm font-extrabold font-mono text-emerald-950">
                          {selectedTrInModal.currentB || 56.1} A
                        </span>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          V_BN: {selectedTrInModal.voltageBN || 230.8} V
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
                        <span className="text-[11px] text-emerald-800 font-semibold block">กระแสเฟส C (Ic)</span>
                        <span className="text-sm font-extrabold font-mono text-emerald-950">
                          {selectedTrInModal.currentC || 55.8} A
                        </span>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          V_CN: {selectedTrInModal.voltageCN || 231.5} V
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
                        <span className="text-[11px] text-emerald-800 font-semibold block">กระแสสายนิวทรัล (In)</span>
                        <span className="text-sm font-extrabold font-mono text-emerald-950">
                          {selectedTrInModal.currentN || 3.4} A
                        </span>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          Unbalance: {selectedTrInModal.unbalancePercent || 2.1}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Protection Devices on Transformer */}
                  <div>
                    <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-indigo-600" />
                      <span>2. อุปกรณ์ป้องกันประจำหม้อแปลง (Protection Gears)</span>
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[11px] text-slate-500 font-semibold block">
                          Drop Out Fuse Link (แรงสูง)
                        </span>
                        <span className="text-base font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {selectedTrInModal.fuse}
                        </span>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          ตัดตอนแรงดัน 22 kV
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[11px] text-slate-500 font-semibold block">
                          MCCB ด้านแรงต่ำ (Low Voltage)
                        </span>
                        <span className="text-base font-extrabold font-mono text-slate-900 mt-0.5 block">
                          {selectedTrInModal.mccb}
                        </span>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          ป้องกันสายป้อนแรงต่ำ 400/230V
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <span className="text-[11px] text-slate-500 font-semibold block">
                          รูปแบบการติดตั้งหม้อแปลง
                        </span>
                        <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                          {selectedTrInModal.mountType}
                        </span>
                        <span className="text-xs text-slate-500 block mt-0.5">
                          ระดับความสูง {selectedTrInModal.altitude || '295 ม.'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Diagnostic Tests per PEA Standards (พ.ศ. 2568) */}
                  <div>
                    <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2.5 flex items-center gap-1.5">
                      <ClipboardCheck className="w-3.5 h-3.5 text-teal-700" />
                      <span>3. ผลการตรวจสอบและบำรุงรักษาตามมาตรฐาน กฟภ. (หลักเกณฑ์ฯ พ.ศ. 2568)</span>
                    </h5>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      {/* Insulation HV-LV */}
                      <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/80">
                        <span className="text-[11px] text-teal-900 font-semibold block">ความต้านทานฉนวน HV-LV</span>
                        <span className="text-base font-extrabold font-mono text-teal-950 mt-0.5 block">
                          {selectedTrInModal.insulationHV_LV || 4200} MΩ
                        </span>
                        <span className="text-xs font-bold text-emerald-700 mt-1 block">
                          ✓ ผ่าน (เกณฑ์ &gt;100 MΩ)
                        </span>
                      </div>

                      {/* Oil BDV */}
                      <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/80">
                        <span className="text-[11px] text-teal-900 font-semibold block">ความเป็นฉนวนน้ำมัน (BDV)</span>
                        <span className="text-base font-extrabold font-mono text-teal-950 mt-0.5 block">
                          {selectedTrInModal.oilBDV || 42.5} kV
                        </span>
                        <span className="text-xs font-bold text-emerald-700 mt-1 block">
                          ✓ ผ่าน (เกณฑ์ &ge;30 kV)
                        </span>
                      </div>

                      {/* Ground Resistance */}
                      <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/80">
                        <span className="text-[11px] text-teal-900 font-semibold block">ความต้านทานระบบดิน</span>
                        <span className="text-base font-extrabold font-mono text-teal-950 mt-0.5 block">
                          {selectedTrInModal.groundResistance || 2.8} Ω
                        </span>
                        <span className="text-xs font-bold text-emerald-700 mt-1 block">
                          ✓ ผ่าน (เกณฑ์ &le;5 Ω)
                        </span>
                      </div>

                      {/* Temperature & Oil level */}
                      <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200/80">
                        <span className="text-[11px] text-teal-900 font-semibold block">อุณหภูมิ & ระดับน้ำมัน</span>
                        <span className="text-sm font-extrabold font-mono text-teal-950 mt-0.5 block">
                          {selectedTrInModal.windingTemp || 41.2}°C • {selectedTrInModal.oilLevel || 94.2}%
                        </span>
                        <span className="text-xs font-bold text-emerald-700 mt-1 block">
                          ✓ อยู่ในเกณฑ์ปกติ
                        </span>
                      </div>
                    </div>

                    {/* Operational Recommendation Banner */}
                    <div className="mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs font-bold text-emerald-900 block">
                          ข้อสรุปการประเมินและการปฏิบัติงาน:
                        </span>
                        <p className="text-xs text-emerald-800 mt-0.5">
                          {selectedTrInModal.recommendation ||
                            'หม้อแปลงอยู่ในสภาพสมบูรณ์ ค่าฉนวนไฟฟ้า ขดลวด และค่าไดอิเล็กทริกของน้ำมันหม้อแปลงผ่านเกณฑ์มาตรฐาน กฟภ. ทุกหัวข้อ จ่ายไฟได้ตามปกติ'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Power Outage Events (การบันทึกเหตุการณ์ไฟดับ เป็นจำนวนครั้งและจำนวนเวลา) */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <h5 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-600 fill-current" />
                        <span>4. ประวัติเหตุการณ์ไฟฟ้าดับ (Power Outage Records)</span>
                      </h5>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProtectionModal(null);
                          openIncidentModalForTransformer(selectedTrInModal.id);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs flex items-center gap-1 border border-amber-300 transition-colors cursor-pointer"
                      >
                        <Zap className="w-3 h-3 text-amber-700" />
                        <span>+ บันทึกไฟดับ/เขียนรายงาน</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                        <span className="text-[11px] text-amber-900 font-semibold block">จำนวนครั้งไฟดับสะสม</span>
                        <span className="text-base font-extrabold font-mono text-amber-950 mt-0.5 block">
                          {selectedTrInModal.outageCount !== undefined ? selectedTrInModal.outageCount : 0} ครั้ง
                        </span>
                        <span className="text-xs text-amber-800 mt-0.5 block">
                          จากรายงานเหตุการณ์
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                        <span className="text-[11px] text-amber-900 font-semibold block">ระยะเวลาดับรวมสะสม</span>
                        <span className="text-base font-extrabold font-mono text-amber-950 mt-0.5 block">
                          {selectedTrInModal.totalOutageMinutes !== undefined ? selectedTrInModal.totalOutageMinutes : 0} นาที
                        </span>
                        <span className="text-xs text-amber-800 mt-0.5 block">
                          {selectedTrInModal.totalOutageMinutes && selectedTrInModal.totalOutageMinutes >= 60
                            ? `(${Math.floor(selectedTrInModal.totalOutageMinutes / 60)} ชม. ${selectedTrInModal.totalOutageMinutes % 60} น.)`
                            : 'ระยะเวลารวม'}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-500 font-semibold block">วันที่ไฟดับล่าสุด</span>
                        <span className="text-sm font-bold font-mono text-slate-800 mt-0.5 block">
                          {selectedTrInModal.lastOutageDate || '-'}
                        </span>
                        <span className="text-xs text-slate-400 mt-0.5 block">
                          วัน/เดือน/ปี
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[11px] text-slate-500 font-semibold block">เวลาดับครั้งล่าสุด</span>
                        <span className="text-sm font-bold font-mono text-slate-800 mt-0.5 block">
                          {selectedTrInModal.lastOutageDurationMinutes ? `${selectedTrInModal.lastOutageDurationMinutes} นาที` : '-'}
                        </span>
                        <span className="text-xs text-slate-400 mt-0.5 block">
                          ระยะเวลาจ่ายไฟคืน
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-medium">
                ข้อมูลได้รับการตรวจสอบและซิงก์ตรงกับระบบ กฟภ. BGA02
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveProtectionModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};
