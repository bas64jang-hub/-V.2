import React, { useState, useMemo } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { QuickFieldLog, LineCutoutRecord, OperationalStatus, FieldPhoto } from '../types';
import { FieldPhotoUploader } from './FieldPhotoUploader';
import {
  X,
  Zap,
  Layers,
  Save,
  AlertTriangle,
  ClipboardCheck,
  User,
  Activity,
  Thermometer,
  Droplet,
  Clock,
  ShieldCheck,
} from 'lucide-react';

interface QuickFieldLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTargetType?: 'transformer' | 'linecutout';
  initialTargetId?: string;
}

export const QuickFieldLogModal: React.FC<QuickFieldLogModalProps> = ({
  isOpen,
  onClose,
  initialTargetType = 'transformer',
  initialTargetId,
}) => {
  const {
    transformers,
    lineCutouts,
    saveQuickFieldLog,
    saveLineCutoutRecord,
    currentUser,
    userRole,
    showToast,
  } = useTransformers();

  const [activeTab, setActiveTab] = useState<'transformer' | 'linecutout' | 'quick_issue'>(
    initialTargetType === 'linecutout' ? 'linecutout' : 'transformer'
  );

  // Field Photos state
  const [trPhotos, setTrPhotos] = useState<FieldPhoto[]>([]);
  const [lcPhotos, setLcPhotos] = useState<FieldPhoto[]>([]);
  const [issuePhotos, setIssuePhotos] = useState<FieldPhoto[]>([]);

  // Approval workflow state (Strictly Admin / Superadmin only)
  const isSuperOrAdmin = userRole === 'admin' || userRole === 'superadmin';
  const [directApprove, setDirectApprove] = useState<boolean>(isSuperOrAdmin);
  const [approverTitle, setApproverTitle] = useState<string>(
    userRole === 'superadmin' ? 'ซูเปอร์แอดมิน (Superadmin)' : 'ผู้ดูแลระบบ (Admin)'
  );

  React.useEffect(() => {
    setDirectApprove(isSuperOrAdmin);
    setApproverTitle(userRole === 'superadmin' ? 'ซูเปอร์แอดมิน (Superadmin)' : 'ผู้ดูแลระบบ (Admin)');
  }, [userRole, isSuperOrAdmin]);

  const defaultEngineer = currentUser?.name || 'นายสุรชัย มั่นจิตต์ (ช่างเทคนิค 5)';
  const [engineerName, setEngineerName] = useState(defaultEngineer);

  // --- TAB 1: TRANSFORMER STATE ---
  const [selectedTrId, setSelectedTrId] = useState<string>(() => {
    if (initialTargetType === 'transformer' && initialTargetId) {
      return initialTargetId;
    }
    return transformers[0]?.id || 'TR41-001773';
  });

  const selectedTransformer = useMemo(() => {
    return transformers.find((t) => t.id === selectedTrId) || transformers[0];
  }, [selectedTrId, transformers]);

  const [currentA, setCurrentA] = useState<string>('210');
  const [currentB, setCurrentB] = useState<string>('215');
  const [currentC, setCurrentC] = useState<string>('205');
  const [currentN, setCurrentN] = useState<string>('18');
  const [voltageAvg] = useState<string>('400');
  const [tempC, setTempC] = useState<string>('52');
  const [oilPercent, setOilPercent] = useState<string>('95');
  const [installedFuse, setInstalledFuse] = useState<string>(selectedTransformer?.fuse || '15T Type K');
  const [trStatus, setTrStatus] = useState<OperationalStatus>('normal');
  const [trNotes, setTrNotes] = useState<string>('ตรวจสอบวัดค่ากระแสประจำรอบ โหลดสมดุลปกติ อุณหภูมิอยู่ในเกณฑ์ปลอดภัย');

  React.useEffect(() => {
    if (selectedTransformer) {
      setInstalledFuse(selectedTransformer.fuse || '15T Type K');
      if (selectedTransformer.windingTemp) setTempC(selectedTransformer.windingTemp.toString());
      if (selectedTransformer.oilLevel) setOilPercent(selectedTransformer.oilLevel.toString());
    }
  }, [selectedTransformer?.id]);

  const calcMetrics = useMemo(() => {
    const ia = parseFloat(currentA) || 0;
    const ib = parseFloat(currentB) || 0;
    const ic = parseFloat(currentC) || 0;
    const v = parseFloat(voltageAvg) || 400;
    const iAvg = (ia + ib + ic) / 3;

    const calcKva = Math.round(((Math.sqrt(3) * v * iAvg) / 1000) * 10) / 10;
    const ratedKva = selectedTransformer?.kva || 250;
    const percent = ratedKva > 0 ? Math.round((calcKva / ratedKva) * 100 * 10) / 10 : 0;

    const maxDev = Math.max(Math.abs(ia - iAvg), Math.abs(ib - iAvg), Math.abs(ic - iAvg));
    const unbalancePercent = iAvg > 0 ? Math.round((maxDev / iAvg) * 100 * 10) / 10 : 0;

    return {
      calcKva,
      percent,
      unbalancePercent,
      iAvg: Math.round(iAvg * 10) / 10,
    };
  }, [currentA, currentB, currentC, voltageAvg, selectedTransformer]);

  // --- TAB 2: LINE CUTOUT STATE ---
  const [selectedLcId, setSelectedLcId] = useState<string>(() => {
    if (initialTargetType === 'linecutout' && initialTargetId) {
      return initialTargetId;
    }
    return lineCutouts[0]?.id || 'LC-01';
  });

  const selectedCutout = useMemo(() => {
    return lineCutouts.find((lc) => lc.id === selectedLcId) || lineCutouts[0];
  }, [selectedLcId, lineCutouts]);

  const [lcActionType, setLcActionType] = useState<
    'calculation_audit' | 'fuse_replacement' | 'routine_survey' | 'emergency_repair'
  >('fuse_replacement');
  const [lcInstalledBefore, setLcInstalledBefore] = useState<string>(selectedCutout?.installedFuse || '25T');
  const [lcInstalledAfter, setLcInstalledAfter] = useState<string>(selectedCutout?.installedFuse || '40T');
  const [lcDiversity, setLcDiversity] = useState<number>(0.8);
  const [lcMultiplier, setLcMultiplier] = useState<number>(1.75);
  const [lcMeasuredCurrent, setLcMeasuredCurrent] = useState<string>('16.8');
  const [lcNotes, setLcNotes] = useState<string>(
    'บันทึกค่าผลการตรวจสอบฟิวส์ตัดไลน์สายสาขา ปรับขนาดฟิวส์ลิงก์ให้สอดคล้องกับโหลดจริง'
  );

  React.useEffect(() => {
    if (selectedCutout) {
      setLcInstalledBefore(selectedCutout.installedFuse);
      setLcInstalledAfter(selectedCutout.installedFuse);
      setLcDiversity(selectedCutout.diversityFactor || 0.8);
      setLcMultiplier(selectedCutout.multiplier || 1.75);
    }
  }, [selectedCutout?.id]);

  // --- TAB 3: QUICK ISSUE STATE ---
  const [issueType, setIssueType] = useState<string>('เสียงอาร์ก / โคโรนาผิดปกติ');
  const [issueTargetId, setIssueTargetId] = useState<string>(selectedTrId);
  const [issueSeverity, setIssueSeverity] = useState<OperationalStatus>('warning');
  const [issueNotes, setIssueNotes] = useState<string>('พบเสียงอาร์กบริเวณดรอปเอาต์ฟิวส์และขั้วต่อแรงสูงช่วงมีความชื้น');

  if (!isOpen) return null;

  const handleSaveTransformerLog = () => {
    if (!selectedTransformer) return;

    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const nowFull = `${today} ${nowTime}`;
    const logId = `QFL-${Date.now().toString().slice(-6)}`;
    const isApproved = directApprove && isSuperOrAdmin;

    const newLog: QuickFieldLog = {
      id: logId,
      targetType: 'transformer',
      targetId: selectedTransformer.id,
      targetName: selectedTransformer.name,
      poleId: selectedTransformer.poleId,
      timestamp: Date.now(),
      dateText: today,
      timeText: nowTime,
      engineerName: engineerName.trim() || 'ช่างเทคนิค กฟภ.',
      currentA: parseFloat(currentA) || 0,
      currentB: parseFloat(currentB) || 0,
      currentC: parseFloat(currentC) || 0,
      currentN: parseFloat(currentN) || 0,
      voltageAvg: parseFloat(voltageAvg) || 400,
      loadKva: calcMetrics.calcKva,
      loadPercent: calcMetrics.percent,
      tempC: parseFloat(tempC) || 50,
      oilPercent: parseFloat(oilPercent) || 95,
      installedFuse,
      status: trStatus,
      notes: trNotes.trim(),
      images: trPhotos,
      approvalStatus: isApproved ? 'approved' : 'pending',
      approvedBy: isApproved ? (currentUser?.name || 'ผู้ดูแลระบบ กฟภ.') : undefined,
      approverRole: isApproved ? approverTitle : undefined,
      approvedAt: isApproved ? nowFull : undefined,
      approvalNotes: isApproved
        ? 'ตรวจสอบหลักฐานภาพถ่ายหน้างานและอนุมัติเผยแพร่สาธารณะทันที'
        : 'รอการตรวจสอบและอนุมัติจากผู้ดูแลระบบ',
      publicBroadcast: isApproved,
      broadcastAt: isApproved ? nowFull : undefined,
    };

    saveQuickFieldLog(newLog);
    onClose();
  };

  const handleSaveLineCutoutRecord = () => {
    if (!selectedCutout) return;

    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const recordId = `LCR-${Date.now().toString().slice(-6)}`;

    const connectedTransformers = transformers.filter((t) => t.lineCutoutId === selectedCutout.id);
    const totalConnectedKva = connectedTransformers.reduce((sum, t) => sum + t.kva, 0);
    const totalLoadKva = connectedTransformers.reduce((sum, t) => sum + t.loadKva, 0);

    const newRecord: LineCutoutRecord = {
      id: recordId,
      cutoutId: selectedCutout.id,
      cutoutName: selectedCutout.name,
      poleId: selectedCutout.poleId,
      feeder: selectedCutout.feeder,
      voltage: selectedCutout.voltage,
      recordedAt: Date.now(),
      recordedDate: today,
      recordedTime: nowTime,
      engineerName: engineerName.trim() || 'วิศวกรไฟฟ้า กฟภ.',
      installedFuseBefore: lcInstalledBefore,
      recommendedFuse: lcInstalledAfter,
      installedFuseAfter: lcInstalledAfter,
      statusVsInstalled: lcInstalledAfter !== lcInstalledBefore ? 'undersized' : 'optimal',
      totalTransformersCount: connectedTransformers.length,
      totalConnectedKva: totalConnectedKva || 750,
      totalLoadKva: totalLoadKva || 450,
      actualLoadCurrent: parseFloat(lcMeasuredCurrent) || 15.5,
      sizingCurrent: (parseFloat(lcMeasuredCurrent) || 15.5) * lcMultiplier,
      diversityFactor: lcDiversity,
      multiplier: lcMultiplier,
      fuseType: lcInstalledAfter.includes('K') ? 'K' : 'T',
      actionType: lcActionType,
      notes: lcNotes.trim(),
    };

    saveLineCutoutRecord(newRecord);
    onClose();
  };

  const handleSaveIssue = () => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const nowFull = `${today} ${nowTime}`;
    const logId = `ISSUE-${Date.now().toString().slice(-6)}`;
    const isApproved = directApprove && isSuperOrAdmin;

    const targetTr = transformers.find((t) => t.id === issueTargetId) || transformers[0];

    const newLog: QuickFieldLog = {
      id: logId,
      targetType: 'transformer',
      targetId: targetTr.id,
      targetName: targetTr.name,
      poleId: targetTr.poleId,
      timestamp: Date.now(),
      dateText: today,
      timeText: nowTime,
      engineerName: engineerName.trim() || 'ช่างเทคนิค กฟภ.',
      status: issueSeverity,
      notes: `[แจ้งเหตุ: ${issueType}] ${issueNotes.trim()}`,
      images: issuePhotos,
      approvalStatus: isApproved ? 'approved' : 'pending',
      approvedBy: isApproved ? (currentUser?.name || 'ผู้ดูแลระบบ กฟภ.') : undefined,
      approverRole: isApproved ? approverTitle : undefined,
      approvedAt: isApproved ? nowFull : undefined,
      approvalNotes: isApproved
        ? 'อนุมัติรายงานปัญหาและส่งต่อทีมแก้ไขทันที'
        : 'รอการตรวจสอบและอนุมัติจากผู้ดูแลระบบ',
      publicBroadcast: isApproved,
      broadcastAt: isApproved ? nowFull : undefined,
    };

    saveQuickFieldLog(newLog);
    showToast(`บันทึกรายงานปัญหา ${issueType} ลงประวัติเรียบร้อย`, 'ISSUE_LOGGED', 'warning');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-60 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Calm Header */}
        <div className="bg-white px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#006948] shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                บันทึกค่าพารามิเตอร์หน้างาน
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                บันทึกค่ากระแส โหลด ฟิวส์ตัดไลน์ และแจ้งความผิดปกติพร้อมภาพถ่ายหลักฐาน
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Segmented Tab Switcher */}
        <div className="bg-slate-50/90 px-4 sm:px-6 py-2.5 border-b border-slate-200 shrink-0 overflow-x-auto">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl min-w-full sm:min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('transformer')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[40px] ${
                activeTab === 'transformer'
                  ? 'bg-white text-[#006948] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>โหลดและกระแสหม้อแปลง</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('linecutout')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[40px] ${
                activeTab === 'linecutout'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>ฟิวส์ตัดไลน์สายสาขา</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('quick_issue')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[40px] ${
                activeTab === 'quick_issue'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>แจ้งความผิดปกติ</span>
            </button>
          </div>
        </div>

        {/* Inspector Identity Strip */}
        <div className="px-5 sm:px-6 py-3 bg-emerald-50/40 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-sm text-slate-700">
            <User className="w-4 h-4 text-[#006948] shrink-0" />
            <span className="font-semibold">ผู้บันทึกข้อมูลหน้างาน</span>
          </div>
          <input
            type="text"
            value={engineerName}
            onChange={(e) => setEngineerName(e.target.value)}
            placeholder="ชื่อ-สกุล ช่างผู้ตรวจสอบ / ตำแหน่ง"
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15 w-full sm:w-80"
          />
        </div>

        {/* Scrollable Modal Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6 flex-1">
          {/* ================= TAB 1: TRANSFORMER MEASUREMENT ================= */}
          {activeTab === 'transformer' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  เลือกหม้อแปลงที่เข้าตรวจวัดค่า
                </label>
                <select
                  value={selectedTrId}
                  onChange={(e) => setSelectedTrId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15"
                >
                  {transformers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} — {t.name} (เสา {t.poleId} · {t.kva} kVA)
                    </option>
                  ))}
                </select>
              </div>

              {selectedTransformer && (
                <div className="py-3 px-4 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">พิกัดหม้อแปลง</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{selectedTransformer.kva} kVA</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">รหัสเสาไฟ</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">{selectedTransformer.poleId}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">แรงดันระบบ</span>
                    <span className="font-medium text-slate-800">{selectedTransformer.voltage}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">ฟิวส์ติดตั้งเดิม</span>
                    <span className="font-mono font-bold text-[#006948]">{selectedTransformer.fuse}</span>
                  </div>
                </div>
              )}

              {/* 3-Phase Current Measurements */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#006948]" />
                    ค่ากระแสโหลดที่วัดได้จริง (แอมป์)
                  </span>
                  <span className="text-xs text-slate-500">Clamp Meter</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1.5">เฟส A (A)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={currentA}
                      onChange={(e) => setCurrentA(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1.5">เฟส B (A)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={currentB}
                      onChange={(e) => setCurrentB(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1.5">เฟส C (A)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={currentC}
                      onChange={(e) => setCurrentC(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1.5">นิวทรัล N (A)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={currentN}
                      onChange={(e) => setCurrentN(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-[#006948] focus:ring-2 focus:ring-emerald-600/15"
                    />
                  </div>
                </div>

                {/* Live Calculated Summary Strip */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-emerald-800 block">กระแสเฉลี่ย 3 เฟส</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{calcMetrics.iAvg} A</span>
                  </div>
                  <div>
                    <span className="text-xs text-emerald-800 block">โหลดคำนวณ</span>
                    <span className="font-mono font-bold text-[#006948] tabular-nums">{calcMetrics.calcKva} kVA</span>
                  </div>
                  <div>
                    <span className="text-xs text-emerald-800 block">สัดส่วนโหลด</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        calcMetrics.percent > 90
                          ? 'text-rose-700'
                          : calcMetrics.percent > 75
                          ? 'text-amber-700'
                          : 'text-[#006948]'
                      }`}
                    >
                      {calcMetrics.percent}%
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-emerald-800 block">ความไม่สมดุล</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        calcMetrics.unbalancePercent > 15 ? 'text-rose-700' : 'text-slate-800'
                      }`}
                    >
                      {calcMetrics.unbalancePercent}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Secondary Physical Readings */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5 mb-1.5">
                    <Thermometer className="w-4 h-4 text-amber-600" />
                    อุณหภูมิขดลวด (°C)
                  </label>
                  <input
                    type="number"
                    value={tempC}
                    onChange={(e) => setTempC(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-[#006948]"
                  />
                  <span className="text-xs text-slate-500 mt-1 block">เกณฑ์ปกติต่ำกว่า 65°C</span>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5 mb-1.5">
                    <Droplet className="w-4 h-4 text-sky-600" />
                    ระดับน้ำมัน (%)
                  </label>
                  <input
                    type="number"
                    value={oilPercent}
                    onChange={(e) => setOilPercent(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-[#006948]"
                  />
                  <span className="text-xs text-slate-500 mt-1 block">เกณฑ์ปกติตั้งแต่ 90% ขึ้นไป</span>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5 mb-1.5">
                    <Zap className="w-4 h-4 text-[#006948]" />
                    ฟิวส์ที่ติดตั้ง ณ เสา
                  </label>
                  <input
                    type="text"
                    value={installedFuse}
                    onChange={(e) => setInstalledFuse(e.target.value)}
                    placeholder="เช่น 25T Type K"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:border-[#006948]"
                  />
                  <span className="text-xs text-slate-500 mt-1 block">ระบุพิกัดฟิวส์ลิงก์</span>
                </div>
              </div>

              {/* Status & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">สถานะการจ่ายไฟ</label>
                  <select
                    value={trStatus}
                    onChange={(e) => setTrStatus(e.target.value as OperationalStatus)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-[#006948]"
                  >
                    <option value="normal">ปกติ</option>
                    <option value="warning">เฝ้าระวังโหลดสูง</option>
                    <option value="critical">วิกฤต / เกินพิกัด</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">หมายเหตุการตรวจเช็กหน้างาน</label>
                  <input
                    type="text"
                    value={trNotes}
                    onChange={(e) => setTrNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-[#006948]"
                  />
                </div>
              </div>

              <FieldPhotoUploader
                photos={trPhotos}
                onChangePhotos={setTrPhotos}
                uploaderName={engineerName}
                title="รูปภาพหลักฐานหน้างานหม้อแปลง"
                subtitle="แนบภาพมิเตอร์วัดกระแส ตัวถังหม้อแปลง ระดับน้ำมัน หรือบุชชิ่ง เพื่อประกอบการอนุมัติ"
              />
            </div>
          )}

          {/* ================= TAB 2: LINE CUTOUT RECORD ================= */}
          {activeTab === 'linecutout' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  เลือกจุดติดตั้งฟิวส์ตัดไลน์สายสาขา
                </label>
                <select
                  value={selectedLcId}
                  onChange={(e) => setSelectedLcId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-[#006948]"
                >
                  {lineCutouts.map((lc) => (
                    <option key={lc.id} value={lc.id}>
                      {lc.id}: {lc.name} (เสา {lc.poleId} · ฟิวส์ {lc.installedFuse})
                    </option>
                  ))}
                </select>
              </div>

              {selectedCutout && (
                <div className="py-3 px-4 rounded-xl bg-amber-50/70 border border-amber-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-xs text-amber-800 block">รหัสฟิวส์ตัดไลน์</span>
                    <span className="font-mono font-bold text-slate-900">{selectedCutout.id}</span>
                  </div>
                  <div>
                    <span className="text-xs text-amber-800 block">เสาที่ติดตั้ง</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">{selectedCutout.poleId}</span>
                  </div>
                  <div>
                    <span className="text-xs text-amber-800 block">สายป้อน (Feeder)</span>
                    <span className="font-medium text-slate-800">{selectedCutout.feeder}</span>
                  </div>
                  <div>
                    <span className="text-xs text-amber-800 block">ฟิวส์ติดตั้งเดิม</span>
                    <span className="font-mono font-bold text-amber-900">{selectedCutout.installedFuse}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">
                    ลักษณะการปฏิบัติงาน
                  </label>
                  <select
                    value={lcActionType}
                    onChange={(e) =>
                      setLcActionType(
                        e.target.value as 'calculation_audit' | 'fuse_replacement' | 'routine_survey' | 'emergency_repair'
                      )
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-[#006948]"
                  >
                    <option value="fuse_replacement">เปลี่ยนขนาดฟิวส์ตัดไลน์ใหม่</option>
                    <option value="routine_survey">ตรวจสอบและประเมินโหลดตามวาระ</option>
                    <option value="calculation_audit">คำนวณประสานพิกัดฟิวส์</option>
                    <option value="emergency_repair">ซ่อมแซมฉุกเฉินหลังฟิวส์ขาด</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">
                    กระแสโหลดจริงที่วัดได้ (A)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={lcMeasuredCurrent}
                    onChange={(e) => setLcMeasuredCurrent(e.target.value)}
                    placeholder="เช่น 16.8"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-[#006948]"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">
                    ฟิวส์ติดตั้งเดิม
                  </label>
                  <input
                    type="text"
                    value={lcInstalledBefore}
                    onChange={(e) => setLcInstalledBefore(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:border-[#006948]"
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold text-amber-900 block mb-1.5">
                    ฟิวส์ใหม่ที่เปลี่ยนหรือแนะนำ
                  </label>
                  <input
                    type="text"
                    value={lcInstalledAfter}
                    onChange={(e) => setLcInstalledAfter(e.target.value)}
                    placeholder="เช่น 40T หรือ 50T"
                    className="w-full px-3.5 py-2.5 bg-amber-50/40 border border-amber-300 rounded-xl text-sm font-mono font-semibold text-amber-950 focus:outline-none focus:border-amber-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-2">
                    ค่า Diversity Factor: <span className="font-mono text-amber-800">{lcDiversity.toFixed(2)}</span>
                  </label>
                  <input
                    type="range"
                    min="0.6"
                    max="1.0"
                    step="0.05"
                    value={lcDiversity}
                    onChange={(e) => setLcDiversity(parseFloat(e.target.value))}
                    className="w-full accent-amber-600"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>0.60</span>
                    <span>0.80 (มาตรฐาน กฟภ.)</span>
                    <span>1.00</span>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">
                    ตัวคูณกระแส Inrush และเผื่อขยาย
                  </label>
                  <select
                    value={lcMultiplier}
                    onChange={(e) => setLcMultiplier(parseFloat(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-[#006948]"
                  >
                    <option value="1.5">1.50x</option>
                    <option value="1.75">1.75x (มาตรฐาน กฟภ.)</option>
                    <option value="2.0">2.00x</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 block mb-1.5">
                  รายละเอียดและสภาพแวดล้อมหน้างาน
                </label>
                <textarea
                  rows={3}
                  value={lcNotes}
                  onChange={(e) => setLcNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 leading-relaxed focus:outline-none focus:border-[#006948]"
                />
              </div>

              <FieldPhotoUploader
                photos={lcPhotos}
                onChangePhotos={setLcPhotos}
                uploaderName={engineerName}
                title="รูปภาพหลักฐานฟิวส์ตัดไลน์"
                subtitle="แนบภาพกระบอกฟิวส์ตัดไลน์ จุดต่อสาย และสภาพแวดล้อมเสาไฟฟ้า"
              />
            </div>
          )}

          {/* ================= TAB 3: QUICK ISSUE LOGGING ================= */}
          {activeTab === 'quick_issue' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  เลือกหม้อแปลงหรืออุปกรณ์ที่พบปัญหา
                </label>
                <select
                  value={issueTargetId}
                  onChange={(e) => setIssueTargetId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-[#006948]"
                >
                  {transformers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} — {t.name} (เสา {t.poleId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">ประเภทความผิดปกติ</label>
                  <select
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-[#006948]"
                  >
                    <option value="เสียงอาร์ก / โคโรนาผิดปกติ">เสียงอาร์ก / โคโรนาผิดปกติ</option>
                    <option value="น้ำมันหม้อแปลงรั่วซึม">น้ำมันหม้อแปลงรั่วซึม</option>
                    <option value="ฟิวส์ตัดไลน์หรือดรอปเอาต์ขาดบ่อย">ฟิวส์ตัดไลน์หรือดรอปเอาต์ขาดบ่อย</option>
                    <option value="สายล่อฟ้า / กับดักฟ้าผ่าชำรุด">สายล่อฟ้า / กับดักฟ้าผ่าชำรุด</option>
                    <option value="อุณหภูมิหม้อแปลงสูงเกินพิกัด">อุณหภูมิหม้อแปลงสูงเกินพิกัด</option>
                    <option value="สายนิวทรัลหรือสายดินหลวม">สายนิวทรัลหรือสายดินหลวม</option>
                    <option value="กิ่งไม้พาดสายจำหน่ายใกล้หม้อแปลง">กิ่งไม้พาดสายจำหน่ายใกล้หม้อแปลง</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-semibold text-slate-700 block mb-1.5">ระดับความเร่งด่วน</label>
                  <select
                    value={issueSeverity}
                    onChange={(e) => setIssueSeverity(e.target.value as OperationalStatus)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-[#006948]"
                  >
                    <option value="warning">เฝ้าระวัง (จัดแผนเข้าซ่อม)</option>
                    <option value="critical">วิกฤต (ต้องตัดไฟแก้ไขด่วน)</option>
                    <option value="normal">ตรวจสอบและแก้ไขเบื้องต้นแล้ว</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700 block mb-1.5">
                  รายละเอียดและแนวทางแก้ไข
                </label>
                <textarea
                  rows={3}
                  value={issueNotes}
                  onChange={(e) => setIssueNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 leading-relaxed focus:outline-none focus:border-[#006948]"
                />
              </div>

              <FieldPhotoUploader
                photos={issuePhotos}
                onChangePhotos={setIssuePhotos}
                uploaderName={engineerName}
                title="รูปภาพหลักฐานจุดชำรุดหน้างาน"
                subtitle="แนบภาพจุดเกิดเหตุ อุปกรณ์ที่ชำรุด หรือร่องรอยการอาร์ก เพื่อให้ผู้ดูแลระบบตรวจสอบ"
              />
            </div>
          )}

          {/* Approval Notice (inside body so sticky footer stays compact and airy) */}
          {isSuperOrAdmin ? (
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#006948] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    สิทธิ์ผู้ดูแลระบบ ({userRole === 'superadmin' ? 'ซูเปอร์แอดมิน' : 'แอดมิน'})
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    สามารถเลือกอนุมัติรายการและแสดงการแจ้งเตือนสาธารณะได้ทันทีเมื่อบันทึก
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-[#006948] shrink-0">
                <input
                  type="checkbox"
                  checked={directApprove}
                  onChange={(e) => setDirectApprove(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#006948]"
                />
                <span>อนุมัติและแจ้งเตือนทันที</span>
              </label>
            </div>
          ) : (
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-950 leading-relaxed">
                <span className="font-bold">ขั้นตอนการอนุมัติ:</span> เมื่อบันทึกผล ข้อมูลและรูปภาพหน้างานจะอยู่ในสถานะ{' '}
                <strong className="font-semibold">“รอการอนุมัติ”</strong> โดยอนุญาตเฉพาะแอดมินหรือซูเปอร์แอดมินเท่านั้นในการอนุมัติและเผยแพร่การแจ้งเตือนสาธารณะ
              </div>
            </div>
          )}
        </div>

        {/* Clean Action Footer */}
        <div className="bg-slate-50 px-5 sm:px-6 py-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-500 text-center sm:text-left">
            ข้อมูลจะถูกบันทึกเข้าสู่ระบบส่วนกลางโดยอัตโนมัติ
          </span>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer min-h-[42px]"
            >
              ยกเลิก
            </button>

            {activeTab === 'transformer' && (
              <button
                type="button"
                onClick={handleSaveTransformerLog}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#006948] hover:bg-[#005238] text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer min-h-[42px]"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกข้อมูล</span>
              </button>
            )}

            {activeTab === 'linecutout' && (
              <button
                type="button"
                onClick={handleSaveLineCutoutRecord}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer min-h-[42px]"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกข้อมูลฟิวส์ตัดไลน์</span>
              </button>
            )}

            {activeTab === 'quick_issue' && (
              <button
                type="button"
                onClick={handleSaveIssue}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer min-h-[42px]"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกแจ้งเหตุ</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
