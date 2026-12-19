export type OperationalStatus = 'normal' | 'warning' | 'critical' | 'maintenance' | 'offline';

export interface LineCutout {
  id: string; // e.g. "BGA02VF-158"
  name: string; // e.g. "อุปกรณ์ป้องกันแรงสูง BGA02VF-158 (สายแยกห้วยกาน)"
  poleId: string; // e.g. "1000001430"
  feeder: string; // e.g. "BGA02"
  area: string; // e.g. "กฟภ.บ้านโฮ่ง จ.ลำพูน"
  voltage: number; // 22 or 33 (kV)
  installedFuse: string; // e.g. "25T"
  fuseType: 'T' | 'K';
  status: OperationalStatus;
  lat?: string;
  lng?: string;
  diversityFactor?: number; // e.g. 0.80
  multiplier?: number; // e.g. 1.75
  notes?: string;
  customTargetLoadKva?: number;
  transformerIds?: string[];
}

export interface LineCutoutRecord {
  id: string; // e.g. "LCR-68-001"
  cutoutId: string; // e.g. "BGA02VF-158"
  cutoutName: string;
  poleId: string;
  feeder: string;
  voltage: number;
  recordedAt: number;
  recordedDate: string;
  recordedTime: string;
  engineerName: string;
  installedFuseBefore: string;
  recommendedFuse: string;
  installedFuseAfter?: string;
  statusVsInstalled: 'undersized' | 'optimal' | 'oversized';
  totalTransformersCount: number;
  totalConnectedKva: number;
  totalLoadKva: number;
  actualLoadCurrent: number;
  sizingCurrent: number;
  diversityFactor: number;
  multiplier: number;
  fuseType: 'T' | 'K';
  actionType: 'calculation_audit' | 'fuse_replacement' | 'routine_survey' | 'emergency_repair';
  notes?: string;
}

export type PhotoCategory = 'meter' | 'transformer' | 'fuse_bushing' | 'nameplate' | 'defect' | 'other';

export interface FieldPhoto {
  id: string;
  url: string; // Base64 data URL or asset URL
  name?: string;
  caption?: string;
  category?: PhotoCategory;
  timestamp: number;
  uploadedBy?: string;
}

export interface QuickFieldLog {
  id: string;
  targetType: 'transformer' | 'linecutout';
  targetId: string;
  targetName: string;
  poleId: string;
  timestamp: number;
  dateText: string;
  timeText: string;
  engineerName: string;
  currentA?: number;
  currentB?: number;
  currentC?: number;
  currentN?: number;
  voltageAvg?: number;
  loadKva?: number;
  loadPercent?: number;
  tempC?: number;
  oilPercent?: number;
  installedFuse?: string;
  status: OperationalStatus;
  notes?: string;
  
  // Real Field Photos (รูปภาพหน้างานจริงช่วงบันทึกผล)
  images?: FieldPhoto[];
  
  // Approval Workflow (การอนุมัติโดยผู้สังเกตการณ์ที่น่าเชื่อถือ หรือ ผู้ดูแลระบบ)
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approverRole?: string; // เช่น 'ผู้ดูแลระบบ (Admin)' | 'ผู้สังเกตการณ์ที่น่าเชื่อถือ (Certified Observer)'
  approvedAt?: string;
  approvalNotes?: string;
  
  // Public Live Broadcast Alert (แสดงการแจ้งเตือนสาธารณะเมื่อผู้ดูแลระบบอนุมัติแล้ว)
  publicBroadcast?: boolean;
  broadcastAt?: string;
}

export interface Transformer {
  id: string;
  name: string;
  area: string;
  kva: number;
  loadKva: number;
  loadKw: number;
  percent: number;
  voltage: string;
  pf: string;
  fuse: string;
  mccb: string;
  lat: string;
  lng: string;
  poleId: string;
  mountType: string;
  status: OperationalStatus;
  note?: string;
  isNew?: boolean;
  windingTemp?: number;
  oilLevel?: number;
  altitude?: string;
  lineCutoutId?: string;
  lineCutoutName?: string;
  // Rich Electrical, Telemetry & Testing Parameters
  phase?: number;
  currentA?: number;
  currentB?: number;
  currentC?: number;
  currentN?: number;
  voltageAN?: number;
  voltageBN?: number;
  voltageCN?: number;
  voltageAB?: number;
  voltageBC?: number;
  voltageCA?: number;
  insulationHV_LV?: number;
  insulationHV_G?: number;
  insulationLV_G?: number;
  oilBDV?: number;
  groundResistance?: number;
  manufacturer?: string;
  serialNo?: string;
  gisId?: string;
  mfgYear?: string;
  unbalancePercent?: number;
  complianceStatus?: 'pass' | 'warning' | 'fail';
  recommendation?: string;
  // จำนวนผู้ใช้ไฟฟ้าที่จ่ายผ่านหม้อแปลงนี้ (ราย) — เว้นว่างไว้ให้ผู้ใช้บันทึกเอง
  customerCount?: number;
  // สถิติเหตุการณ์ไฟฟ้าดับ (Power Outage Metrics)
  outageCount?: number; // จำนวนครั้งที่ไฟดับสะสม (ครั้ง)
  totalOutageMinutes?: number; // ระยะเวลาไฟดับรวมสะสม (นาที)
  lastOutageDate?: string; // วันที่ไฟดับล่าสุด
  lastOutageDurationMinutes?: number; // ระยะเวลาไฟดับครั้งล่าสุด (นาที)
}

export type UserRole = 'guest' | 'admin' | 'superadmin';

export type RequestStatus = 'pending' | 'approved' | 'rejected';

export interface AccountRecord {
  id: number | string;
  empid: string;
  name: string;
  role: string;
  position: string;
  dept: string;
  status: RequestStatus;
  reason: string;
  timeText: string;
  pass: string;
  otp: string;
  email?: string;
  avatar?: string;
  provider?: 'pea' | 'google';
  approvedAt?: string;
  approvedBy?: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface PeaMatrixRow {
  kva: number;
  fla22: number;
  fuse22: string;
  fla33: number;
  fuse33: string;
  sec400: number;
  mccb: string;
  note: string;
}

export type NavTab = 'landing' | 'dashboard' | 'detail' | 'linecutout' | 'calculator' | 'admin' | 'inspection' | 'incidents' | 'reliability';

export type InspectionStatus = 'pass' | 'warning' | 'corrective' | 'segregate';

export type TransformerClassification =
  | 'หม้อแปลงดี'
  | 'หม้อแปลงชำรุดเล็กน้อย'
  | 'หม้อแปลงชำรุดหนัก'
  | 'หม้อแปลงชำรุดหนักเห็นควรจำหน่าย';

export interface EvaluationCriterion {
  id: string; // 'visual' | 'grounding' | 'insulation' | 'oil' | 'winding' | 'load'
  name: string;
  category: string;
  standardBenchmark: string;
  measuredSummary: string;
  status: 'pass' | 'warning' | 'fail';
  aiSummary: string; // ผลสรุปการวิเคราะห์โดย AI ตามเกณฑ์มาตรฐาน (ล็อก ไม่ให้เปลี่ยนแปลงได้)
  aiRecommendation: string; // ข้อเสนอแนะและงานแก้ไขโดย AI ตามเกณฑ์มาตรฐาน (ล็อก ไม่ให้เปลี่ยนแปลงได้)
  evaluatedAt?: string;
  isAiLocked: boolean;
}

export type VisualCheckStatus = 'good' | 'warning' | 'defect' | 'na';

export interface VisualCheckItem {
  id: string;
  name: string;
  category: string;
  status: VisualCheckStatus;
  remark?: string;
}

export interface VoltageRatioTapData {
  tap: number;
  v1Supply: number;
  v2a: number;
  v2b: number;
  v2c: number;
  measuredRatioA?: number;
  measuredRatioB?: number;
  measuredRatioC?: number;
  errorPercentA?: number;
  errorPercentB?: number;
  errorPercentC?: number;
  status?: 'pass' | 'fail';
}

export interface CircuitCurrentTest {
  phaseA: number; // Amperes
  phaseB: number;
  phaseC: number;
  unbalancePercent: number;
  status: 'pass' | 'fail';
}

export interface WindingResistance {
  h1h2?: number; // mΩ or Ω
  h2h3?: number;
  h3h1?: number;
  x1x2?: number;
  x2x3?: number;
  x3x1?: number;
  unbalanceHvPercent?: number;
  unbalanceLvPercent?: number;
}

export interface InsulationResistance {
  testVoltage: string; // '1000V' | '2500V' | '5000V'
  hvGround1Min?: number; // MΩ
  hvGround10Min?: number; // MΩ
  polarizationIndex?: number; // R10min / R1min
  lvGround1Min?: number; // MΩ
  hvLv1Min?: number; // MΩ
  ambientTempC?: number;
  humidityPercent?: number;
}

export interface OilTestBdv {
  shot1?: number; // kV
  shot2?: number;
  shot3?: number;
  shot4?: number;
  shot5?: number;
  shot6?: number;
  averageKv?: number;
  oilColor?: string; // e.g. '0.5 เหลืองอ่อนใส', '1.0 เหลือง', '2.0 ส้ม', etc.
  appearance?: string; // 'ใสไร้ตะกอน', 'มีตะกอนปนเปื้อน', 'มีกลิ่นไหม้'
  moisturePpm?: number;
}

export interface GroundTest {
  surgeArresterGroundOhm?: number; // ≤ 5 Ω
  lvNeutralGroundOhm?: number; // ≤ 5 Ω
  tankGroundOhm?: number;
  groundRodCondition?: 'good' | 'loose' | 'corroded' | 'missing';
}

export interface LoadMeasurement {
  vAb?: number;
  vBc?: number;
  vCa?: number;
  vAn?: number;
  vBn?: number;
  vCn?: number;
  iA?: number;
  iB?: number;
  iC?: number;
  iNeutral?: number;
  currentUnbalancePercent?: number;
  calculatedLoadKva?: number;
  loadPercent?: number;
}

export interface PeaMaintenanceReportItem {
  id: number; // 1 to 19
  itemTitle: string;
  standardSpec: string;
  standardRef?: string;
  subRows?: {
    key: string;
    label: string;
    standardSpec: string;
    inspectedValue: string;
    inspectStatus: 'OK' | 'NO' | '-';
    correctiveAction: string;
    correctiveStatus: 'OK' | 'NO' | '-';
    notes?: string;
  }[];
  inspectedValue: string;
  inspectStatus: 'OK' | 'NO' | '-';
  correctiveAction: string;
  correctiveStatus: 'OK' | 'NO' | '-';
  notes?: string;
}

export interface VoltageCurrentMeasurement {
  vAn?: number;
  vBn?: number;
  vCn?: number;
  iA?: number;
  iB?: number;
  iC?: number;
}

export interface InspectionRecord {
  id: string; // e.g. "INS-2025-001" or timestamp
  docNumber: string; // Form number: "แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง"
  transformerId: string; // e.g. "TR41-001773"
  transformerName: string;
  poleId: string;
  feeder: string;
  substationArea: string; // e.g. "กฟภ.บ้านโฮ่ง จ.ลำพูน"
  brand: string;
  serialNo: string;
  ratedKva: number;
  hvVoltageKv: number; // 22 or 33
  lvVoltageV: number; // 400 or 460
  phase: string; // '3 Phase 4 Wires' | '1 Phase 3 Wires' | '1 Phase 2 Wires'
  vectorGroup: string; // 'Dyn11' | 'Ynd11' | 'I0'
  impedanceZPercent?: number;
  tapPosition: string; // e.g. 'Tap 5' or '3 (0%)'
  mfgYear?: string;
  
  // Official PEA Form Header Data (แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง)
  projectName?: string; // โครงการ
  customerLocation?: string; // สถานที่ เช่น "ธนาคารกรุงไทยสาขาบ้านโฮ่ง"
  peaNo?: string; // เช่น "PEA.56-114817"
  installedLocation?: string; // สถานที่ติดตั้ง เช่น "ภายในโรงเรียนบ้านโฮ่งรัตนวิทยา"
  oilVolumeLiters?: number; // ปริมาณน้ำมัน (ลิตร) เช่น 170
  totalWeightKg?: number; // น้ำหนักรวม (กก.) เช่น 505
  
  inspectionDate: string; // YYYY-MM-DD
  inspectionTime?: string; // HH:MM
  purpose: 'routine_pm' | 'pre_commission' | 'post_fault' | 'segregation_repair';
  purposeDetail?: string;
  
  // 19 Official Maintenance Checklist Items
  maintenanceItems?: PeaMaintenanceReportItem[];
  voltageCurrentMeasurements?: VoltageCurrentMeasurement;
  finalInspectionVerdict?: 'pass' | 'fail'; // ผลการตรวจสอบ: ผ่าน / ไม่ผ่าน
  generalNotes?: string; // หมายเหตุ: ปกติ
  
  // Test Sections (Compatible with detailed test benches)
  visualChecks: VisualCheckItem[];
  insulationTest: InsulationResistance;
  oilTest: OilTestBdv;
  voltageRatioTaps?: VoltageRatioTapData[];
  shortCircuitTest?: CircuitCurrentTest;
  openCircuitTest?: CircuitCurrentTest;
  groundTest: GroundTest;
  windingResistance: WindingResistance;
  loadMeasurement: LoadMeasurement;
  
  // Physical Tank Check
  tankDamaged?: boolean;
  tankDamageNotes?: string;

  // Real Field Photos (รูปภาพหน้างานจริงช่วงบันทึกผล)
  fieldPhotos?: FieldPhoto[];

  // Evaluation & Action
  overallResult: InspectionStatus;
  classification?: TransformerClassification;
  summaryNotes: string;
  actionItems: string;
  workOrderNo?: string;
  criteriaEvaluations?: EvaluationCriterion[];
  
  // Signatures
  inspectorName: string;
  inspectorPosition: string;
  inspectorDept: string;
  approverName: string;
  approverPosition: string;
  approvedDate?: string;

  // Official Form Signatures (PEA & Customer)
  testedByCompany?: string; // "PROVINCIAL ELECTRICITY AUTHORITY"
  testedByName?: string;
  testedBySignDate?: string;
  acceptedByCustomer?: string; // e.g. "ธนาคารกรุงไทยสาขาบ้านโฮ่ง"
  acceptedByName?: string;
  acceptedBySignDate?: string;
  
  createdAt: number;
  updatedAt: number;
}

export interface UserLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: number;
  isSimulated?: boolean;
}

export interface NearbyTransformer extends Transformer {
  distanceKm: number;
  distanceFormatted: string;
}

export type IncidentCause =
  | 'fuse_blown_lightning' // ฟิวส์แรงสูงขาดจากฟ้าผ่า / Overvoltage Surge
  | 'fuse_blown_overload' // โหลดเกินพิกัด (Overload Trip)
  | 'fuse_blown_tree' // กิ่งไม้พาดสาย / สัมผัสสาย (Tree Contact)
  | 'fuse_blown_animal' // สัตว์แตะสายไฟ / งู / กระรอก (Animal Contact)
  | 'fuse_aged' // ฟิวส์เสื่อมสภาพตามอายุการใช้งาน (Aging / Fatigue)
  | 'short_circuit_lv' // ลัดวงจรฝั่งแรงต่ำ (Secondary Short Circuit)
  | 'arrester_fault' // กับดักฟ้าผ่าชำรุด (Surge Arrester Failed)
  | 'other'; // เหตุอื่นๆ

export type IncidentResolutionStatus =
  | 'resolved_standard' // แก้ไขเสร็จสิ้น - ฟิวส์ตรงมาตรฐาน
  | 'pending_standard_replacement' // แก้ไขชั่วคราว - ฟิวส์ไม่ตรงมาตรฐาน (รอเปลี่ยนให้ตรงมาตรฐานในงานซ่อมแซมครั้งต่อไป)
  | 'scheduled_followup'; // นัดหมายติดตามผลเพิ่มเติม

export interface TransformerIncidentLog {
  id: string; // e.g. "INC-2025-001"
  transformerId: string; // e.g. "TR41-001773"
  transformerName: string;
  poleId: string;
  area: string;
  feeder?: string;
  transformerKva: number;
  voltageKv: number; // 22 or 33
  
  // วันที่/เวลา และ ผู้ปฏิบัติงาน
  incidentDate: string; // YYYY-MM-DD
  incidentTime: string; // HH:MM
  linemanName: string; // ชื่อช่าง/ผู้ปฏิบัติงาน
  linemanEmpId?: string; // รหัสพนักงาน กฟภ.
  crewDept: string; // สังกัด/แผนกปฏิบัติการ
  ticketNumber?: string; // เลขที่ใบสั่งงาน / เลขที่แจ้งเหตุ
  
  // สาเหตุและรายงานเหตุการณ์
  cause: IncidentCause;
  causeLabel: string;
  causeDetail: string; // รายละเอียดเหตุการณ์
  symptoms: string; // อาการที่ตรวจพบหน้างาน
  actionTaken: string; // งานที่ได้ดำเนินการแก้ไข
  
  // การจัดการฟิวส์ (เดิม vs เปลี่ยนใหม่ vs มาตรฐาน)
  originalFuse: string; // ขนาดฟิวส์เดิมของหม้อแปลงเครื่องนี้ (เช่น "6T", "25T")
  standardFuse: string; // ขนาดฟิวส์มาตรฐาน กฟภ. แนะนำตามขนาด kVA และแรงดัน (เช่น "6T", "25T")
  newFuseInstalled: string; // ขนาดฟิวส์ที่เปลี่ยนใหม่หน้างาน (เช่น "15T", "25T", etc.)
  fuseType?: 'T' | 'K';
  
  // ผลการตรวจสอบความตรงกันของระบบ (System Automated Verification)
  isFuseMatchOriginal: boolean; // ตรงกับฟิวส์เดิมหรือไม่
  isFuseMatchStandard: boolean; // ตรงกับมาตรฐาน กฟภ. หรือไม่
  
  // คำเตือนและข้อกำหนดสำหรับงานซ่อมแซมในอนาคต
  verificationStatus: 'match' | 'mismatch_warning';
  verificationMessage: string;
  futureActionNotice?: string; // ข้อความแสดงว่าในอนาคตเมื่อมาซ่อมแซมให้เปลี่ยนฟิวส์ให้ตรงกับมาตรฐาน
  
  // ข้อมูลวัดซ้ำหลังจ่ายไฟ
  loadAmpAfter?: number;
  voltageAfter?: number;
  status: IncidentResolutionStatus;

  // ข้อมูลเหตุการณ์ไฟฟ้าดับ (Power Outage Event, Count & Duration)
  isPowerOutage?: boolean; // มีเหตุการณ์ไฟฟ้าดับหรือไม่
  outageCount?: number; // จำนวนครั้งที่ไฟดับในเหตุการณ์นี้ (เช่น 1 ครั้ง)
  outageStartTime?: string; // เวลาเริ่มไฟฟ้าดับ (เช่น "21:45")
  outageEndDate?: string; // วันที่จ่ายไฟคืนระบบ (YYYY-MM-DD กรณีข้ามวัน)
  outageEndTime?: string; // เวลาจ่ายไฟคืนระบบ (เช่น "23:15")
  outageDurationMinutes?: number; // ระยะเวลาไฟดับรวม (นาที เช่น 90)
  affectedMetersCount?: number; // จำนวนผู้ใช้ไฟ/มิเตอร์ที่ได้รับผลกระทบ
  outageCategory?: 'fuse_trip' | 'emergency_cutoff' | 'weather_storm' | 'equipment_failure' | 'other';
  
  notes?: string;
  createdAt: number;
  updatedAt: number;
}
