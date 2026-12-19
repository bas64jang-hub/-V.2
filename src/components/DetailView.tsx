import React, { useMemo, useState } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { Transformer, TransformerIncidentLog } from '../types';
import { calculateDistanceKm, formatDistance, getTravelEstimate } from '../lib/geoUtils';
import {
  MapPin,
  Compass,
  Navigation,
  Zap,
  ShieldCheck,
  Copy,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Calendar,
  User,
  Users,
  Search,
  Save,
  X,
  ClipboardCheck,
  Thermometer,
  Droplet,
  Layers,
} from 'lucide-react';

type ModalSubTab = 'info' | 'incidents' | 'specs';

export const DetailView: React.FC = () => {
  const {
    transformers,
    setSelectedId,
    showToast,
    triggerSync,
    setSelectedLineCutoutId,
    setActiveTab,
    userLocation,
    isLocating,
    openNearbyModal,
    createInspectionForTransformer,
    getIncidentsForTransformer,
    getActiveMismatchNotice,
    openIncidentModalForTransformer,
    saveTransformerIncident,
    saveTransformer,
    transformerIncidents,
  } = useTransformers();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'normal' | 'warning' | 'critical'>('all');
  const [modalTransformerId, setModalTransformerId] = useState<string | null>(null);
  const [modalTab, setModalTab] = useState<ModalSubTab>('info');
  const [mapType, setMapType] = useState<'m' | 'k'>('m');
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [customerDraft, setCustomerDraft] = useState('');

  const modalTr = useMemo(
    () => (modalTransformerId ? transformers.find((t) => t.id === modalTransformerId) || null : null),
    [modalTransformerId, transformers]
  );

  // Summary metrics
  const totalKvaAll = useMemo(
    () => transformers.reduce((sum, t) => sum + (t.kva || 0), 0),
    [transformers]
  );
  const totalLoadKvaAll = useMemo(
    () => transformers.reduce((sum, t) => sum + (t.loadKva || 0), 0),
    [transformers]
  );
  const overallPercent = totalKvaAll > 0 ? (totalLoadKvaAll / totalKvaAll) * 100 : 0;

  const customerSummary = useMemo(() => {
    const filled = transformers.filter((t) => t.customerCount !== undefined).length;
    const total = transformers.reduce((sum, t) => sum + (t.customerCount || 0), 0);
    return { filled, total };
  }, [transformers]);

  const outageSummary = useMemo(() => {
    const outageEvents = (transformerIncidents || []).filter((i) => i.isPowerOutage !== false);
    const totalCount = outageEvents.reduce((sum, i) => sum + (i.outageCount || 1), 0);
    const totalMinutes = outageEvents.reduce((sum, i) => sum + (i.outageDurationMinutes || 0), 0);
    const affectedTr = new Set(outageEvents.map((i) => i.transformerId)).size;
    return { totalCount, totalMinutes, incidentCount: outageEvents.length, affectedTr };
  }, [transformerIncidents]);

  const statusCounts = useMemo(() => {
    let normal = 0;
    let warning = 0;
    let critical = 0;
    transformers.forEach((item) => {
      const c = item.percent > 90 || item.status === 'critical';
      const w = !c && (item.percent > 80 || item.status === 'warning');
      if (c) critical += 1;
      else if (w) warning += 1;
      else normal += 1;
    });
    return { all: transformers.length, normal, warning, critical };
  }, [transformers]);

  const filteredTransformers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transformers.filter((item) => {
      const c = item.percent > 90 || item.status === 'critical';
      const w = !c && (item.percent > 80 || item.status === 'warning');
      const statusOk =
        statusFilter === 'all' ||
        (statusFilter === 'critical' && c) ||
        (statusFilter === 'warning' && w) ||
        (statusFilter === 'normal' && !c && !w);
      if (!statusOk) return false;
      if (!q) return true;
      return (
        (item.id || '').toLowerCase().includes(q) ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.area || '').toLowerCase().includes(q) ||
        (item.poleId || '').toLowerCase().includes(q) ||
        (item.fuse || '').toLowerCase().includes(q)
      );
    });
  }, [transformers, searchQuery, statusFilter]);

  const openDetailModal = (unit: Transformer, tab: ModalSubTab = 'info') => {
    setSelectedId(unit.id);
    setModalTransformerId(unit.id);
    setModalTab(tab);
    setEditingCustomerId(null);
  };

  const startEditCustomer = (id: string, currentVal?: number) => {
    setEditingCustomerId(id);
    setCustomerDraft(currentVal !== undefined ? String(currentVal) : '');
  };

  const commitEditCustomer = (id: string) => {
    const trimmed = customerDraft.trim();
    const parsed =
      trimmed !== '' && !Number.isNaN(Number(trimmed))
        ? Math.max(0, Math.round(Number(trimmed)))
        : undefined;
    saveTransformer({ id, customerCount: parsed });
    setEditingCustomerId(null);
    showToast(
      parsed !== undefined
        ? `บันทึกจำนวนผู้ใช้ไฟฟ้า ${id}: ${parsed.toLocaleString()} ราย แล้ว`
        : `ล้างจำนวนผู้ใช้ไฟฟ้าของ ${id} แล้ว`,
      'CUSTOMER_COUNT_SAVED',
      'success'
    );
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`คัดลอก ${label} (${text}) เรียบร้อยแล้ว`, 'COPIED', 'success');
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-6 w-full">
      {/* Page Header Row — matching อุปกรณ์ป้องกันแรงสูง */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            BGA02 · ต.ป่าพลู · กฟภ.บ้านโฮ่ง จ.ลำพูน
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-slate-900 tracking-tight mt-0.5 leading-tight">
            ข้อมูลหม้อแปลงและแผนที่
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ดูข้อมูลหม้อแปลงทั้งหมด ค้นหาตามรหัสหรือพื้นที่ บันทึกจำนวนผู้ใช้ไฟ และเปิดนำทาง GPS
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={openNearbyModal}
            disabled={isLocating}
            className="h-9 px-3 rounded-lg bg-white hover:bg-emerald-50 text-[#006948] border border-emerald-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Compass className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>{isLocating ? 'กำลังค้นหา...' : 'หม้อแปลงใกล้ฉัน'}</span>
          </button>

          <button
            type="button"
            onClick={() => triggerSync()}
            className="h-9 px-3 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#006948]" />
            <span>รีเฟรช</span>
          </button>

          <button
            type="button"
            onClick={() => openIncidentModalForTransformer()}
            className="h-9 px-4 rounded-lg bg-[#006948] hover:bg-[#005238] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>บันทึกไฟดับ</span>
          </button>
        </div>
      </div>

      {/* Unified Summary Metrics Strip — crisp 1px grid on all breakpoints */}
      <div className="bg-slate-100 rounded-xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px overflow-hidden">
        <div className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            หม้อแปลงทั้งหมด
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {transformers.length}
            </span>
            <span className="text-xs text-slate-500">เครื่อง</span>
          </div>
          <span className="text-xs text-emerald-700 mt-1">
            แสดงครบทุกจุดติดตั้ง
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

        <div className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            ผู้ใช้ไฟฟ้ารวม
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-slate-900">
              {customerSummary.total.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">ราย</span>
          </div>
          <span className="text-xs text-slate-500 mt-1">
            ระบุแล้ว {customerSummary.filled}/{transformers.length} เครื่อง
          </span>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('reliability')}
          className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between text-left hover:bg-amber-50/40 transition-colors cursor-pointer group"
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
              · {outageSummary.totalMinutes} นาที
            </span>
          </div>
          <span className="text-xs text-slate-500 mt-1">
            {outageSummary.incidentCount} เหตุการณ์ · {outageSummary.affectedTr} TR
          </span>
        </button>

        <div className="bg-white p-3.5 sm:px-5 sm:py-4 flex flex-col justify-between col-span-2 sm:col-span-1">
          <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            สถานะหม้อแปลง
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold font-mono tabular-nums text-emerald-700">
              {statusCounts.normal}
            </span>
            <span className="text-xs text-emerald-700">ปกติ</span>
          </div>
          <span className="text-xs text-slate-500 mt-1">
            เฝ้าระวัง {statusCounts.warning} · วิกฤต {statusCounts.critical}
          </span>
        </div>
      </div>

      {/* Combined Toolbar: Search + Status Filter — matching อุปกรณ์ป้องกันแรงสูง */}
      <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหารหัสหม้อแปลง (เช่น TR41-001773), ชื่อ, เสา กฟภ., พื้นที่, ฟิวส์..."
            className="w-full h-9 pl-9 pr-8 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#006948]/25 focus:border-[#006948] focus:bg-white transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="ล้างคำค้นหา"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: `ทั้งหมด (${statusCounts.all})`, activeCls: 'bg-slate-900 text-white border-slate-900' },
              { id: 'normal', label: `ปกติ (${statusCounts.normal})`, activeCls: 'bg-[#006948] text-white border-[#006948]' },
              { id: 'warning', label: `เฝ้าระวัง (${statusCounts.warning})`, activeCls: 'bg-amber-600 text-white border-amber-600' },
              { id: 'critical', label: `วิกฤต (${statusCounts.critical})`, activeCls: 'bg-rose-600 text-white border-rose-600' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setStatusFilter(btn.id)}
              className={`h-9 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                statusFilter === btn.id
                  ? btn.activeCls
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section Title + 3-Column Transformer Cards Grid (matching อุปกรณ์ป้องกันแรงสูง) */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2 px-0.5">
          <h2 className="text-sm font-semibold text-slate-800">
            หม้อแปลงไฟฟ้าจำหน่าย ({filteredTransformers.length} เครื่อง)
          </h2>
          <span className="text-xs text-slate-500 hidden sm:inline">
            คลิกที่จำนวนผู้ใช้ไฟเพื่อกรอกได้ทันที หรือกดดูรายละเอียดเพื่อเปิดแผนที่
          </span>
        </div>

        {filteredTransformers.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            ไม่พบหม้อแปลงที่ตรงกับคำค้นหา "{searchQuery}"
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 min-[1380px]:grid-cols-3 gap-3.5 sm:gap-4">
            {filteredTransformers.map((unit) => {
              const isCrit = unit.percent > 90 || unit.status === 'critical';
              const isWarn = !isCrit && (unit.percent > 80 || unit.status === 'warning');
              const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(unit.lat)},${encodeURIComponent(unit.lng)}`;
              const unitIncidents = getIncidentsForTransformer(unit.id);
              const unitOutages = unitIncidents.filter((i) => i.isPowerOutage !== false);
              const unitOutageCount =
                unit.outageCount !== undefined
                  ? unit.outageCount
                  : unitOutages.reduce((acc, c) => acc + (c.outageCount || 1), 0);
              const mismatchNotice = getActiveMismatchNotice(unit.id);
              const isEditingThis = editingCustomerId === unit.id;

              return (
                <div
                  key={unit.id}
                  className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 hover:border-emerald-400/80 transition-colors flex flex-col justify-between group"
                >
                  <div className="flex flex-col gap-3.5">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-semibold text-base font-mono text-slate-900 group-hover:text-[#006948] transition-colors">
                            {unit.id}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs font-medium font-mono text-amber-800">
                            ฟิวส์ {unit.fuse}
                          </span>
                        </div>
                        <h3 className="font-medium text-sm text-slate-800 mt-1 leading-snug line-clamp-1">
                          {unit.name}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{unit.area}</span>
                        </p>
                      </div>

                      <span
                        className={`text-xs font-medium flex items-center gap-1 shrink-0 pt-0.5 ${
                          isCrit
                            ? 'text-rose-700'
                            : isWarn
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {isCrit || isWarn ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isCrit ? 'วิกฤต' : isWarn ? 'เฝ้าระวัง' : 'ปกติ'}</span>
                      </span>
                    </div>

                    {/* Key Metrics Row — hairline dividers, matching อุปกรณ์ป้องกันแรงสูง */}
                    <div className="grid grid-cols-3 divide-x divide-slate-100 py-3 border-y border-slate-100">
                      <div className="pr-2.5">
                        <span className="text-xs text-slate-500 block">พิกัด / โหลด</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5 block">
                          {unit.kva} kVA
                        </span>
                      </div>

                      <div className="px-2.5">
                        <span className="text-xs text-slate-500 block">ผู้ใช้ไฟ</span>
                        {isEditingThis ? (
                          <div className="flex items-center gap-1 mt-0.5">
                            <input
                              type="number"
                              min="0"
                              autoFocus
                              value={customerDraft}
                              onChange={(e) => setCustomerDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitEditCustomer(unit.id);
                                if (e.key === 'Escape') setEditingCustomerId(null);
                              }}
                              className="w-14 h-7 px-1.5 rounded border border-[#006948] bg-white text-right font-mono text-xs text-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitEditCustomer(unit.id)}
                              className="h-7 px-1.5 rounded bg-[#006948] text-white hover:bg-[#005238] cursor-pointer"
                              title="บันทึก"
                            >
                              <Save className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditCustomer(unit.id, unit.customerCount)}
                            className="text-left mt-0.5 block cursor-pointer hover:opacity-80"
                            title="คลิกเพื่อกรอกหรือแก้ไขจำนวนผู้ใช้ไฟฟ้า"
                          >
                            {unit.customerCount !== undefined ? (
                              <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                                {unit.customerCount.toLocaleString()} ราย
                              </span>
                            ) : (
                              <span className="text-xs font-medium text-[#006948] underline underline-offset-2">
                                กรอกจำนวน
                              </span>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="pl-2.5">
                        <span className="text-xs text-slate-500 block">ไฟดับสะสม</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 mt-0.5 block">
                          {unitOutageCount} ครั้ง
                        </span>
                      </div>
                    </div>

                    {/* Load Progress Bar */}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-500">
                          อัตราการจ่ายโหลด ({unit.loadKva} kVA)
                        </span>
                        <span
                          className={`font-mono tabular-nums font-semibold ${
                            isCrit ? 'text-rose-700' : isWarn ? 'text-amber-700' : 'text-slate-800'
                          }`}
                        >
                          {unit.percent}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isCrit ? 'bg-rose-600' : isWarn ? 'bg-amber-500' : 'bg-[#006948]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(4, unit.percent))}%` }}
                        />
                      </div>
                    </div>

                    {mismatchNotice && (
                      <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="truncate">
                          ฟิวส์ชั่วคราว {mismatchNotice.newFuseInstalled} (มาตรฐาน {mismatchNotice.standardFuse})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions Bar — matching อุปกรณ์ป้องกันแรงสูง */}
                  <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors py-1"
                      title="เปิดพิกัดเสาใน Google Maps"
                    >
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>เสา {unit.poleId}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => openDetailModal(unit, 'info')}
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
        )}
      </div>

      {/* CLEAN DETAIL MODAL — matching อุปกรณ์ป้องกันแรงสูง */}
      {modalTr && (() => {
        const kva = modalTr.kva || 0;
        const loadKva = modalTr.loadKva || 0;
        const percent = modalTr.percent || 0;
        const priVoltKv = modalTr.voltage.includes('33') ? 33 : 22;
        const priFla = kva > 0 ? (kva / (Math.sqrt(3) * priVoltKv)).toFixed(2) : '0.00';
        const secFla = kva > 0 ? ((kva * 1000) / (Math.sqrt(3) * 400)).toFixed(2) : '0.00';
        const rawPf = parseFloat(modalTr.pf) || 0.92;
        const pf = Math.max(0.1, Math.min(rawPf, 1.0));
        const activeKw = (loadKva * pf).toFixed(1);
        const reactiveKvar = (loadKva * Math.sin(Math.acos(pf))).toFixed(1);
        const isCrit = percent > 90 || modalTr.status === 'critical';
        const isWarn = !isCrit && (percent > 80 || modalTr.status === 'warning');
        const trIncidents = getIncidentsForTransformer(modalTr.id);
        const activeMismatch = getActiveMismatchNotice(modalTr.id);
        const outageEvents = trIncidents.filter((i) => i.isPowerOutage !== false);
        const totalOutageCount =
          modalTr.outageCount !== undefined
            ? modalTr.outageCount
            : outageEvents.reduce((acc, c) => acc + (c.outageCount || 1), 0);
        const totalOutageMinutes =
          modalTr.totalOutageMinutes !== undefined
            ? modalTr.totalOutageMinutes
            : outageEvents.reduce((acc, c) => acc + (c.outageDurationMinutes || 0), 0);
        const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(modalTr.lat || '18.3312')},${encodeURIComponent(modalTr.lng || '98.7708')}`;
        const embedMapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(modalTr.lat || '18.3312')},${encodeURIComponent(modalTr.lng || '98.7708')}&hl=th&z=16&t=${mapType}&output=embed`;
        const directionsUrl =
          userLocation && modalTr.lat && modalTr.lng
            ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${encodeURIComponent(modalTr.lat)},${encodeURIComponent(modalTr.lng)}&travelmode=driving`
            : mapsUrl;
        const userDistanceKm =
          userLocation && modalTr.lat && modalTr.lng
            ? calculateDistanceKm(
                userLocation.lat,
                userLocation.lng,
                parseFloat(modalTr.lat),
                parseFloat(modalTr.lng)
              )
            : null;
        const isEditingModalCustomer = editingCustomerId === modalTr.id;

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-5"
            onClick={() => setModalTransformerId(null)}
          >
            <div
              className="bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile Drag Handle */}
              <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-white">
                <div className="w-10 h-1 rounded-full bg-slate-300" />
              </div>

              {/* Modal Header */}
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-white">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-semibold text-base text-[#006948]">
                      {modalTr.id}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-xs font-medium text-amber-800">
                      ฟิวส์ {modalTr.fuse}
                    </span>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        isCrit
                          ? 'bg-rose-100 text-rose-700'
                          : isWarn
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-[#006948]'
                      }`}
                    >
                      {isCrit ? 'วิกฤต' : isWarn ? 'เฝ้าระวัง' : 'ปกติ'}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5 leading-snug">
                    {modalTr.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {modalTr.area} · เสา กฟภ. {modalTr.poleId}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setModalTransformerId(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer shrink-0"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tabs */}
              <div className="px-4 sm:px-5 pt-2.5 pb-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setModalTab('info')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                    modalTab === 'info'
                      ? 'bg-white text-slate-900 shadow-2xs border border-slate-200 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ข้อมูลหลักและแผนที่
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('incidents')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                    modalTab === 'incidents'
                      ? 'bg-white text-slate-900 shadow-2xs border border-slate-200 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  ประวัติไฟดับ ({trIncidents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModalTab('specs')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                    modalTab === 'specs'
                      ? 'bg-white text-slate-900 shadow-2xs border border-slate-200 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  รายละเอียดทางไฟฟ้า
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-4 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-4 sm:gap-5">
                {activeMismatch && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm">
                    <div className="flex items-start gap-2 text-amber-950">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold">
                          ฟิวส์ชั่วคราวไม่ตรงมาตรฐาน ({activeMismatch.newFuseInstalled} แทน {activeMismatch.standardFuse})
                        </div>
                        <div className="text-xs text-amber-900">{activeMismatch.futureActionNotice}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const restored: TransformerIncidentLog = {
                          ...activeMismatch,
                          status: 'resolved_standard',
                          isFuseMatchOriginal: true,
                          newFuseInstalled: activeMismatch.standardFuse,
                          verificationStatus: 'match',
                          verificationMessage: `เปลี่ยนฟิวส์ให้ตรงกับมาตรฐาน กฟภ. (${activeMismatch.standardFuse}) เรียบร้อยแล้ว`,
                          notes: `${activeMismatch.notes || ''} [เปลี่ยนฟิวส์กลับเป็นมาตรฐาน ${activeMismatch.standardFuse} แล้ว]`,
                          updatedAt: Date.now(),
                        };
                        saveTransformerIncident(restored);
                        showToast(
                          `บันทึกการเปลี่ยนฟิวส์ ${modalTr.id} กลับเป็นมาตรฐาน (${activeMismatch.standardFuse}) สำเร็จ`,
                          'STANDARD_RESTORED',
                          'success'
                        );
                      }}
                      className="h-8 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      เปลี่ยนเป็นมาตรฐานแล้ว
                    </button>
                  </div>
                )}

                {modalTab === 'info' && (
                  <>
                    {/* 4 Key Stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-slate-200 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/50 overflow-hidden">
                      <div className="p-3.5">
                        <span className="text-xs text-slate-500 block">ขนาดพิกัด</span>
                        <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                          {kva} kVA
                        </span>
                      </div>
                      <div className="p-3.5">
                        <span className="text-xs text-slate-500 block">โหลดปัจจุบัน</span>
                        <span className={`font-mono text-lg font-bold tabular-nums ${isCrit ? 'text-rose-700' : isWarn ? 'text-amber-700' : 'text-[#006948]'}`}>
                          {percent}%
                        </span>
                      </div>
                      <div className="p-3.5">
                        <span className="text-xs text-slate-500 block">ฟิวส์แรงสูง</span>
                        <span className="font-mono text-lg font-bold text-slate-900">
                          {modalTr.fuse}
                        </span>
                      </div>
                      <div className="p-3.5">
                        <span className="text-xs text-slate-500 block">ผู้ใช้ไฟฟ้า</span>
                        {isEditingModalCustomer ? (
                          <div className="flex items-center gap-1 mt-0.5">
                            <input
                              type="number"
                              min="0"
                              autoFocus
                              value={customerDraft}
                              onChange={(e) => setCustomerDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitEditCustomer(modalTr.id);
                                if (e.key === 'Escape') setEditingCustomerId(null);
                              }}
                              className="w-16 h-7 px-1.5 rounded border border-[#006948] bg-white text-right font-mono text-xs text-slate-900 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => commitEditCustomer(modalTr.id)}
                              className="h-7 px-1.5 rounded bg-[#006948] text-white cursor-pointer"
                            >
                              <Save className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditCustomer(modalTr.id, modalTr.customerCount)}
                            className="text-left cursor-pointer hover:opacity-80 mt-0.5 block"
                          >
                            {modalTr.customerCount !== undefined ? (
                              <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                                {modalTr.customerCount.toLocaleString()} ราย
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-[#006948] underline underline-offset-2">
                                + กรอกจำนวน
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">รหัสเสา กฟภ.</dt>
                        <dd className="font-mono font-semibold text-slate-900">{modalTr.poleId}</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">รูปแบบติดตั้ง</dt>
                        <dd className="font-medium text-slate-900 text-right">{modalTr.mountType}</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">พิกัด GPS</dt>
                        <dd className="flex items-center gap-1.5 font-mono font-semibold text-slate-900">
                          <span>{modalTr.lat}, {modalTr.lng}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(`${modalTr.lat}, ${modalTr.lng}`, 'พิกัด GPS')}
                            className="text-slate-400 hover:text-[#006948] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">จุดป้องกันต้นทาง</dt>
                        <dd>
                          <button
                            type="button"
                            onClick={() => {
                              if (modalTr.lineCutoutId) setSelectedLineCutoutId(modalTr.lineCutoutId);
                              setModalTransformerId(null);
                              setActiveTab('dashboard');
                            }}
                            className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#006948] hover:underline cursor-pointer"
                          >
                            <span>{modalTr.lineCutoutId || 'BGA02VF-158'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </dd>
                      </div>
                    </dl>

                    {userDistanceKm !== null && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-950 flex items-center gap-2">
                        <Navigation className="w-4 h-4 text-[#006948] shrink-0" />
                        <span>
                          ห่างจากตำแหน่งของคุณประมาณ <strong>{formatDistance(userDistanceKm)}</strong> ({getTravelEstimate(userDistanceKm)})
                        </span>
                      </div>
                    )}

                    {/* Map Embed */}
                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 flex flex-col">
                      <div className="px-3.5 py-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-[#006948]" />
                          ตำแหน่งบนแผนที่
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMapType('m')}
                            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                              mapType === 'm' ? 'bg-[#006948] text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            แผนที่ปกติ
                          </button>
                          <button
                            type="button"
                            onClick={() => setMapType('k')}
                            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                              mapType === 'k' ? 'bg-[#006948] text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            ดาวเทียม
                          </button>
                        </div>
                      </div>
                      <div className="w-full h-[260px] bg-slate-200">
                        <iframe
                          title={`Google Maps ${modalTr.id}`}
                          src={embedMapUrl}
                          className="w-full h-full border-0"
                          loading="lazy"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  </>
                )}

                {modalTab === 'incidents' && (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="text-sm text-slate-600">
                        ไฟดับสะสม: <strong className="font-mono text-slate-900">{totalOutageCount} ครั้ง</strong> ·{' '}
                        <strong className="font-mono text-slate-900">{totalOutageMinutes} นาที</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => openIncidentModalForTransformer(modalTr.id)}
                        className="h-8 px-3 rounded-lg bg-[#006948] hover:bg-[#005238] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>บันทึกไฟดับ</span>
                      </button>
                    </div>

                    {trIncidents.length === 0 ? (
                      <div className="py-10 text-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                        ยังไม่มีประวัติเหตุการณ์ไฟดับสำหรับหม้อแปลง {modalTr.id}
                      </div>
                    ) : (
                      trIncidents.map((inc) => (
                        <div key={inc.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-mono font-semibold text-slate-900">{inc.id} · {inc.causeLabel}</span>
                            <span className="text-xs font-mono text-slate-500 inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {inc.incidentDate} {inc.incidentTime}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 flex flex-wrap gap-3">
                            <span>ดับ {inc.outageCount || 1} ครั้ง</span>
                            <span>{inc.outageDurationMinutes || 0} นาที</span>
                            {inc.affectedMetersCount !== undefined && <span>กระทบ {inc.affectedMetersCount.toLocaleString()} ราย</span>}
                            <span className="inline-flex items-center gap-1"><User className="w-3 h-3" /> {inc.linemanName}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {modalTab === 'specs' && (
                  <div className="flex flex-col gap-4">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">แรงดันระบบ</dt>
                        <dd className="font-mono font-semibold text-slate-900">{priVoltKv} kV / 400-230 V</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">เมนเบรกเกอร์ (MCCB)</dt>
                        <dd className="font-mono font-semibold text-slate-900">{modalTr.mccb || '-'}</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">กระแสแรงสูง (FLA {priVoltKv} kV)</dt>
                        <dd className="font-mono font-semibold text-slate-900">{priFla} A</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">กระแสแรงต่ำ (FLA 400 V)</dt>
                        <dd className="font-mono font-semibold text-[#006948]">{secFla} A</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">กำลังไฟฟ้าจริง / รีแอกทีฟ</dt>
                        <dd className="font-mono font-semibold text-slate-900">{activeKw} kW / {reactiveKvar} kVAR</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500">เพาเวอร์แฟกเตอร์ (PF)</dt>
                        <dd className="font-mono font-semibold text-slate-900">{pf} Lag</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500 inline-flex items-center gap-1.5">
                          <Thermometer className="w-4 h-4 text-amber-600" />
                          อุณหภูมิขดลวด
                        </dt>
                        <dd className="font-mono font-semibold text-slate-900">{modalTr.windingTemp ?? 54.2} °C</dd>
                      </div>
                      <div className="flex justify-between py-2 border-b border-slate-100">
                        <dt className="text-slate-500 inline-flex items-center gap-1.5">
                          <Droplet className="w-4 h-4 text-[#006948]" />
                          ระดับน้ำมันหม้อแปลง
                        </dt>
                        <dd className="font-mono font-semibold text-slate-900">{modalTr.oilLevel ?? 94.0} %</dd>
                      </div>
                    </dl>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <span className="text-xs text-slate-600">
                        อุปกรณ์ป้องกัน: Drop-out Cutout · Surge Arrester 21 kV · MCCB
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setModalTransformerId(null);
                          createInspectionForTransformer(modalTr.id);
                        }}
                        className="h-8 px-3 rounded-lg bg-white hover:bg-emerald-50 text-[#006948] border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>ตรวจบำรุงรักษา 19 รายการ</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-lg bg-[#006948] hover:bg-[#005238] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  <Navigation className="w-4 h-4" />
                  <span>นำทาง Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => setModalTransformerId(null)}
                  className="h-9 px-4 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
