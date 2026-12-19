import React, { useState } from 'react';
import { InspectionRecord, PeaMaintenanceReportItem, VoltageCurrentMeasurement, Transformer, FieldPhoto } from '../types';
import { FieldPhotoUploader } from './FieldPhotoUploader';
import {
  PEA_19_MAINTENANCE_DEFINITIONS,
  createDefault19MaintenanceItems,
  createBankHoengSampleInspection,
} from '../data/peaOfficialMaintenanceStandard';
import {
  CheckCircle2,
  AlertTriangle,
  Save,
  RotateCcw,
  Sparkles,
  Printer,
  FileText,
  Building,
  Zap,
  Info,
  Layers,
  Wrench,
  Check,
} from 'lucide-react';

interface Pea19MaintenanceItemsFormProps {
  formData: InspectionRecord;
  onChangeFormData: (updated: Partial<InspectionRecord>) => void;
  onSave: () => void;
  onOpenAnalysis: () => void;
  onOpenPrint: () => void;
  showToast: (message: string, id: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  transformers?: Transformer[];
  onSelectTransformer?: (transformerId: string) => void;
}

export const Pea19MaintenanceItemsForm: React.FC<Pea19MaintenanceItemsFormProps> = ({
  formData,
  onChangeFormData,
  onSave,
  onOpenAnalysis,
  onOpenPrint,
  showToast,
  transformers,
  onSelectTransformer,
}) => {
  // Ensure items are populated
  const items: PeaMaintenanceReportItem[] =
    formData.maintenanceItems && formData.maintenanceItems.length >= 19
      ? formData.maintenanceItems
      : createDefault19MaintenanceItems();

  const v: VoltageCurrentMeasurement = formData.voltageCurrentMeasurements || {
    vAn: formData.loadMeasurement?.vAn || 245,
    vBn: formData.loadMeasurement?.vBn || 244,
    vCn: formData.loadMeasurement?.vCn || 245,
    iA: formData.loadMeasurement?.iA || 0,
    iB: formData.loadMeasurement?.iB || 0,
    iC: formData.loadMeasurement?.iC || 0,
  };

  // Real-time evaluation of the 19 items according to PEA strict rule:
  // "เมื่อค่าไม่ผ่านแค่ 1 การตรวจให้แสดงว่าไม่ผ่าน จะผ่านก็ต่อเมื่อค่าที่ตรวจต้องได้ตามมาตรฐาน"
  const failedItems = items.filter((it) => {
    const isSelfNo = it.inspectStatus === 'NO' && it.correctiveStatus !== 'OK';
    const hasSubNo = it.subRows?.some(
      (sub) => sub.inspectStatus === 'NO' && sub.correctiveStatus !== 'OK'
    );
    return isSelfNo || hasSubNo;
  });

  const hasAnyFailedCheck = failedItems.length > 0 || Boolean(formData.tankDamaged);

  // Update a single item
  const handleUpdateItem = (
    id: number,
    updates: Partial<PeaMaintenanceReportItem>
  ) => {
    const updatedItems = items.map((it) => (it.id === id ? { ...it, ...updates } : it));
    
    // Check if new items state causes fail
    const stillFails = updatedItems.some((it) => {
      const isSelfNo = it.inspectStatus === 'NO' && it.correctiveStatus !== 'OK';
      const hasSubNo = it.subRows?.some(
        (sub) => sub.inspectStatus === 'NO' && sub.correctiveStatus !== 'OK'
      );
      return isSelfNo || hasSubNo;
    });

    onChangeFormData({
      maintenanceItems: updatedItems,
      finalInspectionVerdict: stillFails ? 'fail' : formData.finalInspectionVerdict,
      overallResult: stillFails && formData.overallResult === 'pass' ? 'corrective' : formData.overallResult,
    });
  };

  // Update a sub-row of an item (e.g. Item 2, 4, 5, 6)
  const handleUpdateSubRow = (
    itemId: number,
    subKey: string,
    updates: {
      inspectedValue?: string;
      inspectStatus?: 'OK' | 'NO' | '-';
      correctiveAction?: string;
      correctiveStatus?: 'OK' | 'NO' | '-';
      notes?: string;
    }
  ) => {
    const updatedItems = items.map((it) => {
      if (it.id !== itemId || !it.subRows) return it;
      const updatedSubs = it.subRows.map((sub) =>
        sub.key === subKey ? { ...sub, ...updates } : sub
      );
      // Auto compute parent status
      const hasNo = updatedSubs.some((s) => s.inspectStatus === 'NO');
      const allActionOk = updatedSubs.every(
        (s) => s.inspectStatus === 'OK' || s.correctiveStatus === 'OK'
      );
      return {
        ...it,
        subRows: updatedSubs,
        inspectStatus: hasNo ? 'NO' : 'OK',
        correctiveStatus: allActionOk ? 'OK' : 'NO',
      };
    });

    const stillFails = updatedItems.some((it) => {
      const isSelfNo = it.inspectStatus === 'NO' && it.correctiveStatus !== 'OK';
      const hasSubNo = it.subRows?.some(
        (sub) => sub.inspectStatus === 'NO' && sub.correctiveStatus !== 'OK'
      );
      return isSelfNo || hasSubNo;
    });

    onChangeFormData({
      maintenanceItems: updatedItems,
      finalInspectionVerdict: stillFails ? 'fail' : formData.finalInspectionVerdict,
      overallResult: stillFails && formData.overallResult === 'pass' ? 'corrective' : formData.overallResult,
    });
  };

  // Quick action: Apply Bank Hoeng Sample
  const handleApplyBankHoengSample = () => {
    const sample = createBankHoengSampleInspection();
    onChangeFormData({
      projectName: sample.projectName,
      customerLocation: sample.customerLocation,
      peaNo: sample.peaNo,
      installedLocation: sample.installedLocation,
      ratedKva: sample.ratedKva,
      hvVoltageKv: sample.hvVoltageKv,
      lvVoltageV: sample.lvVoltageV,
      impedanceZPercent: sample.impedanceZPercent,
      serialNo: sample.serialNo,
      brand: sample.brand,
      mfgYear: sample.mfgYear,
      oilVolumeLiters: sample.oilVolumeLiters,
      totalWeightKg: sample.totalWeightKg,
      vectorGroup: sample.vectorGroup,
      tapPosition: sample.tapPosition,
      maintenanceItems: sample.maintenanceItems,
      voltageCurrentMeasurements: sample.voltageCurrentMeasurements,
      finalInspectionVerdict: 'pass',
      generalNotes: sample.generalNotes,
      testedByCompany: sample.testedByCompany,
      testedByName: sample.testedByName,
      testedBySignDate: sample.testedBySignDate,
      acceptedByCustomer: sample.acceptedByCustomer,
      acceptedByName: sample.acceptedByName,
      acceptedBySignDate: sample.acceptedBySignDate,
    });
    showToast(
      'โหลดข้อมูลตัวอย่างแบบฟอร์ม (ธนาคารกรุงไทยสาขาบ้านโฮ่ง 50 kVA) สำเร็จ',
      'APPLY_SAMPLE_OK',
      'success'
    );
  };

  // Quick action: Set all items to OK
  const handleSetAllOk = () => {
    const allOkItems = items.map((it) => {
      const updatedSubs = it.subRows?.map((sub) => ({
        ...sub,
        inspectStatus: 'OK' as const,
        correctiveAction: '-',
        correctiveStatus: '-' as const,
      }));
      return {
        ...it,
        inspectStatus: 'OK' as const,
        correctiveAction: '-',
        correctiveStatus: '-' as const,
        subRows: updatedSubs,
      };
    });
    onChangeFormData({
      maintenanceItems: allOkItems,
      finalInspectionVerdict: 'pass',
      generalNotes: 'ปกติ (ผ่านการตรวจสอบครบ 19 รายการ)',
    });
    showToast('ปรับสถานะผลการตรวจครบ 19 ข้อเป็น "OK" เรียบร้อย', 'SET_ALL_OK', 'info');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Header Spec Editor Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#006948] flex items-center justify-center font-bold">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-[#006948] font-bold">
                  กฟภ. พ.ศ. 2568
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                ข้อมูลหัวเอกสาร พิกัดเทคนิค และสถานที่ติดตั้ง (อ้างอิงเล่มหลักเกณฑ์ กฟภ. 2568)
              </p>
            </div>
          </div>

          {/* Quick presets & transformer selector buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {transformers && transformers.length > 0 && onSelectTransformer && (
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-xl">
                <span className="text-[11px] font-bold text-slate-600 whitespace-nowrap">เลือกหม้อแปลง:</span>
                <select
                  value={formData.transformerId}
                  onChange={(e) => onSelectTransformer(e.target.value)}
                  className="bg-white border border-slate-300 text-xs font-mono font-bold rounded-lg px-2 py-1 text-[#006948] focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  {transformers.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.id} • {tr.kva} kVA • {tr.name.slice(0, 24)}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              type="button"
              onClick={handleApplyBankHoengSample}
              className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              title="โหลดข้อมูลตัวอย่าง ธนาคารกรุงไทยสาขาบ้านโฮ่ง ตามเอกสารจริง"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>เติมตัวอย่าง (ธนาคารกรุงไทย)</span>
            </button>
            <button
              type="button"
              onClick={handleSetAllOk}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              <span>ผ่านทั้งหมด (All OK)</span>
            </button>
          </div>
        </div>

        {/* Transformer Specification Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 text-xs">
          <div>
            <label className="block text-slate-600 font-semibold mb-1">โครงการ:</label>
            <input
              type="text"
              value={formData.projectName || 'งานบำรุงรักษาหม้อแปลงตามวาระ กฟภ.'}
              onChange={(e) => onChangeFormData({ projectName: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              placeholder="ชื่อโครงการ"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">สถานที่ / ผู้ใช้ไฟ:</label>
            <input
              type="text"
              value={formData.customerLocation || formData.transformerName}
              onChange={(e) => onChangeFormData({ customerLocation: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-medium"
              placeholder="สถานที่ / ชื่อผู้ใช้ไฟ"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">หมายเลข PEA:</label>
            <input
              type="text"
              value={formData.peaNo || formData.transformerId}
              onChange={(e) => onChangeFormData({ peaNo: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono font-bold text-[#006948]"
              placeholder="เช่น PEA.56-114817"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">สถานที่ติดตั้ง:</label>
            <input
              type="text"
              value={formData.installedLocation || formData.substationArea || ''}
              onChange={(e) => onChangeFormData({ installedLocation: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              placeholder="เช่น ภายในโรงเรียน..."
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">ขนาดหม้อแปลง (kVA):</label>
            <input
              type="number"
              value={formData.ratedKva || 50}
              onChange={(e) => onChangeFormData({ ratedKva: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono font-bold"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">พิกัดด้านแรงสูง (HV) โวลต์:</label>
            <input
              type="number"
              value={formData.hvVoltageKv ? formData.hvVoltageKv * 1000 : 22000}
              onChange={(e) => onChangeFormData({ hvVoltageKv: (parseFloat(e.target.value) || 22000) / 1000 })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">พิกัดด้านแรงต่ำ (LV) โวลต์:</label>
            <input
              type="text"
              value={`${formData.lvVoltageV || 400}/230`}
              onChange={(e) => {
                const num = parseInt(e.target.value);
                if (!isNaN(num)) onChangeFormData({ lvVoltageV: num });
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">อิมพีแดนท์ % (%Z):</label>
            <input
              type="number"
              step="0.01"
              value={formData.impedanceZPercent || 4.05}
              onChange={(e) => onChangeFormData({ impedanceZPercent: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">Serial Number:</label>
            <input
              type="text"
              value={formData.serialNo || ''}
              onChange={(e) => onChangeFormData({ serialNo: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
              placeholder="เช่น 56117301EE"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">บริษัทผู้ผลิต:</label>
            <input
              type="text"
              value={formData.brand || 'EKARAT'}
              onChange={(e) => onChangeFormData({ brand: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              placeholder="เช่น EKARAT, THAIMAXWELL"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">ปีที่ผลิต (พ.ศ. / ค.ศ.):</label>
            <input
              type="text"
              value={formData.mfgYear || '2013'}
              onChange={(e) => onChangeFormData({ mfgYear: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
              placeholder="เช่น 2013 หรือ 2556"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">เวคเตอร์กรุ๊ป (Vector Group):</label>
            <select
              value={formData.vectorGroup || 'Dyn11'}
              onChange={(e) => onChangeFormData({ vectorGroup: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono font-bold"
            >
              <option value="Dyn11">Dyn11 (มาตรฐาน 3 เฟส กฟภ.)</option>
              <option value="Ynd11">Ynd11</option>
              <option value="Yzn11">Yzn11</option>
              <option value="I0">I0 (1 เฟส)</option>
              <option value="I6">I6 (1 เฟส)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">ปริมาณน้ำมัน (ลิตร):</label>
            <input
              type="number"
              value={formData.oilVolumeLiters || 170}
              onChange={(e) => onChangeFormData({ oilVolumeLiters: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">น้ำหนักรวม (กก.):</label>
            <input
              type="number"
              value={formData.totalWeightKg || 505}
              onChange={(e) => onChangeFormData({ totalWeightKg: parseFloat(e.target.value) || 0 })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">ตำแหน่ง Tap Changer:</label>
            <input
              type="text"
              value={formData.tapPosition || 'Tap 5'}
              onChange={(e) => onChangeFormData({ tapPosition: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
              placeholder="เช่น Tap 5 หรือ Tap 3 (0%)"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">วันที่ตรวจ / บันทึก:</label>
            <input
              type="date"
              value={formData.inspectionDate || new Date().toISOString().split('T')[0]}
              onChange={(e) => onChangeFormData({ inspectionDate: e.target.value })}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden font-mono"
            />
          </div>
        </div>
      </div>

      {/* 2. Interactive 19-Items Table matching the official sheet */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
        <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#006948]"></span>
            <h3 className="font-bold text-slate-800 text-sm">
              ตาราง 19 รายการตรวจสอบและบำรุงรักษา (พร้อมเกณฑ์มาตรฐาน กฟภ. พ.ศ. 2568)
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${
                hasAnyFailedCheck
                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
              }`}
            >
              {hasAnyFailedCheck
                ? `⚠️ ไม่ผ่านเกณฑ์ ${failedItems.length} รายการ (Single-Defect Fail)`
                : '✅ ผ่านเกณฑ์มาตรฐานครบ 19 ข้อ (100% Pass)'}
            </span>
            <span className="text-slate-500 font-mono">19 รายการ</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-center text-[11px]">
                <th className="py-2.5 px-2 border-r border-slate-200 w-10" rowSpan={2}>ที่</th>
                <th className="py-2.5 px-3 border-r border-slate-200 min-w-48 text-left" rowSpan={2}>รายการตรวจสอบ</th>
                <th className="py-2.5 px-2 border-r border-slate-200 w-36 text-center" rowSpan={2}>พิกัดมาตรฐาน</th>
                <th className="py-1 px-2 border-r border-slate-200 text-center bg-emerald-50/50 text-[#006948]" colSpan={2}>
                  ผลการบำรุงรักษา
                </th>
                <th className="py-1 px-2 border-r border-slate-200 text-center bg-blue-50/50 text-blue-900" colSpan={2}>
                  ผลการแก้ไข
                </th>
                <th className="py-2.5 px-2 min-w-32 text-left" rowSpan={2}>หมายเหตุ</th>
              </tr>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-center text-[11px]">
                <th className="py-1.5 px-2 border-r border-slate-200 w-32 bg-emerald-50/70">ผลการตรวจ</th>
                <th className="py-1.5 px-2 border-r border-slate-200 w-20 bg-emerald-50/70">OK/NO</th>
                <th className="py-1.5 px-2 border-r border-slate-200 w-36 bg-blue-50/70">การแก้ไข</th>
                <th className="py-1.5 px-2 border-r border-slate-200 w-20 bg-blue-50/70">OK/NO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                // Item with subRows (Items 2, 4, 5, 6)
                if (item.subRows && item.subRows.length > 0) {
                  return (
                    <React.Fragment key={`item-group-${item.id}`}>
                      {item.subRows.map((sub, sIdx) => (
                        <tr
                          key={`sub-${item.id}-${sub.key}`}
                          className={`hover:bg-slate-50/80 transition-colors ${
                            sIdx === 0 ? 'border-t-2 border-slate-200' : ''
                          }`}
                        >
                          {sIdx === 0 && (
                            <td
                              className="py-2.5 px-2 text-center font-bold font-mono border-r border-slate-200 bg-slate-50/50"
                              rowSpan={item.subRows?.length}
                            >
                              {item.id}
                            </td>
                          )}

                          <td className="py-2 px-3 border-r border-slate-200">
                            <div className="flex items-center justify-between gap-2">
                              {sIdx === 0 ? (
                                <span className="font-bold text-slate-900">{item.itemTitle}</span>
                              ) : (
                                <span className="text-slate-400 pl-4">↳</span>
                              )}
                              <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                                {sub.label}
                              </span>
                            </div>
                            {sIdx === 0 && item.standardRef && (
                              <span className="text-xs text-slate-400 block mt-0.5">
                                อ้างอิง: {item.standardRef}
                              </span>
                            )}
                          </td>

                          <td className="py-2 px-2 border-r border-slate-200 text-center font-mono text-[11px] text-slate-700 bg-slate-50/30">
                            {sub.standardSpec}
                          </td>

                          {/* Inspected Value */}
                          <td className="py-1.5 px-2 border-r border-slate-200">
                            <input
                              type="text"
                              value={sub.inspectedValue}
                              onChange={(e) =>
                                handleUpdateSubRow(item.id, sub.key, {
                                  inspectedValue: e.target.value,
                                })
                              }
                              className="w-full text-xs font-mono font-semibold px-2 py-1 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
                            />
                          </td>

                          {/* Inspect Status OK/NO */}
                          <td className="py-1.5 px-2 border-r border-slate-200 text-center">
                            <select
                              value={sub.inspectStatus}
                              onChange={(e) =>
                                handleUpdateSubRow(item.id, sub.key, {
                                  inspectStatus: e.target.value as 'OK' | 'NO' | '-',
                                })
                              }
                              className={`text-xs font-bold px-2 py-1 rounded border ${
                                sub.inspectStatus === 'OK'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : sub.inspectStatus === 'NO'
                                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                              }`}
                            >
                              <option value="OK">OK</option>
                              <option value="NO">NO</option>
                              <option value="-">-</option>
                            </select>
                          </td>

                          {/* Corrective Action */}
                          <td className="py-1.5 px-2 border-r border-slate-200">
                            <input
                              type="text"
                              value={sub.correctiveAction}
                              onChange={(e) =>
                                handleUpdateSubRow(item.id, sub.key, {
                                  correctiveAction: e.target.value,
                                })
                              }
                              placeholder="เช่น ทำความสะอาด"
                              className="w-full text-xs px-2 py-1 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                            />
                          </td>

                          {/* Corrective Status OK/NO */}
                          <td className="py-1.5 px-2 border-r border-slate-200 text-center">
                            <select
                              value={sub.correctiveStatus}
                              onChange={(e) =>
                                handleUpdateSubRow(item.id, sub.key, {
                                  correctiveStatus: e.target.value as 'OK' | 'NO' | '-',
                                })
                              }
                              className={`text-xs font-bold px-2 py-1 rounded border ${
                                sub.correctiveStatus === 'OK'
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : sub.correctiveStatus === 'NO'
                                  ? 'bg-red-100 text-red-800 border-red-300'
                                  : 'bg-slate-100 text-slate-600 border-slate-300'
                              }`}
                            >
                              <option value="-">-</option>
                              <option value="OK">OK</option>
                              <option value="NO">NO</option>
                            </select>
                          </td>

                          {/* Notes */}
                          {sIdx === 0 ? (
                            <td className="py-1.5 px-2" rowSpan={item.subRows.length}>
                              <textarea
                                value={item.notes || ''}
                                onChange={(e) =>
                                  handleUpdateItem(item.id, { notes: e.target.value })
                                }
                                rows={item.subRows.length * 2 - 1}
                                className="w-full text-xs p-1.5 bg-slate-50 border border-slate-200 rounded focus:bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-hidden resize-none"
                                placeholder="หมายเหตุ..."
                              />
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                }

                // Item 19: Voltage & Current Special Row
                if (item.id === 19) {
                  return (
                    <tr key={`item-${item.id}`} className="border-t-2 border-slate-200 bg-emerald-50/20">
                      <td className="py-3 px-2 text-center font-bold font-mono border-r border-slate-200 bg-slate-50/50">
                        19
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200">
                        <span className="font-bold text-slate-900 block">{item.itemTitle}</span>
                        <span className="text-xs text-slate-400 font-mono">
                          อ้างอิง: หลักเกณฑ์ฯ ข้อ 4.5.6 - 4.5.7 หน้า 23-24
                        </span>
                      </td>
                      <td className="py-3 px-2 border-r border-slate-200 text-center font-mono text-xs text-slate-700 bg-slate-50/30">
                        ปลายสาย ≥200V / Unbalance ≤20%
                      </td>
                      <td className="py-3 px-3 border-r border-slate-200" colSpan={4}>
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-700">วัดแรงดัน (V.):</span>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-500">A-N:</span>
                              <input
                                type="number"
                                value={v.vAn || 245}
                                onChange={(e) =>
                                  onChangeFormData({
                                    voltageCurrentMeasurements: {
                                      ...v,
                                      vAn: parseFloat(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-16 text-center font-mono font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-500">B-N:</span>
                              <input
                                type="number"
                                value={v.vBn || 244}
                                onChange={(e) =>
                                  onChangeFormData({
                                    voltageCurrentMeasurements: {
                                      ...v,
                                      vBn: parseFloat(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-16 text-center font-mono font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-500">C-N:</span>
                              <input
                                type="number"
                                value={v.vCn || 245}
                                onChange={(e) =>
                                  onChangeFormData({
                                    voltageCurrentMeasurements: {
                                      ...v,
                                      vCn: parseFloat(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-16 text-center font-mono font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-700">วัดกระแส (A.):</span>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-500">A=:</span>
                              <input
                                type="number"
                                step="0.1"
                                value={v.iA || ''}
                                onChange={(e) =>
                                  onChangeFormData({
                                    voltageCurrentMeasurements: {
                                      ...v,
                                      iA: parseFloat(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-16 text-center font-mono font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5"
                                placeholder="แอมป์"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-500">B=:</span>
                              <input
                                type="number"
                                step="0.1"
                                value={v.iB || ''}
                                onChange={(e) =>
                                  onChangeFormData({
                                    voltageCurrentMeasurements: {
                                      ...v,
                                      iB: parseFloat(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-16 text-center font-mono font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5"
                                placeholder="แอมป์"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-xs font-bold text-slate-500">C=:</span>
                              <input
                                type="number"
                                step="0.1"
                                value={v.iC || ''}
                                onChange={(e) =>
                                  onChangeFormData({
                                    voltageCurrentMeasurements: {
                                      ...v,
                                      iC: parseFloat(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-16 text-center font-mono font-bold bg-white border border-slate-300 rounded px-1.5 py-0.5"
                                placeholder="แอมป์"
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={item.notes || ''}
                          onChange={(e) => handleUpdateItem(item.id, { notes: e.target.value })}
                          placeholder="หมายเหตุ..."
                          className="w-full text-xs px-2 py-1 bg-white border border-slate-300 rounded"
                        />
                      </td>
                    </tr>
                  );
                }

                // Standard Single Row Item
                return (
                  <tr key={`item-${item.id}`} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-2 text-center font-bold font-mono border-r border-slate-200 bg-slate-50/50">
                      {item.id}
                    </td>

                    <td className="py-2 px-3 border-r border-slate-200">
                      <span className="font-semibold text-slate-900 block">{item.itemTitle}</span>
                      {item.standardRef && (
                        <span className="text-xs text-slate-400 block mt-0.5">
                          {item.standardRef}
                        </span>
                      )}
                    </td>

                    <td className="py-2 px-2 border-r border-slate-200 text-center font-mono text-[11px] text-slate-700 bg-slate-50/30">
                      {item.standardSpec}
                    </td>

                    {/* Inspected Value */}
                    <td className="py-1.5 px-2 border-r border-slate-200">
                      <input
                        type="text"
                        value={item.inspectedValue}
                        onChange={(e) =>
                          handleUpdateItem(item.id, { inspectedValue: e.target.value })
                        }
                        className="w-full text-xs font-mono font-semibold px-2 py-1 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-emerald-500 focus:outline-hidden"
                      />
                    </td>

                    {/* Inspect Status OK/NO */}
                    <td className="py-1.5 px-2 border-r border-slate-200 text-center">
                      <select
                        value={item.inspectStatus}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
                            inspectStatus: e.target.value as 'OK' | 'NO' | '-',
                          })
                        }
                        className={`text-xs font-bold px-2 py-1 rounded border ${
                          item.inspectStatus === 'OK'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : item.inspectStatus === 'NO'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-slate-100 text-slate-600 border-slate-300'
                        }`}
                      >
                        <option value="OK">OK</option>
                        <option value="NO">NO</option>
                        <option value="-">-</option>
                      </select>
                    </td>

                    {/* Corrective Action */}
                    <td className="py-1.5 px-2 border-r border-slate-200">
                      <input
                        type="text"
                        value={item.correctiveAction}
                        onChange={(e) =>
                          handleUpdateItem(item.id, { correctiveAction: e.target.value })
                        }
                        placeholder="การแก้ไข..."
                        className="w-full text-xs px-2 py-1 bg-white border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                      />
                    </td>

                    {/* Corrective Status OK/NO */}
                    <td className="py-1.5 px-2 border-r border-slate-200 text-center">
                      <select
                        value={item.correctiveStatus}
                        onChange={(e) =>
                          handleUpdateItem(item.id, {
                            correctiveStatus: e.target.value as 'OK' | 'NO' | '-',
                          })
                        }
                        className={`text-xs font-bold px-2 py-1 rounded border ${
                          item.correctiveStatus === 'OK'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : item.correctiveStatus === 'NO'
                            ? 'bg-red-100 text-red-800 border-red-300'
                            : 'bg-slate-100 text-slate-600 border-slate-300'
                        }`}
                      >
                        <option value="-">-</option>
                        <option value="OK">OK</option>
                        <option value="NO">NO</option>
                      </select>
                    </td>

                    {/* Notes */}
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={item.notes || ''}
                        onChange={(e) => handleUpdateItem(item.id, { notes: e.target.value })}
                        placeholder="หมายเหตุ..."
                        className="w-full text-xs px-2 py-1 bg-white border border-slate-300 rounded"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 3. Bottom Verdict & Signatures Card */}
        <div className="bg-slate-50 p-5 border-t border-slate-200 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                หมายเหตุสรุปภาพรวม (General Notes):
              </label>
              <textarea
                value={formData.generalNotes || 'ปกติ'}
                onChange={(e) => onChangeFormData({ generalNotes: e.target.value })}
                rows={2}
                className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                placeholder="เช่น ปกติ หรือ ทำการแก้ไขเรียบร้อยแล้ว..."
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-slate-700 font-bold text-xs">
                  ผลการตรวจสอบขั้นสุดท้าย (Final Verdict):
                </label>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                    hasAnyFailedCheck
                      ? 'bg-rose-100 text-rose-800 border-rose-300'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  }`}
                >
                  {hasAnyFailedCheck
                    ? `พบไม่ผ่านเกณฑ์ ${failedItems.length} รายการ`
                    : 'ผ่านเกณฑ์ครบ 19 ข้อ 100%'}
                </span>
              </div>

              <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-slate-200">
                <label
                  className={`flex items-center gap-2 font-bold text-xs ${
                    hasAnyFailedCheck
                      ? 'opacity-50 text-slate-400 cursor-not-allowed'
                      : 'cursor-pointer text-slate-800'
                  }`}
                  title={
                    hasAnyFailedCheck
                      ? 'ไม่สามารถเลือก "ผ่าน" ได้เนื่องจากมีรายการตรวจที่ยังไม่ผ่านเกณฑ์มาตรฐาน'
                      : 'ผ่านการตรวจสอบ'
                  }
                >
                  <input
                    type="radio"
                    name="finalVerdict"
                    disabled={hasAnyFailedCheck}
                    checked={formData.finalInspectionVerdict !== 'fail' && !hasAnyFailedCheck}
                    onChange={() =>
                      onChangeFormData({
                        finalInspectionVerdict: 'pass',
                        overallResult: 'pass',
                        classification: 'หม้อแปลงดี',
                        overallClassification: 'หม้อแปลงดี',
                      })
                    }
                    className="w-4 h-4 text-[#006948] focus:ring-emerald-500"
                  />
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>ผ่านการตรวจสอบ (PASS)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-slate-800">
                  <input
                    type="radio"
                    name="finalVerdict"
                    checked={formData.finalInspectionVerdict === 'fail' || hasAnyFailedCheck}
                    onChange={() =>
                      onChangeFormData({
                        finalInspectionVerdict: 'fail',
                        overallResult: 'corrective',
                        classification: 'หม้อแปลงชำรุดหนัก',
                        overallClassification: 'หม้อแปลงชำรุดหนัก',
                      })
                    }
                    className="w-4 h-4 text-rose-600 focus:ring-rose-500"
                  />
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  <span>ไม่ผ่านการตรวจสอบ (FAIL)</span>
                </label>
              </div>

              {/* Strict Rule Notice */}
              {hasAnyFailedCheck ? (
                <div className="mt-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-900 flex items-start gap-1.5 leading-snug">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-rose-950">
                      กฎข้อกำหนด กฟภ. (Single-Defect Fail Rule):
                    </strong>
                    <span>
                      ตรวจพบรายการที่ไม่ผ่านเกณฑ์มาตรฐาน กฟภ. จำนวน {failedItems.length} รายการ (
                      {failedItems.map((f) => `ข้อ ${f.id}`).join(', ')}) ระบบจึงแสดงผลเป็น{' '}
                      <strong className="text-rose-700">"ไม่ผ่าน"</strong> ทันที
                      จะผ่านได้ก็ต่อเมื่อค่าที่ตรวจต้องได้ตามมาตรฐานครบทุกข้อ
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>มาตรฐาน กฟภ. สมบูรณ์:</strong> ผ่านเกณฑ์มาตรฐานครบถ้วนทั้ง 19 รายการ (100% Compliant) สภาพสมบูรณ์พร้อมจ่ายไฟ
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Field Photos Section for 19-Items Official Form */}
          <div className="pt-2 border-t border-slate-200">
            <FieldPhotoUploader
              photos={formData.fieldPhotos || []}
              onChangePhotos={(photos) => onChangeFormData({ fieldPhotos: photos })}
              uploaderName={formData.testedByName || formData.inspectorName || 'ช่างเทคนิค กฟภ.'}
              title="รูปภาพหลักฐานหน้างานช่วงบันทึกผล 19 ข้อมาตรฐาน (Official Field Photos)"
              subtitle="ถ่ายภาพหน้างานจริง (เนมเพลทหม้อแปลง, มิเตอร์วัดค่า, การทดสอบความต้านทานดิน, บุชชิ่ง, ถ้วยทดสอบน้ำมัน) เพื่อแนบเป็นหลักฐานประกอบรายงาน"
            />
          </div>

          {/* Dual Signatures Editor (PEA & Customer) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            {/* Tested by (PEA) */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col gap-2">
              <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#006948]"></span>
                ผู้ตรวจสอบ (Tested by - กฟภ.)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-xs text-slate-500 block">หน่วยงาน/สังกัด:</span>
                  <input
                    type="text"
                    value={formData.testedByCompany || 'PROVINCIAL ELECTRICITY AUTHORITY'}
                    onChange={(e) => onChangeFormData({ testedByCompany: e.target.value })}
                    className="w-full border border-slate-300 rounded px-2 py-1 font-mono text-[11px]"
                  />
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">ชื่อ-สกุลผู้ตรวจ:</span>
                  <input
                    type="text"
                    value={formData.testedByName || formData.inspectorName || 'นายประสิทธิ์ วงศ์วรรณ'}
                    onChange={(e) =>
                      onChangeFormData({
                        testedByName: e.target.value,
                        inspectorName: e.target.value,
                      })
                    }
                    className="w-full border border-slate-300 rounded px-2 py-1 text-[11px]"
                  />
                </div>
              </div>
            </div>

            {/* Accepted by (Customer) */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col gap-2">
              <span className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                ผู้รับมอบงาน / ลูกค้า (Accepted by - Customer)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-xs text-slate-500 block">ชื่อหน่วยงาน/ลูกค้า:</span>
                  <input
                    type="text"
                    value={formData.acceptedByCustomer || formData.customerLocation || ''}
                    onChange={(e) => onChangeFormData({ acceptedByCustomer: e.target.value })}
                    placeholder="เช่น ธนาคารกรุงไทย..."
                    className="w-full border border-slate-300 rounded px-2 py-1 text-[11px]"
                  />
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">ชื่อผู้รับมอบงาน:</span>
                  <input
                    type="text"
                    value={formData.acceptedByName || ''}
                    onChange={(e) => onChangeFormData({ acceptedByName: e.target.value })}
                    placeholder="ชื่อ-สกุล ตัวแทนลูกค้า"
                    className="w-full border border-slate-300 rounded px-2 py-1 text-[11px]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAnalysis}
                className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#006948] border border-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>วิเคราะห์เทียบเกณฑ์มาตรฐาน กฟภ. 2568</span>
              </button>

              <button
                type="button"
                onClick={onOpenPrint}
                className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>เปิดแบบฟอร์มเพื่อพิมพ์ (A4 Print Preview)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onSave}
              className="px-5 py-2.5 bg-[#006948] hover:bg-[#005238] text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกผลการตรวจสอบและบำรุงรักษา</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
