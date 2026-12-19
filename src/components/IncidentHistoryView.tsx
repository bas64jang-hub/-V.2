import React, { useState } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { TransformerIncidentLog } from '../types';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  User,
  Zap,
  Calendar,
  FileText,
  Download,
  BarChart3,
  Pencil,
} from 'lucide-react';

export const IncidentHistoryView: React.FC = () => {
  const {
    transformers,
    transformerIncidents,
    deleteTransformerIncident,
    saveTransformerIncident,
    openIncidentModalForTransformer,
    setEditingIncident,
    setIncidentTargetTransformerId,
    setIsIncidentModalOpen,
    setSelectedId,
    setActiveTab,
    showToast,
  } = useTransformers();

  const [filterTransformerId, setFilterTransformerId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'mismatch' | 'standard' | 'outage'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleEditIncident = (inc: TransformerIncidentLog) => {
    setIncidentTargetTransformerId(inc.transformerId);
    setEditingIncident(inc);
    setIsIncidentModalOpen(true);
  };

  // Count incidents with mismatch
  const mismatchCount = transformerIncidents.filter(
    (inc) => inc.status === 'pending_standard_replacement' || !inc.isFuseMatchOriginal
  ).length;

  // Power Outage Statistics Aggregation (การบันทึกเหตุการณ์ไฟดับ เป็นจำนวนครั้งและจำนวนเวลา)
  const outageStats = React.useMemo(() => {
    let totalCount = 0;
    let totalMinutes = 0;
    let incidentOutageCount = 0;
    const trOutageMap: Record<string, { count: number; minutes: number; name: string }> = {};

    transformerIncidents.forEach((inc) => {
      if (inc.isPowerOutage !== false) {
        incidentOutageCount += 1;
        const count = inc.outageCount !== undefined ? inc.outageCount : 1;
        const mins = inc.outageDurationMinutes !== undefined ? inc.outageDurationMinutes : 0;
        totalCount += count;
        totalMinutes += mins;

        if (!trOutageMap[inc.transformerId]) {
          trOutageMap[inc.transformerId] = { count: 0, minutes: 0, name: inc.transformerName };
        }
        trOutageMap[inc.transformerId].count += count;
        trOutageMap[inc.transformerId].minutes += mins;
      }
    });

    let topTrId = '-';
    let topTrCount = 0;
    let topTrName = '';
    Object.entries(trOutageMap).forEach(([id, data]) => {
      if (data.count > topTrCount) {
        topTrCount = data.count;
        topTrId = id;
        topTrName = data.name;
      }
    });

    const avgMinutes = totalCount > 0 ? Math.round(totalMinutes / totalCount) : 0;

    return {
      totalCount,
      totalMinutes,
      incidentOutageCount,
      avgMinutes,
      topTrId,
      topTrCount,
      topTrName,
    };
  }, [transformerIncidents]);

  const formatDurationText = (mins: number) => {
    if (!mins || mins <= 0) return '0 นาที';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} นาที`;
    if (m === 0) return `${h} ชม.`;
    return `${h} ชม. ${m} นาที`;
  };

  // Filtered incidents
  const filteredIncidents = transformerIncidents.filter((inc) => {
    if (filterTransformerId !== 'all' && inc.transformerId !== filterTransformerId) {
      return false;
    }
    if (filterStatus === 'mismatch') {
      if (inc.status !== 'pending_standard_replacement' && inc.isFuseMatchOriginal) {
        return false;
      }
    } else if (filterStatus === 'standard') {
      if (!inc.isFuseMatchOriginal) return false;
    } else if (filterStatus === 'outage') {
      if (inc.isPowerOutage === false) return false;
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchTr = inc.transformerId.toLowerCase().includes(q);
      const matchName = inc.transformerName.toLowerCase().includes(q);
      const matchLineman = inc.linemanName.toLowerCase().includes(q);
      const matchTicket = (inc.ticketNumber || '').toLowerCase().includes(q);
      const matchCause = (inc.causeLabel || '').toLowerCase().includes(q);
      if (!matchTr && !matchName && !matchLineman && !matchTicket && !matchCause) {
        return false;
      }
    }
    return true;
  });

  // Action to mark standard fuse restored
  const handleMarkStandardRestored = (incident: TransformerIncidentLog) => {
    const updated: TransformerIncidentLog = {
      ...incident,
      status: 'resolved_standard',
      isFuseMatchOriginal: true,
      newFuseInstalled: incident.standardFuse,
      verificationStatus: 'match',
      verificationMessage: `✅ เปลี่ยนฟิวส์ให้ตรงกับมาตรฐาน กฟภ. (${incident.standardFuse}) เรียบร้อยแล้ว`,
      notes: `${incident.notes || ''} [บันทึกการแก้ไข: ช่างเข้าเปลี่ยนฟิวส์กลับเป็นขนาดมาตรฐาน ${incident.standardFuse} เรียบร้อยแล้ว เมื่อ ${new Date().toLocaleDateString('th-TH')}]`,
      updatedAt: Date.now(),
    };
    saveTransformerIncident(updated);
    showToast(
      `บันทึกการเปลี่ยนฟิวส์หม้อแปลง ${incident.transformerId} กลับเป็นขนาดมาตรฐาน (${incident.standardFuse}) สำเร็จ`,
      'STANDARD_RESTORED',
      'success'
    );
  };

  const handleExportCsv = () => {
    if (filteredIncidents.length === 0) {
      showToast('ไม่มีข้อมูลเหตุการณ์สำหรับส่งออก', 'NO_DATA', 'info');
      return;
    }

    const headers = [
      'รหัสเหตุการณ์',
      'รหัสหม้อแปลง',
      'ชื่อหม้อแปลง',
      'พื้นที่/สายป้อน',
      'วันที่เกิดเหตุ',
      'เวลาเกิดเหตุ',
      'เกิดไฟดับหรือไม่',
      'จำนวนครั้งไฟดับ(ครั้ง)',
      'เวลาเริ่มไฟดับ',
      'เวลาจ่ายไฟคืน',
      'ระยะเวลาไฟดับ(นาที)',
      'ผู้ใช้ไฟที่กระทบ(ราย)',
      'ประเภทสาเหตุ',
      'สาเหตุการดับ',
      'อาการที่พบ',
      'การแก้ไข',
      'ฟิวส์เดิม',
      'ฟิวส์มาตรฐาน',
      'ฟิวส์ที่เปลี่ยนใหม่',
      'สถานะความสอดคล้อง',
      'ช่างผู้ปฏิบัติงาน',
      'สังกัด',
      'เลขที่ใบสั่งงาน',
      'หมายเหตุ',
    ];

    const rows = filteredIncidents.map((inc) => [
      `"${inc.id}"`,
      `"${inc.transformerId}"`,
      `"${inc.transformerName?.replace(/"/g, '""') || ''}"`,
      `"${inc.area?.replace(/"/g, '""') || ''}"`,
      `"${inc.incidentDate}"`,
      `"${inc.incidentTime}"`,
      `"${inc.isPowerOutage !== false ? 'ใช่' : 'ไม่ใช่'}"`,
      `"${inc.outageCount !== undefined ? inc.outageCount : (inc.isPowerOutage !== false ? 1 : 0)}"`,
      `"${inc.outageStartTime || ''}"`,
      `"${inc.outageEndTime || ''}"`,
      `"${inc.outageDurationMinutes !== undefined ? inc.outageDurationMinutes : 0}"`,
      `"${inc.affectedMetersCount || 0}"`,
      `"${inc.outageCategory || ''}"`,
      `"${inc.causeDetail?.replace(/"/g, '""') || inc.causeLabel || ''}"`,
      `"${inc.symptoms?.replace(/"/g, '""') || ''}"`,
      `"${inc.actionTaken?.replace(/"/g, '""') || ''}"`,
      `"${inc.originalFuse || ''}"`,
      `"${inc.standardFuse || ''}"`,
      `"${inc.newFuseInstalled || ''}"`,
      `"${inc.isFuseMatchOriginal ? 'ตรงมาตรฐาน' : 'ไม่ตรงมาตรฐาน'}"`,
      `"${inc.linemanName?.replace(/"/g, '""') || ''}"`,
      `"${inc.crewDept?.replace(/"/g, '""') || ''}"`,
      `"${inc.ticketNumber || ''}"`,
      `"${inc.notes?.replace(/"/g, '""') || ''}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `PEA_Power_Outage_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('ดาวน์โหลดรายงานประวัติไฟดับ (CSV) สำเร็จ', 'EXPORT_SUCCESS', 'success');
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            ตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน · BGA02
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight mt-0.5 leading-tight">
            แจ้งประวัติเหตุการณ์ที่เข้าไปแก้ไขหน้างาน
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            บันทึกรายงานการเข้าแก้ไขหน้างาน การเปลี่ยนฟิวส์ และติดตามรายการที่ต้องปรับให้ตรงมาตรฐาน กฟภ.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('reliability')}
            className="h-10 px-3.5 rounded-xl bg-white hover:bg-emerald-50 text-[#006948] border border-emerald-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
            <span>ดูไฟดับ SAIFI / SAIDI</span>
          </button>

          <button
            type="button"
            onClick={() => openIncidentModalForTransformer()}
            className="h-10 px-4 rounded-xl bg-[#006948] hover:bg-[#005238] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>แจ้งเหตุแก้ไขหน้างาน</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-5 w-full">

      {/* Highlight Mismatch Banner if any */}
      {mismatchCount > 0 && (
        <div className="p-4 sm:p-5 bg-linear-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-400 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-amber-950">
                  มีหม้อแปลง {mismatchCount} เครื่องที่ฟิวส์ที่เปลี่ยนใหม่ไม่ตรงกับมาตรฐานเดิม
                </h3>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-900 border border-amber-300">
                  ต้องดำเนินการแก้ไขในอนาคต
                </span>
              </div>
              <p className="text-xs text-amber-900/90 mt-1 leading-relaxed">
                <strong>คำสั่งการสำหรับงานในอนาคต:</strong> ในอนาคตเมื่อทีมงานมาซ่อมแซมหรือบำรุงรักษาหม้อแปลง ให้เปลี่ยนฟิวส์ให้ตรงกับมาตรฐานจากข้อมูลระบบ กฟภ.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFilterStatus('mismatch')}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 self-stretch sm:self-auto transition-colors cursor-pointer"
          >
            กรองเฉพาะรายการที่ต้องแก้ไข ({mismatchCount})
          </button>
        </div>
      )}

      {/* Power Outage Overview KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Outage Count */}
        <div className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
              จำนวนครั้งที่ไฟดับรวม
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700">
              <Zap className="w-4 h-4 fill-current" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-mono font-black text-slate-900">
              {outageStats.totalCount}
            </span>
            <span className="text-xs text-slate-500 font-bold">ครั้ง</span>
          </div>
          <span className="text-xs text-amber-800 font-semibold mt-1">
            จาก {outageStats.incidentOutageCount} รายงานเหตุการณ์
          </span>
        </div>

        {/* Card 2: Total Duration */}
        <div className="bg-white p-4 rounded-2xl border border-emerald-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#006948]">
              ระยะเวลาไฟดับรวมสะสม
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center text-[#006948]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-xl sm:text-2xl font-mono font-black text-[#006948]">
              {formatDurationText(outageStats.totalMinutes)}
            </span>
          </div>
          <span className="text-xs text-slate-500 font-mono font-bold mt-1">
            รวม {outageStats.totalMinutes.toLocaleString()} นาที
          </span>
        </div>

        {/* Card 3: Avg Duration */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
              เฉลี่ยเวลาดับต่อครั้ง
            </span>
            <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-mono font-black text-slate-800">
              {outageStats.avgMinutes}
            </span>
            <span className="text-xs text-slate-500 font-bold">นาที/ครั้ง</span>
          </div>
          <span className="text-xs text-slate-500 font-semibold mt-1">
            {formatDurationText(outageStats.avgMinutes)} โดยเฉลี่ย
          </span>
        </div>

        {/* Card 4: Most Affected Transformer */}
        <div className="bg-white p-4 rounded-2xl border border-orange-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-900">
              หม้อแปลงที่ดับบ่อยสุด
            </span>
            <div className="w-7 h-7 rounded-lg bg-orange-100 flex items-center justify-center text-orange-700">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 truncate">
            <span className="text-base sm:text-lg font-mono font-black text-slate-900 truncate">
              {outageStats.topTrId}
            </span>
            <span className="text-xs font-bold text-orange-700">
              ({outageStats.topTrCount} ครั้ง)
            </span>
          </div>
          <span className="text-xs text-slate-500 truncate mt-1">
            {outageStats.topTrName || 'ไม่มีข้อมูล'}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          {/* Transformer Picker */}
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <Zap className="w-4 h-4 text-[#006948] shrink-0" />
            <label htmlFor="filterTrSelect" className="text-xs font-bold text-slate-700 shrink-0">เลือกหม้อแปลง:</label>
            <select
              id="filterTrSelect"
              value={filterTransformerId}
              onChange={(e) => setFilterTransformerId(e.target.value)}
              className="bg-white text-xs font-bold text-slate-900 py-1 px-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-[#006948] cursor-pointer flex-1 max-w-[240px] truncate"
            >
              <option value="all">หม้อแปลงทั้งหมด (Fleet Wide)</option>
              {transformers.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.id} ({tr.kva} kVA - {tr.name})
                </option>
              ))}
            </select>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl flex-wrap">
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterStatus === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ทั้งหมด ({transformerIncidents.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('outage')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                filterStatus === 'outage'
                  ? 'bg-amber-600 text-white shadow-xs font-bold'
                  : 'text-amber-800 hover:bg-amber-100/50'
              }`}
            >
              <span>⚡ เกิดไฟดับ</span>
              <span className="text-xs px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-900 font-bold">
                {outageStats.totalCount} ครั้ง
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('mismatch')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                filterStatus === 'mismatch'
                  ? 'bg-amber-500 text-white shadow-xs font-bold'
                  : 'text-amber-700 hover:bg-amber-100/50'
              }`}
            >
              <span>⚠️ รอแก้ไขฟิวส์</span>
              <span className="text-xs px-1.5 py-0.2 rounded-full bg-amber-200 text-amber-900 font-bold">
                {mismatchCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('standard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterStatus === 'standard'
                  ? 'bg-[#006948] text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ตรงมาตรฐาน
            </button>
          </div>
        </div>

        {/* Search Input & Export Button */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-[180px] sm:min-w-[240px] flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ค้นหาหม้อแปลง, ช่าง, เลขที่..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 focus:bg-white rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#006948]"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#006948] border border-slate-300 hover:border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-2xs"
            title="ส่งออกรายงานประวัติเหตุการณ์และสถิติไฟดับเป็นไฟล์ Excel (CSV)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ส่งออก CSV</span>
          </button>
        </div>
      </div>

      {/* Incident List */}
      {filteredIncidents.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 sm:p-12 border border-slate-200 text-center flex flex-col items-center justify-center gap-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">ไม่พบประวัติการเข้าทำงานตามเงื่อนไขที่เลือก</h3>
          <p className="text-xs text-slate-500 max-w-md">
            สามารถกดปุ่ม "เขียนรายงานเข้าทำงานเมื่อเกิดเหตุ" เพื่อบันทึกประวัติเหตุการณ์ใหม่ และให้ระบบตรวจสอบขนาดฟิวส์
          </p>
          <button
            type="button"
            onClick={() => openIncidentModalForTransformer()}
            className="mt-2 px-4 py-2 rounded-xl bg-[#006948] hover:bg-[#005137] text-white text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>เขียนรายงานเหตุการณ์แรก</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredIncidents.map((incident) => {
            const isMismatch = incident.status === 'pending_standard_replacement' || !incident.isFuseMatchOriginal;

            return (
              <div
                key={incident.id}
                className={`bg-white rounded-2xl p-4 sm:p-6 border transition-all shadow-xs flex flex-col gap-4 ${
                  isMismatch
                    ? 'border-amber-400 ring-1 ring-amber-400/30 bg-linear-to-b from-amber-50/20 to-white'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isMismatch
                          ? 'bg-amber-100 text-amber-700 border border-amber-300'
                          : 'bg-emerald-100 text-[#006948] border border-emerald-300'
                      }`}
                    >
                      {isMismatch ? (
                        <AlertTriangle className="w-5 h-5 text-amber-600" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 text-[#006948]" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(incident.transformerId);
                            setActiveTab('detail');
                          }}
                          className="text-sm sm:text-base font-bold text-slate-900 hover:text-[#006948] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span className="font-mono text-[#006948]">{incident.transformerId}</span>
                          <span>•</span>
                          <span>{incident.transformerName}</span>
                        </button>
                        <span
                          className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                            isMismatch
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-emerald-100 text-[#006948] border border-emerald-200'
                          }`}
                        >
                          {isMismatch
                            ? '⚠️ ฟิวส์รอเปลี่ยนให้ตรงมาตรฐาน'
                            : '✅ ฟิวส์ตรงมาตรฐาน กฟภ.'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span>เสา: <strong className="font-mono text-slate-700">{incident.poleId}</strong></span>
                        <span>•</span>
                        <span>{incident.area}</span>
                        <span>•</span>
                        <span>พิกัด: <strong className="text-[#006948] font-bold">{incident.transformerKva} kVA</strong> ({incident.voltageKv} kV)</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <span className="text-xs text-slate-500 flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <strong className="text-slate-800">{incident.incidentDate}</strong>
                      <span>เวลา {incident.incidentTime} น.</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleEditIncident(incident)}
                      className="p-1.5 text-slate-500 hover:text-[#006948] hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                      title="แก้ไขช่วงเวลาไฟดับและรายละเอียดเหตุการณ์"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteTransformerIncident(incident.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="ลบรายการประวัตินี้"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Power Outage Event Information Banner */}
                {incident.isPowerOutage !== false && (
                  <div className="bg-linear-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-xl p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold shrink-0 shadow-2xs">
                        <Zap className="w-4 h-4 fill-current" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-amber-950 flex items-center gap-1">
                            <span>ไฟฟ้าดับ:</span>
                            <strong className="text-base text-amber-900">{incident.outageCount || 1}</strong>
                            <span>ครั้ง</span>
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs sm:text-sm font-bold text-[#006948] flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            <span>ระยะเวลาดับ:</span>
                            <strong className="text-base">{formatDurationText(incident.outageDurationMinutes || 0)}</strong>
                            <span className="font-mono text-xs text-slate-500 font-normal">({incident.outageDurationMinutes || 0} นาที)</span>
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 flex items-center gap-2 mt-0.5 flex-wrap">
                          {incident.outageStartTime && (
                            <span>
                              ช่วงเวลา: <strong>{incident.incidentDate} {incident.outageStartTime} น.</strong>
                              {' – '}
                              <strong>
                                {incident.outageEndDate && incident.outageEndDate !== incident.incidentDate
                                  ? `${incident.outageEndDate} `
                                  : ''}
                                {incident.outageEndTime || '-'} น.
                              </strong>
                            </span>
                          )}
                          {incident.affectedMetersCount && (
                            <>
                              <span>•</span>
                              <span>ผู้ใช้ไฟที่กระทบ: <strong>{incident.affectedMetersCount} ราย</strong></span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white border border-amber-300 text-amber-900 font-bold shrink-0 shadow-2xs">
                      ⚡ OUTAGE RECORDED
                    </span>
                  </div>
                )}

                {/* Symmetrical 3-Column Fuse Specs Card */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                    <span className="text-xs uppercase font-bold text-slate-400">
                      ขนาดฟิวส์เดิมของหม้อแปลง
                    </span>
                    <div className="font-mono text-xl font-bold text-slate-800 mt-0.5">
                      {incident.originalFuse}
                    </div>
                    <span className="text-xs text-slate-500 mt-1">สเปกก่อนเกิดเหตุ</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                    <span className="text-xs uppercase font-bold text-slate-400">
                      ขนาดฟิวส์มาตรฐาน กฟภ.
                    </span>
                    <div className="font-mono text-xl font-bold text-[#006948] mt-0.5">
                      {incident.standardFuse}
                    </div>
                    <span className="text-xs text-[#006948] font-semibold mt-1">
                      ตามตารางเกณฑ์ กฟภ.
                    </span>
                  </div>

                  <div
                    className={`p-3 rounded-xl border flex flex-col justify-between ${
                      isMismatch
                        ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-300'
                        : 'bg-emerald-50/70 border-emerald-300'
                    }`}
                  >
                    <span className="text-xs uppercase font-bold text-slate-500">
                      ขนาดฟิวส์ที่เปลี่ยนใหม่
                    </span>
                    <div
                      className={`font-mono text-2xl font-black mt-0.5 ${
                        isMismatch ? 'text-amber-700' : 'text-[#006948]'
                      }`}
                    >
                      {incident.newFuseInstalled}
                    </div>
                    <span
                      className={`text-xs font-bold mt-1 ${
                        isMismatch ? 'text-amber-800' : 'text-emerald-700'
                      }`}
                    >
                      {isMismatch ? '⚠️ ไม่ตรงกับฟิวส์เดิม/มาตรฐาน' : '✅ ตรงกับฟิวส์เดิม'}
                    </span>
                  </div>
                </div>

                {/* System Directive Callout when Mismatched (MANDATORY REQUIREMENT) */}
                {isMismatch && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-400 text-xs text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-amber-950 flex items-center gap-1.5">
                          <span>คำเตือนจากระบบ &amp; ข้อสั่งการสำหรับงานในอนาคต:</span>
                        </div>
                        <p className="font-bold text-slate-900 mt-0.5 bg-amber-100/70 px-2 py-0.5 rounded border border-amber-300 inline-block">
                          "{incident.futureActionNotice || `ในอนาคตเมื่อมาซ่อมแซมให้เปลี่ยนฟิวส์ให้ตรงกับมาตรฐาน (${incident.standardFuse}) จากข้อมูลเว็บไซต์ กฟภ.`}"
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleMarkStandardRestored(incident)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 cursor-pointer shadow-2xs transition-colors flex items-center gap-1"
                      title="กดเมื่อทีมช่างได้ลงพื้นที่เปลี่ยนฟิวส์กลับเป็นขนาดมาตรฐานแล้ว"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>บันทึกเปลี่ยนฟิวส์ตรงมาตรฐานแล้ว ({incident.standardFuse})</span>
                    </button>
                  </div>
                )}

                {/* Incident Cause & Action Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/70">
                  <div>
                    <span className="font-bold text-slate-700 block mb-0.5">
                      สาเหตุและอาการที่ตรวจพบ:
                    </span>
                    <p className="text-slate-800 font-semibold">{incident.causeLabel}</p>
                    <p className="text-slate-600 mt-1 leading-relaxed">{incident.symptoms}</p>
                  </div>

                  <div>
                    <span className="font-bold text-slate-700 block mb-0.5">
                      งานแก้ไขที่ดำเนินการ:
                    </span>
                    <p className="text-slate-800 leading-relaxed">{incident.actionTaken}</p>
                    {incident.loadAmpAfter && (
                      <p className="text-[#006948] font-mono mt-1 font-semibold">
                        วัดกระแสโหลดหลังจ่ายไฟ: {incident.loadAmpAfter} A (แรงดัน {incident.voltageAfter || 400} V)
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer Lineman info */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>ผู้ปฏิบัติงาน: <strong className="text-slate-800">{incident.linemanName}</strong> ({incident.crewDept})</span>
                  </div>
                  {incident.ticketNumber && (
                    <span className="font-mono">
                      ใบสั่งงาน/แจ้งเหตุ: <strong className="text-slate-700">{incident.ticketNumber}</strong>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
