import React from 'react';
import { Plus, ShieldAlert } from 'lucide-react';
import { useTransformers } from '../context/TransformerContext';
import { ReliabilityAnalyticsPanel } from './ReliabilityAnalyticsPanel';

export const ReliabilityView: React.FC = () => {
  const {
    transformers,
    transformerIncidents,
    openIncidentModalForTransformer,
    setSelectedId,
    setActiveTab,
    showToast,
  } = useTransformers();

  return (
    <div className="flex flex-col gap-5 w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            ตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน · BGA02
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight mt-0.5 leading-tight">
            ไฟดับและดัชนี SAIFI / SAIDI
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            คำนวณและเปรียบเทียบค่าดัชนีความเชื่อถือได้รายเดือน รายปี และจำแนกรายหม้อแปลง จากข้อมูลช่วงเวลาไฟดับในพื้นที่
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('incidents')}
            className="h-10 px-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span>ดูประวัติแก้ไขหน้างาน</span>
          </button>

          <button
            type="button"
            onClick={() => openIncidentModalForTransformer()}
            className="h-10 px-4 rounded-xl bg-[#006948] hover:bg-[#005238] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>บันทึกเหตุการณ์ไฟดับ</span>
          </button>
        </div>
      </div>

      <ReliabilityAnalyticsPanel
        incidents={transformerIncidents}
        transformers={transformers}
        onSelectTransformer={(id) => {
          setSelectedId(id);
          setActiveTab('detail');
        }}
        onAddIncident={() => openIncidentModalForTransformer()}
        onExportToast={(msg) => showToast(msg, 'RELIABILITY_EXPORT', 'success')}
      />
    </div>
  );
};
