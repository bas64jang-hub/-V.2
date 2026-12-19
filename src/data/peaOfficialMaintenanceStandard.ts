import { PeaMaintenanceReportItem, VoltageCurrentMeasurement, InspectionRecord } from '../types';

/**
 * มาตรฐานแบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง
 * การไฟฟ้าส่วนภูมิภาค (PROVINCIAL ELECTRICITY AUTHORITY)
 * อ้างอิงเล่ม "หลักเกณฑ์และวิธีปฏิบัติเกี่ยวกับหม้อแปลงระบบจำหน่ายของการไฟฟ้าส่วนภูมิภาค พ.ศ. 2568"
 */

export interface MaintenanceItemDefinition {
  id: number;
  itemTitle: string;
  standardSpec: string;
  peaStandardRef: string;
  description: string;
  hasSubRows?: boolean;
  subRowsConfig?: {
    key: string;
    label: string;
    standardSpec: string;
    defaultInspectValue: string;
    defaultStatus: 'OK' | 'NO' | '-';
    defaultAction: string;
    defaultActionStatus: 'OK' | 'NO' | '-';
    defaultNotes?: string;
  }[];
  defaultInspectValue: string;
  defaultStatus: 'OK' | 'NO' | '-';
  defaultAction: string;
  defaultActionStatus: 'OK' | 'NO' | '-';
  defaultNotes?: string;
}

export const PEA_19_MAINTENANCE_DEFINITIONS: MaintenanceItemDefinition[] = [
  {
    id: 1,
    itemTitle: 'ค่าความเป็นฉนวนของน้ำมัน',
    standardSpec: '> 30 KV',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.1.3 หน้า 9 (IEC 60156 ระยะห่าง 2.5 มม.)',
    description: 'ทดสอบค่าความคงทนทางไฟฟ้าของฉนวนน้ำมัน (Breakdown Voltage) ต้องไม่ต่ำกว่า 30 kV / 2.5 มม.',
    defaultInspectValue: '40.02 kV',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'ผ่านเกณฑ์มาตรฐาน กฟภ.',
  },
  {
    id: 2,
    itemTitle: 'ค่าความต้านทานขดลวด (Insulation Resistance)',
    standardSpec: '> 500 MΩ',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.1.2 หน้า 8 (พิกัด 22-33 kV ณ อุณหภูมิ 30°C)',
    description: 'ทดสอบค่าความต้านทานของฉนวนระหว่างขดลวด HV-LV, HV-G และ LV-G ด้วย Megohmmeter',
    hasSubRows: true,
    subRowsConfig: [
      {
        key: 'hv-lv',
        label: 'HV. - LV.',
        standardSpec: '> 500 MΩ',
        defaultInspectValue: '30 GΩ',
        defaultStatus: 'OK',
        defaultAction: '-',
        defaultActionStatus: '-',
      },
      {
        key: 'hv-g',
        label: 'HV. - G.',
        standardSpec: '> 500 MΩ',
        defaultInspectValue: '35 GΩ',
        defaultStatus: 'OK',
        defaultAction: '-',
        defaultActionStatus: '-',
      },
      {
        key: 'lv-g',
        label: 'LV. - G.',
        standardSpec: '> 500 MΩ',
        defaultInspectValue: '35 GΩ',
        defaultStatus: 'OK',
        defaultAction: '-',
        defaultActionStatus: '-',
      },
    ],
    defaultInspectValue: '30 - 35 GΩ',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'ฉนวนแห้งสมบูรณ์สูงกว่า 500 MΩ',
  },
  {
    id: 3,
    itemTitle: 'สารดูดความชื้น',
    standardSpec: 'ปกติ (สีส้ม/น้ำเงิน ไม่ชมพู)',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 4.4 หน้า 23',
    description: 'ตรวจสอบสีและสภาพสารดูดความชื้นซิลิก้าเจลในกระเปาะ',
    defaultInspectValue: 'ปกติ',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'เม็ดซิลิกาเจลสภาพสมบูรณ์',
  },
  {
    id: 4,
    itemTitle: 'ตรวจสอบค่ากราวด์',
    standardSpec: '< 5 Ω (พื้นที่ยาก ≤ 25 Ω)',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.4.3 หน้า 12 และ ภาคผนวก ก-4, ก-5',
    description: 'วัดค่าความต้านทานดินแต่ละจุดไม่เกิน 5 โอห์ม (ในพื้นที่ยากยอมให้ไม่เกิน 25 โอห์ม)',
    hasSubRows: true,
    subRowsConfig: [
      {
        key: 'lv-arrester',
        label: 'LV.-Arrester',
        standardSpec: '< 5 Ω',
        defaultInspectValue: '5.20 Ω',
        defaultStatus: 'OK',
        defaultAction: 'ขันกวดแคลมป์ทองเหลือง',
        defaultActionStatus: 'OK',
        defaultNotes: '',
      },
      {
        key: 'hv-tank-g',
        label: 'HV.-Tank-G',
        standardSpec: '< 5 Ω',
        defaultInspectValue: '8.50 Ω',
        defaultStatus: 'OK',
        defaultAction: '-',
        defaultActionStatus: '-',
        defaultNotes: 'รับได้ (เกณฑ์พื้นที่ยาก ≤ 25 Ω)',
      },
    ],
    defaultInspectValue: '5.20 Ω / 8.50 Ω',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'รับได้',
  },
  {
    id: 5,
    itemTitle: 'สภาพขั้วต่อสาย',
    standardSpec: 'สะอาด, ต่อแน่น',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 4.4 หน้า 23 (คู่มือบำรุงรักษา กฟภ.)',
    description: 'ตรวจสอบขั้วต่อสายแรงสูงและแรงต่ำ ไม่หลวมคลอน ไม่เกิดความร้อนสะสม',
    hasSubRows: true,
    subRowsConfig: [
      {
        key: 'hv-terminal',
        label: 'HV.',
        standardSpec: 'สะอาด, ต่อแน่น',
        defaultInspectValue: 'สกปรก',
        defaultStatus: 'NO',
        defaultAction: 'ทำความสะอาด',
        defaultActionStatus: 'OK',
      },
      {
        key: 'lv-terminal',
        label: 'LV.',
        standardSpec: 'สะอาด, ต่อแน่น',
        defaultInspectValue: 'สกปรก',
        defaultStatus: 'NO',
        defaultAction: 'ทำความสะอาด',
        defaultActionStatus: 'OK',
      },
    ],
    defaultInspectValue: 'สกปรก',
    defaultStatus: 'NO',
    defaultAction: 'ทำความสะอาด',
    defaultActionStatus: 'OK',
    defaultNotes: 'ทำความสะอาดและขันกวดเรียบร้อย',
  },
  {
    id: 6,
    itemTitle: 'BUSHING',
    standardSpec: 'สะอาด, ผิวเรียบ',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.1.1 และ ข้อ 4.4 หน้า 23',
    description: 'ตรวจสอบลูกถ้วยบุชชิ่งแรงสูงและแรงต่ำ ผิวเคลือบปราศจากรอยแตกร้าว บิ่น คราบสกปรก',
    hasSubRows: true,
    subRowsConfig: [
      {
        key: 'hv-bushing',
        label: 'HV.',
        standardSpec: 'สะอาด, ผิวเรียบ',
        defaultInspectValue: 'สกปรก',
        defaultStatus: 'NO',
        defaultAction: 'ทำความสะอาด',
        defaultActionStatus: 'OK',
      },
      {
        key: 'lv-bushing',
        label: 'LV.',
        standardSpec: 'สะอาด, ผิวเรียบ',
        defaultInspectValue: 'สกปรก',
        defaultStatus: 'NO',
        defaultAction: 'ทำความสะอาด',
        defaultActionStatus: 'OK',
      },
    ],
    defaultInspectValue: 'สกปรก',
    defaultStatus: 'NO',
    defaultAction: 'ทำความสะอาด',
    defaultActionStatus: 'OK',
    defaultNotes: 'เช็ดล้างคราบสกปรกเรียบร้อย',
  },
  {
    id: 7,
    itemTitle: 'ขั้วต่อสายดิน',
    standardSpec: 'สะอาด, ต่อแน่น',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.4.3 หน้า 12 และ ภาคผนวก ก-4',
    description: 'จุดเชื่อมต่อสายดินเข้าตัวถังหม้อแปลงและหัวกราวด์ร็อดต้องต่อแน่น ไม่เกิดสนิม',
    defaultInspectValue: 'สกปรก',
    defaultStatus: 'NO',
    defaultAction: 'ทำความสะอาด',
    defaultActionStatus: 'OK',
    defaultNotes: 'ขัดสนิมและขันกวดแน่นหนา',
  },
  {
    id: 8,
    itemTitle: 'ปริมาณน้ำมัน',
    standardSpec: 'เหนือระดับ (Sight Glass)',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 4.4 หน้า 23',
    description: 'ตรวจสอบระดับน้ำมันหม้อแปลงในช่องมองระดับน้ำมัน ต้องอยู่เหนือขีด 25°C',
    defaultInspectValue: 'ปกติ',
    defaultStatus: 'NO',
    defaultAction: 'เติม 15 ลิตร',
    defaultActionStatus: 'OK',
    defaultNotes: 'เติมน้ำมันหม้อแปลงชนิดฉนวนมาตรฐาน กฟภ.',
  },
  {
    id: 9,
    itemTitle: 'รอยรั่วซึม',
    standardSpec: 'ปกติ (ไม่มีรอยรั่วซึม)',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 3.5.3(1) หน้า 18',
    description: 'ตรวจเช็กรอบตัวถัง รอยเชื่อม ปะเก็น วาล์วถ่ายน้ำมัน ปราศจากการรั่วซึม',
    defaultInspectValue: 'ปกติ',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'ไม่พบรอยรั่วซึม',
  },
  {
    id: 10,
    itemTitle: 'สภาพประเก็น',
    standardSpec: 'ยืดหยุ่นได้',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 3.5.3(1) หน้า 18',
    description: 'ปะเก็นยางซีลฝาถังและขอบบุชชิ่งต้องมีความยืดหยุ่น ไม่แข็งกรอบแตกลาย',
    defaultInspectValue: 'พอยืดหยุ่น',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'สภาพยังใช้งานได้ตามปกติ',
  },
  {
    id: 11,
    itemTitle: 'กระเปาะใส่สารดูดความชื้น',
    standardSpec: 'ปกติ (ไม่แตกร้าว)',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.1.1(2) หน้า 7',
    description: 'กระเปาะแก้วใส่สารดูดความชื้นต้องใส สะอาด ปราศจากรอยแตกร้าว',
    defaultInspectValue: '-',
    defaultStatus: '-',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: '',
  },
  {
    id: 12,
    itemTitle: 'ถ้วยรอง และระดับน้ำมัน',
    standardSpec: 'สะอาด, ปกติ',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.1.1(2) หน้า 7',
    description: 'ถ้วยใส่น้ำมันดักฝุ่นใต้กระเปาะหายใจ ระดับน้ำมันต้องมีอยู่ตามเกณฑ์',
    defaultInspectValue: '-',
    defaultStatus: '-',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: '',
  },
  {
    id: 13,
    itemTitle: 'ตำแหน่ง TAP CHANGER',
    standardSpec: 'ตรงหมายเลข (Tap 1 - 5)',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 6.2.2 หน้า 34',
    description: 'ตรวจสอบตำแหน่งแท็ปปรับแรงดันตรงกับตำแหน่งที่กำหนดและล็อกแน่นหนา',
    defaultInspectValue: 'Tap 5 ตรงหมายเลข',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'ตำแหน่งแท็ปถูกต้อง',
  },
  {
    id: 14,
    itemTitle: 'สภาพตัวถังหม้อแปลง',
    standardSpec: 'สะอาด, ผิวเรียบ',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 3.6.1 หน้า 20 และ ข้อ 4.4 หน้า 23',
    description: 'ตัวถังและครีบระบายความร้อนไม่งอ หัก ปริแตก บวม หรือเป็นสนิมผุกร่อน',
    defaultInspectValue: 'สกปรก',
    defaultStatus: 'NO',
    defaultAction: 'ทำความสะอาด',
    defaultActionStatus: 'OK',
    defaultNotes: 'ทำความสะอาดและตรวจเช็กพื้นผิว',
  },
  {
    id: 15,
    itemTitle: 'สภาพฐานหม้อแปลง',
    standardSpec: 'ปกติ (มั่นคง แข็งแรง)',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.4.1 หน้า 11 และ ภาคผนวก ก-4',
    description: 'ฐานรอง คานติดตั้ง หรือนั่งร้านหม้อแปลงแข็งแรง ไม่ผุกร่อน ไม่ทรุดเอียง',
    defaultInspectValue: 'ปกติ',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'ฐานรองและคานติดตั้งมั่นคงแข็งแรง',
  },
  {
    id: 16,
    itemTitle: 'NITROGEN PRESSURE',
    standardSpec: '< 0.25 %',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 2.1.1(1) หน้า 7 (สำหรับหม้อแปลง Sealed Type)',
    description: 'ความดันก๊าซไนโตรเจนสำหรับหม้อแปลงชนิดปิดผนึก',
    defaultInspectValue: '-',
    defaultStatus: '-',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: '',
  },
  {
    id: 17,
    itemTitle: 'OIL TEMP, WINDING TEMP',
    standardSpec: 'ปกติ',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 4.5.4 หน้า 23',
    description: 'อุณหภูมิน้ำมันและอุณหภูมิขดลวดขณะจ่ายโหลดปกติ ไม่ร้อนเกินเกณฑ์',
    defaultInspectValue: '-',
    defaultStatus: '-',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: '',
  },
  {
    id: 18,
    itemTitle: 'PRESSURE RELIEF',
    standardSpec: 'ปกติ',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 4.4 หน้า 23',
    description: 'อุปกรณ์ระบายความดันฉุกเฉิน (Pressure Relief Device) พร้อมทำงาน',
    defaultInspectValue: '-',
    defaultStatus: '-',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: '',
  },
  {
    id: 19,
    itemTitle: 'วัดแรงดัน (V.) และวัดกระแส (A.)',
    standardSpec: 'แรงดันปลายสาย ≥ 200V / กระแสไม่สมดุล ≤ 20%',
    peaStandardRef: 'หลักเกณฑ์ฯ ข้อ 4.5.6 - 4.5.7 หน้า 23-24',
    description: 'วัดค่าแรงดันไฟฟ้าระหว่างเฟส-นิวทรัล และกระแสโหลดแต่ละเฟส',
    defaultInspectValue: 'A-N: 245V, B-N: 244V, C-N: 245V',
    defaultStatus: 'OK',
    defaultAction: '-',
    defaultActionStatus: '-',
    defaultNotes: 'แรงดันและกระแสสมดุลอยู่ในเกณฑ์มาตรฐาน',
  },
];

/**
 * สร้างรายการ 19 ข้อเริ่มต้นสำหรับแบบฟอร์มตรวจสอบและบำรุงรักษา
 */
export function createDefault19MaintenanceItems(): PeaMaintenanceReportItem[] {
  return PEA_19_MAINTENANCE_DEFINITIONS.map((def) => {
    const item: PeaMaintenanceReportItem = {
      id: def.id,
      itemTitle: def.itemTitle,
      standardSpec: def.standardSpec,
      standardRef: def.peaStandardRef,
      inspectedValue: def.defaultInspectValue,
      inspectStatus: def.defaultStatus,
      correctiveAction: def.defaultAction,
      correctiveStatus: def.defaultActionStatus,
      notes: def.defaultNotes || '',
    };

    if (def.hasSubRows && def.subRowsConfig) {
      item.subRows = def.subRowsConfig.map((sub) => ({
        key: sub.key,
        label: sub.label,
        standardSpec: sub.standardSpec,
        inspectedValue: sub.defaultInspectValue,
        inspectStatus: sub.defaultStatus,
        correctiveAction: sub.defaultAction,
        correctiveStatus: sub.defaultActionStatus,
        notes: sub.defaultNotes || '',
      }));
    }

    return item;
  });
}

/**
 * สร้างระเบียนตรวจสอบตัวอย่างตามเอกสารจริงของผู้ใช้ (ธนาคารกรุงไทยสาขาบ้านโฮ่ง)
 */
export function createBankHoengSampleInspection(): InspectionRecord {
  return {
    id: 'INS-PEA-56-114817',
    docNumber: 'แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง',
    transformerId: 'PEA.56-114817',
    transformerName: 'ธนาคารกรุงไทยสาขาบ้านโฮ่ง',
    poleId: '1000001602',
    feeder: 'BGA02',
    substationArea: 'กฟภ.บ้านโฮ่ง จ.ลำพูน',
    brand: 'EKARAT',
    serialNo: '56117301EE',
    ratedKva: 50,
    hvVoltageKv: 22,
    lvVoltageV: 400,
    phase: '3 Phase 4 Wires',
    vectorGroup: 'Dyn11',
    impedanceZPercent: 4.05,
    tapPosition: 'Tap 5',
    mfgYear: '2013',

    // Official PEA Form Header Data
    projectName: 'งานบำรุงรักษาหม้อแปลงตามวาระ กฟภ.',
    customerLocation: 'ธนาคารกรุงไทยสาขาบ้านโฮ่ง',
    peaNo: 'PEA.56-114817',
    installedLocation: 'ภายในโรงเรียนบ้านโฮ่งรัตนวิทยา',
    oilVolumeLiters: 170,
    totalWeightKg: 505,

    inspectionDate: '2026-09-28',
    inspectionTime: '10:30',
    purpose: 'routine_pm',
    purposeDetail: 'งานตรวจสอบและบำรุงรักษาหม้อแปลงระบบจำหน่ายประจำปี ตามระเบียบ กฟภ. พ.ศ. 2568',

    // 19 Official Maintenance Checklist Items
    maintenanceItems: createDefault19MaintenanceItems(),
    voltageCurrentMeasurements: {
      vAn: 245,
      vBn: 244,
      vCn: 245,
      iA: 18.5,
      iB: 19.2,
      iC: 18.8,
    },
    finalInspectionVerdict: 'pass',
    generalNotes: 'ปกติ (ผ่านการตรวจสอบและบำรุงรักษาตามมาตรฐาน กฟภ. เรียบร้อย)',

    // Signatures
    inspectorName: 'นายประสิทธิ์ วงศ์วรรณ',
    inspectorPosition: 'ช่างเทคนิคสายงานบำรุงรักษา',
    inspectorDept: 'กฟภ.บ้านโฮ่ง จ.ลำพูน',
    approverName: 'นายวิศวกร ชำนาญการ',
    approverPosition: 'หัวหน้าแผนกปฏิบัติการและบำรุงรักษา',
    testedByCompany: 'PROVINCIAL ELECTRICITY AUTHORITY',
    testedByName: 'นายประสิทธิ์ วงศ์วรรณ',
    testedBySignDate: '2026-09-28',
    acceptedByCustomer: 'ธนาคารกรุงไทยสาขาบ้านโฮ่ง',
    acceptedByName: 'ผู้จัดการสาขา / ตัวแทนลูกค้า',
    acceptedBySignDate: '2026-09-28',

    // Detailed test objects for compatibility
    visualChecks: [],
    insulationTest: {
      testVoltage: '2500V',
      hvGround1Min: 35000,
      hvGround10Min: 70000,
      polarizationIndex: 2.0,
      lvGround1Min: 35000,
      hvLv1Min: 30000,
      ambientTempC: 30,
    },
    oilTest: {
      averageKv: 40.02,
      oilColor: '0.5 เหลืองอ่อนใส',
      appearance: 'ใสไร้ตะกอน',
    },
    groundTest: {
      surgeArresterGroundOhm: 5.2,
      lvNeutralGroundOhm: 1.8,
      tankGroundOhm: 8.5,
      groundRodCondition: 'good',
    },
    windingResistance: {
      unbalanceHvPercent: 0.8,
      unbalanceLvPercent: 0.9,
    },
    loadMeasurement: {
      vAn: 245,
      vBn: 244,
      vCn: 245,
      iA: 18.5,
      iB: 19.2,
      iC: 18.8,
      currentUnbalancePercent: 2.1,
      loadPercent: 42.5,
    },
    overallResult: 'pass',
    classification: 'หม้อแปลงดี',
    summaryNotes: 'ผลการตรวจสอบครบทุกหัวข้อผ่านเกณฑ์มาตรฐาน กฟภ. พ.ศ. 2568 พร้อมจ่ายไฟฟ้าอย่างปลอดภัย',
    actionItems: 'บำรุงรักษาเชิงป้องกันตามวาระปกติ (PM ประจำปี)',
    createdAt: Date.now() - 86400000 * 3,
    updatedAt: Date.now(),
  };
}
