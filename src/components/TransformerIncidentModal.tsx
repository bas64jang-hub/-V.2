import React, { useState, useEffect } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { TransformerIncidentLog, IncidentCause, IncidentResolutionStatus } from '../types';
import {
  PEA_STANDARD_FUSE_OPTIONS,
  INCIDENT_CAUSE_OPTIONS,
  getStandardPeaFuseForTransformer,
  validateReplacedFuse,
} from '../lib/peaFuseValidation';
import {
  calculateOutageDateTimeDiffMinutes,
  loadReliabilityConfig,
} from '../lib/reliability';
import {
  AlertTriangle,
  CheckCircle2,
  X,
  Zap,
  ShieldAlert,
  Clock,
  User,
  Wrench,
  FileText,
  HelpCircle,
  Sparkles,
  ArrowRight,
  Info,
} from 'lucide-react';

export const TransformerIncidentModal: React.FC = () => {
  const {
    isIncidentModalOpen,
    setIsIncidentModalOpen,
    incidentTargetTransformerId,
    transformers,
    saveTransformerIncident,
    editingIncident,
    currentUser,
  } = useTransformers();

  // Find the selected transformer
  const selectedTr =
    transformers.find((t) => t.id === incidentTargetTransformerId) ||
    transformers[0];

  // Derived values for the transformer
  const kva = selectedTr?.kva || 100;
  const voltKv = selectedTr?.voltage?.includes('33') ? 33 : 22;
  const phase = selectedTr?.phase || 3;
  const originalFuse = selectedTr?.fuse || '6T';
  const standardFuse = getStandardPeaFuseForTransformer(kva, voltKv, phase);

  // Form State
  const [selectedTransformerId, setSelectedTransformerId] = useState<string>(
    selectedTr?.id || ''
  );
  const [incidentDate, setIncidentDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [incidentTime, setIncidentTime] = useState<string>(() =>
    new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
  );
  const [linemanName, setLinemanName] = useState<string>(
    currentUser?.name || 'นายประสิทธิ์ วงศ์วรรณ'
  );
  const [linemanEmpId, setLinemanEmpId] = useState<string>(
    currentUser?.empid || 'PEA-512044'
  );
  const [crewDept, setCrewDept] = useState<string>(
    currentUser?.dept || 'แผนกปฏิบัติการและบำรุงรักษา กฟภ.บ้านโฮ่ง'
  );
  const [ticketNumber, setTicketNumber] = useState<string>(() =>
    `1129-68-${Math.floor(10000 + Math.random() * 90000)}`
  );
  const [cause, setCause] = useState<IncidentCause>('fuse_blown_lightning');
  const [causeDetail, setCauseDetail] = useState<string>(
    'พายุฝนฟ้าคะนองรุนแรง ฟ้าผ่าใกล้เคียงทำให้ฟิวส์แรงสูงขาด'
  );
  const [symptoms, setSymptoms] = useState<string>(
    'กระบอกฟิวส์ดรอปเอาต์อ้าลงมา ไฟฟ้าดับในพื้นที่บริเวณโดยรอบ'
  );
  const [actionTaken, setActionTaken] = useState<string>(
    'เข้าตัดแยกวงจร ตรวจสอบบุชชิ่งและกับดักฟ้าผ่า เปลี่ยนฟิวส์ลิงก์ใหม่ และสับจ่ายไฟคืนระบบ'
  );
  const [newFuseInstalled, setNewFuseInstalled] = useState<string>(originalFuse);
  const [loadAmpAfter, setLoadAmpAfter] = useState<string>('45.0');
  const [voltageAfter, setVoltageAfter] = useState<string>('400');
  const [notes, setNotes] = useState<string>('');

  // Power Outage Event State (การบันทึกช่วงเวลาเหตุการณ์ไฟดับ จำนวนครั้งและระยะเวลา)
  const [isPowerOutage, setIsPowerOutage] = useState<boolean>(true);
  const [outageCount, setOutageCount] = useState<number>(1);
  const [outageStartTime, setOutageStartTime] = useState<string>('21:45');
  const [outageEndDate, setOutageEndDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [outageEndTime, setOutageEndTime] = useState<string>('23:15');
  const [outageDurationMinutes, setOutageDurationMinutes] = useState<number>(90);
  const [affectedMetersCount, setAffectedMetersCount] = useState<string>('');
  const [outageCategory, setOutageCategory] = useState<
    'fuse_trip' | 'emergency_cutoff' | 'weather_storm' | 'equipment_failure' | 'other'
  >('fuse_trip');

  // Format minutes to readable Thai duration text
  const formatDurationText = (mins: number) => {
    if (!mins || mins <= 0) return '0 นาที';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} นาที`;
    if (m === 0) return `${h} ชั่วโมง`;
    return `${h} ชม. ${m} นาที`;
  };

  // Auto calculate duration from start/end date & time changes
  const recalcDuration = (sDate: string, sTime: string, eDate: string, eTime: string) => {
    if (!sTime || !eTime) return;
    const mins = calculateOutageDateTimeDiffMinutes(sDate, sTime, eDate, eTime);
    setOutageDurationMinutes(mins);
  };

  const handleIncidentDateChange = (newStartDate: string) => {
    setIncidentDate(newStartDate);
    const nextEndDate = !outageEndDate || outageEndDate < newStartDate ? newStartDate : outageEndDate;
    setOutageEndDate(nextEndDate);
    recalcDuration(newStartDate, outageStartTime, nextEndDate, outageEndTime);
  };

  const handleStartTimeChange = (newStart: string) => {
    setOutageStartTime(newStart);
    recalcDuration(incidentDate, newStart, outageEndDate, outageEndTime);
  };

  const handleEndDateChange = (newEndDate: string) => {
    setOutageEndDate(newEndDate);
    recalcDuration(incidentDate, outageStartTime, newEndDate, outageEndTime);
  };

  const handleEndTimeChange = (newEnd: string) => {
    setOutageEndTime(newEnd);
    recalcDuration(incidentDate, outageStartTime, outageEndDate, newEnd);
  };

  // Sync state when editing or changing target transformer
  useEffect(() => {
    if (editingIncident) {
      setSelectedTransformerId(editingIncident.transformerId);
      setIncidentDate(editingIncident.incidentDate);
      setIncidentTime(editingIncident.incidentTime);
      setLinemanName(editingIncident.linemanName);
      setLinemanEmpId(editingIncident.linemanEmpId || '');
      setCrewDept(editingIncident.crewDept);
      setTicketNumber(editingIncident.ticketNumber || '');
      setCause(editingIncident.cause);
      setCauseDetail(editingIncident.causeDetail);
      setSymptoms(editingIncident.symptoms);
      setActionTaken(editingIncident.actionTaken);
      setNewFuseInstalled(editingIncident.newFuseInstalled);
      setLoadAmpAfter(editingIncident.loadAmpAfter ? editingIncident.loadAmpAfter.toString() : '');
      setVoltageAfter(editingIncident.voltageAfter ? editingIncident.voltageAfter.toString() : '');
      setNotes(editingIncident.notes || '');

      // Populate outage fields
      setIsPowerOutage(editingIncident.isPowerOutage !== false);
      setOutageCount(editingIncident.outageCount !== undefined ? editingIncident.outageCount : 1);
      setOutageStartTime(editingIncident.outageStartTime || editingIncident.incidentTime || '21:45');
      setOutageEndDate(editingIncident.outageEndDate || editingIncident.incidentDate || new Date().toISOString().split('T')[0]);
      setOutageEndTime(editingIncident.outageEndTime || '23:15');
      setOutageDurationMinutes(
        editingIncident.outageDurationMinutes !== undefined ? editingIncident.outageDurationMinutes : 90
      );
      setAffectedMetersCount(
        editingIncident.affectedMetersCount !== undefined ? editingIncident.affectedMetersCount.toString() : ''
      );
      setOutageCategory(editingIncident.outageCategory || 'fuse_trip');
    } else if (selectedTr) {
      setSelectedTransformerId(selectedTr.id);
      setNewFuseInstalled(selectedTr.fuse || '6T');
      setAffectedMetersCount(
        selectedTr.customerCount !== undefined ? String(selectedTr.customerCount) : ''
      );
      const todayStr = new Date().toISOString().split('T')[0];
      setIncidentDate(todayStr);
      setOutageEndDate(todayStr);
      setOutageStartTime(incidentTime || '21:45');
    }
  }, [editingIncident, selectedTr, isIncidentModalOpen]);

  if (!isIncidentModalOpen) return null;

  // Real-time verification calculation as technician chooses new fuse
  const currentTr = transformers.find((t) => t.id === selectedTransformerId) || selectedTr;
  const currentOrigFuse = currentTr?.fuse || originalFuse;
  const currentStdFuse = getStandardPeaFuseForTransformer(
    currentTr?.kva || kva,
    currentTr?.voltage?.includes('33') ? 33 : 22,
    currentTr?.phase || 3
  );

  const validationResult = validateReplacedFuse({
    originalFuse: currentOrigFuse,
    newFuseInstalled,
    standardFuse: currentStdFuse,
    transformerKva: currentTr?.kva,
    transformerName: currentTr?.name,
  });

  const selectedCauseObj = INCIDENT_CAUSE_OPTIONS.find((c) => c.id === cause) || INCIDENT_CAUSE_OPTIONS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const incidentId = editingIncident?.id || `INC-68-${Date.now().toString().slice(-5)}`;
    const status: IncidentResolutionStatus = validationResult.isMatchOriginal
      ? 'resolved_standard'
      : 'pending_standard_replacement';

    const newIncident: TransformerIncidentLog = {
      id: incidentId,
      transformerId: currentTr?.id || selectedTransformerId,
      transformerName: currentTr?.name || `หม้อแปลง ${selectedTransformerId}`,
      poleId: currentTr?.poleId || '1000001602',
      area: currentTr?.area || 'กฟภ.บ้านโฮ่ง จ.ลำพูน',
      feeder: currentTr?.lineCutoutName || 'BGA02',
      transformerKva: currentTr?.kva || 100,
      voltageKv: currentTr?.voltage?.includes('33') ? 33 : 22,
      incidentDate,
      incidentTime,
      linemanName,
      linemanEmpId,
      crewDept,
      ticketNumber,
      cause,
      causeLabel: selectedCauseObj.label,
      causeDetail,
      symptoms,
      actionTaken,
      originalFuse: currentOrigFuse,
      standardFuse: currentStdFuse,
      newFuseInstalled,
      fuseType: 'T',
      isFuseMatchOriginal: validationResult.isMatchOriginal,
      isFuseMatchStandard: validationResult.isMatchStandard,
      verificationStatus: validationResult.verificationStatus,
      verificationMessage: validationResult.verificationMessage,
      futureActionNotice: validationResult.futureActionNotice,
      loadAmpAfter: loadAmpAfter ? parseFloat(loadAmpAfter) : undefined,
      voltageAfter: voltageAfter ? parseFloat(voltageAfter) : undefined,
      status,
      // บันทึกข้อมูลช่วงเวลาเหตุการณ์ไฟดับ (สำหรับคำนวณ SAIFI / SAIDI)
      isPowerOutage,
      outageCount: isPowerOutage ? outageCount : 0,
      outageStartTime: isPowerOutage ? outageStartTime : undefined,
      outageEndDate: isPowerOutage ? outageEndDate : undefined,
      outageEndTime: isPowerOutage ? outageEndTime : undefined,
      outageDurationMinutes: isPowerOutage ? outageDurationMinutes : 0,
      affectedMetersCount: isPowerOutage && affectedMetersCount ? parseInt(affectedMetersCount, 10) : undefined,
      outageCategory: isPowerOutage ? outageCategory : undefined,
      notes,
      createdAt: editingIncident?.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    saveTransformerIncident(newIncident);
    setIsIncidentModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-xs overflow-y-auto"
      onClick={() => setIsIncidentModalOpen(false)}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Calm Header */}
        <div className="bg-white px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#006948] shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {editingIncident ? 'แก้ไขรายงานการเข้าทำงานเมื่อเกิดเหตุ' : 'บันทึกรายงานการเข้าทำงานเมื่อเกิดเหตุ'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                บันทึกการแก้ไขเหตุฉุกเฉิน ช่วงเวลาไฟฟ้าดับ และตรวจสอบขนาดฟิวส์ตามมาตรฐาน กฟภ.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsIncidentModalOpen(false)}
            className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto flex flex-col gap-5">
          {/* Section 1: Transformer & Incident Reference */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#006948]" />
                ข้อมูลหม้อแปลงและสถานที่เกิดเหตุ (Target Transformer)
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                แยกประวัติเฉพาะหม้อแปลงเครื่องนี้
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  เลือกหม้อแปลงที่เกิดเหตุ:
                </label>
                <select
                  value={selectedTransformerId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedTransformerId(nextId);
                    if (!editingIncident) {
                      const nextTr = transformers.find((t) => t.id === nextId);
                      setAffectedMetersCount(
                        nextTr?.customerCount !== undefined ? String(nextTr.customerCount) : ''
                      );
                    }
                  }}
                  className="w-full bg-white px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:ring-2 focus:ring-[#006948] focus:border-transparent outline-none cursor-pointer"
                >
                  {transformers.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.id} ({tr.kva} kVA - {tr.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  รหัสเสา / พื้นที่ติดตั้ง:
                </label>
                <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 font-medium text-slate-800 truncate">
                  เสา: <strong className="font-mono">{currentTr?.poleId}</strong> • {currentTr?.area}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  พิกัดไฟฟ้าหม้อแปลง:
                </label>
                <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 font-medium text-slate-800">
                  <strong className="text-[#006948]">{currentTr?.kva} kVA</strong> ({currentTr?.voltage || '22 kV'})
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Incident Time & Lineman Info */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                วันที่เข้าทำงาน:
              </label>
              <input
                type="date"
                required
                value={incidentDate}
                onChange={(e) => handleIncidentDateChange(e.target.value)}
                className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                เวลาเกิดเหตุ / เข้างาน:
              </label>
              <input
                type="text"
                required
                placeholder="21:45"
                value={incidentTime}
                onChange={(e) => setIncidentTime(e.target.value)}
                className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 font-mono font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                ช่างผู้ปฏิบัติงาน:
              </label>
              <input
                type="text"
                required
                value={linemanName}
                onChange={(e) => setLinemanName(e.target.value)}
                className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                เลขที่ใบสั่งงาน / แจ้งเหตุ 1129:
              </label>
              <input
                type="text"
                value={ticketNumber}
                onChange={(e) => setTicketNumber(e.target.value)}
                className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
              />
            </div>
          </div>

          {/* Section 2.5: Power Outage Details (การบันทึกเหตุการณ์ไฟดับ เป็นจำนวนครั้งและจำนวนเวลา) */}
          <div className="bg-gradient-to-r from-amber-50/90 via-orange-50/80 to-amber-50/90 p-4 sm:p-5 rounded-2xl border-2 border-amber-300 shadow-xs flex flex-col gap-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/80 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold shadow-2xs shrink-0">
                  <Zap className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-amber-950 flex items-center gap-1.5 flex-wrap">
                    <span>บันทึกเหตุการณ์ไฟฟ้าดับ (Power Outage &amp; Duration)</span>
                    <span className="text-xs font-mono px-2 py-0.2 rounded-full bg-amber-200 text-amber-900 font-extrabold">
                      PEA OUTAGE RECORD
                    </span>
                  </h3>
                  <p className="text-[11px] text-amber-800">
                    บันทึกจำนวนครั้งที่ไฟดับ และระยะเวลาไฟดับรวม (นาที/ชั่วโมง) เพื่อประเมินสถิติความมั่นคงระบบไฟฟ้า
                  </p>
                </div>
              </div>

              {/* Toggle switch for isPowerOutage */}
              <label className="inline-flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-xl border border-amber-300 shadow-2xs shrink-0">
                <input
                  type="checkbox"
                  checked={isPowerOutage}
                  onChange={(e) => setIsPowerOutage(e.target.checked)}
                  className="w-4 h-4 rounded text-[#006948] focus:ring-[#006948] accent-[#006948] cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-900">
                  {isPowerOutage ? '⚡ เกิดเหตุการณ์ไฟฟ้าดับ' : '⚪ ไม่เกิดไฟฟ้าดับ (ไฟไม่ดับ)'}
                </span>
              </label>
            </div>

            {isPowerOutage && (
              <div className="flex flex-col gap-3 text-xs animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Outage Count */}
                  <div className="bg-white p-3 rounded-xl border border-amber-200 flex flex-col justify-between">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      จำนวนครั้งที่ไฟดับ (Outage Count) *
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => setOutageCount((prev) => Math.max(1, prev - 1))}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center justify-center transition-colors cursor-pointer text-sm"
                        title="ลดจำนวนครั้ง"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={outageCount}
                        onChange={(e) => setOutageCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="flex-1 text-center font-mono font-bold text-base bg-amber-50/70 border border-amber-300 rounded-lg py-1 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setOutageCount((prev) => prev + 1)}
                        className="w-8 h-8 rounded-lg bg-[#006948] hover:bg-[#00573c] text-white font-bold flex items-center justify-center transition-colors cursor-pointer text-sm"
                        title="เพิ่มจำนวนครั้ง"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-xs text-slate-500 mt-1">
                      {outageCount === 1 ? 'ไฟดับ 1 ครั้ง' : `ไฟดับกระพริบ/ซ้ำ ${outageCount} ครั้ง`}
                    </span>
                  </div>

                  {/* Outage Start Time */}
                  <div className="bg-white p-3 rounded-xl border border-amber-200">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      เวลาเริ่มไฟฟ้าดับ:
                    </label>
                    <input
                      type="time"
                      value={outageStartTime}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                      className="w-full bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono font-bold text-slate-900 focus:bg-white focus:ring-1 focus:ring-amber-500 outline-none"
                    />
                    <span className="text-xs text-slate-500 mt-1 block">วันที่เริ่ม: {incidentDate || '-'}</span>
                  </div>

                  {/* Outage End Date & Time */}
                  <div className="bg-white p-3 rounded-xl border border-amber-200 flex flex-col gap-1.5">
                    <label className="block text-[11px] font-bold text-slate-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      วัน-เวลาจ่ายไฟคืนระบบ:
                    </label>
                    <input
                      type="date"
                      value={outageEndDate}
                      min={incidentDate}
                      onChange={(e) => handleEndDateChange(e.target.value)}
                      className="w-full bg-slate-50 px-2 py-1 rounded-lg border border-slate-200 font-mono text-[11px] text-slate-800 focus:bg-white focus:ring-1 focus:ring-emerald-500 outline-none"
                    />
                    <input
                      type="time"
                      value={outageEndTime}
                      onChange={(e) => handleEndTimeChange(e.target.value)}
                      className="w-full bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-mono font-bold text-slate-900 focus:bg-white focus:ring-1 focus:ring-emerald-500 outline-none"
                    />
                  </div>

                  {/* Duration in Minutes with formatted badge */}
                  <div className="bg-white p-3 rounded-xl border-2 border-amber-400/90 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-amber-950 mb-0.5">
                        ระยะเวลาไฟดับ (นาที) *
                      </label>
                      <span className="text-xs font-mono px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 font-bold">
                        {formatDurationText(outageDurationMinutes)}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="50000"
                      value={outageDurationMinutes}
                      onChange={(e) => setOutageDurationMinutes(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full bg-amber-50/50 px-2.5 py-1.5 rounded-lg border border-amber-300 font-mono font-black text-slate-900 text-base focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                    {/* Quick Duration Addition Chips */}
                    <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                      {[15, 30, 45, 60, 90, 120].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setOutageDurationMinutes(mins)}
                          className="text-xs font-mono px-1.5 py-0.5 rounded bg-slate-100 hover:bg-amber-200 text-slate-700 hover:text-amber-950 transition-colors cursor-pointer border border-slate-200"
                        >
                          {mins >= 60 ? `${mins / 60}ชม.` : `${mins}น.`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Secondary Row: Affected Meters & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      จำนวนผู้ใช้ไฟที่ได้รับผลกระทบ (ราย / มิเตอร์) *:
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="เช่น 50 ราย"
                      value={affectedMetersCount}
                      onChange={(e) => setAffectedMetersCount(e.target.value)}
                      className="w-full bg-white px-3 py-1.5 rounded-xl border border-slate-300 font-mono text-slate-800 focus:ring-1 focus:ring-[#006948] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      ประเภทสาเหตุการดับ (Outage Category):
                    </label>
                    <select
                      value={outageCategory}
                      onChange={(e) => setOutageCategory(e.target.value as any)}
                      className="w-full bg-white px-3 py-1.5 rounded-xl border border-slate-300 text-slate-800 font-medium focus:ring-1 focus:ring-[#006948] outline-none cursor-pointer"
                    >
                      <option value="fuse_trip">ฟิวส์แรงสูงขาดตัดวงจร (Fuse Trip)</option>
                      <option value="weather_storm">สภาพอากาศ / พายุฝนฟ้าผ่า (Storm / Lightning)</option>
                      <option value="equipment_failure">อุปกรณ์ชำรุด / เสื่อมสภาพ (Equipment Failure)</option>
                      <option value="emergency_cutoff">ดับฉุกเฉินเพื่อความปลอดภัย (Safety Cutoff)</option>
                      <option value="other">เหตุสุดวิสัย / อื่นๆ (Other)</option>
                    </select>
                  </div>
                </div>

                {/* Live SAIFI / SAIDI Impact Preview for Tambon Pa Phlu */}
                {(() => {
                  const cfg = loadReliabilityConfig();
                  const affected = Math.max(0, parseInt(affectedMetersCount, 10) || 0);
                  const ci = Math.max(0, outageCount) * affected;
                  const cmi = Math.max(0, outageDurationMinutes) * affected;
                  const saifiImpact = ci / Math.max(1, cfg.totalCustomers);
                  const saidiImpact = cmi / Math.max(1, cfg.totalCustomers);
                  return (
                    <div className="mt-1 px-4 py-3 rounded-xl bg-white border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-slate-700">
                        ผลกระทบต่อดัชนี ต.ป่าพลู (ผู้ใช้ไฟฟ้าทั้งหมด {cfg.totalCustomers.toLocaleString()} ราย):
                      </span>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
                        <span className="text-[#006948] font-bold">
                          SAIFI +{saifiImpact.toFixed(4)} ครั้ง/ปี
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="text-amber-800 font-bold">
                          SAIDI +{saidiImpact.toFixed(3)} นาที
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Section 3: Incident Cause & Symptoms */}
          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                สาเหตุของเหตุการณ์ (Incident Cause):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {INCIDENT_CAUSE_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCause(item.id);
                      setCauseDetail(item.description);
                    }}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                      cause === item.id
                        ? 'border-[#006948] bg-emerald-50 text-slate-900 ring-2 ring-[#006948]/20 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="text-xs text-slate-500 font-normal line-clamp-1">
                      {item.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  อาการ / สิ่งที่ตรวจพบหน้างาน:
                </label>
                <textarea
                  rows={2}
                  required
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="เช่น กระบอกฟิวส์ดรอปเอาต์อ้าลงมา 2 เฟส ไฟฟ้าดับทั้งซอย..."
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  งานแก้ไขที่ดำเนินการ (Action Taken):
                </label>
                <textarea
                  rows={2}
                  required
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="เช่น ตรวจสอบความปลอดภัย เปลี่ยนฟิวส์ลิงก์แรงสูง สับจ่ายไฟคืนระบบ..."
                  className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none resize-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: HERO SECTION - Fuse Replacement & Real-Time System Verification */}
          <div className="p-4 sm:p-5 rounded-2xl bg-linear-to-br from-slate-50 via-emerald-50/20 to-teal-50/30 border-2 border-emerald-500/30 shadow-xs flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-[#006948]" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  การเปลี่ยนฟิวส์และการตรวจสอบมาตรฐานอัตโนมัติ (Fuse Validation)
                </h3>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#006948] border border-emerald-200 self-start sm:self-auto">
                ระบบตรวจสอบความตรงกันของฟิวส์
              </span>
            </div>

            {/* Symmetrical 3-Column Fuse Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Box 1: Original Fuse */}
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-slate-400">
                    ขนาดฟิวส์เดิมของหม้อแปลง
                  </span>
                  <div className="font-mono text-2xl font-black text-slate-900 mt-1">
                    {currentOrigFuse}
                  </div>
                </div>
                <div className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                  <span>ตามฐานข้อมูลระบบเดิม</span>
                </div>
              </div>

              {/* Box 2: PEA Standard Fuse */}
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-slate-400">
                    ขนาดฟิวส์มาตรฐาน กฟภ. แนะนำ
                  </span>
                  <div className="font-mono text-2xl font-black text-[#006948] mt-1">
                    {currentStdFuse}
                  </div>
                </div>
                <div className="mt-2 text-xs text-[#006948] font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>เกณฑ์ กฟภ. ({currentTr?.kva} kVA {currentTr?.voltage || '22kV'})</span>
                </div>
              </div>

              {/* Box 3: New Fuse Input (CRITICAL USER REQUIREMENT) */}
              <div className="p-3.5 bg-white rounded-xl border-2 border-[#006948] shadow-xs flex flex-col justify-between">
                <div>
                  <label htmlFor="newFuseInput" className="block text-xs uppercase font-extrabold text-[#006948] flex items-center gap-1">
                    <span>ขนาดฟิวส์ที่เปลี่ยนใหม่</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      id="newFuseInput"
                      type="text"
                      required
                      placeholder="เช่น 6T, 15T, 25T"
                      value={newFuseInstalled}
                      onChange={(e) => setNewFuseInstalled(e.target.value)}
                      className="w-full font-mono text-2xl font-black text-slate-900 bg-emerald-50/50 px-2 py-1 rounded-lg border border-emerald-300 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
                    />
                  </div>
                </div>

                {/* Quick Selection Pills */}
                <div className="mt-2.5">
                  <span className="text-xs text-slate-400 block mb-1">เลือกขนาดพิกัดด่วน:</span>
                  <div className="flex flex-wrap gap-1">
                    {['2T', '3T', '5T', '6T', '8T', '10T', '15T', '20T', '25T', '40T', '50T'].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setNewFuseInstalled(size)}
                        className={`px-1.5 py-0.5 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                          newFuseInstalled === size
                            ? 'bg-[#006948] text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* LIVE SYSTEM AUTOMATED VERIFICATION BANNER (USER REQUIREMENT) */}
            <div
              className={`p-4 rounded-xl border-2 transition-all duration-300 flex flex-col gap-2 ${
                validationResult.isMatchOriginal
                  ? 'bg-emerald-50/90 border-emerald-500 text-emerald-950'
                  : 'bg-amber-50 border-amber-500 text-amber-950 shadow-md ring-2 ring-amber-400/20'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    validationResult.isMatchOriginal
                      ? 'bg-emerald-600 text-white'
                      : 'bg-amber-600 text-white animate-bounce'
                  }`}
                >
                  {validationResult.isMatchOriginal ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold">
                      {validationResult.isMatchOriginal
                        ? 'ผลการตรวจสอบ: ฟิวส์ที่เปลี่ยนใหม่ตรงกับฟิวส์เดิมและมาตรฐาน กฟภ.'
                        : 'ผลการตรวจสอบ: ฟิวส์ที่เปลี่ยนใหม่ไม่ตรงกับฟิวส์เดิม / มาตรฐาน กฟภ.'}
                    </h4>
                    <span
                      className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${
                        validationResult.isMatchOriginal
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-amber-200 text-amber-900 border border-amber-300'
                      }`}
                    >
                      {validationResult.isMatchOriginal ? 'FUSE MATCHED' : 'FUSE MISMATCH DETECTED'}
                    </span>
                  </div>

                  <p className="text-xs mt-1 leading-relaxed">
                    {validationResult.verificationMessage}
                  </p>

                  {/* MANDATORY PROMPT REQUIREMENT: If not matching, show directive for future repairs */}
                  {!validationResult.isMatchOriginal && (
                    <div className="mt-2.5 p-3 rounded-lg bg-white/90 border border-amber-300 text-xs text-amber-900 flex flex-col gap-1 shadow-2xs">
                      <div className="flex items-center gap-1.5 font-bold text-amber-950">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>ข้อสั่งการและคำเตือนสำหรับงานในอนาคต (Future Maintenance Directive):</span>
                      </div>
                      <p className="font-semibold text-slate-900 text-xs sm:text-sm pl-5 bg-amber-100/60 py-1 px-2 rounded border border-amber-200">
                        "{validationResult.futureActionNotice}"
                      </p>
                      <p className="text-[11px] text-slate-600 pl-5 mt-0.5">
                        ระบบจะทำการบันทึกและแสดงแบนเนอร์แจ้งเตือนหม้อแปลงเครื่องนี้ เพื่อให้ทีมงานที่มาซ่อมแซมหรือบำรุงรักษาในครั้งต่อไปเปลี่ยนฟิวส์กลับเป็นขนาด <strong>{currentStdFuse}</strong> ตามมาตรฐาน กฟภ. ทันที
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 5: Post-Energization Readings & Optional Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                กระแสโหลดวัดซ้ำหลังสับจ่ายไฟ (A):
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="48.5"
                value={loadAmpAfter}
                onChange={(e) => setLoadAmpAfter(e.target.value)}
                className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                แรงดันไฟฟ้าทดสอบ (V):
              </label>
              <input
                type="number"
                step="1"
                placeholder="400"
                value={voltageAfter}
                onChange={(e) => setVoltageAfter(e.target.value)}
                className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 font-mono text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                หมายเหตุเพิ่มเติม:
              </label>
              <input
                type="text"
                placeholder="เช่น ใส่ฟิวส์ชั่วคราวเพราะฝนตกหนัก..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:bg-white focus:ring-2 focus:ring-[#006948] outline-none"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 shrink-0">
            <div className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#006948] shrink-0" />
              <span>
                บันทึกผูกกับหม้อแปลง <strong className="text-slate-900 font-mono">{currentTr?.id}</strong> โดยอัตโนมัติ
              </span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setIsIncidentModalOpen(false)}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-semibold transition-colors cursor-pointer min-h-[42px]"
              >
                ยกเลิก
              </button>

              <button
                type="submit"
                className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-[#006948] hover:bg-[#005238] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[42px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>บันทึกรายงานการเข้าทำงาน</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
