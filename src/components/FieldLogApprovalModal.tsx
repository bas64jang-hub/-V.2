import React, { useState, useMemo } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { FieldPhoto } from '../types';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Camera,
  Maximize2,
  FileCheck,
  Lock,
} from 'lucide-react';

interface FieldLogApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSelectedLogId?: string;
  initialTab?: 'pending' | 'approved' | 'rejected' | 'all';
}

export const FieldLogApprovalModal: React.FC<FieldLogApprovalModalProps> = ({
  isOpen,
  onClose,
  initialSelectedLogId,
  initialTab = 'pending',
}) => {
  const {
    quickFieldLogs,
    approveQuickFieldLog,
    rejectQuickFieldLog,
    userRole,
    currentUser,
    showToast,
    openLoginModal,
  } = useTransformers();

  const isAdminOrSuperAdmin = userRole === 'admin' || userRole === 'superadmin';

  const [filterTab, setFilterTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>(initialTab);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(initialSelectedLogId || null);

  React.useEffect(() => {
    if (isOpen) {
      setFilterTab(initialTab);
      if (initialSelectedLogId) setSelectedLogId(initialSelectedLogId);
    }
  }, [isOpen, initialTab, initialSelectedLogId]);

  const defaultApproverName =
    currentUser?.name ||
    (userRole === 'superadmin'
      ? 'นายธนดล มั่งมี (ซูเปอร์แอดมิน กฟภ.)'
      : userRole === 'admin'
      ? 'นายสุทธิพงษ์ วิศวกรรม (แอดมิน กฟภ.)'
      : 'ผู้ใช้งานทั่วไป');

  const [approverName, setApproverName] = useState(defaultApproverName);
  const [approvalNotes, setApprovalNotes] = useState(
    'ตรวจสอบค่ากระแสและรูปภาพหน้างานแล้ว ถูกต้องตามมาตรฐาน กฟภ. พ.ศ. 2568'
  );
  const [rejectReason, setRejectReason] = useState('');
  const [shouldBroadcast, setShouldBroadcast] = useState(true);

  React.useEffect(() => {
    if (userRole === 'superadmin') {
      setApproverName(currentUser?.name || 'นายธนดล มั่งมี (ซูเปอร์แอดมิน กฟภ.)');
    } else if (userRole === 'admin') {
      setApproverName(currentUser?.name || 'นายสุทธิพงษ์ วิศวกรรม (แอดมิน กฟภ.)');
    }
  }, [userRole, currentUser?.name]);

  const [zoomedPhoto, setZoomedPhoto] = useState<FieldPhoto | null>(null);

  const counts = useMemo(() => {
    const list = quickFieldLogs || [];
    return {
      pending: list.filter((l) => (l.approvalStatus || 'pending') === 'pending').length,
      approved: list.filter((l) => l.approvalStatus === 'approved').length,
      rejected: list.filter((l) => l.approvalStatus === 'rejected').length,
      all: list.length,
    };
  }, [quickFieldLogs]);

  const filteredLogs = useMemo(() => {
    const list = quickFieldLogs || [];
    if (filterTab === 'pending') return list.filter((l) => (l.approvalStatus || 'pending') === 'pending');
    if (filterTab === 'approved') return list.filter((l) => l.approvalStatus === 'approved');
    if (filterTab === 'rejected') return list.filter((l) => l.approvalStatus === 'rejected');
    return list;
  }, [quickFieldLogs, filterTab]);

  const activeLog = useMemo(() => {
    if (!selectedLogId && filteredLogs.length > 0) {
      return filteredLogs[0];
    }
    return (quickFieldLogs || []).find((l) => l.id === selectedLogId) || filteredLogs[0] || null;
  }, [selectedLogId, filteredLogs, quickFieldLogs]);

  React.useEffect(() => {
    if (activeLog) {
      if (activeLog.approvalStatus === 'pending') {
        setApprovalNotes(
          `ตรวจสอบค่ากระแส ${activeLog.loadPercent ? `โหลด ${activeLog.loadPercent}%` : ''} และภาพหน้างานแล้ว ถูกต้องตามเกณฑ์ กฟภ.`
        );
      } else if (activeLog.approvalNotes) {
        setApprovalNotes(activeLog.approvalNotes);
      }
    }
  }, [activeLog?.id]);

  if (!isOpen) return null;

  const roleText =
    userRole === 'superadmin' ? 'ซูเปอร์แอดมิน (Superadmin)' : 'ผู้ดูแลระบบ (Admin)';

  const handleApprove = () => {
    if (!isAdminOrSuperAdmin) {
      showToast('อนุญาตเฉพาะแอดมินหรือซูเปอร์แอดมินเท่านั้นที่สามารถอนุมัติได้', 'AUTH_ERROR', 'error');
      return;
    }
    if (!activeLog) return;
    approveQuickFieldLog(
      activeLog.id,
      approverName.trim() || (userRole === 'superadmin' ? 'ซูเปอร์แอดมิน กฟภ.' : 'ผู้ดูแลระบบ กฟภ.'),
      roleText,
      approvalNotes.trim(),
      shouldBroadcast
    );
    showToast(
      `อนุมัติข้อมูลหน้างาน ${activeLog.targetId} และเผยแพร่การแจ้งเตือนเรียบร้อยแล้ว`,
      'APPROVAL_SUCCESS',
      'success'
    );
  };

  const handleReject = () => {
    if (!isAdminOrSuperAdmin) {
      showToast('อนุญาตเฉพาะแอดมินหรือซูเปอร์แอดมินเท่านั้นที่สามารถสั่งส่งกลับแก้ไขได้', 'AUTH_ERROR', 'error');
      return;
    }
    if (!activeLog) return;
    const reason = rejectReason.trim() || 'ข้อมูลหรือรูปภาพหน้างานไม่ครบถ้วน ส่งกลับให้ช่างตรวจวัดใหม่';
    rejectQuickFieldLog(
      activeLog.id,
      reason,
      approverName.trim() || (userRole === 'superadmin' ? 'ซูเปอร์แอดมิน กฟภ.' : 'ผู้ดูแลระบบ กฟภ.')
    );
    setRejectReason('');
    showToast(`ส่งกลับแก้ไขรายการ ${activeLog.id} เรียบร้อยแล้ว`, 'APPROVAL_REJECTED', 'warning');
  };

  const renderStatusText = (status: string) => {
    if (status === 'approved') {
      return <span className="text-xs font-semibold text-[#006948]">อนุมัติแล้ว</span>;
    }
    if (status === 'rejected') {
      return <span className="text-xs font-semibold text-rose-700">ส่งกลับแก้ไข</span>;
    }
    return <span className="text-xs font-semibold text-amber-700">รอการอนุมัติ</span>;
  };

  return (
    <div
      className="fixed inset-0 z-60 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Calm Header */}
        <div className="bg-white px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#006948] shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                ศูนย์ตรวจสอบและอนุมัติค่าหน้างาน
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                อนุญาตเฉพาะแอดมินหรือซูเปอร์แอดมินเท่านั้นในการอนุมัติและเผยแพร่การแจ้งเตือนสาธารณะ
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

        {/* Filter Tabs */}
        <div className="bg-slate-50/90 px-4 sm:px-6 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setFilterTab('pending')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                filterTab === 'pending'
                  ? 'bg-white text-amber-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>รออนุมัติ ({counts.pending})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab('approved')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                filterTab === 'approved'
                  ? 'bg-white text-[#006948] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>อนุมัติแล้ว ({counts.approved})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab('rejected')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                filterTab === 'rejected'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <XCircle className="w-4 h-4 shrink-0" />
              <span>ส่งกลับแก้ไข ({counts.rejected})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                filterTab === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ทั้งหมด ({counts.all})
            </button>
          </div>
        </div>

        {/* 2-Column Workspace */}
        <div className="grow overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          {/* Left List */}
          <div className="md:col-span-5 flex flex-col h-full overflow-y-auto max-h-[40vh] md:max-h-full bg-slate-50/40 divide-y divide-slate-200/80">
            {filteredLogs.length === 0 ? (
              <div className="p-10 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                <FileCheck className="w-10 h-10 text-slate-300" />
                <p className="text-sm font-medium">ไม่มีรายการในหมวดหมู่นี้</p>
              </div>
            ) : (
              filteredLogs.map((log) => {
                const isSelected = activeLog?.id === log.id;
                const status = log.approvalStatus || 'pending';
                const hasPhotos = log.images && log.images.length > 0;

                return (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => setSelectedLogId(log.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-50/70'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#006948] text-sm">
                        {log.targetId}
                      </span>
                      {renderStatusText(status)}
                    </div>

                    <p className="text-sm font-semibold text-slate-900 truncate">{log.targetName}</p>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                      {log.loadPercent !== undefined && (
                        <span className="font-mono tabular-nums">
                          โหลด {log.loadPercent}% ({log.loadKva} kVA)
                        </span>
                      )}
                      {log.tempC !== undefined && (
                        <span className="font-mono tabular-nums">{log.tempC}°C</span>
                      )}
                      {hasPhotos && (
                        <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                          <Camera className="w-3.5 h-3.5" />
                          <span>{log.images?.length} รูป</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                      <span className="truncate">{log.engineerName}</span>
                      <span className="font-mono tabular-nums shrink-0 ml-2">
                        {log.dateText} {log.timeText}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Detail & Decision */}
          <div className="md:col-span-7 flex flex-col h-full overflow-y-auto max-h-[52vh] md:max-h-full p-5 sm:p-6 gap-5">
            {activeLog ? (
              <>
                {/* Summary Header */}
                <div className="pb-4 border-b border-slate-200 flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900">
                          {activeLog.targetName}
                        </h3>
                        <span className="text-sm font-mono font-bold text-[#006948]">
                          {activeLog.targetId}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        เสา {activeLog.poleId || '-'} · บันทึกโดย {activeLog.engineerName} · {activeLog.dateText} {activeLog.timeText}
                      </p>
                    </div>
                    {renderStatusText(activeLog.approvalStatus || 'pending')}
                  </div>

                  {/* Readings Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                      <span className="text-xs text-slate-500 block">กระแส 3 เฟส</span>
                      <p className="font-mono font-semibold text-slate-900 text-xs sm:text-sm mt-1 tabular-nums leading-relaxed">
                        A: {activeLog.currentA ?? '-'} A<br />
                        B: {activeLog.currentB ?? '-'} A<br />
                        C: {activeLog.currentC ?? '-'} A
                      </p>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                      <span className="text-xs text-slate-500 block">กระแส N / แรงดัน</span>
                      <p className="font-mono font-semibold text-slate-900 text-xs sm:text-sm mt-1 tabular-nums leading-relaxed">
                        IN: {activeLog.currentN ?? '-'} A<br />
                        Vavg: {activeLog.voltageAvg ?? '-'} V
                      </p>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                      <span className="text-xs text-slate-500 block">ภาระโหลด</span>
                      <p className="font-mono font-bold text-[#006948] text-sm mt-1 tabular-nums">
                        {activeLog.loadPercent !== undefined ? `${activeLog.loadPercent}%` : '-'}
                      </p>
                      <p className="font-mono text-xs text-slate-600 tabular-nums mt-0.5">
                        {activeLog.loadKva !== undefined ? `${activeLog.loadKva} kVA` : '-'}
                      </p>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                      <span className="text-xs text-slate-500 block">อุณหภูมิ / น้ำมัน</span>
                      <p className="font-mono font-semibold text-slate-900 text-xs sm:text-sm mt-1 tabular-nums leading-relaxed">
                        {activeLog.tempC ?? '-'} °C<br />
                        น้ำมัน {activeLog.oilPercent ?? '-'}%
                      </p>
                    </div>
                  </div>

                  {activeLog.notes && (
                    <div className="text-sm text-slate-700 leading-relaxed pt-1">
                      <span className="font-semibold text-slate-900">บันทึกจากช่างหน้างาน:</span> {activeLog.notes}
                    </div>
                  )}
                </div>

                {/* Photos */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#006948]" />
                      <span>รูปภาพหลักฐานหน้างาน ({activeLog.images?.length || 0} รูป)</span>
                    </h4>
                    {activeLog.images && activeLog.images.length > 0 && (
                      <span className="text-xs text-slate-500">คลิกที่ภาพเพื่อขยายใหญ่</span>
                    )}
                  </div>

                  {activeLog.images && activeLog.images.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {activeLog.images.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setZoomedPhoto(photo)}
                          className="group relative bg-slate-100 rounded-xl border border-slate-200 overflow-hidden cursor-pointer text-left hover:border-[#006948] transition-colors"
                        >
                          <div className="aspect-4/3 w-full overflow-hidden">
                            <img
                              src={photo.url}
                              alt={photo.caption || photo.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="px-2.5 py-2 bg-white flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-800 truncate">
                              {photo.caption || photo.name}
                            </span>
                            <Maximize2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#006948] shrink-0" />
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-5 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-sm text-slate-500">
                      ไม่มีรูปภาพแนบในรายการนี้
                    </div>
                  )}
                </div>

                {/* Approved Record Details */}
                {activeLog.approvalStatus === 'approved' && (
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 flex flex-col gap-2 text-sm text-emerald-950">
                    <div className="flex items-center gap-2 font-bold text-[#006948]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ได้รับการอนุมัติแล้ว</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs sm:text-sm text-slate-700">
                      <div>
                        ผู้อนุมัติ: <strong className="text-slate-900">{activeLog.approvedBy || '-'}</strong>
                      </div>
                      <div>
                        วันเวลา: <span className="font-mono tabular-nums">{activeLog.approvedAt || '-'}</span>
                      </div>
                    </div>
                    {activeLog.approvalNotes && (
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        ความเห็น: {activeLog.approvalNotes}
                      </p>
                    )}
                  </div>
                )}

                {/* Decision Form */}
                {!isAdminOrSuperAdmin ? (
                  <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-5 flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm sm:text-base font-bold text-slate-900">
                          ต้องเข้าสู่ระบบผู้ดูแลระบบเพื่ออนุมัติรายการ
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                          อนุญาตเฉพาะผู้ดูแลระบบ (Admin) หรือซูเปอร์แอดมิน (Superadmin) เท่านั้นที่มีสิทธิ์ตรวจสอบ อนุมัติ หรือส่งกลับแก้ไขข้อมูลหน้างาน
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-amber-200/80">
                      <button
                        type="button"
                        onClick={() => openLoginModal('admin')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#006948] hover:bg-[#005238] text-white font-semibold text-sm transition-colors cursor-pointer min-h-[42px]"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>เข้าสู่ระบบแอดมิน</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openLoginModal('superadmin')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-semibold text-sm transition-colors cursor-pointer min-h-[42px]"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>เข้าสู่ระบบซูเปอร์แอดมิน</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-4 border-t border-slate-200 flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm sm:text-base font-bold text-slate-900">
                        การพิจารณาอนุมัติ
                      </h4>
                      <span className="text-xs font-semibold text-[#006948]">{roleText}</span>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        ชื่อ-สกุล ผู้อนุมัติ
                      </label>
                      <input
                        type="text"
                        value={approverName}
                        onChange={(e) => setApproverName(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#006948]"
                        placeholder="ชื่อ-สกุล ผู้อนุมัติ"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                        บันทึกความเห็นการตรวจรับรอง
                      </label>
                      <input
                        type="text"
                        value={approvalNotes}
                        onChange={(e) => setApprovalNotes(e.target.value)}
                        placeholder="เช่น ตรวจสอบหลักฐานภาพถ่ายและค่าโหลดเรียบร้อยแล้ว"
                        className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-[#006948]"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 cursor-pointer text-sm text-slate-800">
                      <input
                        type="checkbox"
                        checked={shouldBroadcast}
                        onChange={(e) => setShouldBroadcast(e.target.checked)}
                        className="rounded accent-[#006948] h-4 w-4"
                      />
                      <span>แสดงการแจ้งเตือนสาธารณะทันทีเมื่ออนุมัติ</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={handleApprove}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#006948] hover:bg-[#005238] text-white font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>อนุมัติและเผยแพร่</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleReject}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-sm transition-colors cursor-pointer min-h-[44px]"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>ส่งกลับแก้ไข</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="p-10 text-center text-slate-500 flex flex-col items-center justify-center gap-2 h-full">
                <FileCheck className="w-12 h-12 text-slate-300" />
                <p className="text-sm font-medium">กรุณาเลือกรายการทางซ้ายเพื่อตรวจสอบ</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-5 sm:px-6 py-3.5 border-t border-slate-200 flex items-center justify-between gap-2 text-xs sm:text-sm text-slate-500 shrink-0">
          <span>เชื่อมต่อฐานข้อมูลกลางอัตโนมัติ</span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-sm cursor-pointer min-h-[40px]"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>

      {/* Lightbox Photo Preview */}
      {zoomedPhoto && (
        <div
          className="fixed inset-0 z-80 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomedPhoto(null)}
        >
          <div
            className="bg-slate-900 rounded-2xl max-w-3xl w-full overflow-hidden border border-slate-700 shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-800 px-5 py-3.5 flex items-center justify-between text-white border-b border-slate-700">
              <span className="font-semibold text-sm sm:text-base truncate">
                {zoomedPhoto.caption || zoomedPhoto.name}
              </span>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                className="w-9 h-9 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
                aria-label="ปิดภาพขยาย"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grow bg-black flex items-center justify-center p-3">
              <img
                src={zoomedPhoto.url}
                alt={zoomedPhoto.caption}
                className="max-h-[72vh] max-w-full object-contain rounded-lg"
              />
            </div>
            <div className="bg-slate-800 px-5 py-3 text-sm text-slate-300 flex items-center justify-between">
              <span>ถ่ายโดย: {zoomedPhoto.uploadedBy || 'ช่างหน้างาน'}</span>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                className="px-4 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-white font-semibold text-sm cursor-pointer"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
