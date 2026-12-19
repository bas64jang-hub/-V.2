import React from 'react';
import { InspectionRecord } from '../types';
import { PEA_19_MAINTENANCE_DEFINITIONS } from '../data/peaOfficialMaintenanceStandard';
import { Printer, Download, ArrowLeft, CheckSquare, Square } from 'lucide-react';

interface OfficialPeaMaintenancePrintViewProps {
  formData: InspectionRecord;
  onBackToEdit?: () => void;
}

export const OfficialPeaMaintenancePrintView: React.FC<OfficialPeaMaintenancePrintViewProps> = ({
  formData,
  onBackToEdit,
}) => {
  const v = formData.voltageCurrentMeasurements || {
    vAn: formData.loadMeasurement?.vAn || 245,
    vBn: formData.loadMeasurement?.vBn || 244,
    vCn: formData.loadMeasurement?.vCn || 245,
    iA: formData.loadMeasurement?.iA || 0,
    iB: formData.loadMeasurement?.iB || 0,
    iC: formData.loadMeasurement?.iC || 0,
  };

  const items = formData.maintenanceItems && formData.maintenanceItems.length >= 19
    ? formData.maintenanceItems
    : PEA_19_MAINTENANCE_DEFINITIONS.map(def => ({
        id: def.id,
        itemTitle: def.itemTitle,
        standardSpec: def.standardSpec,
        inspectedValue: def.defaultInspectValue,
        inspectStatus: def.defaultStatus,
        correctiveAction: def.defaultAction,
        correctiveStatus: def.defaultActionStatus,
        notes: def.defaultNotes || '',
        subRows: def.subRowsConfig?.map(s => ({
          key: s.key,
          label: s.label,
          standardSpec: s.standardSpec,
          inspectedValue: s.defaultInspectValue,
          inspectStatus: s.defaultStatus,
          correctiveAction: s.defaultAction,
          correctiveStatus: s.defaultActionStatus,
          notes: s.defaultNotes || '',
        })),
      }));

  // กฎเกณฑ์ กฟภ.: เมื่อค่าไม่ผ่านแค่ 1 การตรวจให้แสดงว่าไม่ผ่าน จะผ่านก็ต่อเมื่อค่าที่ตรวจต้องได้ตามมาตรฐานครบทุกข้อ
  const hasFailedChecklist = items.some(it => {
    const isSelfNo = it.inspectStatus === 'NO' && it.correctiveStatus !== 'OK';
    const hasSubNo = it.subRows?.some(
      sub => sub.inspectStatus === 'NO' && sub.correctiveStatus !== 'OK'
    );
    return isSelfNo || hasSubNo;
  });

  const isPass =
    !hasFailedChecklist &&
    !formData.tankDamaged &&
    formData.finalInspectionVerdict !== 'fail' &&
    formData.overallResult !== 'corrective' &&
    formData.overallResult !== 'segregate';

  return (
    <div className="flex flex-col gap-5">
      {/* Top action toolbar (hidden on print) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          {onBackToEdit && (
            <button
              type="button"
              onClick={onBackToEdit}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500" />
              <span>กลับไปแก้ไขฟอร์ม</span>
            </button>
          )}
          <span className="text-xs font-bold text-slate-700">
            แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง (A4 Official Printable Document)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-[#006948] hover:bg-[#005238] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์เอกสาร (Print / PDF)</span>
          </button>
        </div>
      </div>

      {/* A4 Paper Document Container */}
      <div className="bg-white mx-auto w-full max-w-[850px] p-6 sm:p-8 rounded-xl shadow-md border border-slate-300 text-slate-900 print:p-0 print:m-0 print:border-none print:shadow-none print:w-full print:max-w-none text-[11px] font-sans">
        
        {/* Document Border Frame */}
        <div className="border border-slate-900 p-2 sm:p-3">
          
          {/* Header Block */}
          <div className="border border-slate-900 p-2 mb-2">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <div className="flex items-center gap-2.5">
                {/* Official PEA Emblem Logo */}
                <div className="w-12 h-12 flex items-center justify-center shrink-0">
                  <img
                    src="https://upload.wikimedia.org/wikipedia/th/thumb/f/f6/Provincial_Electricity_Authority_Logo.svg/200px-Provincial_Electricity_Authority_Logo.svg.png"
                    alt="PEA Logo"
                    className="max-h-11 max-w-11 object-contain"
                    onError={(e) => {
                      // Fallback SVG if image not loadable
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <span className="hidden print:inline-block font-bold text-[10px] text-purple-900">กฟภ.</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-base tracking-wide text-slate-900 font-serif">การไฟฟ้าส่วนภูมิภาค</span>
                  <span className="text-[10px] tracking-wider text-slate-700 font-semibold font-mono">PROVINCIAL ELECTRICITY AUTHORITY</span>
                </div>
              </div>

              <div className="flex flex-col items-end text-xs">
                <div className="border border-slate-900 px-3 py-0.5 font-bold mb-1">
                  โครงการ: <span className="font-normal">{formData.projectName || 'งานบำรุงรักษาหม้อแปลงตามวาระ กฟภ.'}</span>
                </div>
                <span className="font-mono text-[10px]">Page 1 of 1</span>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center py-1.5 font-bold text-sm tracking-wide text-slate-900 border-b border-slate-900">
              แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง
            </div>

            {/* Specification Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-2 gap-y-1 text-[10px] pt-1.5">
              <div>
                <span className="font-bold">สถานที่:</span> {formData.customerLocation || formData.transformerName}
              </div>
              <div className="col-span-2">
                <span className="font-bold">สถานที่ติดตั้ง:</span> {formData.installedLocation || formData.substationArea || 'ภายในพื้นที่บริการ'}
              </div>
              <div className="text-right sm:text-left">
                <span className="font-bold">PEA:</span> <span className="font-mono font-bold text-[#006948]">{formData.peaNo || formData.transformerId}</span>
              </div>

              <div>
                <span className="font-bold">ขนาดหม้อแปลง:</span> <span className="font-mono font-bold">{formData.ratedKva} KVA</span>
              </div>
              <div>
                <span className="font-bold">พิกัดด้านแรงสูง(HV.):</span> <span className="font-mono">{formData.hvVoltageKv ? formData.hvVoltageKv * 1000 : 22000} V</span>
              </div>
              <div className="col-span-2">
                <span className="font-bold">พิกัดด้านแรงต่ำ(LV.):</span> <span className="font-mono">{formData.lvVoltageV || 400}/230 V</span>
              </div>

              <div>
                <span className="font-bold">อิมพีแดนท์ %:</span> <span className="font-mono">{formData.impedanceZPercent || 4.05}</span>
              </div>
              <div>
                <span className="font-bold">Serial:</span> <span className="font-mono">{formData.serialNo || '-'}</span>
              </div>
              <div>
                <span className="font-bold">บริษัทผู้ผลิต:</span> {formData.brand || 'EKARAT'}
              </div>
              <div>
                <span className="font-bold">ปีที่ผลิต:</span> <span className="font-mono">{formData.mfgYear || '2013'}</span>
              </div>

              <div>
                <span className="font-bold">ปริมาณน้ำมัน:</span> <span className="font-mono">{formData.oilVolumeLiters || 170} ลิตร</span>
              </div>
              <div>
                <span className="font-bold">น้ำหนักรวม:</span> <span className="font-mono">{formData.totalWeightKg || 505} กก.</span>
              </div>
              <div className="col-span-2">
                <span className="font-bold">เวคเตอร์กรุ๊ป:</span> <span className="font-mono font-bold">{formData.vectorGroup || 'Dyn11'}</span>
              </div>
            </div>
          </div>

          {/* 19 Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[10px] border-collapse border border-slate-900 leading-tight">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-900 text-center">
                  <th className="border border-slate-900 py-1 px-1 w-7" rowSpan={2}>ที่</th>
                  <th className="border border-slate-900 py-1 px-2" rowSpan={2}>รายการ</th>
                  <th className="border border-slate-900 py-1 px-2 w-28" rowSpan={2}>พิกัดมาตรฐาน</th>
                  <th className="border border-slate-900 py-0.5 px-2" colSpan={2}>ผลการบำรุงรักษา</th>
                  <th className="border border-slate-900 py-0.5 px-2" colSpan={2}>ผลการแก้ไข</th>
                  <th className="border border-slate-900 py-1 px-2 w-24" rowSpan={2}>หมายเหตุ</th>
                </tr>
                <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-900 text-center">
                  <th className="border border-slate-900 py-0.5 px-1 w-24">ผลการตรวจ</th>
                  <th className="border border-slate-900 py-0.5 px-1 w-12">OK/NO</th>
                  <th className="border border-slate-900 py-0.5 px-1 w-28">การแก้ไข</th>
                  <th className="border border-slate-900 py-0.5 px-1 w-12">OK/NO</th>
                </tr>
              </thead>
              <tbody>
                {/* Item 1: Oil BDV */}
                {(() => {
                  const it1 = items.find(i => i.id === 1) || items[0];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">1</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">ค่าความเป็นฉนวนของน้ำมัน</td>
                      <td className="border border-slate-900 py-1 px-2 font-mono">&gt; 30 KV</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono font-bold">{it1.inspectedValue || '40.02 kV'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">{it1.inspectStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it1.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it1.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it1.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 2: Insulation Resistance with sub-items */}
                {(() => {
                  const it2 = items.find(i => i.id === 2);
                  const subHVLV = it2?.subRows?.find(s => s.key === 'hv-lv') || { label: 'HV. - LV.', inspectedValue: '30 GΩ', inspectStatus: 'OK' as const, correctiveAction: '-', correctiveStatus: '-' as const };
                  const subHVG = it2?.subRows?.find(s => s.key === 'hv-g') || { label: 'HV. - G.', inspectedValue: '35 GΩ', inspectStatus: 'OK' as const, correctiveAction: '-', correctiveStatus: '-' as const };
                  const subLVG = it2?.subRows?.find(s => s.key === 'lv-g') || { label: 'LV. - G.', inspectedValue: '35 GΩ', inspectStatus: 'OK' as const, correctiveAction: '-', correctiveStatus: '-' as const };
                  
                  return (
                    <>
                      <tr>
                        <td className="border border-slate-900 py-1 px-1 text-center font-bold" rowSpan={3}>2</td>
                        <td className="border border-slate-900 py-0.5 px-2">
                          <div className="flex justify-between items-center">
                            <span>ค่าความต้านทานขดลวด</span>
                            <span className="font-mono font-bold">HV. - LV.</span>
                          </div>
                        </td>
                        <td className="border border-slate-900 py-0.5 px-2 font-mono">&gt; 500 MΩ</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono font-bold">{subHVLV.inspectedValue || '30 GΩ'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold">{subHVLV.inspectStatus || 'OK'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono">{subHVLV.correctiveAction || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center">{subHVLV.correctiveStatus || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-[9px]" rowSpan={3}>{it2?.notes || ''}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-900 py-0.5 px-2 text-right font-mono font-bold">HV. - G.</td>
                        <td className="border border-slate-900 py-0.5 px-2 font-mono">&gt; 500 MΩ</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono font-bold">{subHVG.inspectedValue || '35 GΩ'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold">{subHVG.inspectStatus || 'OK'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono">{subHVG.correctiveAction || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center">{subHVG.correctiveStatus || '-'}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-900 py-0.5 px-2 text-right font-mono font-bold">LV. - G.</td>
                        <td className="border border-slate-900 py-0.5 px-2 font-mono">&gt; 500 MΩ</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono font-bold">{subLVG.inspectedValue || '35 GΩ'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold">{subLVG.inspectStatus || 'OK'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono">{subLVG.correctiveAction || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center">{subLVG.correctiveStatus || '-'}</td>
                      </tr>
                    </>
                  );
                })()}

                {/* Item 3: สารดูดความชื้น */}
                {(() => {
                  const it3 = items.find(i => i.id === 3) || items[2];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">3</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">สารดูดความชื้น</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">-</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it3.inspectedValue || 'ปกติ'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">{it3.inspectStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it3.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it3.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it3.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 4: ตรวจสอบค่ากราวด์ with sub-items */}
                {(() => {
                  const it4 = items.find(i => i.id === 4);
                  const subArr = it4?.subRows?.find(s => s.key === 'lv-arrester') || { label: 'LV.-Arrester', inspectedValue: '5.20 Ω', inspectStatus: 'OK' as const, correctiveAction: '-', correctiveStatus: '-' as const, notes: '' };
                  const subTank = it4?.subRows?.find(s => s.key === 'hv-tank-g') || { label: 'HV.-Tank-G', inspectedValue: '8.50 Ω', inspectStatus: 'OK' as const, correctiveAction: '-', correctiveStatus: '-' as const, notes: 'รับได้' };
                  return (
                    <>
                      <tr>
                        <td className="border border-slate-900 py-1 px-1 text-center font-bold" rowSpan={2}>4</td>
                        <td className="border border-slate-900 py-0.5 px-2">
                          <div className="flex justify-between items-center">
                            <span>ตรวจสอบค่ากราวด์</span>
                            <span className="font-mono font-bold">LV.-Arrester</span>
                          </div>
                        </td>
                        <td className="border border-slate-900 py-0.5 px-2 font-mono">&lt; 5 Ω</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono font-bold">{subArr.inspectedValue || '5.20 Ω'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold">{subArr.inspectStatus || 'OK'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono">{subArr.correctiveAction || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center">{subArr.correctiveStatus || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-[9px]">{subArr.notes || ''}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-900 py-0.5 px-2 text-right font-mono font-bold">HV.-Tank-G</td>
                        <td className="border border-slate-900 py-0.5 px-2 font-mono">&lt; 5 Ω</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono font-bold">{subTank.inspectedValue || '8.50 Ω'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold">{subTank.inspectStatus || 'OK'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center font-mono">{subTank.correctiveAction || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center">{subTank.correctiveStatus || '-'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-[9px] font-bold text-amber-900">{subTank.notes || 'รับได้'}</td>
                      </tr>
                    </>
                  );
                })()}

                {/* Item 5: สภาพขั้วต่อสาย (HV & LV) */}
                {(() => {
                  const it5 = items.find(i => i.id === 5);
                  const subHV = it5?.subRows?.find(s => s.key === 'hv-terminal') || { label: 'HV.', inspectedValue: 'สกปรก', inspectStatus: 'NO' as const, correctiveAction: 'ทำความสะอาด', correctiveStatus: 'OK' as const };
                  const subLV = it5?.subRows?.find(s => s.key === 'lv-terminal') || { label: 'LV.', inspectedValue: 'สกปรก', inspectStatus: 'NO' as const, correctiveAction: 'ทำความสะอาด', correctiveStatus: 'OK' as const };
                  return (
                    <>
                      <tr>
                        <td className="border border-slate-900 py-1 px-1 text-center font-bold" rowSpan={2}>5</td>
                        <td className="border border-slate-900 py-0.5 px-2">
                          <div className="flex justify-between items-center">
                            <span>สภาพขั้วต่อสาย</span>
                            <span className="font-mono font-bold">HV.</span>
                          </div>
                        </td>
                        <td className="border border-slate-900 py-0.5 px-2">สะอาด,ต่อแน่น</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subHV.inspectedValue || 'สกปรก'}</td>
                        <td className={`border border-slate-900 py-0.5 px-1 text-center font-bold ${subHV.inspectStatus === 'NO' ? 'text-amber-800' : ''}`}>{subHV.inspectStatus || 'NO'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subHV.correctiveAction || 'ทำความสะอาด'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold text-emerald-800">{subHV.correctiveStatus || 'OK'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-[9px]" rowSpan={2}>{it5?.notes || ''}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-900 py-0.5 px-2 text-right font-mono font-bold">LV.</td>
                        <td className="border border-slate-900 py-0.5 px-2">สะอาด,ต่อแน่น</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subLV.inspectedValue || 'สกปรก'}</td>
                        <td className={`border border-slate-900 py-0.5 px-1 text-center font-bold ${subLV.inspectStatus === 'NO' ? 'text-amber-800' : ''}`}>{subLV.inspectStatus || 'NO'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subLV.correctiveAction || 'ทำความสะอาด'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold text-emerald-800">{subLV.correctiveStatus || 'OK'}</td>
                      </tr>
                    </>
                  );
                })()}

                {/* Item 6: BUSHING (HV & LV) */}
                {(() => {
                  const it6 = items.find(i => i.id === 6);
                  const subHV = it6?.subRows?.find(s => s.key === 'hv-bushing') || { label: 'HV.', inspectedValue: 'สกปรก', inspectStatus: 'NO' as const, correctiveAction: 'ทำความสะอาด', correctiveStatus: 'OK' as const };
                  const subLV = it6?.subRows?.find(s => s.key === 'lv-bushing') || { label: 'LV.', inspectedValue: 'สกปรก', inspectStatus: 'NO' as const, correctiveAction: 'ทำความสะอาด', correctiveStatus: 'OK' as const };
                  return (
                    <>
                      <tr>
                        <td className="border border-slate-900 py-1 px-1 text-center font-bold" rowSpan={2}>6</td>
                        <td className="border border-slate-900 py-0.5 px-2">
                          <div className="flex justify-between items-center">
                            <span>BUSHING</span>
                            <span className="font-mono font-bold">HV.</span>
                          </div>
                        </td>
                        <td className="border border-slate-900 py-0.5 px-2">สะอาด,ผิวเรียบ</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subHV.inspectedValue || 'สกปรก'}</td>
                        <td className={`border border-slate-900 py-0.5 px-1 text-center font-bold ${subHV.inspectStatus === 'NO' ? 'text-amber-800' : ''}`}>{subHV.inspectStatus || 'NO'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subHV.correctiveAction || 'ทำความสะอาด'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold text-emerald-800">{subHV.correctiveStatus || 'OK'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-[9px]" rowSpan={2}>{it6?.notes || ''}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-900 py-0.5 px-2 text-right font-mono font-bold">LV.</td>
                        <td className="border border-slate-900 py-0.5 px-2">สะอาด,ผิวเรียบ</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subLV.inspectedValue || 'สกปรก'}</td>
                        <td className={`border border-slate-900 py-0.5 px-1 text-center font-bold ${subLV.inspectStatus === 'NO' ? 'text-amber-800' : ''}`}>{subLV.inspectStatus || 'NO'}</td>
                        <td className="border border-slate-900 py-0.5 px-2 text-center">{subLV.correctiveAction || 'ทำความสะอาด'}</td>
                        <td className="border border-slate-900 py-0.5 px-1 text-center font-bold text-emerald-800">{subLV.correctiveStatus || 'OK'}</td>
                      </tr>
                    </>
                  );
                })()}

                {/* Item 7: ขั้วต่อสายดิน */}
                {(() => {
                  const it7 = items.find(i => i.id === 7) || items[6];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">7</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">ขั้วต่อสายดิน</td>
                      <td className="border border-slate-900 py-1 px-2">สะอาด,ต่อแน่น</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it7.inspectedValue || 'สกปรก'}</td>
                      <td className={`border border-slate-900 py-1 px-1 text-center font-bold ${it7.inspectStatus === 'NO' ? 'text-amber-800' : ''}`}>{it7.inspectStatus || 'NO'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it7.correctiveAction || 'ทำความสะอาด'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold text-emerald-800">{it7.correctiveStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it7.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 8: ปริมาณน้ำมัน */}
                {(() => {
                  const it8 = items.find(i => i.id === 8) || items[7];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">8</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">ปริมาณน้ำมัน</td>
                      <td className="border border-slate-900 py-1 px-2">เหนือระดับ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it8.inspectedValue || 'ปกติ'}</td>
                      <td className={`border border-slate-900 py-1 px-1 text-center font-bold ${it8.inspectStatus === 'NO' ? 'text-amber-800' : ''}`}>{it8.inspectStatus || 'NO'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-medium">{it8.correctiveAction || 'เติม 15 ลิตร'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold text-emerald-800">{it8.correctiveStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it8.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 9: รอยรั่วซึม */}
                {(() => {
                  const it9 = items.find(i => i.id === 9) || items[8];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">9</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">รอยรั่วซึม</td>
                      <td className="border border-slate-900 py-1 px-2">ปกติ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it9.inspectedValue || 'ปกติ'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">{it9.inspectStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it9.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it9.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it9.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 10: สภาพประเก็น */}
                {(() => {
                  const it10 = items.find(i => i.id === 10) || items[9];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">10</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">สภาพประเก็น</td>
                      <td className="border border-slate-900 py-1 px-2">ยืดหยุ่นได้</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it10.inspectedValue || 'พอยืดหยุ่น'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">{it10.inspectStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it10.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it10.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it10.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 11: กระเปาะใส่สารดูดความชื้น */}
                {(() => {
                  const it11 = items.find(i => i.id === 11) || items[10];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">11</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">กระเปาะใส่สารดูดความชื้น</td>
                      <td className="border border-slate-900 py-1 px-2">ปกติ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it11.inspectedValue || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it11.inspectStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it11.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it11.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it11.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 12: ถ้วยรอง และระดับน้ำมัน */}
                {(() => {
                  const it12 = items.find(i => i.id === 12) || items[11];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">12</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">ถ้วยรอง และระดับน้ำมัน</td>
                      <td className="border border-slate-900 py-1 px-2">สะอาด,ปกติ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it12.inspectedValue || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it12.inspectStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it12.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it12.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it12.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 13: ตำแหน่ง TAP CHANGER */}
                {(() => {
                  const it13 = items.find(i => i.id === 13) || items[12];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">13</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">ตำแหน่ง TAP CHANGER</td>
                      <td className="border border-slate-900 py-1 px-2 font-mono">Tap 5</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it13.inspectedValue || 'ตรงหมายเลข'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">{it13.inspectStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it13.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it13.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it13.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 14: สภาพตัวถังหม้อแปลง */}
                {(() => {
                  const it14 = items.find(i => i.id === 14) || items[13];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">14</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">สภาพตัวถังหม้อแปลง</td>
                      <td className="border border-slate-900 py-1 px-2">สะอาด,ผิวเรียบ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it14.inspectedValue || 'สกปรก'}</td>
                      <td className={`border border-slate-900 py-1 px-1 text-center font-bold ${it14.inspectStatus === 'NO' ? 'text-amber-800' : ''}`}>{it14.inspectStatus || 'NO'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it14.correctiveAction || 'ทำความสะอาด'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold text-emerald-800">{it14.correctiveStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it14.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 15: สภาพฐานหม้อแปลง */}
                {(() => {
                  const it15 = items.find(i => i.id === 15) || items[14];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">15</td>
                      <td className="border border-slate-900 py-1 px-2 font-medium">สภาพฐานหม้อแปลง</td>
                      <td className="border border-slate-900 py-1 px-2">ปกติ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center">{it15.inspectedValue || 'ปกติ'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">{it15.inspectStatus || 'OK'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it15.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it15.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it15.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 16: NITROGEN PRESSURE */}
                {(() => {
                  const it16 = items.find(i => i.id === 16) || items[15];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">16</td>
                      <td className="border border-slate-900 py-1 px-2 font-mono">NITROGEN PRESSURE</td>
                      <td className="border border-slate-900 py-1 px-2 font-mono">&lt; 0.25 %</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it16.inspectedValue || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it16.inspectStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it16.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it16.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it16.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 17: OIL TEMP, WINDING TEMP */}
                {(() => {
                  const it17 = items.find(i => i.id === 17) || items[16];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">17</td>
                      <td className="border border-slate-900 py-1 px-2 font-mono">OIL TEMP, WINDING TEMP</td>
                      <td className="border border-slate-900 py-1 px-2">ปกติ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it17.inspectedValue || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it17.inspectStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it17.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it17.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it17.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 18: PRESSURE RELIEF */}
                {(() => {
                  const it18 = items.find(i => i.id === 18) || items[17];
                  return (
                    <tr>
                      <td className="border border-slate-900 py-1 px-1 text-center font-bold">18</td>
                      <td className="border border-slate-900 py-1 px-2 font-mono">PRESSURE RELIEF</td>
                      <td className="border border-slate-900 py-1 px-2">ปกติ</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it18.inspectedValue || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it18.inspectStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-center font-mono">{it18.correctiveAction || '-'}</td>
                      <td className="border border-slate-900 py-1 px-1 text-center">{it18.correctiveStatus || '-'}</td>
                      <td className="border border-slate-900 py-1 px-2 text-[9px]">{it18.notes || ''}</td>
                    </tr>
                  );
                })()}

                {/* Item 19: Voltage & Current Measurements */}
                <tr>
                  <td className="border border-slate-900 py-1 px-1 text-center font-bold">19</td>
                  <td className="border border-slate-900 py-1 px-2 font-medium">
                    วัดแรงดัน (V.) และวัดกระแส (A.)
                  </td>
                  <td className="border border-slate-900 py-1 px-2" colSpan={6}>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold">A-N</span>
                        <span className="border border-slate-400 px-1.5 py-0.5 bg-slate-50">{v.vAn || 245}</span>
                        <span className="font-bold">B-N</span>
                        <span className="border border-slate-400 px-1.5 py-0.5 bg-slate-50">{v.vBn || 244}</span>
                        <span className="font-bold">C-N</span>
                        <span className="border border-slate-400 px-1.5 py-0.5 bg-slate-50">{v.vCn || 245}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold">A=</span>
                        <span className="border border-slate-400 px-1.5 py-0.5 bg-slate-50 min-w-8 text-center">{v.iA || '-'}</span>
                        <span className="font-bold">B=</span>
                        <span className="border border-slate-400 px-1.5 py-0.5 bg-slate-50 min-w-8 text-center">{v.iB || '-'}</span>
                        <span className="font-bold">C=</span>
                        <span className="border border-slate-400 px-1.5 py-0.5 bg-slate-50 min-w-8 text-center">{v.iC || '-'}</span>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Notes & Verdict Section */}
          <div className="mt-2 text-[10px] flex flex-col gap-1.5 border-b border-slate-900 pb-2">
            <div>
              <span className="font-bold">หมายเหตุ:</span>{' '}
              <span className="font-medium">{formData.generalNotes || 'ปกติ (ผ่านการตรวจสอบและบำรุงรักษาเรียบร้อย)'}</span>
            </div>

            <div className="flex items-center gap-6 pt-1">
              <span className="font-bold">ผลการตรวจสอบ :</span>
              <label className="flex items-center gap-1.5 cursor-pointer font-bold">
                {isPass ? (
                  <CheckSquare className="w-3.5 h-3.5 text-[#006948]" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>ผ่าน</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer font-bold">
                {!isPass ? (
                  <CheckSquare className="w-3.5 h-3.5 text-red-600" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>ไม่ผ่าน</span>
              </label>
            </div>
          </div>

          {/* Signatures Table */}
          <div className="mt-2">
            <table className="w-full text-left text-[10px] border-collapse border border-slate-900">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-900 font-bold">
                  <th className="border border-slate-900 py-1 px-2 w-32">Description</th>
                  <th className="border border-slate-900 py-1 px-3 w-1/2">Tested by</th>
                  <th className="border border-slate-900 py-1 px-3 w-1/2">Accepted by ( Customer )</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-900 py-1 px-2 font-bold bg-slate-50">Company</td>
                  <td className="border border-slate-900 py-1 px-3 font-semibold font-mono">
                    {formData.testedByCompany || 'PROVINCIAL ELECTRICITY AUTHORITY'}
                  </td>
                  <td className="border border-slate-900 py-1 px-3 font-semibold">
                    {formData.acceptedByCustomer || formData.customerLocation || formData.transformerName}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-900 py-1.5 px-2 font-bold bg-slate-50">Name (print)</td>
                  <td className="border border-slate-900 py-1.5 px-3">
                    {formData.testedByName || formData.inspectorName || 'นายประสิทธิ์ วงศ์วรรณ'}
                  </td>
                  <td className="border border-slate-900 py-1.5 px-3">
                    {formData.acceptedByName || 'ผู้แทนผู้รับมอบงาน / ลูกค้า'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-900 py-2.5 px-2 font-bold bg-slate-50">Signature</td>
                  <td className="border border-slate-900 py-2.5 px-3 font-serif italic text-slate-500">
                    {formData.testedByName ? `(ลงนาม) ${formData.testedByName}` : '.........................................................'}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-3 font-serif italic text-slate-500">
                    {formData.acceptedByName ? `(ลงนาม) ${formData.acceptedByName}` : '.........................................................'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-900 py-1 px-2 font-bold bg-slate-50">Date</td>
                  <td className="border border-slate-900 py-1 px-3 font-mono">
                    {formData.testedBySignDate || formData.inspectionDate || '2026-09-28'}
                  </td>
                  <td className="border border-slate-900 py-1 px-3 font-mono">
                    {formData.acceptedBySignDate || formData.inspectionDate || '2026-09-28'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>
      </div>
    </div>
  );
};
