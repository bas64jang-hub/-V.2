import React, { useState, useMemo } from 'react';
import { useTransformers } from '../context/TransformerContext';
import {
  InspectionRecord,
  VisualCheckItem,
  VisualCheckStatus,
  InspectionStatus,
  TransformerClassification,
  EvaluationCriterion,
} from '../types';
import { DEFAULT_VISUAL_CHECKS } from '../data/defaultInspections';
import { InspectionAnalysisPanel } from './InspectionAnalysisPanel';
import { Pea19MaintenanceItemsForm } from './Pea19MaintenanceItemsForm';
import { OfficialPeaMaintenancePrintView } from './OfficialPeaMaintenancePrintView';
import { createDefault19MaintenanceItems } from '../data/peaOfficialMaintenanceStandard';
import { analyzeTransformerAgainstStandards } from '../lib/peaStandards';
import {
  generateStandardCriteriaEvaluations,
  evaluateCriteriaWithAiApi,
  evaluateCriteriaWithStandardRules,
} from '../lib/peaEvaluationCriteria';
import {
  ClipboardCheck,
  FileText,
  Printer,
  Save,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  XCircle,
  Plus,
  Trash2,
  Eye,
  Calendar,
  Zap,
  Shield,
  Activity,
  Droplet,
  Layers,
  Search,
  ExternalLink,
  ChevronRight,
  Download,
  Info,
  Lock,
  Loader2,
} from 'lucide-react';

export const InspectionModuleView: React.FC = () => {
  const {
    transformers,
    inspections,
    selectedInspectionId,
    setSelectedInspectionId,
    saveInspection,
    deleteInspection,
    resetInspections,
    currentUser,
    userRole,
    showToast,
  } = useTransformers();

  // Active view: 'pea_19_form' | 'analysis' | 'official_print' | 'history'
  const [activeSubTab, setActiveSubTab] = useState<'pea_19_form' | 'analysis' | 'official_print' | 'history'>('pea_19_form');

  // Search filter for history
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilterResult, setHistoryFilterResult] = useState<string>('all');

  // Current record being edited
  const currentRecord = useMemo(() => {
    if (selectedInspectionId) {
      const found = inspections.find((r) => r.id === selectedInspectionId);
      if (found) return found;
    }
    return inspections[0] || null;
  }, [selectedInspectionId, inspections]);

  // Local form state
  const [formData, setFormData] = useState<InspectionRecord>(() => {
    if (currentRecord) return JSON.parse(JSON.stringify(currentRecord));
    return createEmptyRecord();
  });

  // AI Evaluation loading state
  const [isAiEvaluating, setIsAiEvaluating] = useState<boolean>(false);

  // Keep form in sync when currentRecord changes
  React.useEffect(() => {
    if (currentRecord) {
      setFormData(JSON.parse(JSON.stringify(currentRecord)));
    }
  }, [currentRecord?.id]);

  function createEmptyRecord(): InspectionRecord {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const firstTr = transformers[0];
    return {
      id: `INS-68-${Date.now().toString().slice(-5)}`,
      docNumber: 'แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง',
      transformerId: firstTr?.id || 'TR41-001773',
      transformerName: firstTr?.name || 'หม้อแปลงไฟฟ้า กฟภ.',
      poleId: firstTr?.poleId || '1000001370',
      feeder: 'BGA01',
      substationArea: firstTr?.area || 'กฟภ.บ้านโฮ่ง จ.ลำพูน',
      brand: 'Ekarat',
      serialNo: 'SN-0001',
      ratedKva: firstTr?.kva || 250,
      hvVoltageKv: firstTr?.voltage?.includes('33') ? 33 : 22,
      lvVoltageV: 400,
      phase: '3 Phase 4 Wires',
      vectorGroup: 'Dyn11',
      impedanceZPercent: 4.0,
      tapPosition: '3 (0%)',
      mfgYear: '2022',
      inspectionDate: today,
      inspectionTime: nowTime,
      purpose: 'routine_pm',
      purposeDetail: 'งานตรวจสอบและบำรุงรักษาหม้อแปลงระบบจำหน่ายประจำปี ตามระเบียบ กฟภ. พ.ศ. 2568',
      maintenanceItems: createDefault19MaintenanceItems(),
      visualChecks: JSON.parse(JSON.stringify(DEFAULT_VISUAL_CHECKS)),
      insulationTest: {
        testVoltage: '2500V',
        hvGround1Min: 3500,
        hvGround10Min: 7350,
        polarizationIndex: 2.1,
        lvGround1Min: 1800,
        hvLv1Min: 4200,
        ambientTempC: 32,
        humidityPercent: 65,
      },
      oilTest: {
        shot1: 48,
        shot2: 50,
        shot3: 49,
        shot4: 51,
        shot5: 52,
        shot6: 50,
        averageKv: 50,
        oilColor: '0.5 สีเหลืองอ่อนใส',
        appearance: 'ใสบริสุทธิ์ ไม่มีตะกอน',
        moisturePpm: 15,
      },
      groundTest: {
        surgeArresterGroundOhm: 3.5,
        lvNeutralGroundOhm: 2.8,
        tankGroundOhm: 3.0,
        groundRodCondition: 'good',
      },
      windingResistance: {
        h1h2: 12.5,
        h2h3: 12.4,
        h3h1: 12.6,
        x1x2: 18.0,
        x2x3: 17.9,
        x3x1: 18.1,
        unbalanceHvPercent: 0.8,
        unbalanceLvPercent: 1.1,
      },
      loadMeasurement: {
        vAb: 400,
        vBc: 400,
        vCa: 401,
        vAn: 231,
        vBn: 230,
        vCn: 231,
        iA: 180,
        iB: 175,
        iC: 185,
        iNeutral: 15,
        currentUnbalancePercent: 2.8,
        calculatedLoadKva: 124.7,
        loadPercent: 49.9,
      },
      overallResult: 'pass',
      summaryNotes: 'หม้อแปลงอยู่ในสภาพปกติ สมบูรณ์ตามเกณฑ์มาตรฐาน กฟภ. พร้อมจ่ายไฟ',
      actionItems: 'บันทึกประวัติเข้าระบบ BISME และนัดหมายตรวจสอบครั้งต่อไปตามรอบ 1 ปี',
      workOrderNo: 'WO-PM68-001',
      inspectorName: currentUser?.name || 'นายสุรชัย มั่นจิตต์',
      inspectorPosition: currentUser?.position || 'ช่างเทคนิคสายอากาศ 5',
      inspectorDept: currentUser?.dept || 'แผนกปฏิบัติการและบำรุงรักษา (ผบห.) กฟภ.บ้านโฮ่ง',
      approverName: 'นายสมศักดิ์ วงศ์สวรรค์',
      approverPosition: 'วิศวกรไฟฟ้า 7 (หัวหน้าแผนกบำรุงรักษา)',
      approvedDate: today,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  // Handle selecting an existing transformer to auto-fill
  const handleSelectTransformer = (transformerId: string) => {
    const tr = transformers.find((t) => t.id === transformerId);
    if (!tr) return;

    setFormData((prev) => ({
      ...prev,
      transformerId: tr.id,
      transformerName: tr.name,
      peaNo: prev.peaNo || tr.id,
      customerLocation: tr.name,
      installedLocation: tr.area || prev.installedLocation,
      poleId: tr.poleId || prev.poleId,
      substationArea: tr.area || prev.substationArea,
      ratedKva: tr.kva || prev.ratedKva,
      hvVoltageKv: tr.voltage.includes('33') ? 33 : 22,
      loadMeasurement: {
        ...prev.loadMeasurement,
        calculatedLoadKva: tr.loadKva || prev.loadMeasurement.calculatedLoadKva,
        loadPercent: tr.percent || prev.loadMeasurement.loadPercent,
      },
    }));

    showToast(`ดึงข้อมูลหม้อแปลง ${tr.id} เข้าสู่แบบฟอร์มเรียบร้อย`, 'AUTOFILL_OK', 'info');
  };

  // Auto-calculated fields
  const bdvAverage = useMemo(() => {
    const shots = [
      formData.oilTest.shot1,
      formData.oilTest.shot2,
      formData.oilTest.shot3,
      formData.oilTest.shot4,
      formData.oilTest.shot5,
      formData.oilTest.shot6,
    ].filter((v): v is number => typeof v === 'number' && !isNaN(v) && v > 0);

    if (shots.length === 0) return 0;
    const sum = shots.reduce((a, b) => a + b, 0);
    return Math.round((sum / shots.length) * 10) / 10;
  }, [formData.oilTest]);

  const calculatedPI = useMemo(() => {
    const r1 = formData.insulationTest.hvGround1Min;
    const r10 = formData.insulationTest.hvGround10Min;
    if (r1 && r10 && r1 > 0) {
      return Math.round((r10 / r1) * 100) / 100;
    }
    return 0;
  }, [formData.insulationTest.hvGround1Min, formData.insulationTest.hvGround10Min]);

  const windingUnbalanceHv = useMemo(() => {
    const { h1h2, h2h3, h3h1 } = formData.windingResistance;
    if (h1h2 && h2h3 && h3h1) {
      const avg = (h1h2 + h2h3 + h3h1) / 3;
      if (avg <= 0) return 0;
      const maxDiff = Math.max(Math.abs(h1h2 - avg), Math.abs(h2h3 - avg), Math.abs(h3h1 - avg));
      return Math.round((maxDiff / avg) * 10000) / 100;
    }
    return 0;
  }, [formData.windingResistance]);

  const windingUnbalanceLv = useMemo(() => {
    const { x1x2, x2x3, x3x1 } = formData.windingResistance;
    if (x1x2 && x2x3 && x3x1) {
      const avg = (x1x2 + x2x3 + x3x1) / 3;
      if (avg <= 0) return 0;
      const maxDiff = Math.max(Math.abs(x1x2 - avg), Math.abs(x2x3 - avg), Math.abs(x3x1 - avg));
      return Math.round((maxDiff / avg) * 10000) / 100;
    }
    return 0;
  }, [formData.windingResistance]);

  // Load calculation
  const calculatedLoadMetrics = useMemo(() => {
    const { iA, iB, iC, vAb } = formData.loadMeasurement;
    const iaVal = iA || 0;
    const ibVal = iB || 0;
    const icVal = iC || 0;
    const vVal = vAb || 400;

    const avgI = (iaVal + ibVal + icVal) / 3;
    const loadKva = Math.round((Math.sqrt(3) * vVal * avgI) / 100) / 10;
    const ratedKva = formData.ratedKva || 250;
    const loadPct = ratedKva > 0 ? Math.round((loadKva / ratedKva) * 1000) / 10 : 0;

    let unbalanceCurrent = 0;
    if (avgI > 0) {
      const maxDiff = Math.max(Math.abs(iaVal - avgI), Math.abs(ibVal - avgI), Math.abs(icVal - avgI));
      unbalanceCurrent = Math.round((maxDiff / avgI) * 1000) / 10;
    }

    return {
      loadKva,
      loadPct,
      unbalanceCurrent,
      avgI: Math.round(avgI * 10) / 10,
    };
  }, [formData.loadMeasurement, formData.ratedKva]);

  // Active evaluation criteria (auto-computed from standard rules if not yet set in formData)
  const activeCriteria: EvaluationCriterion[] = useMemo(() => {
    if (formData.criteriaEvaluations && formData.criteriaEvaluations.length >= 6) {
      return formData.criteriaEvaluations;
    }
    return generateStandardCriteriaEvaluations(formData);
  }, [formData]);

  // Instant PEA Standard Evaluation (Deterministic rule engine, 100% reliable without external network)
  const handleInstantStandardEvaluation = () => {
    const result = evaluateCriteriaWithStandardRules(formData);
    setFormData((prev) => ({
      ...prev,
      criteriaEvaluations: result.criteria,
      overallClassification: result.overallClassification,
      overallResult: result.overallResult,
      summaryNotes: result.overallSummary,
      actionItems: result.overallActionItems,
    }));
    showToast(
      `ประเมินผลตามเกณฑ์มาตรฐาน กฟภ. 2568 สำเร็จ: ${result.overallClassification}`,
      'PEA_RULES_EVAL_DONE',
      'success'
    );
  };

  // AI Evaluation handler based on PEA 2568 standards with seamless fallback
  const handleAiEvaluateCriteria = async () => {
    setIsAiEvaluating(true);
    try {
      showToast('กำลังส่งข้อมูลให้ AI วิเคราะห์ตามเกณฑ์มาตรฐาน กฟภ. 2568...', 'AI_EVAL_START', 'info');
      const result = await evaluateCriteriaWithAiApi(formData);

      setFormData((prev) => ({
        ...prev,
        criteriaEvaluations: result.criteria,
        overallClassification: result.overallClassification,
        overallResult: result.overallResult,
        summaryNotes: result.overallSummary,
        actionItems: result.overallActionItems,
      }));

      const isFallback = result.mode?.includes('standard-rule-engine') || result.mode?.includes('fallback');
      showToast(
        isFallback
          ? `ประเมินผลตามเกณฑ์มาตรฐาน กฟภ. 2568 สำเร็จ: ${result.overallClassification} (ระบบสำรองมาตรฐาน)`
          : `AI วิเคราะห์สรุปผลและข้อเสนอแนะแยกตาม 6 เกณฑ์มาตรฐาน กฟภ. สำเร็จ: ${result.overallClassification}`,
        'AI_EVAL_DONE',
        'success'
      );
    } catch (err) {
      console.warn('AI evaluation error, falling back to local standard evaluation:', err);
      const fallback = evaluateCriteriaWithStandardRules(formData);
      setFormData((prev) => ({
        ...prev,
        criteriaEvaluations: fallback.criteria,
        overallClassification: fallback.overallClassification,
        overallResult: fallback.overallResult,
        summaryNotes: fallback.overallSummary,
        actionItems: fallback.overallActionItems,
      }));
      showToast(`ประเมินผลตามเกณฑ์มาตรฐาน กฟภ. สำเร็จ: ${fallback.overallClassification}`, 'AI_FALLBACK', 'info');
    } finally {
      setIsAiEvaluating(false);
    }
  };

  // Update visual check item status
  const handleVisualCheckChange = (id: string, status: VisualCheckStatus, remark?: string) => {
    setFormData((prev) => ({
      ...prev,
      visualChecks: prev.visualChecks.map((item) =>
        item.id === id ? { ...item, status, ...(remark !== undefined ? { remark } : {}) } : item
      ),
    }));
  };

  // Quick preset loader
  const applyPresetTemplate = (type: 'normal' | 'warning' | 'fault') => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

    if (type === 'normal') {
      setFormData((prev) => ({
        ...prev,
        inspectionDate: today,
        inspectionTime: nowTime,
        purpose: 'routine_pm',
        visualChecks: DEFAULT_VISUAL_CHECKS.map((c) => ({ ...c, status: 'good' })),
        insulationTest: {
          testVoltage: '2500V',
          hvGround1Min: 4500,
          hvGround10Min: 9900,
          polarizationIndex: 2.2,
          lvGround1Min: 2100,
          hvLv1Min: 5200,
          ambientTempC: 31,
          humidityPercent: 62,
        },
        oilTest: {
          shot1: 49,
          shot2: 52,
          shot3: 50,
          shot4: 48,
          shot5: 53,
          shot6: 51,
          averageKv: 50.5,
          oilColor: '0.5 สีเหลืองอ่อนใส',
          appearance: 'ใสบริสุทธิ์ ไม่มีตะกอน',
          moisturePpm: 12,
        },
        groundTest: {
          surgeArresterGroundOhm: 3.2,
          lvNeutralGroundOhm: 2.5,
          tankGroundOhm: 2.9,
          groundRodCondition: 'good',
        },
        overallResult: 'pass',
        summaryNotes: 'หม้อแปลงสภาพสมบูรณ์ ค่าทดสอบฉนวน น้ำมัน และกราวด์ดินผ่านเกณฑ์ กฟภ. ทุกประการ',
        actionItems: 'บันทึกประวัติเข้าระบบ BISME ไม่ต้องแก้ไขเพิ่มเติม',
      }));
      showToast('โหลดแม่แบบข้อมูล: หม้อแปลงปกติ ผ่านเกณฑ์มาตรฐาน', 'PRESET_NORMAL', 'success');
    } else if (type === 'warning') {
      setFormData((prev) => ({
        ...prev,
        inspectionDate: today,
        inspectionTime: nowTime,
        purpose: 'routine_pm',
        visualChecks: DEFAULT_VISUAL_CHECKS.map((c) => {
          if (c.id === 'vc-09') {
            return {
              ...c,
              status: 'warning',
              remark: 'ซิลิก้าเจลเปลี่ยนเป็นสีชมพู 50% เริ่มเสื่อมสภาพ',
            };
          }
          if (c.id === 'vc-06') {
            return {
              ...c,
              status: 'warning',
              remark: 'พบคราบซึมน้ำมันบางๆ บริเวณปะเก็นวาล์วถ่ายด้านล่าง',
            };
          }
          return c;
        }),
        insulationTest: {
          testVoltage: '2500V',
          hvGround1Min: 2200,
          hvGround10Min: 3740,
          polarizationIndex: 1.7,
          lvGround1Min: 1200,
          hvLv1Min: 2600,
          ambientTempC: 33,
          humidityPercent: 68,
        },
        oilTest: {
          shot1: 32,
          shot2: 34,
          shot3: 31,
          shot4: 33,
          shot5: 35,
          shot6: 33,
          averageKv: 33,
          oilColor: '1.5 สีเหลืองทอง',
          appearance: 'ใสปานกลาง',
          moisturePpm: 24,
        },
        groundTest: {
          surgeArresterGroundOhm: 4.8,
          lvNeutralGroundOhm: 4.5,
          tankGroundOhm: 4.7,
          groundRodCondition: 'loose',
        },
        overallResult: 'warning',
        summaryNotes: 'หม้อแปลงยังจ่ายไฟได้ แต่ซิลิก้าเจลชื้น ค่า BDV น้ำมันเริ่มลดลง และแคลมป์กราวด์หลวมเล็กน้อย',
        actionItems: 'เปลี่ยนซิลิก้าเจล ขันกวดแคลมป์สายดิน และจัดคิวตรวจวัดซ้ำใน 3-6 เดือน',
      }));
      showToast('โหลดแม่แบบข้อมูล: หม้อแปลงกลุ่มเฝ้าระวัง (Watchlist)', 'PRESET_WARNING', 'warning');
    } else if (type === 'fault') {
      setFormData((prev) => ({
        ...prev,
        inspectionDate: today,
        inspectionTime: nowTime,
        purpose: 'post_fault',
        visualChecks: DEFAULT_VISUAL_CHECKS.map((c) => {
          if (c.id === 'vc-02') {
            return {
              ...c,
              status: 'defect',
              remark: 'บุชชิ่งแรงสูงเฟส A พบรอยแตกร้าวและคราบแฟลชโอเวอร์รุนแรง',
            };
          }
          if (c.id === 'vc-06') {
            return {
              ...c,
              status: 'defect',
              remark: 'น้ำมันรั่วไหลหยดลงโคนเสา ระดับน้ำมันที่ช่องมองแห้งต่ำกว่าขีด MIN',
            };
          }
          return c;
        }),
        insulationTest: {
          testVoltage: '1000V',
          hvGround1Min: 45,
          hvGround10Min: 49,
          polarizationIndex: 1.08,
          lvGround1Min: 60,
          hvLv1Min: 80,
          ambientTempC: 34,
          humidityPercent: 75,
        },
        oilTest: {
          shot1: 18,
          shot2: 20,
          shot3: 17,
          shot4: 19,
          shot5: 18,
          shot6: 18,
          averageKv: 18.3,
          oilColor: '3.5 สีน้ำตาลเข้ม',
          appearance: 'มีตะกอนสีดำและกลิ่นไหม้ชัดเจน',
          moisturePpm: 55,
        },
        groundTest: {
          surgeArresterGroundOhm: 12.5,
          lvNeutralGroundOhm: 9.8,
          tankGroundOhm: 11.2,
          groundRodCondition: 'corroded',
        },
        overallResult: 'segregate',
        summaryNotes: 'ฉนวนขดลวดต่ำกว่า 100 MΩ, น้ำมันเสื่อมสภาพรุนแรง BDV < 20 kV และบุชชิ่งชำรุด ไม่สามารถจ่ายไฟต่อได้',
        actionItems: 'ปลดหม้อแปลงออกจากระบบทันที ส่งกองโรงงาน/แผนกหม้อแปลง กฟภ. เพื่อดำเนินการคัดแยกตรวจสอบตามเกณฑ์มาตรฐาน และซ่อมใหญ่',
      }));
      showToast('โหลดแม่แบบข้อมูล: หม้อแปลงชำรุดส่งซ่อมคัดแยก (Segregate)', 'PRESET_FAULT', 'error');
    }
  };

  // Save the form
  const handleSaveForm = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const finalized: InspectionRecord = {
      ...formData,
      oilTest: {
        ...formData.oilTest,
        averageKv: bdvAverage,
      },
      insulationTest: {
        ...formData.insulationTest,
        polarizationIndex: calculatedPI,
      },
      windingResistance: {
        ...formData.windingResistance,
        unbalanceHvPercent: windingUnbalanceHv,
        unbalanceLvPercent: windingUnbalanceLv,
      },
      loadMeasurement: {
        ...formData.loadMeasurement,
        calculatedLoadKva: calculatedLoadMetrics.loadKva,
        loadPercent: calculatedLoadMetrics.loadPct,
        currentUnbalancePercent: calculatedLoadMetrics.unbalanceCurrent,
      },
      updatedAt: Date.now(),
    };

    saveInspection(finalized);
  };

  // Export current record as JSON / CSV
  const handleExportCsv = () => {
    const headers = [
      'DocNumber',
      'InspectionID',
      'TransformerID',
      'PoleID',
      'Feeder',
      'RatedKVA',
      'VoltageKV',
      'InspectionDate',
      'OverallResult',
      'AvgBDV_kV',
      'PolarizationIndex',
      'GroundResistanceOhm',
      'LoadPercent',
      'Inspector',
      'Approver',
    ];

    const row = [
      `"${formData.docNumber}"`,
      `"${formData.id}"`,
      `"${formData.transformerId}"`,
      `"${formData.poleId}"`,
      `"${formData.feeder}"`,
      formData.ratedKva,
      formData.hvVoltageKv,
      `"${formData.inspectionDate}"`,
      `"${formData.overallResult}"`,
      bdvAverage,
      calculatedPI,
      formData.groundTest.surgeArresterGroundOhm || 0,
      calculatedLoadMetrics.loadPct,
      `"${formData.inspectorName}"`,
      `"${formData.approverName}"`,
    ];

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), row.join(',')].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `มป11_${formData.transformerId}_${formData.inspectionDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('ส่งออกข้อมูลผลการตรวจเช็กเป็นไฟล์ CSV สำเร็จ', 'EXPORT_OK', 'success');
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Filtered history list
  const filteredHistory = useMemo(() => {
    return inspections.filter((ins) => {
      const matchSearch =
        ins.transformerId.toLowerCase().includes(historySearch.toLowerCase()) ||
        ins.transformerName.toLowerCase().includes(historySearch.toLowerCase()) ||
        ins.poleId.toLowerCase().includes(historySearch.toLowerCase()) ||
        ins.id.toLowerCase().includes(historySearch.toLowerCase());

      const matchStatus =
        historyFilterResult === 'all' || ins.overallResult === historyFilterResult;

      return matchSearch && matchStatus;
    });
  }, [inspections, historySearch, historyFilterResult]);

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Top Header & Breadcrumb */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-linear-to-br from-[#006948] to-teal-800 text-white flex items-center justify-center shadow-xs shrink-0">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-emerald-100 text-emerald-800 border border-emerald-300">
                มาตรฐาน กฟภ. 2568 (19 รายการ)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              แบบฟอร์มทางการ การไฟฟ้าส่วนภูมิภาค (PROVINCIAL ELECTRICITY AUTHORITY) • อ้างอิงตามหลักเกณฑ์และวิธีปฏิบัติเกี่ยวกับหม้อแปลงระบบจำหน่ายของการไฟฟ้าส่วนภูมิภาค พ.ศ. 2568
            </p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 self-stretch md:self-auto shrink-0 flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('pea_19_form')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeSubTab === 'pea_19_form'
                ? 'bg-[#006948] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>แบบฟอร์ม 19 ข้อมาตรฐาน กฟภ.</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('analysis')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeSubTab === 'analysis'
                ? 'bg-[#006948] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Sparkles className="w-4 h-4 text-emerald-300" />
            <span>วิเคราะห์มาตรฐาน &amp; ตัวเลือกงาน</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('official_print')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeSubTab === 'official_print'
                ? 'bg-[#006948] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>พิมพ์แบบฟอร์มทางการ (A4)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('history')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeSubTab === 'history'
                ? 'bg-[#006948] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>ประวัติผลตรวจ ({inspections.length})</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* SUB-TAB 0: OFFICIAL 19-ITEM PEA MAINTENANCE & INSPECTION FORM   */}
      {/* ============================================================== */}
      {activeSubTab === 'pea_19_form' && (
        <Pea19MaintenanceItemsForm
          formData={formData}
          onChangeFormData={(updated) => setFormData((prev) => ({ ...prev, ...updated }))}
          onSave={handleSaveForm}
          onOpenAnalysis={() => setActiveSubTab('analysis')}
          onOpenPrint={() => setActiveSubTab('official_print')}
          showToast={showToast}
          transformers={transformers}
          onSelectTransformer={handleSelectTransformer}
        />
      )}


      {/* ============================================================== */}
      {/* SUB-TAB: PEA STANDARD COMPARISON & OPERATIONAL OPTIONS         */}
      {/* ============================================================== */}
      {activeSubTab === 'analysis' && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">
                วิเคราะห์หม้อแปลง: <span className="font-mono text-[#006948] font-bold">{formData.transformerId}</span>
              </span>
              <span className="text-xs text-slate-400 font-mono">• {formData.ratedKva} kVA • เสา {formData.poleId || '-'}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSubTab('pea_19_form')}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>กลับไปแบบฟอร์ม 19 ข้อ</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab('official_print')}
                className="px-3.5 py-1.5 rounded-lg bg-[#006948] hover:bg-[#005238] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>พิมพ์แบบฟอร์มทางการ</span>
              </button>
            </div>
          </div>

          <InspectionAnalysisPanel
            formData={formData}
            onApplyRecommendation={(classification, summary, actions, verdict) => {
              const mappedStatus: InspectionStatus =
                classification === 'pass' || classification === 'หม้อแปลงดี'
                  ? 'pass'
                  : classification === 'warning' || classification === 'หม้อแปลงชำรุดเล็กน้อย'
                  ? 'warning'
                  : classification === 'corrective' || classification === 'หม้อแปลงชำรุดหนัก'
                  ? 'corrective'
                  : 'segregate';

              const thaiClassification: TransformerClassification =
                mappedStatus === 'pass'
                  ? 'หม้อแปลงดี'
                  : mappedStatus === 'warning'
                  ? 'หม้อแปลงชำรุดเล็กน้อย'
                  : mappedStatus === 'corrective'
                  ? 'หม้อแปลงชำรุดหนัก'
                  : 'หม้อแปลงชำรุดหนักเห็นควรจำหน่าย';

              const resolvedVerdict: 'pass' | 'fail' = verdict || (mappedStatus === 'pass' ? 'pass' : 'fail');

              setFormData((prev) => ({
                ...prev,
                finalInspectionVerdict: resolvedVerdict,
                overallResult: mappedStatus,
                classification: thaiClassification,
                overallClassification: thaiClassification,
                summaryNotes: summary,
                actionItems: actions,
                generalNotes:
                  resolvedVerdict === 'fail'
                    ? `ไม่ผ่านเกณฑ์มาตรฐาน กฟภ. (ตรวจพบจุดที่ไม่ผ่านเกณฑ์ ต้องดำเนินการแก้ไขก่อนจ่ายไฟ)`
                    : 'ปกติ (ผ่านเกณฑ์มาตรฐาน กฟภ. ครบถ้วน 100%)',
              }));

              showToast(
                `นำผลวิเคราะห์ (${thaiClassification} - ${resolvedVerdict === 'pass' ? 'ผ่าน' : 'ไม่ผ่าน'}) และแนวทางปฏิบัติงานไปปรับสรุปผลเรียบร้อย`,
                'APPLY_RECOMMENDATION_OK',
                resolvedVerdict === 'pass' ? 'success' : 'info'
              );

              setActiveSubTab('pea_19_form');
            }}
          />
        </div>
      )}

      {/* ============================================================== */}
      {/* SUB-TAB 2: OFFICIAL PEA FORM PRINT / EXPORT VIEW (A4)          */}
      {/* ============================================================== */}
      {activeSubTab === 'official_print' && (
        <OfficialPeaMaintenancePrintView
          formData={formData}
          onBackToEdit={() => setActiveSubTab('pea_19_form')}
        />
      )}

      {/* ============================================================== */}
      {/* SUB-TAB 3: INSPECTION HISTORY LIST                             */}
      {/* ============================================================== */}
      {activeSubTab === 'history' && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#006948]"></span>
                ประวัติการตรวจสอบและทดสอบหม้อแปลงทั้งหมด ({filteredHistory.length} ฉบับ)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                จัดเก็บผลการตรวจเช็กตามแบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง กฟภ. (พ.ศ. 2568) ในระบบคลาวด์และเซิร์ฟเวอร์กลาง
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetInspections}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                title="รีเซ็ตใบบันทึกผลตรวจกลับเป็นค่าเริ่มต้น กฟภ.บ้านโฮ่ง"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>รีเซ็ตประวัติ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormData(createEmptyRecord());
                  setActiveSubTab('pea_19_form');
                }}
                className="px-3.5 py-1.5 bg-[#006948] hover:bg-[#005238] text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>สร้างบันทึกใหม่</span>
              </button>
            </div>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="ค้นหารหัสหม้อแปลง, ชื่อสถานที่, เสา หรือเลขที่บันทึก..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {['all', 'pass', 'warning', 'segregate'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setHistoryFilterResult(st)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-xs whitespace-nowrap cursor-pointer transition-colors ${
                    historyFilterResult === st
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st === 'all'
                    ? 'ทั้งหมด'
                    : st === 'pass'
                    ? 'ผ่านเกณฑ์'
                    : st === 'warning'
                    ? 'เฝ้าระวัง'
                    : 'ส่งซ่อม/คัดแยก'}
                </button>
              ))}
            </div>
          </div>

          {/* History Records Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                  <th className="py-2.5 px-3">เลขที่เอกสาร</th>
                  <th className="py-2.5 px-3">รหัสหม้อแปลง</th>
                  <th className="py-2.5 px-3">พิกัด / เสา</th>
                  <th className="py-2.5 px-3">วันที่ตรวจ</th>
                  <th className="py-2.5 px-3 text-center">ผลการตรวจ</th>
                  <th className="py-2.5 px-3 text-center">ค่า BDV</th>
                  <th className="py-2.5 px-3 text-center">ค่า P.I.</th>
                  <th className="py-2.5 px-3">ผู้ตรวจสอบ</th>
                  <th className="py-2.5 px-3 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      ไม่พบข้อมูลผลการตรวจเช็กที่ตรงกับคำค้นหา
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{rec.id}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">
                        {rec.transformerId}
                        <span className="block text-xs text-slate-400 font-normal truncate max-w-[150px]">
                          {rec.transformerName}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        {rec.ratedKva} kVA
                        <span className="block text-xs text-slate-500 font-mono">เสา {rec.poleId}</span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{rec.inspectionDate}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${
                            rec.overallResult === 'pass'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rec.overallResult === 'warning'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {rec.overallResult === 'pass'
                            ? 'ผ่านเกณฑ์'
                            : rec.overallResult === 'warning'
                            ? 'เฝ้าระวัง'
                            : 'ส่งซ่อม/คัดแยก'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">
                        {rec.oilTest?.averageKv || '-'} kV
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">
                        {rec.insulationTest?.polarizationIndex || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{rec.inspectorName}</td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedInspectionId(rec.id);
                              setFormData(JSON.parse(JSON.stringify(rec)));
                              setActiveSubTab('official_print');
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors"
                            title="เปิดดูและพิมพ์แบบฟอร์มทางการ"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedInspectionId(rec.id);
                              setFormData(JSON.parse(JSON.stringify(rec)));
                              setActiveSubTab('pea_19_form');
                            }}
                            className="p-1.5 rounded-lg hover:bg-emerald-100 text-emerald-700 transition-colors"
                            title="แก้ไขข้อมูลแบบฟอร์ม 19 ข้อ"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`ต้องการลบใบบันทึกผลตรวจ ${rec.id} หรือไม่?`)) {
                                deleteInspection(rec.id);
                              }
                            }}
                            className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 transition-colors"
                            title="ลบรายการนี้"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
