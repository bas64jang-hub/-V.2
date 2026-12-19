import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  BarChart3,
  Calendar,
  Download,
  Settings2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  Clock,
  Activity,
  TrendingDown,
  TrendingUp,
  Info,
  RotateCcw,
  Plus,
  Zap,
  ChevronRight,
} from 'lucide-react';
import { Transformer, TransformerIncidentLog } from '../types';
import {
  DEFAULT_RELIABILITY_BENCHMARKS,
  DEFAULT_TOTAL_CUSTOMERS_PA_PHLU,
  ReliabilityBenchmarks,
  calculateReliabilityForIncidents,
  computeCauseBreakdown,
  computeMonthlySeries,
  computeTransformerReliabilityBreakdown,
  computeYearlySeries,
  exportReliabilityCsv,
  formatBuddhistYear,
  formatDurationThai,
  getAvailableYears,
  isLeapYear,
  loadReliabilityConfig,
  parseIncidentYearMonth,
  saveReliabilityConfig,
} from '../lib/reliability';

interface ReliabilityAnalyticsPanelProps {
  incidents: TransformerIncidentLog[];
  transformers?: Transformer[];
  onSelectTransformer?: (id: string) => void;
  onAddIncident: () => void;
  onExportToast?: (msg: string) => void;
}

export const ReliabilityAnalyticsPanel: React.FC<ReliabilityAnalyticsPanelProps> = ({
  incidents,
  transformers = [],
  onSelectTransformer,
  onAddIncident,
  onExportToast,
}) => {
  const initialConfig = useMemo(() => loadReliabilityConfig(), []);
  const [totalCustomers, setTotalCustomers] = useState<number>(initialConfig.totalCustomers);
  const [customerInput, setCustomerInput] = useState<string>(String(initialConfig.totalCustomers));
  const [benchmarks, setBenchmarks] = useState<ReliabilityBenchmarks>(initialConfig.benchmarks);
  const [showSettings, setShowSettings] = useState(false);

  const availableYears = useMemo(() => getAvailableYears(incidents), [incidents]);
  const [selectedYear, setSelectedYear] = useState<number>(() => availableYears[0] || new Date().getFullYear());
  const [saidiMode, setSaidiMode] = useState<'monthly' | 'yearly'>('monthly');
  const [trFilter, setTrFilter] = useState<'with_outage' | 'all'>('with_outage');

  useEffect(() => {
    if (!availableYears.includes(selectedYear) && availableYears.length > 0) {
      setSelectedYear(availableYears[0]);
    }
  }, [availableYears, selectedYear]);

  useEffect(() => {
    saveReliabilityConfig({ totalCustomers, benchmarks });
  }, [totalCustomers, benchmarks]);

  const handleApplyCustomers = () => {
    const val = Math.round(Number(customerInput));
    if (isFinite(val) && val > 0) {
      setTotalCustomers(val);
    } else {
      setCustomerInput(String(totalCustomers));
    }
  };

  const handleResetConfig = () => {
    setTotalCustomers(DEFAULT_TOTAL_CUSTOMERS_PA_PHLU);
    setCustomerInput(String(DEFAULT_TOTAL_CUSTOMERS_PA_PHLU));
    setBenchmarks({ ...DEFAULT_RELIABILITY_BENCHMARKS });
  };

  const yearIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const parsed = parseIncidentYearMonth(inc.incidentDate);
      return parsed !== null && parsed.year === selectedYear;
    });
  }, [incidents, selectedYear]);

  const yearMetrics = useMemo(() => {
    const days = isLeapYear(selectedYear) ? 366 : 365;
    return calculateReliabilityForIncidents(yearIncidents, totalCustomers, 'year', benchmarks, days);
  }, [yearIncidents, totalCustomers, benchmarks, selectedYear]);

  const monthlySeries = useMemo(
    () => computeMonthlySeries(incidents, selectedYear, totalCustomers, benchmarks),
    [incidents, selectedYear, totalCustomers, benchmarks]
  );

  const yearlySeries = useMemo(
    () => computeYearlySeries(incidents, availableYears, totalCustomers, benchmarks),
    [incidents, availableYears, totalCustomers, benchmarks]
  );

  const scopedIncidents = saidiMode === 'monthly' ? yearIncidents : incidents;

  const causeBreakdown = useMemo(
    () => computeCauseBreakdown(scopedIncidents),
    [scopedIncidents]
  );

  const transformerBreakdown = useMemo(
    () => computeTransformerReliabilityBreakdown(scopedIncidents, transformers, totalCustomers, benchmarks),
    [scopedIncidents, transformers, totalCustomers, benchmarks]
  );

  const affectedTransformers = useMemo(
    () => transformerBreakdown.filter((t) => t.incidentCount > 0),
    [transformerBreakdown]
  );

  const displayedTransformers = useMemo(
    () => (trFilter === 'with_outage' ? affectedTransformers : transformerBreakdown),
    [trFilter, affectedTransformers, transformerBreakdown]
  );

  const transformerTotals = useMemo(() => {
    const totals = transformerBreakdown.reduce(
      (acc, t) => {
        acc.incidentCount += t.incidentCount;
        acc.totalOutageCount += t.totalOutageCount;
        acc.totalOutageMinutes += t.totalOutageMinutes;
        acc.totalCI += t.totalCI;
        acc.totalCMI += t.totalCMI;
        acc.saifi += t.saifiShare;
        acc.saidi += t.saidiShare;
        return acc;
      },
      {
        incidentCount: 0,
        totalOutageCount: 0,
        totalOutageMinutes: 0,
        totalCI: 0,
        totalCMI: 0,
        saifi: 0,
        saidi: 0,
      }
    );
    return {
      ...totals,
      caidi: totals.totalCI > 0 ? totals.totalCMI / totals.totalCI : 0,
    };
  }, [transformerBreakdown]);

  const transformerChartData = useMemo(
    () =>
      affectedTransformers.map((t) => ({
        transformerId: t.transformerId,
        label: t.transformerId,
        transformerName: t.transformerName,
        area: t.area,
        kva: t.kva,
        saidi: Number(t.saidiShare.toFixed(3)),
        saifi: Number(t.saifiShare.toFixed(4)),
        sharePct: Number(t.saidiSharePct.toFixed(1)),
        outageCount: t.totalOutageCount,
        outageMinutes: t.totalOutageMinutes,
        cmi: t.totalCMI,
        riskLabel: t.riskLabel,
        barColor: t.barColor,
      })),
    [affectedTransformers]
  );

  // SAIFI chart is ALWAYS annual-only
  const saifiYearlyChartData = useMemo(
    () =>
      yearlySeries.map((y) => ({
        name: `พ.ศ. ${y.yearBE}`,
        fullName: `ปี พ.ศ. ${y.yearBE} (ค.ศ. ${y.year})`,
        saifi: Number(y.saifi.toFixed(4)),
        outageCount: y.totalOutageCount,
        ci: y.totalCI,
        passed: y.saifi <= benchmarks.saifiGood,
      })),
    [yearlySeries, benchmarks.saifiGood]
  );

  // SAIDI chart supports both monthly (≤ 2.416 นาที/เดือน) and yearly (≤ 28.99 นาที/ปี)
  const saidiChartData = useMemo(() => {
    if (saidiMode === 'monthly') {
      return monthlySeries.map((m) => ({
        name: m.monthShort,
        fullName: `${m.monthFull} ${formatBuddhistYear(selectedYear)}`,
        saidi: Number(m.saidi.toFixed(3)),
        outageMinutes: m.totalOutageMinutes,
        cmi: m.totalCMI,
        incidentCount: m.incidentCount,
        passed: m.saidi <= benchmarks.saidiGoodMonthly,
      }));
    }
    return yearlySeries.map((y) => ({
      name: `พ.ศ. ${y.yearBE}`,
      fullName: `ปี พ.ศ. ${y.yearBE} (ค.ศ. ${y.year})`,
      saidi: Number(y.saidi.toFixed(3)),
      outageMinutes: y.totalOutageMinutes,
      cmi: y.totalCMI,
      incidentCount: y.incidentCount,
      passed: y.saidi <= benchmarks.saidiGood,
    }));
  }, [saidiMode, monthlySeries, yearlySeries, selectedYear, benchmarks.saidiGood, benchmarks.saidiGoodMonthly]);

  const saifiLimit = benchmarks.saifiGood;
  const saidiAnnualLimit = benchmarks.saidiGood;
  const saidiMonthlyLimit = benchmarks.saidiGoodMonthly;
  const saidiActiveTargetLine = saidiMode === 'monthly' ? saidiMonthlyLimit : saidiAnnualLimit;

  const avgMonthlySaidi = yearMetrics.saidi / 12;
  const yearBE = formatBuddhistYear(selectedYear);

  const saifiStatusOk = yearMetrics.saifi <= saifiLimit;
  const saidiAnnualStatusOk = yearMetrics.saidi <= saidiAnnualLimit;
  const saidiMonthlyAvgOk = avgMonthlySaidi <= saidiMonthlyLimit;
  const overallPassed = saifiStatusOk && saidiAnnualStatusOk;
  const hasAnyYearIncident = yearMetrics.incidentCount > 0;

  const handleExport = () => {
    exportReliabilityCsv(
      monthlySeries,
      yearlySeries,
      totalCustomers,
      selectedYear,
      benchmarks,
      transformerBreakdown
    );
    onExportToast?.(`ส่งออกรายงาน SAIFI / SAIDI ต.ป่าพลู ปี พ.ศ. ${yearBE} เรียบร้อย`);
  };

  const renderPassLabel = (incidentCount: number, passed: boolean) => {
    if (incidentCount === 0) {
      return <span className="text-[#006948] font-medium">ไม่พบไฟดับ</span>;
    }
    return passed ? (
      <span className="text-[#006948] font-semibold">ผ่านเกณฑ์</span>
    ) : (
      <span className="text-rose-700 font-semibold">เกินเกณฑ์</span>
    );
  };

  const renderRiskBadge = (riskKey: string, label: string) => {
    if (riskKey === 'high') {
      return <span className="text-rose-700 font-semibold">{label}</span>;
    }
    if (riskKey === 'medium') {
      return <span className="text-amber-700 font-semibold">{label}</span>;
    }
    if (riskKey === 'low') {
      return <span className="text-teal-700 font-semibold">{label}</span>;
    }
    return <span className="text-[#006948] font-medium">{label}</span>;
  };

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Control Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <BarChart3 className="w-5 h-5 text-[#006948] shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              ประเมินดัชนีคุณภาพการจำหน่ายไฟฟ้า (SAIFI / SAIDI)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            ตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน · SAIFI รายปี ≤ {saifiLimit} ครั้ง/ปี · SAIDI ≤ {saidiAnnualLimit} นาที/ปี ({saidiMonthlyLimit} นาที/เดือน)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Year selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 min-h-[40px]">
            <Calendar className="w-4 h-4 text-slate-500" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="เลือกปีที่ต้องการวิเคราะห์"
              className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  พ.ศ. {formatBuddhistYear(yr)} ({yr})
                </option>
              ))}
            </select>
          </div>

          {/* Total customers input */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1 rounded-lg border border-slate-200 min-h-[40px]">
            <Users className="w-4 h-4 text-slate-500 shrink-0" />
            <span className="text-xs sm:text-sm text-slate-600 whitespace-nowrap">ผู้ใช้ไฟทั้งหมด</span>
            <input
              type="number"
              min="1"
              value={customerInput}
              onChange={(e) => setCustomerInput(e.target.value)}
              onBlur={handleApplyCustomers}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleApplyCustomers();
              }}
              className="w-20 px-2 py-0.5 bg-white border border-slate-200 rounded text-sm font-mono font-semibold text-slate-900 text-right tabular-nums focus:outline-none focus:border-[#006948]"
            />
            <span className="text-xs sm:text-sm text-slate-500">ราย</span>
          </div>

          {(() => {
            const sumRecorded = transformers.reduce((acc, tr) => acc + (tr.customerCount || 0), 0);
            if (sumRecorded <= 0) return null;
            return (
              <button
                type="button"
                onClick={() => {
                  setTotalCustomers(sumRecorded);
                  setCustomerInput(String(sumRecorded));
                }}
                className="h-10 px-3 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-[#006948] border border-emerald-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="ใช้ผลรวมจำนวนผู้ใช้ไฟที่บันทึกไว้ในแต่ละหม้อแปลง"
              >
                <span>ใช้ผลรวมหม้อแปลง ({sumRecorded.toLocaleString()} ราย)</span>
              </button>
            );
          })()}

          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            className={`h-10 px-3.5 rounded-lg text-sm font-medium border flex items-center gap-1.5 transition-colors cursor-pointer ${
              showSettings
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>เกณฑ์มาตรฐาน</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="h-10 px-3.5 rounded-lg text-sm font-medium bg-white hover:bg-emerald-50 text-[#006948] border border-emerald-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ส่งออก CSV</span>
          </button>
        </div>
      </div>

      {/* Collapsible Benchmark Settings */}
      {showSettings && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">ตั้งค่าเกณฑ์มาตรฐาน SAIFI / SAIDI</h3>
              <p className="text-xs sm:text-sm text-slate-500">
                SAIFI ประเมินรายปีเท่านั้น · SAIDI ประเมินทั้งรายปีและรายเดือน
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetConfig}
              className="text-xs sm:text-sm font-medium text-slate-700 hover:text-slate-900 flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>คืนค่าเริ่มต้น</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-slate-800">SAIFI สูงสุด (ครั้ง/ราย/ปี)</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={benchmarks.saifiGood}
                onChange={(e) => {
                  const val = Math.max(0.01, Number(e.target.value) || 1.52);
                  setBenchmarks((b) => ({ ...b, saifiGood: val, saifiFair: val }));
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#006948]"
              />
              <span className="text-xs text-slate-500">ค่ามาตรฐาน: ไม่เกิน 1.52 ครั้ง/ปี</span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-slate-800">SAIDI สูงสุด (นาที/ราย/ปี)</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={benchmarks.saidiGood}
                onChange={(e) => {
                  const val = Math.max(0.01, Number(e.target.value) || 28.99);
                  setBenchmarks((b) => ({
                    ...b,
                    saidiGood: val,
                    saidiFair: val,
                    saidiGoodMonthly: Number((val / 12).toFixed(3)),
                  }));
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#006948]"
              />
              <span className="text-xs text-slate-500">ค่ามาตรฐาน: ไม่เกิน 28.99 นาที/ปี</span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-slate-800">SAIDI สูงสุด (นาที/ราย/เดือน)</span>
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={benchmarks.saidiGoodMonthly}
                onChange={(e) => {
                  const val = Math.max(0.001, Number(e.target.value) || 2.416);
                  setBenchmarks((b) => ({ ...b, saidiGoodMonthly: val }));
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#006948]"
              />
              <span className="text-xs text-slate-500">ค่ามาตรฐาน: ไม่เกิน 2.416 นาที/เดือน</span>
            </label>
          </div>
        </div>
      )}

      {/* Overall Quality Evaluation Banner */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          !hasAnyYearIncident
            ? 'bg-emerald-50/60 border-emerald-200'
            : overallPassed
            ? 'bg-emerald-50 border-emerald-300'
            : 'bg-rose-50 border-rose-300'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl bg-white border flex items-center justify-center shrink-0 mt-0.5 ${
              !hasAnyYearIncident || overallPassed ? 'border-emerald-200 text-[#006948]' : 'border-rose-200 text-rose-700'
            }`}
          >
            {!hasAnyYearIncident || overallPassed ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-medium text-slate-600">
                ผลการประเมิน ปี พ.ศ. {yearBE}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span
                className={`text-sm sm:text-base font-bold ${
                  !hasAnyYearIncident || overallPassed ? 'text-[#006948]' : 'text-rose-700'
                }`}
              >
                {!hasAnyYearIncident
                  ? 'ยังไม่มีเหตุการณ์ไฟดับที่บันทึกไว้'
                  : overallPassed
                  ? 'ผ่านเกณฑ์มาตรฐาน'
                  : 'เกินเกณฑ์มาตรฐานที่กำหนด'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                {saifiStatusOk ? (
                  <CheckCircle2 className="w-4 h-4 text-[#006948] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>
                  SAIFI รายปี:{' '}
                  <strong className="font-mono tabular-nums">{yearMetrics.saifi.toFixed(4)}</strong> / เกณฑ์ไม่เกิน{' '}
                  <strong className="font-mono tabular-nums">{saifiLimit}</strong> ครั้ง/ปี
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                {saidiAnnualStatusOk ? (
                  <CheckCircle2 className="w-4 h-4 text-[#006948] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>
                  SAIDI รายปี:{' '}
                  <strong className="font-mono tabular-nums">{yearMetrics.saidi.toFixed(3)}</strong> / เกณฑ์ไม่เกิน{' '}
                  <strong className="font-mono tabular-nums">{saidiAnnualLimit}</strong> นาที/ปี
                </span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                {saidiMonthlyAvgOk ? (
                  <CheckCircle2 className="w-4 h-4 text-[#006948] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>
                  SAIDI เฉลี่ย/เดือน:{' '}
                  <strong className="font-mono tabular-nums">{avgMonthlySaidi.toFixed(3)}</strong> / เกณฑ์ไม่เกิน{' '}
                  <strong className="font-mono tabular-nums">{saidiMonthlyLimit}</strong> นาที/เดือน
                </span>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddIncident}
          className="h-10 px-4 rounded-xl bg-[#006948] hover:bg-[#005238] text-white text-sm font-semibold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>บันทึกเหตุการณ์ไฟดับ</span>
        </button>
      </div>

      {/* Unified 4-KPI Summary Strip */}
      <div className="bg-white rounded-2xl border border-slate-200 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-600">SAIFI (รายปีเท่านั้น)</span>
          <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
            <span className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${saifiStatusOk ? 'text-[#006948]' : 'text-rose-700'}`}>
              {yearMetrics.saifi.toFixed(4)}
            </span>
            <span className="text-xs sm:text-sm text-slate-500">ครั้ง/ปี</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            เกณฑ์ ≤ {saifiLimit} ครั้ง/ปี
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between border-l border-slate-100 lg:border-l-0">
          <span className="text-xs sm:text-sm font-medium text-slate-600">SAIDI (รายปี)</span>
          <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
            <span className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${saidiAnnualStatusOk ? 'text-amber-700' : 'text-rose-700'}`}>
              {yearMetrics.saidi.toFixed(3)}
            </span>
            <span className="text-xs sm:text-sm text-slate-500">นาที/ปี</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            เกณฑ์ ≤ {saidiAnnualLimit} นาที/ปี
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between">
          <span className="text-xs sm:text-sm font-medium text-slate-600">SAIDI (เฉลี่ยรายเดือน)</span>
          <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
            <span className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${saidiMonthlyAvgOk ? 'text-teal-800' : 'text-rose-700'}`}>
              {avgMonthlySaidi.toFixed(3)}
            </span>
            <span className="text-xs sm:text-sm text-slate-500">นาที/เดือน</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            เกณฑ์ ≤ {saidiMonthlyLimit} นาที/เดือน
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between border-l border-slate-100 lg:border-l-0">
          <span className="text-xs sm:text-sm font-medium text-slate-600">CAIDI (เฉลี่ยต่อครั้ง)</span>
          <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {yearMetrics.caidi.toFixed(2)}
            </span>
            <span className="text-xs sm:text-sm text-slate-500">นาที/ครั้ง</span>
          </div>
          <span className="text-xs text-slate-500 mt-1 tabular-nums">
            {yearMetrics.incidentCount > 0
              ? `${formatDurationThai(yearMetrics.caidi)} · ${yearMetrics.incidentCount} เหตุการณ์`
              : 'ยังไม่มีเหตุการณ์ไฟดับ'}
          </span>
        </div>
      </div>

      {/* Charts: SAIFI (Annual Only) + SAIDI (Monthly / Yearly Toggle) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* SAIFI Chart — ALWAYS Annual Only */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                ดัชนี SAIFI รายปี (ครั้ง/ราย/ปี)
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                แสดงเฉพาะค่ารายปีเท่านั้น · เส้นประสีแดงคือเกณฑ์ไม่เกิน {saifiLimit} ครั้ง/ปี
              </p>
            </div>
            <span className="text-xs font-mono text-[#006948] font-semibold tabular-nums shrink-0">
              {yearlySeries.length} ปี
            </span>
          </div>

          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={saifiYearlyChartData} margin={{ top: 16, right: 16, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, (dataMax: number) => Math.max(saifiLimit * 1.25, dataMax * 1.2)]}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs sm:text-sm flex flex-col gap-1">
                        <div className="font-bold text-slate-900">{d.fullName}</div>
                        <div className="font-mono text-[#006948] font-semibold tabular-nums">
                          SAIFI: {Number(d.saifi).toFixed(4)} ครั้ง/ปี
                        </div>
                        <div className="text-slate-600 tabular-nums">
                          จำนวนครั้งที่ผู้ใช้ไฟฟ้าได้รับผลกระทบรวม: {Number(d.ci).toLocaleString()}
                        </div>
                        <div className={d.passed ? 'text-[#006948] font-semibold' : 'text-rose-700 font-semibold'}>
                          {d.passed ? `ผ่านเกณฑ์ (≤ ${saifiLimit} ครั้ง/ปี)` : `เกินเกณฑ์ (> ${saifiLimit} ครั้ง/ปี)`}
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={saifiLimit} stroke="#dc2626" strokeDasharray="5 4" strokeWidth={1.5} />
                <Bar dataKey="saifi" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {saifiYearlyChartData.map((entry, idx) => (
                    <Cell key={`saifi-yr-${idx}`} fill={entry.passed ? '#006948' : '#e11d48'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SAIDI Chart — Monthly or Yearly */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                ดัชนี SAIDI ({saidiMode === 'monthly' ? 'รายเดือน' : 'รายปี'})
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {saidiMode === 'monthly'
                  ? `เส้นประสีแดงคือเกณฑ์ไม่เกิน ${saidiMonthlyLimit} นาที/เดือน`
                  : `เส้นประสีแดงคือเกณฑ์ไม่เกิน ${saidiAnnualLimit} นาที/ปี`}
              </p>
            </div>

            <div className="flex items-center p-1 bg-slate-100 rounded-xl gap-1 self-start shrink-0">
              <button
                type="button"
                onClick={() => setSaidiMode('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  saidiMode === 'monthly' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                รายเดือน
              </button>
              <button
                type="button"
                onClick={() => setSaidiMode('yearly')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  saidiMode === 'yearly' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                รายปี
              </button>
            </div>
          </div>

          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={saidiChartData} margin={{ top: 16, right: 16, left: -8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, (dataMax: number) => Math.max(saidiActiveTargetLine * 1.25, dataMax * 1.2)]}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs sm:text-sm flex flex-col gap-1">
                        <div className="font-bold text-slate-900">{d.fullName}</div>
                        <div className="font-mono text-amber-800 font-semibold tabular-nums">
                          SAIDI: {Number(d.saidi).toFixed(3)} นาที/{saidiMode === 'monthly' ? 'เดือน' : 'ปี'}
                        </div>
                        <div className="text-slate-600 tabular-nums">
                          ระยะเวลาไฟฟ้าดับรวมของผู้ใช้ไฟฟ้า: {Number(d.cmi).toLocaleString()} นาที·ราย
                        </div>
                        <div className={d.passed ? 'text-[#006948] font-semibold' : 'text-rose-700 font-semibold'}>
                          {d.passed
                            ? `ผ่านเกณฑ์ (≤ ${saidiActiveTargetLine} นาที/${saidiMode === 'monthly' ? 'เดือน' : 'ปี'})`
                            : `เกินเกณฑ์ (> ${saidiActiveTargetLine} นาที/${saidiMode === 'monthly' ? 'เดือน' : 'ปี'})`}
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={saidiActiveTargetLine} stroke="#dc2626" strokeDasharray="5 4" strokeWidth={1.5} />
                <Bar dataKey="saidi" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {saidiChartData.map((entry, idx) => (
                    <Cell key={`saidi-${idx}`} fill={entry.passed ? '#d97706' : '#e11d48'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Exact Formula Reference Card (from attached image) + Cause Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Exact Formula Card */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Info className="w-4 h-4 text-[#006948]" />
            <span>สูตรคำนวณดัชนี SAIFI และ SAIDI</span>
          </h3>

          <div className="flex flex-col gap-3.5">
            {/* SAIFI Fraction Formula */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col gap-2">
              <div className="flex items-center justify-center gap-3 text-sm sm:text-base text-slate-900 flex-wrap">
                <span className="font-bold italic text-[#006948] tracking-wide">SAIFI =</span>
                <div className="flex flex-col items-center text-center leading-tight">
                  <span className="px-3 pb-1.5 border-b border-slate-800 font-semibold">
                    จำนวนครั้งที่ผู้ใช้ไฟฟ้าได้รับผลกระทบรวม
                  </span>
                  <span className="px-3 pt-1.5 font-medium text-slate-700">
                    จำนวนผู้ใช้ไฟฟ้าทั้งหมด
                  </span>
                </div>
              </div>
              <div className="text-center text-xs sm:text-sm text-slate-600 font-mono tabular-nums pt-1 border-t border-slate-200/70">
                = {yearMetrics.totalCI.toLocaleString()} ÷ {totalCustomers.toLocaleString()} ={' '}
                <strong className="text-[#006948]">{yearMetrics.saifi.toFixed(4)}</strong> ครั้ง/ปี (เกณฑ์ ≤ {saifiLimit})
              </div>
            </div>

            {/* SAIDI Fraction Formula */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col gap-2">
              <div className="flex items-center justify-center gap-3 text-sm sm:text-base text-slate-900 flex-wrap">
                <span className="font-bold italic text-amber-800 tracking-wide">SAIDI =</span>
                <div className="flex flex-col items-center text-center leading-tight">
                  <span className="px-3 pb-1.5 border-b border-slate-800 font-semibold">
                    ระยะเวลาไฟฟ้าดับรวมของผู้ใช้ไฟฟ้า
                  </span>
                  <span className="px-3 pt-1.5 font-medium text-slate-700">
                    จำนวนผู้ใช้ไฟฟ้าทั้งหมด
                  </span>
                </div>
              </div>
              <div className="text-center text-xs sm:text-sm text-slate-600 font-mono tabular-nums pt-1 border-t border-slate-200/70">
                = {yearMetrics.totalCMI.toLocaleString()} ÷ {totalCustomers.toLocaleString()} ={' '}
                <strong className="text-amber-800">{yearMetrics.saidi.toFixed(3)}</strong> นาที/ปี (เกณฑ์ ≤ {saidiAnnualLimit} / {saidiMonthlyLimit} นาที/เดือน)
              </div>
            </div>
          </div>
        </div>

        {/* Cause Breakdown */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#006948]" />
              <span>สัดส่วนสาเหตุที่กระทบ SAIDI</span>
            </h3>
            <span className="text-xs sm:text-sm text-slate-500">
              {saidiMode === 'monthly' ? `ปี พ.ศ. ${yearBE}` : 'ทุกปีรวมกัน'}
            </span>
          </div>

          {causeBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center gap-2 text-slate-500">
              <p className="text-sm font-medium">ยังไม่มีข้อมูลเหตุการณ์ไฟฟ้าดับในช่วงเวลาที่เลือก</p>
              <p className="text-xs text-slate-400">
                เมื่อบันทึกเหตุการณ์ไฟดับ ระบบจะแสดงสัดส่วนสาเหตุให้อัตโนมัติ
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 pt-1">
              {causeBreakdown.map((item) => (
                <div key={item.key} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-medium text-slate-800 truncate">{item.label}</span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                      {item.incidentCount} เหตุการณ์ · {item.totalCMI.toLocaleString()} นาที·ราย ({item.cmiSharePct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#006948] transition-all duration-300"
                      style={{ width: `${Math.max(2, item.cmiSharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Per-Transformer SAIDI Breakdown Card */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#006948] shrink-0" />
              <span>จำแนกค่า SAIDI รายหม้อแปลง</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {saidiMode === 'monthly' ? `ปี พ.ศ. ${yearBE}` : 'รวมทุกปี'} · ผลรวมค่า SAIDI รายเครื่องเท่ากับค่า SAIDI รวม ({transformerTotals.saidi.toFixed(3)} นาที/ราย)
            </p>
          </div>

          <div className="flex items-center p-1 bg-slate-100 rounded-xl gap-1 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setTrFilter('with_outage')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                trFilter === 'with_outage' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เฉพาะที่มีไฟดับ ({affectedTransformers.length})
            </button>
            <button
              type="button"
              onClick={() => setTrFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                trFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ทั้งหมด ({transformerBreakdown.length} เครื่อง)
            </button>
          </div>
        </div>

        {/* Horizontal Bar Chart Ranking */}
        {affectedTransformers.length > 0 && (
          <div className="px-4 sm:px-5 pt-4 pb-2 border-b border-slate-100">
            <div className="flex items-baseline justify-between gap-2 mb-2 flex-wrap">
              <span className="text-xs sm:text-sm font-semibold text-slate-700">
                อันดับหม้อแปลงที่ส่งผลกระทบต่อค่า SAIDI สูงสุด (นาที/ราย)
              </span>
              <span className="text-xs text-slate-500">
                สีแดง ≥ 40% · สีส้ม ≥ 20% · สีเขียว &lt; 20% ของ SAIDI รวม
              </span>
            </div>
            <div
              className="w-full"
              style={{ height: `${Math.max(160, transformerChartData.length * 44 + 36)}px` }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={transformerChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                    unit=" น."
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={100}
                    tick={{ fontSize: 12, fill: '#1e293b', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 text-xs sm:text-sm flex flex-col gap-1 max-w-xs">
                          <div className="font-bold text-slate-900 font-mono">{d.transformerId}</div>
                          <div className="text-slate-600 line-clamp-2">{d.transformerName}</div>
                          <div className="font-mono text-amber-800 font-semibold tabular-nums mt-0.5">
                            SAIDI: {Number(d.saidi).toFixed(3)} นาที/ราย ({d.sharePct}%)
                          </div>
                          <div className="font-mono text-[#006948] font-medium tabular-nums">
                            SAIFI (รายปี): {Number(d.saifi).toFixed(4)} ครั้ง/ปี
                          </div>
                          <div className="text-slate-600 tabular-nums">
                            ดับ {d.outageCount} ครั้ง · รวม {Number(d.outageMinutes).toLocaleString()} นาที
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="saidi"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={26}
                    onClick={(data) => {
                      const id = data?.transformerId;
                      if (id && onSelectTransformer) onSelectTransformer(id);
                    }}
                    className={onSelectTransformer ? 'cursor-pointer' : undefined}
                  >
                    {transformerChartData.map((entry, idx) => (
                      <Cell key={`tr-saidi-${idx}`} fill={entry.barColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Per-Transformer Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left border-collapse">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">รหัสหม้อแปลง</th>
                <th className="py-3 px-3 font-semibold min-w-[180px]">ชื่อ / จุดติดตั้ง</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">ขนาด (kVA)</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">ผู้ใช้ไฟ (ราย)</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">เหตุการณ์</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">ครั้งที่ดับ</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">นาทีดับรวม</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">CMI (นาที·ราย)</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">SAIFI (รายปี)</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">SAIDI</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">สัดส่วน %</th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">ระดับผลกระทบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedTransformers.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 px-4 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <p className="text-sm font-medium text-slate-600">
                        ยังไม่มีข้อมูลไฟดับรายหม้อแปลงที่บันทึกไว้
                      </p>
                      <button
                        type="button"
                        onClick={onAddIncident}
                        className="px-4 py-2 rounded-xl bg-[#006948] hover:bg-[#005238] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>บันทึกเหตุการณ์ไฟดับรายการแรก</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                displayedTransformers.map((t) => (
                  <tr
                    key={t.transformerId}
                    className={
                      t.incidentCount > 0
                        ? 'hover:bg-emerald-50/30 transition-colors'
                        : 'text-slate-400 hover:bg-slate-50/60 transition-colors'
                    }
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      {onSelectTransformer ? (
                        <button
                          type="button"
                          onClick={() => onSelectTransformer(t.transformerId)}
                          className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#006948] hover:underline cursor-pointer"
                        >
                          <span>{t.transformerId}</span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      ) : (
                        <span className="font-mono font-semibold text-slate-900">{t.transformerId}</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className={t.incidentCount > 0 ? 'font-medium text-slate-900 line-clamp-1' : 'text-slate-500 line-clamp-1'}>
                        {t.transformerName}
                      </div>
                      <div className="text-xs text-slate-400 line-clamp-1">{t.area}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {t.kva > 0 ? t.kva.toLocaleString() : '-'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {t.customerCount !== undefined ? (
                        <span className="font-semibold text-slate-800">{t.customerCount.toLocaleString()}</span>
                      ) : (
                        <span className="text-slate-400 text-xs">ยังไม่ระบุ</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{t.incidentCount}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{t.totalOutageCount}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {t.totalOutageMinutes.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {t.totalCMI.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#006948]">
                      {t.saifiShare.toFixed(4)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-amber-800">
                      {t.saidiShare.toFixed(3)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {t.saidiSharePct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {renderRiskBadge(t.riskKey, t.riskLabel)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {transformerBreakdown.length > 0 && affectedTransformers.length > 0 && (
              <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                <tr>
                  <td colSpan={4} className="py-3 px-4 whitespace-nowrap">
                    รวมทุกหม้อแปลง ({affectedTransformers.length}/{transformerBreakdown.length} เครื่องมีไฟดับ)
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{transformerTotals.incidentCount}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{transformerTotals.totalOutageCount}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {transformerTotals.totalOutageMinutes.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {transformerTotals.totalCMI.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#006948]">
                    {transformerTotals.saifi.toFixed(4)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-800">
                    {transformerTotals.saidi.toFixed(3)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {transformerTotals.totalCMI > 0 ? '100.0%' : '0.0%'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-500 font-medium">
                    Σ SAIDIₖ = SAIDI รวม
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Detailed Monthly SAIDI Table (NO SAIFI column) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#006948]" />
            <span>
              {saidiMode === 'monthly'
                ? `ตารางสรุปค่า SAIDI รายเดือน ปี พ.ศ. ${yearBE}`
                : 'ตารางเปรียบเทียบค่า SAIFI และ SAIDI รายปี'}
            </span>
          </h3>
          <span className="text-xs sm:text-sm text-slate-500">
            {saidiMode === 'monthly'
              ? `เกณฑ์ไม่เกิน ${saidiMonthlyLimit} นาที/ราย/เดือน (SAIFI แสดงเฉพาะรายปี)`
              : `เกณฑ์ SAIFI ≤ ${saifiLimit} ครั้ง/ปี · SAIDI ≤ ${saidiAnnualLimit} นาที/ปี`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left border-collapse">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  {saidiMode === 'monthly' ? 'เดือน' : 'ปี พ.ศ.'}
                </th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">เหตุการณ์</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">ครั้งที่ดับ</th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">ระยะเวลาดับรวม (นาที·ราย)</th>
                {saidiMode === 'yearly' && (
                  <>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">ผลกระทบรวม (ครั้ง·ราย)</th>
                    <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">SAIFI (ครั้ง/ปี)</th>
                  </>
                )}
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                  SAIDI ({saidiMode === 'monthly' ? 'นาที/เดือน' : 'นาที/ปี'})
                </th>
                <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">เกณฑ์มาตรฐาน</th>
                {saidiMode === 'yearly' && (
                  <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">เทียบปีก่อน</th>
                )}
                <th className="py-3 px-4 font-semibold whitespace-nowrap">ผลการประเมิน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {saidiMode === 'monthly'
                ? monthlySeries.map((m) => (
                    <tr
                      key={m.monthIndex}
                      className={m.incidentCount > 0 ? 'hover:bg-emerald-50/30' : 'text-slate-400 hover:bg-slate-50/50'}
                    >
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">{m.monthFull}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{m.incidentCount}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{m.totalOutageCount}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{m.totalCMI.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-amber-800">
                        {m.saidi.toFixed(3)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">
                        ≤ {saidiMonthlyLimit.toFixed(3)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {renderPassLabel(m.incidentCount, m.saidi <= saidiMonthlyLimit)}
                      </td>
                    </tr>
                  ))
                : yearlySeries.map((y) => (
                    <tr key={y.year} className="hover:bg-emerald-50/30">
                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        พ.ศ. {y.yearBE} <span className="text-slate-400 font-normal">({y.year})</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{y.incidentCount}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{y.totalOutageCount}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{y.totalCMI.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{y.totalCI.toLocaleString()}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#006948]">
                        {y.saifi.toFixed(4)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-amber-800">
                        {y.saidi.toFixed(3)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        ≤ {saifiLimit} / ≤ {saidiAnnualLimit}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        {y.saidiChangePct === null ? (
                          <span className="text-slate-400">-</span>
                        ) : y.saidiChangePct <= 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-[#006948] font-semibold">
                            <TrendingDown className="w-3.5 h-3.5" />
                            {Math.abs(y.saidiChangePct).toFixed(1)}%
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 text-rose-700 font-semibold">
                            <TrendingUp className="w-3.5 h-3.5" />
                            +{y.saidiChangePct.toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {renderPassLabel(
                          y.incidentCount,
                          y.saifi <= saifiLimit && y.saidi <= saidiAnnualLimit
                        )}
                      </td>
                    </tr>
                  ))}
            </tbody>
            {saidiMode === 'monthly' && (
              <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                <tr>
                  <td className="py-3 px-4 whitespace-nowrap">รวมทั้งปี พ.ศ. {yearBE}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{yearMetrics.incidentCount}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{yearMetrics.totalOutageCount}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{yearMetrics.totalCMI.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-800">
                    {yearMetrics.saidi.toFixed(3)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                    ≤ {saidiAnnualLimit.toFixed(2)} /ปี
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {renderPassLabel(yearMetrics.incidentCount, saidiAnnualStatusOk)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
