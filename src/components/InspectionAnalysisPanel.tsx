import React, { useState } from 'react';
import { InspectionRecord } from '../types';
import {
  analyzeTransformerAgainstStandards,
  getStandardInsulationResistance,
  PEA_OIL_BDV_STANDARD,
  PEA_GROUNDING_STANDARDS,
  PEA_LOAD_STANDARDS,
  CategorizedRecommendation,
} from '../lib/peaStandards';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileText,
  Clock,
  ArrowRight,
  Sparkles,
  ShieldAlert,
  AlertOctagon,
  FileCheck,
  Wrench,
  CheckCheck,
  Check,
  ChevronRight,
  Info,
  Calendar,
  Layers,
  UserCheck,
} from 'lucide-react';

interface InspectionAnalysisPanelProps {
  formData: InspectionRecord;
  onApplyRecommendation?: (
    classification: string,
    summary: string,
    actions: string,
    verdict: 'pass' | 'fail'
  ) => void;
}

export const InspectionAnalysisPanel: React.FC<InspectionAnalysisPanelProps> = ({
  formData,
  onApplyRecommendation,
}) => {
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('all');

  const defectCount = formData.visualChecks?.filter((v) => v.status === 'defect').length || 0;
  const warningCount = formData.visualChecks?.filter((v) => v.status === 'warning').length || 0;

  const decision = analyzeTransformerAgainstStandards({
    ratedKva: formData.ratedKva,
    hvVoltageKv: formData.hvVoltageKv,
    tempC: formData.insulationTest?.ambientTempC || 30,
    hvGround1Min: formData.insulationTest?.hvGround1Min,
    hvGround10Min: formData.insulationTest?.hvGround10Min,
    polarizationIndex: formData.insulationTest?.polarizationIndex,
    lvGround1Min: formData.insulationTest?.lvGround1Min,
    hvLv1Min: formData.insulationTest?.hvLv1Min,
    avgBdvKv: formData.oilTest?.averageKv,
    surgeArresterGroundOhm: formData.groundTest?.surgeArresterGroundOhm,
    lvNeutralGroundOhm: formData.groundTest?.lvNeutralGroundOhm,
    loadPercent: formData.loadMeasurement?.loadPercent,
    currentUnbalancePercent: formData.loadMeasurement?.currentUnbalancePercent,
    visualChecksDefectCount: defectCount,
    visualChecksWarningCount: warningCount,
    tankDamaged: formData.tankDamaged,
    ageYears: formData.mfgYear ? new Date().getFullYear() - parseInt(formData.mfgYear) : 5,
    maintenanceItems: formData.maintenanceItems,
    voltageCurrentMeasurements: formData.voltageCurrentMeasurements,
  });

  const isStrictPass = decision.finalVerdict === 'pass';

  const badgeColor =
    decision.color === 'emerald'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
      : decision.color === 'amber'
      ? 'bg-amber-100 text-amber-900 border-amber-300'
      : decision.color === 'rose'
      ? 'bg-rose-100 text-rose-900 border-rose-300'
      : 'bg-red-100 text-red-900 border-red-300';

  const filteredCategories =
    selectedCategoryTab === 'all'
      ? decision.categorizedRecommendations
      : decision.categorizedRecommendations.filter((c) => c.categoryId === selectedCategoryTab);

  return (
    <div className="flex flex-col gap-6">
      {/* ============================================================== */}
      {/* 1. STRICT SINGLE-DEFECT FAIL RULE BANNER (กฎเหล็ก กฟภ.)       */}
      {/* "เมื่อค่าไม่ผ่านแค่ 1 การตรวจให้แสดงว่าไม่ผ่าน จะผ่านก็ต่อเมื่อ    */}
      {/*  ค่าที่ตรวจต้องได้ตามมาตรฐานครบถ้วน"                           */}
      {/* ============================================================== */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 shadow-sm transition-all ${
          isStrictPass
            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 ring-2 ring-emerald-500/10'
            : 'bg-gradient-to-r from-rose-50 via-rose-50/70 to-red-50/50 border-rose-300 text-rose-950 ring-2 ring-rose-500/10'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${
                isStrictPass ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white animate-pulse'
              }`}
            >
              {isStrictPass ? (
                <CheckCheck className="w-7 h-7" />
              ) : (
                <XCircle className="w-7 h-7" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/80 border border-slate-300 text-slate-700">
                  PEA 2568 ZERO-TOLERANCE COMPLIANCE RULE
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    isStrictPass
                      ? 'bg-emerald-200 text-emerald-900 border-emerald-300'
                      : 'bg-rose-200 text-rose-900 border-rose-300'
                  }`}
                >
                  {isStrictPass ? 'ผ่านเกณฑ์ 100% (ALL PASS)' : `ไม่ผ่านเกณฑ์ (${decision.failedItemsCount} รายการไม่ผ่าน)`}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black flex items-center gap-2 flex-wrap">
                <span>ผลสรุปการตัดสินตามเกณฑ์ กฟภ.:</span>
                <span
                  className={`px-3.5 py-1 rounded-xl font-black text-lg border shadow-xs ${
                    isStrictPass
                      ? 'bg-emerald-600 text-white border-emerald-700'
                      : 'bg-rose-600 text-white border-rose-700'
                  }`}
                >
                  {isStrictPass ? 'ผ่าน (PASS)' : 'ไม่ผ่าน (FAIL)'}
                </span>
                <span className={`text-sm font-bold px-3 py-1 rounded-xl border ${badgeColor}`}>
                  {decision.overallClassification}
                </span>
              </h2>

              <p className="text-xs sm:text-sm font-semibold mt-2 leading-relaxed">
                {decision.strictRuleMessage}
              </p>

              <p className="text-xs text-slate-600 mt-1">
                <strong>สาเหตุสำคัญ:</strong> {decision.primaryCause}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            {/* Quick Metrics Pills */}
            <div className="flex items-center gap-2 bg-white/90 p-2 rounded-xl border border-slate-200 text-xs font-mono shadow-2xs">
              <span className="px-2 py-1 bg-rose-100 text-rose-800 rounded-lg font-bold flex items-center gap-1">
                <XCircle className="w-3.5 h-3.5" />
                <span>ไม่ผ่าน: {decision.failedItemsCount}</span>
              </span>
              <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded-lg font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>ผ่าน: {decision.passedItemsCount}</span>
              </span>
              <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-lg">
                รวม: {decision.diagnostics.length} รายการ
              </span>
            </div>

            {onApplyRecommendation && (
              <button
                type="button"
                onClick={() =>
                  onApplyRecommendation(
                    decision.overallClassification === 'หม้อแปลงดี'
                      ? 'pass'
                      : decision.overallClassification === 'หม้อแปลงชำรุดเล็กน้อย'
                      ? 'warning'
                      : decision.overallClassification === 'หม้อแปลงชำรุดหนัก'
                      ? 'corrective'
                      : 'segregate',
                    decision.summaryExecutive,
                    decision.actionOptions.map((a) => a.title).join(' • '),
                    decision.finalVerdict
                  )
                }
                className="px-4 py-2.5 bg-[#006948] hover:bg-[#005238] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-200" />
                <span>ปรับข้อสรุปในแบบฟอร์มตามผลวิเคราะห์</span>
              </button>
            )}
          </div>
        </div>

        {/* Failed items callout when not pass */}
        {!isStrictPass && decision.failedChecks.length > 0 && (
          <div className="mt-4 pt-4 border-t border-rose-200/80">
            <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              รายการตรวจที่ไม่ผ่านเกณฑ์มาตรฐาน กฟภ. (ต้องได้รับการแก้ไขก่อนอนุมัติจ่ายไฟ):
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {decision.failedChecks.map((fc, i) => (
                <div
                  key={i}
                  className="bg-white/95 p-3 rounded-xl border border-rose-300 text-xs flex items-start gap-2.5 shadow-2xs"
                >
                  <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <span className="font-bold text-slate-900 block">{fc.name}</span>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 mt-0.5 font-mono">
                      <span>ค่าที่ตรวจได้: <strong className="text-rose-700">{fc.measured}</strong></span>
                      <span>มาตรฐาน: <strong className="text-slate-800">{fc.standard}</strong></span>
                    </div>
                    <span className="text-[11px] text-rose-700 block mt-1 font-sans">
                      เหตุผล: {fc.reason}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 2. CATEGORIZED RECOMMENDATIONS (คำแนะนำการปฏิบัติงานแบบแบ่งแยก) */}
      {/* ============================================================== */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-[#006948] flex items-center justify-center font-bold">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  คำแนะนำการปฏิบัติงานแบบแบ่งแยกตามหมวดหมู่ (Categorized Recommendations)
                </h3>
                <p className="text-xs text-slate-500">
                  แบ่งแยกคำแนะนำตามด้านเร่งด่วน การบำรุงรักษาตามวาระ ความปลอดภัยระบบจำหน่าย และระเบียบ SAP
                </p>
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategoryTab('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                selectedCategoryTab === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              ทั้งหมด ({decision.categorizedRecommendations.length} หมวด)
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategoryTab('safety_structure')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                selectedCategoryTab === 'safety_structure'
                  ? 'bg-rose-700 text-white'
                  : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200'
              }`}
            >
              🚨 เร่งด่วน / แก้ไข
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategoryTab('insulation_winding')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                selectedCategoryTab === 'insulation_winding'
                  ? 'bg-blue-700 text-white'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200'
              }`}
            >
              📋 บำรุงรักษาตามวาระ
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategoryTab('grounding_protection')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                selectedCategoryTab === 'grounding_protection'
                  ? 'bg-amber-700 text-white'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
              }`}
            >
              ⚡ ความปลอดภัยระบบ
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategoryTab('administrative_sap')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                selectedCategoryTab === 'administrative_sap'
                  ? 'bg-[#006948] text-white'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-[#006948] border border-emerald-200'
              }`}
            >
              💼 ระเบียบ SAP
            </button>
          </div>
        </div>

        {/* Categorized Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCategories.map((cat, idx) => {
            const isCritical = cat.severity === 'critical';
            const isWarn = cat.severity === 'warning';

            return (
              <div
                key={idx}
                className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition-shadow hover:shadow-md ${
                  isCritical
                    ? 'bg-rose-50/40 border-rose-300 ring-1 ring-rose-500/10'
                    : isWarn
                    ? 'bg-amber-50/40 border-amber-300 ring-1 ring-amber-500/10'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div>
                  {/* Category Header */}
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200/70 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 ${
                          isCritical
                            ? 'bg-rose-600 text-white'
                            : isWarn
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#006948] text-white'
                        }`}
                      >
                        {cat.categoryId === 'safety_structure' && <AlertOctagon className="w-5 h-5" />}
                        {cat.categoryId === 'insulation_winding' && <Clock className="w-5 h-5" />}
                        {cat.categoryId === 'grounding_protection' && <ShieldAlert className="w-5 h-5" />}
                        {cat.categoryId === 'administrative_sap' && <FileCheck className="w-5 h-5" />}
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                          {cat.categoryTitle}
                        </h4>
                        <span
                          className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full mt-1 border ${
                            isCritical
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : isWarn
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          {isCritical
                            ? 'ต้องแก้ไขทันที (Urgent Action Required)'
                            : isWarn
                            ? 'เฝ้าระวังและปรับปรุง (Vigilance)'
                            : 'ตามรอบมาตรฐานปกติ (Routine PM)'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="mt-3 bg-white p-3 rounded-xl border border-slate-200/90 text-xs text-slate-700 font-medium leading-relaxed">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">
                      บทสรุปสาระสำคัญ:
                    </span>
                    {cat.summary}
                  </div>

                  {/* Action Steps Checklist */}
                  <div className="mt-3">
                    <span className="text-[11px] font-bold text-slate-700 block mb-1.5 flex items-center gap-1">
                      <Wrench className="w-3 h-3 text-[#006948]" />
                      ขั้นตอนและแนวทางปฏิบัติงาน:
                    </span>
                    <ul className="flex flex-col gap-2 text-xs text-slate-700">
                      {cat.actionItems.map((action, aIdx) => (
                        <li
                          key={aIdx}
                          className="flex items-start gap-2 bg-white/70 p-2 rounded-lg border border-slate-200/60 leading-relaxed"
                        >
                          <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                            {aIdx + 1}
                          </span>
                          <span className="flex-1">{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer Metadata */}
                <div className="pt-3 border-t border-slate-200/80 flex flex-col gap-2 text-[11px] text-slate-600">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-medium text-slate-800">
                      <UserCheck className="w-3.5 h-3.5 text-[#006948]" />
                      <strong>ผู้รับผิดชอบ:</strong> {cat.responsibleRole}
                    </span>
                    <span className="flex items-center gap-1 font-bold text-slate-800 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                      <Calendar className="w-3 h-3 text-slate-500" />
                      {cat.timeframe}
                    </span>
                  </div>

                  {cat.sapReference && (
                    <div className="text-xs font-mono text-slate-500 bg-white px-2.5 py-1 rounded border border-slate-200 truncate">
                      <strong>ระบบงาน:</strong> {cat.sapReference}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. SIDE-BY-SIDE COMPARISON TABLE: STANDARD VS FIELD INPUT      */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#006948]"></span>
            ตารางเปรียบเทียบ: ค่ามาตรฐาน กฟภ. (2568) กับ ค่าตรวจวัดหน้างานจริง (19 รายการ)
          </h3>
          <span className="text-[11px] font-mono text-slate-500">
            {decision.diagnostics.length} รายการตรวจวัด
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/70 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-2.5 px-4">รายการทดสอบทางไฟฟ้า / กายภาพ</th>
                <th className="py-2.5 px-4">ข้อกำหนดมาตรฐาน กฟภ. (2568)</th>
                <th className="py-2.5 px-4">ค่าที่ตรวจวัดจริง</th>
                <th className="py-2.5 px-4 text-center">สถานะเปรียบเทียบ</th>
                <th className="py-2.5 px-4">ข้อเสนอแนะในการปฏิบัติงาน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {decision.diagnostics.map((diag) => (
                <tr
                  key={diag.id}
                  className={`transition-colors ${
                    diag.status === 'fail' ? 'bg-rose-50/30 hover:bg-rose-50/60' : 'hover:bg-slate-50/60'
                  }`}
                >
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900 block">{diag.name}</span>
                    <span className="text-xs text-slate-400 font-mono">
                      อ้างอิง: {diag.referenceClause}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-slate-700">
                    {diag.standardText}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">
                    {diag.fieldValueText}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        diag.status === 'pass'
                          ? 'bg-emerald-100 text-emerald-800'
                          : diag.status === 'warning'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {diag.status === 'pass' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>ผ่านเกณฑ์</span>
                        </>
                      ) : diag.status === 'warning' ? (
                        <>
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>เฝ้าระวัง</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 text-rose-600" />
                          <span>ไม่ผ่าน</span>
                        </>
                      )}
                    </span>
                    {diag.deviationText && (
                      <span className="block text-xs text-slate-500 font-mono mt-0.5">
                        {diag.deviationText}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600 text-[11px] max-w-xs leading-relaxed">
                    {diag.recommendation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. OPERATIONAL DECISION & WORK OPTIONS (ตัวเลือกการปฏิบัติงาน)    */}
      {/* ============================================================== */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#006948]" />
              แนวทางและตัวเลือกการปฏิบัติงานตามระเบียบ กฟภ. (Operational Work Options)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              สรุปขั้นตอนการปฏิบัติงานตามระเบียบ กฟภ. 2568 สำหรับผู้ควบคุมงานและช่างหน้างาน
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {decision.actionOptions.map((opt, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                opt.recommended
                  ? 'bg-emerald-50/50 border-emerald-300 ring-2 ring-emerald-500/10'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-xs flex items-center justify-center font-mono">
                      {opt.stepNumber}
                    </span>
                    {opt.title}
                  </span>
                  {opt.recommended && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                      แนวทางแนะนำ
                    </span>
                  )}
                </div>

                <ul className="mt-2.5 flex flex-col gap-1.5 text-xs text-slate-600">
                  {opt.procedure.map((step, sIdx) => (
                    <li key={sIdx} className="flex items-start gap-1.5 leading-snug">
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                  {opt.sapCodeOrRef}
                </span>
                <span className="flex items-center gap-1 font-medium text-slate-700">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {opt.timeframe}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

