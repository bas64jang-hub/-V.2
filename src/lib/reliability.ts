import { Transformer, TransformerIncidentLog } from '../types';

export const RELIABILITY_CONFIG_KEY = 'pa_phlu_reliability_config_v2';

export const DEFAULT_TOTAL_CUSTOMERS_PA_PHLU = 1200;

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

export const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
] as const;

export interface ReliabilityBenchmarks {
  /** Annual SAIFI limit (ครั้ง/ราย/ปี) — SAIFI is evaluated annually only */
  saifiExcellent: number;
  saifiGood: number;
  saifiFair: number;
  /** Annual SAIDI limit (นาที/ราย/ปี) */
  saidiExcellent: number;
  saidiGood: number;
  saidiFair: number;
  /** Monthly SAIDI limit (นาที/ราย/เดือน) */
  saidiGoodMonthly: number;
}

export const DEFAULT_RELIABILITY_BENCHMARKS: ReliabilityBenchmarks = {
  saifiExcellent: 1.0,
  saifiGood: 1.52,
  saifiFair: 1.52,
  saidiExcellent: 18.0,
  saidiGood: 28.99,
  saidiFair: 28.99,
  saidiGoodMonthly: 2.416,
};

export interface ReliabilityConfig {
  totalCustomers: number;
  benchmarks: ReliabilityBenchmarks;
}

export function loadReliabilityConfig(): ReliabilityConfig {
  try {
    const raw = localStorage.getItem(RELIABILITY_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const totalCustomers =
        typeof parsed.totalCustomers === 'number' && parsed.totalCustomers > 0
          ? Math.round(parsed.totalCustomers)
          : DEFAULT_TOTAL_CUSTOMERS_PA_PHLU;
      const b = parsed.benchmarks || {};
      const saidiGood =
        Number(b.saidiGood) > 0 ? Number(b.saidiGood) : DEFAULT_RELIABILITY_BENCHMARKS.saidiGood;
      return {
        totalCustomers,
        benchmarks: {
          saifiExcellent:
            Number(b.saifiExcellent) > 0
              ? Number(b.saifiExcellent)
              : DEFAULT_RELIABILITY_BENCHMARKS.saifiExcellent,
          saifiGood:
            Number(b.saifiGood) > 0 ? Number(b.saifiGood) : DEFAULT_RELIABILITY_BENCHMARKS.saifiGood,
          saifiFair:
            Number(b.saifiFair) > 0 ? Number(b.saifiFair) : DEFAULT_RELIABILITY_BENCHMARKS.saifiFair,
          saidiExcellent:
            Number(b.saidiExcellent) > 0
              ? Number(b.saidiExcellent)
              : DEFAULT_RELIABILITY_BENCHMARKS.saidiExcellent,
          saidiGood,
          saidiFair:
            Number(b.saidiFair) > 0 ? Number(b.saidiFair) : DEFAULT_RELIABILITY_BENCHMARKS.saidiFair,
          saidiGoodMonthly:
            Number(b.saidiGoodMonthly) > 0
              ? Number(b.saidiGoodMonthly)
              : Number((saidiGood / 12).toFixed(3)),
        },
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    totalCustomers: DEFAULT_TOTAL_CUSTOMERS_PA_PHLU,
    benchmarks: { ...DEFAULT_RELIABILITY_BENCHMARKS },
  };
}

export function saveReliabilityConfig(config: ReliabilityConfig): void {
  try {
    localStorage.setItem(RELIABILITY_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export type ReliabilityGradeKey = 'excellent' | 'good' | 'fair' | 'poor' | 'no_data';

export interface ReliabilityGrade {
  key: ReliabilityGradeKey;
  label: string;
  shortLabel: string;
  description: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  barColor: string;
}

export const GRADE_META: Record<ReliabilityGradeKey, ReliabilityGrade> = {
  excellent: {
    key: 'excellent',
    label: 'คุณภาพดีมาก (สูงกว่าเกณฑ์มาตรฐาน)',
    shortLabel: 'ดีมาก',
    description: 'ระบบจำหน่ายไฟฟ้าในพื้นที่ตำบลป่าพลูมีความมั่นคงและเชื่อถือได้สูงมาก เหตุการณ์ไฟดับเกิดน้อยและจ่ายไฟคืนได้รวดเร็ว',
    textClass: 'text-[#006948]',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-300',
    barColor: '#006948',
  },
  good: {
    key: 'good',
    label: 'คุณภาพดี (ผ่านเกณฑ์มาตรฐาน)',
    shortLabel: 'ดี (ผ่านเกณฑ์)',
    description: 'ค่าดัชนี SAIFI และ SAIDI อยู่ในเกณฑ์มาตรฐานที่กำหนด สามารถจ่ายไฟฟ้าได้ต่อเนื่องและเหมาะสม',
    textClass: 'text-teal-800',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-300',
    barColor: '#0f766e',
  },
  fair: {
    key: 'fair',
    label: 'คุณภาพปานกลาง (ควรเฝ้าระวังและปรับปรุง)',
    shortLabel: 'ปานกลาง',
    description: 'ค่าดัชนีเริ่มใกล้หรือเกินเกณฑ์มาตรฐานบางส่วน ควรวิเคราะห์สาเหตุหลักและวางแผนตัดต้นไม้/บำรุงรักษาอุปกรณ์ป้องกันเชิงรุก',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
    barColor: '#d97706',
  },
  poor: {
    key: 'poor',
    label: 'ต้องปรับปรุง (เกินเกณฑ์มาตรฐาน)',
    shortLabel: 'ต้องปรับปรุง',
    description: 'ค่าดัชนีความเชื่อถือได้เกินเกณฑ์เป้าหมาย ควรเร่งตรวจสอบพิกัดฟิวส์ตัดไลน์ จุดที่ดับบ่อย และลดระยะเวลาการเข้าแก้ไขเหตุ',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-300',
    barColor: '#e11d48',
  },
  no_data: {
    key: 'no_data',
    label: 'ไม่มีเหตุการณ์ไฟดับในช่วงเวลานี้',
    shortLabel: 'ไม่พบไฟดับ',
    description: 'ไม่มีการบันทึกเหตุการณ์ไฟฟ้าดับในช่วงเวลาที่เลือก ระบบจ่ายไฟฟ้าได้ต่อเนื่อง 100%',
    textClass: 'text-[#006948]',
    bgClass: 'bg-emerald-50/70',
    borderClass: 'border-emerald-200',
    barColor: '#006948',
  },
};

export function evaluateReliabilityGrade(
  saifi: number,
  saidi: number,
  incidentCount: number,
  periodType: 'month' | 'year',
  benchmarks: ReliabilityBenchmarks
): ReliabilityGrade {
  if (incidentCount === 0 || (saifi === 0 && saidi === 0)) {
    return GRADE_META.no_data;
  }

  // Monthly evaluation checks SAIDI ONLY (no monthly SAIFI)
  if (periodType === 'month') {
    if (saidi <= benchmarks.saidiGoodMonthly) return GRADE_META.good;
    return GRADE_META.poor;
  }

  // Annual evaluation checks SAIFI <= 1.52 ครั้ง/ปี AND SAIDI <= 28.99 นาที/ปี
  if (saifi <= benchmarks.saifiGood && saidi <= benchmarks.saidiGood) {
    return GRADE_META.good;
  }
  return GRADE_META.poor;
}

export interface ReliabilityMetrics {
  incidentCount: number;
  totalOutageCount: number;
  totalOutageMinutes: number;
  totalAffectedMeters: number;
  /** Customer Interruptions = Σ (outageCount × affectedMeters) */
  totalCI: number;
  /** Customer Minutes Interrupted = Σ (durationMinutes × affectedMeters) */
  totalCMI: number;
  /** SAIFI = CI / N_T (ครั้ง/ราย) */
  saifi: number;
  /** SAIDI = CMI / N_T (นาที/ราย) */
  saidi: number;
  /** CAIDI = SAIDI / SAIFI (นาที/ครั้ง) */
  caidi: number;
  /** ASAI = (1 - SAIDI / totalMinutesInPeriod) × 100 (%) */
  asai: number;
  totalMinutesInPeriod: number;
  grade: ReliabilityGrade;
}

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function formatBuddhistYear(year: number): string {
  return `${year + 543}`;
}

export function parseIncidentYearMonth(dateStr: string): { year: number; month: number } | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length < 2) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(y) || isNaN(m) || m < 1 || m > 12) return null;
  return { year: y, month: m - 1 }; // month 0-11
}

export function calculateOutageDateTimeDiffMinutes(
  startDate: string,
  startTime: string,
  endDate?: string,
  endTime?: string
): number {
  if (!startDate || !startTime || !endTime) return 0;
  const resolvedEndDate = endDate || startDate;
  const startMs = Date.parse(`${startDate}T${startTime}:00`);
  let endMs = Date.parse(`${resolvedEndDate}T${endTime}:00`);
  if (isNaN(startMs) || isNaN(endMs)) {
    // fallback time-only calculation
    const [sH, sM] = startTime.split(':').map((v) => parseInt(v, 10));
    const [eH, eM] = endTime.split(':').map((v) => parseInt(v, 10));
    if (isNaN(sH) || isNaN(sM) || isNaN(eH) || isNaN(eM)) return 0;
    let diff = eH * 60 + eM - (sH * 60 + sM);
    if (diff < 0) diff += 24 * 60;
    return diff;
  }
  if (endMs < startMs && resolvedEndDate === startDate) {
    // Assume passed midnight
    endMs += 24 * 60 * 60 * 1000;
  }
  return Math.max(0, Math.round((endMs - startMs) / 60000));
}

export function calculateReliabilityForIncidents(
  incidents: TransformerIncidentLog[],
  totalCustomers: number,
  periodType: 'month' | 'year',
  benchmarks: ReliabilityBenchmarks = DEFAULT_RELIABILITY_BENCHMARKS,
  daysInPeriod?: number
): ReliabilityMetrics {
  const safeCustomers = Math.max(1, totalCustomers);
  const outageEvents = incidents.filter((inc) => inc.isPowerOutage !== false);

  let totalOutageCount = 0;
  let totalOutageMinutes = 0;
  let totalAffectedMeters = 0;
  let totalCI = 0;
  let totalCMI = 0;

  outageEvents.forEach((inc) => {
    const count = inc.outageCount !== undefined ? Math.max(0, inc.outageCount) : 1;
    const mins = inc.outageDurationMinutes !== undefined ? Math.max(0, inc.outageDurationMinutes) : 0;
    // Fallback if affectedMetersCount wasn't captured: default 0 (clearly shown as missing affected customers)
    const meters = inc.affectedMetersCount !== undefined ? Math.max(0, inc.affectedMetersCount) : 0;

    totalOutageCount += count;
    totalOutageMinutes += mins;
    totalAffectedMeters += meters;
    totalCI += count * meters;
    totalCMI += mins * meters;
  });

  const saifi = totalCI / safeCustomers;
  const saidi = totalCMI / safeCustomers;
  const caidi = saifi > 0 ? saidi / saifi : 0;
  const resolvedDays = daysInPeriod ?? (periodType === 'month' ? 30 : 365);
  const totalMinutesInPeriod = resolvedDays * 24 * 60;
  const asai = Math.max(0, Math.min(100, (1 - saidi / totalMinutesInPeriod) * 100));

  const grade = evaluateReliabilityGrade(saifi, saidi, outageEvents.length, periodType, benchmarks);

  return {
    incidentCount: outageEvents.length,
    totalOutageCount,
    totalOutageMinutes,
    totalAffectedMeters,
    totalCI,
    totalCMI,
    saifi,
    saidi,
    caidi,
    asai,
    totalMinutesInPeriod,
    grade,
  };
}

export interface MonthlyReliabilityPoint extends ReliabilityMetrics {
  year: number;
  monthIndex: number; // 0-11
  monthShort: string;
  monthFull: string;
  saifiTarget: number;
  saidiTarget: number;
}

export interface YearlyReliabilityPoint extends ReliabilityMetrics {
  year: number;
  yearBE: string;
  label: string;
  saifiTarget: number;
  saidiTarget: number;
  saifiChangePct: number | null;
  saidiChangePct: number | null;
}

export function getAvailableYears(incidents: TransformerIncidentLog[]): number[] {
  const yearsSet = new Set<number>();
  incidents.forEach((inc) => {
    const parsed = parseIncidentYearMonth(inc.incidentDate);
    if (parsed) yearsSet.add(parsed.year);
  });
  const currentYear = new Date().getFullYear();
  yearsSet.add(currentYear);
  return Array.from(yearsSet).sort((a, b) => b - a); // newest first
}

export function computeMonthlySeries(
  incidents: TransformerIncidentLog[],
  year: number,
  totalCustomers: number,
  benchmarks: ReliabilityBenchmarks = DEFAULT_RELIABILITY_BENCHMARKS
): MonthlyReliabilityPoint[] {
  const saifiTarget = 0; // SAIFI is evaluated annually only
  const saidiTarget = benchmarks.saidiGoodMonthly;

  return THAI_MONTHS_SHORT.map((monthShort, monthIndex) => {
    const monthIncidents = incidents.filter((inc) => {
      const parsed = parseIncidentYearMonth(inc.incidentDate);
      return parsed !== null && parsed.year === year && parsed.month === monthIndex;
    });
    const days = getDaysInMonth(year, monthIndex);
    const metrics = calculateReliabilityForIncidents(monthIncidents, totalCustomers, 'month', benchmarks, days);
    return {
      ...metrics,
      year,
      monthIndex,
      monthShort,
      monthFull: THAI_MONTHS_FULL[monthIndex],
      saifiTarget,
      saidiTarget,
    };
  });
}

export function computeYearlySeries(
  incidents: TransformerIncidentLog[],
  years: number[],
  totalCustomers: number,
  benchmarks: ReliabilityBenchmarks = DEFAULT_RELIABILITY_BENCHMARKS
): YearlyReliabilityPoint[] {
  const sortedAsc = [...years].sort((a, b) => a - b);

  const raw = sortedAsc.map((year) => {
    const yearIncidents = incidents.filter((inc) => {
      const parsed = parseIncidentYearMonth(inc.incidentDate);
      return parsed !== null && parsed.year === year;
    });
    const days = isLeapYear(year) ? 366 : 365;
    const metrics = calculateReliabilityForIncidents(yearIncidents, totalCustomers, 'year', benchmarks, days);
    return {
      ...metrics,
      year,
      yearBE: formatBuddhistYear(year),
      label: `พ.ศ. ${formatBuddhistYear(year)}`,
      saifiTarget: benchmarks.saifiGood,
      saidiTarget: benchmarks.saidiGood,
      saifiChangePct: null as number | null,
      saidiChangePct: null as number | null,
    };
  });

  // Compute YoY % change compared to previous year
  for (let i = 1; i < raw.length; i++) {
    const prev = raw[i - 1];
    const curr = raw[i];
    if (prev.saifi > 0) {
      curr.saifiChangePct = ((curr.saifi - prev.saifi) / prev.saifi) * 100;
    }
    if (prev.saidi > 0) {
      curr.saidiChangePct = ((curr.saidi - prev.saidi) / prev.saidi) * 100;
    }
  }

  return raw;
}

export interface OutageCauseStat {
  key: string;
  label: string;
  incidentCount: number;
  totalCI: number;
  totalCMI: number;
  ciSharePct: number;
  cmiSharePct: number;
}

const OUTAGE_CATEGORY_LABELS: Record<string, string> = {
  fuse_trip: 'ฟิวส์แรงสูงขาดตัดวงจร',
  weather_storm: 'สภาพอากาศ / พายุฝนฟ้าผ่า',
  equipment_failure: 'อุปกรณ์ชำรุด / เสื่อมสภาพ',
  emergency_cutoff: 'ดับฉุกเฉินเพื่อความปลอดภัย',
  other: 'เหตุสุดวิสัย / อื่นๆ',
};

export function computeCauseBreakdown(incidents: TransformerIncidentLog[]): OutageCauseStat[] {
  const outages = incidents.filter((inc) => inc.isPowerOutage !== false);
  const map = new Map<string, { label: string; incidentCount: number; totalCI: number; totalCMI: number }>();

  let grandCI = 0;
  let grandCMI = 0;

  outages.forEach((inc) => {
    const key = inc.outageCategory || 'other';
    const label = OUTAGE_CATEGORY_LABELS[key] || 'อื่นๆ';
    const count = inc.outageCount !== undefined ? Math.max(0, inc.outageCount) : 1;
    const mins = inc.outageDurationMinutes !== undefined ? Math.max(0, inc.outageDurationMinutes) : 0;
    const meters = inc.affectedMetersCount !== undefined ? Math.max(0, inc.affectedMetersCount) : 0;
    const ci = count * meters;
    const cmi = mins * meters;

    grandCI += ci;
    grandCMI += cmi;

    const existing = map.get(key);
    if (existing) {
      existing.incidentCount += 1;
      existing.totalCI += ci;
      existing.totalCMI += cmi;
    } else {
      map.set(key, { label, incidentCount: 1, totalCI: ci, totalCMI: cmi });
    }
  });

  return Array.from(map.entries())
    .map(([key, v]) => ({
      key,
      label: v.label,
      incidentCount: v.incidentCount,
      totalCI: v.totalCI,
      totalCMI: v.totalCMI,
      ciSharePct: grandCI > 0 ? (v.totalCI / grandCI) * 100 : 0,
      cmiSharePct: grandCMI > 0 ? (v.totalCMI / grandCMI) * 100 : 0,
    }))
    .sort((a, b) => b.totalCMI - a.totalCMI || b.incidentCount - a.incidentCount);
}

export type TransformerRiskKey = 'high' | 'medium' | 'low' | 'none';

export interface TransformerReliabilityStat {
  transformerId: string;
  transformerName: string;
  area: string;
  kva: number;
  customerCount?: number;
  incidentCount: number;
  totalOutageCount: number;
  totalOutageMinutes: number;
  totalCI: number;
  totalCMI: number;
  /** Contribution to area SAIFI = CI_k / N_T (sums strictly to total SAIFI) */
  saifiShare: number;
  /** Contribution to area SAIDI = CMI_k / N_T (sums strictly to total SAIDI) */
  saidiShare: number;
  /** Percentage of total area SAIDI (0-100) */
  saidiSharePct: number;
  /** Average restoration time for this transformer = CMI_k / CI_k (นาที/ครั้ง) */
  caidi: number;
  riskKey: TransformerRiskKey;
  riskLabel: string;
  barColor: string;
}

export function computeTransformerReliabilityBreakdown(
  incidents: TransformerIncidentLog[],
  transformers: Transformer[] = [],
  totalCustomers: number = DEFAULT_TOTAL_CUSTOMERS_PA_PHLU,
  benchmarks: ReliabilityBenchmarks = DEFAULT_RELIABILITY_BENCHMARKS
): TransformerReliabilityStat[] {
  const safeCustomers = Math.max(1, totalCustomers);
  const map = new Map<
    string,
    {
      transformerId: string;
      transformerName: string;
      area: string;
      kva: number;
      customerCount?: number;
      incidentCount: number;
      totalOutageCount: number;
      totalOutageMinutes: number;
      totalCI: number;
      totalCMI: number;
    }
  >();

  // Seed all known transformers so operators can also inspect zero-outage units
  transformers.forEach((tr) => {
    map.set(tr.id, {
      transformerId: tr.id,
      transformerName: tr.name,
      area: tr.area,
      kva: tr.kva,
      customerCount: tr.customerCount,
      incidentCount: 0,
      totalOutageCount: 0,
      totalOutageMinutes: 0,
      totalCI: 0,
      totalCMI: 0,
    });
  });

  let grandCMI = 0;
  const outageEvents = incidents.filter((inc) => inc.isPowerOutage !== false);

  outageEvents.forEach((inc) => {
    const id = inc.transformerId || 'UNKNOWN';
    const count = inc.outageCount !== undefined ? Math.max(0, inc.outageCount) : 1;
    const mins = inc.outageDurationMinutes !== undefined ? Math.max(0, inc.outageDurationMinutes) : 0;
    const meters = inc.affectedMetersCount !== undefined ? Math.max(0, inc.affectedMetersCount) : 0;
    const ci = count * meters;
    const cmi = mins * meters;

    grandCMI += cmi;

    const existing = map.get(id);
    if (existing) {
      existing.incidentCount += 1;
      existing.totalOutageCount += count;
      existing.totalOutageMinutes += mins;
      existing.totalCI += ci;
      existing.totalCMI += cmi;
    } else {
      map.set(id, {
        transformerId: id,
        transformerName: inc.transformerName || id,
        area: inc.area || '-',
        kva: inc.transformerKva || 0,
        incidentCount: 1,
        totalOutageCount: count,
        totalOutageMinutes: mins,
        totalCI: ci,
        totalCMI: cmi,
      });
    }
  });

  return Array.from(map.values())
    .map((item) => {
      const saifiShare = item.totalCI / safeCustomers;
      const saidiShare = item.totalCMI / safeCustomers;
      const saidiSharePct = grandCMI > 0 ? (item.totalCMI / grandCMI) * 100 : 0;
      const caidi = item.totalCI > 0 ? item.totalCMI / item.totalCI : 0;

      let riskKey: TransformerRiskKey = 'none';
      let riskLabel = 'ไม่พบไฟดับ';
      let barColor = '#006948';

      if (item.incidentCount > 0 && (saidiShare > 0 || item.totalOutageMinutes > 0)) {
        if (saidiSharePct >= 40 || saidiShare >= benchmarks.saidiGood * 0.4) {
          riskKey = 'high';
          riskLabel = 'ผลกระทบสูง';
          barColor = '#e11d48';
        } else if (saidiSharePct >= 20 || saidiShare >= benchmarks.saidiGood * 0.2) {
          riskKey = 'medium';
          riskLabel = 'ปานกลาง';
          barColor = '#d97706';
        } else {
          riskKey = 'low';
          riskLabel = 'ต่ำ';
          barColor = '#0f766e';
        }
      }

      return {
        ...item,
        saifiShare,
        saidiShare,
        saidiSharePct,
        caidi,
        riskKey,
        riskLabel,
        barColor,
      };
    })
    .sort(
      (a, b) =>
        b.saidiShare - a.saidiShare ||
        b.totalOutageMinutes - a.totalOutageMinutes ||
        b.incidentCount - a.incidentCount ||
        a.transformerId.localeCompare(b.transformerId)
    );
}

export function formatDurationThai(mins: number): string {
  if (!mins || mins <= 0) return '0 นาที';
  const rounded = Math.round(mins);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  if (h === 0) return `${m} นาที`;
  if (m === 0) return `${h} ชม.`;
  return `${h} ชม. ${m} นาที`;
}

export function exportReliabilityCsv(
  monthlySeries: MonthlyReliabilityPoint[],
  yearlySeries: YearlyReliabilityPoint[],
  totalCustomers: number,
  selectedYear: number,
  benchmarks: ReliabilityBenchmarks,
  transformerBreakdown?: TransformerReliabilityStat[]
): void {
  const yearBE = formatBuddhistYear(selectedYear);
  const lines: string[] = [];

  lines.push(`"รายงานดัชนีความเชื่อถือได้ระบบจำหน่ายไฟฟ้า (SAIFI / SAIDI)"`);
  lines.push(`"พื้นที่ศึกษา","ตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน"`);
  lines.push(`"จำนวนผู้ใช้ไฟฟ้าทั้งหมด",${totalCustomers},"ราย"`);
  lines.push(
    `"เกณฑ์มาตรฐาน","SAIFI ไม่เกิน ${benchmarks.saifiGood} ครั้ง/ปี (รายปีเท่านั้น)","SAIDI ไม่เกิน ${benchmarks.saidiGood} นาที/ปี (${benchmarks.saidiGoodMonthly} นาที/เดือน)"`
  );
  lines.push('');
  lines.push(`"=== สรุปค่า SAIDI รายเดือน ปี พ.ศ. ${yearBE} (${selectedYear}) ==="`);
  lines.push(
    '"เดือน","เหตุการณ์(รายการ)","ครั้งที่ดับ(ครั้ง)","นาทีดับรวม(นาที)","ระยะเวลาไฟฟ้าดับรวมของผู้ใช้ไฟฟ้า(นาที·ราย)","SAIDI (นาที/ราย/เดือน)","เกณฑ์รายเดือน(นาที/ราย)","ผลการประเมิน"'
  );

  monthlySeries.forEach((m) => {
    lines.push(
      [
        `"${m.monthFull} ${yearBE}"`,
        m.incidentCount,
        m.totalOutageCount,
        m.totalOutageMinutes,
        m.totalCMI,
        m.saidi.toFixed(3),
        benchmarks.saidiGoodMonthly.toFixed(3),
        `"${m.incidentCount === 0 ? 'ไม่พบไฟดับ' : m.saidi <= benchmarks.saidiGoodMonthly ? 'ผ่านเกณฑ์' : 'เกินเกณฑ์'}"`,
      ].join(',')
    );
  });

  lines.push('');
  lines.push('"=== เปรียบเทียบค่า SAIFI และ SAIDI รายปี ==="');
  lines.push(
    '"ปี พ.ศ.","ปี ค.ศ.","เหตุการณ์(รายการ)","ครั้งที่ดับ(ครั้ง)","นาทีดับรวม(นาที)","จำนวนครั้งที่ผู้ใช้ไฟฟ้าได้รับผลกระทบรวม","ระยะเวลาไฟฟ้าดับรวมของผู้ใช้ไฟฟ้า","SAIFI (ครั้ง/ราย/ปี)","SAIDI (นาที/ราย/ปี)","CAIDI (นาที/ครั้ง)","ASAI (%)","ผลการประเมิน"'
  );

  yearlySeries.forEach((y) => {
    lines.push(
      [
        `"พ.ศ. ${y.yearBE}"`,
        y.year,
        y.incidentCount,
        y.totalOutageCount,
        y.totalOutageMinutes,
        y.totalCI,
        y.totalCMI,
        y.saifi.toFixed(4),
        y.saidi.toFixed(3),
        y.caidi.toFixed(2),
        y.asai.toFixed(4),
        `"${y.incidentCount === 0 ? 'ไม่พบไฟดับ' : y.saifi <= benchmarks.saifiGood && y.saidi <= benchmarks.saidiGood ? 'ผ่านเกณฑ์' : 'เกินเกณฑ์'}"`,
      ].join(',')
    );
  });

  if (transformerBreakdown && transformerBreakdown.length > 0) {
    lines.push('');
    lines.push(`"=== จำแนกค่า SAIFI / SAIDI รายหม้อแปลง (ปี พ.ศ. ${yearBE}) ==="`);
    lines.push(
      '"รหัสหม้อแปลง","ชื่อ/จุดติดตั้ง","ขนาด(kVA)","เหตุการณ์(รายการ)","ครั้งที่ดับ(ครั้ง)","นาทีดับรวม(นาที)","CI (ครั้ง·ราย)","CMI (นาที·ราย)","SAIFI (ครั้ง/ราย)","SAIDI (นาที/ราย)","สัดส่วน SAIDI (%)","CAIDI (นาที/ครั้ง)","ระดับผลกระทบ"'
    );

    transformerBreakdown.forEach((t) => {
      lines.push(
        [
          `"${t.transformerId}"`,
          `"${(t.transformerName || '').replace(/"/g, '""')}"`,
          t.kva,
          t.incidentCount,
          t.totalOutageCount,
          t.totalOutageMinutes,
          t.totalCI,
          t.totalCMI,
          t.saifiShare.toFixed(4),
          t.saidiShare.toFixed(2),
          t.saidiSharePct.toFixed(2),
          t.caidi.toFixed(2),
          `"${t.riskLabel}"`,
        ].join(',')
      );
    });
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `SAIFI_SAIDI_PaPhlu_${yearBE}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
