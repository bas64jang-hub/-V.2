import React, { useState, useMemo } from 'react';
import { useTransformers } from '../context/TransformerContext';
import { getSortedNearbyTransformers, getTravelEstimate } from '../lib/geoUtils';
import {
  MapPin,
  Compass,
  Navigation,
  ExternalLink,
  X,
  RefreshCw,
  Zap,
  Search,
} from 'lucide-react';

export const NearbyTransformersModal: React.FC = () => {
  const {
    isNearbyModalOpen,
    setIsNearbyModalOpen,
    userLocation,
    isLocating,
    locateUser,
    transformers,
    setSelectedId,
    setActiveTab,
    showToast,
  } = useTransformers();

  const [filterRadius, setFilterRadius] = useState<'top5' | 'top10' | '1km' | '3km' | 'all'>('top5');
  const [searchTerm, setSearchTerm] = useState('');

  const allNearby = useMemo(() => {
    if (!userLocation) return [];
    return getSortedNearbyTransformers(userLocation.lat, userLocation.lng, transformers);
  }, [userLocation, transformers]);

  const filteredList = useMemo(() => {
    let list = allNearby;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.poleId.toLowerCase().includes(q) ||
          t.area.toLowerCase().includes(q) ||
          (t.lineCutoutName && t.lineCutoutName.toLowerCase().includes(q))
      );
    }

    if (filterRadius === 'top5') return list.slice(0, 5);
    if (filterRadius === 'top10') return list.slice(0, 10);
    if (filterRadius === '1km') return list.filter((t) => t.distanceKm <= 1.0);
    if (filterRadius === '3km') return list.filter((t) => t.distanceKm <= 3.0);

    return list;
  }, [allNearby, filterRadius, searchTerm]);

  if (!isNearbyModalOpen) return null;

  const closest = allNearby[0];

  const handleSelectTransformer = (id: string) => {
    setSelectedId(id);
    setActiveTab('detail');
    setIsNearbyModalOpen(false);
    showToast(`เลือกหม้อแปลง ${id} เรียบร้อย`, 'TR_SELECTED', 'info');
  };

  const getDirectionsUrl = (destLat: string, destLng: string) => {
    if (userLocation) {
      return `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${encodeURIComponent(destLat)},${encodeURIComponent(destLng)}&travelmode=driving`;
    }
    return `https://maps.google.com/?q=${encodeURIComponent(destLat)},${encodeURIComponent(destLng)}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/50 backdrop-blur-xs"
      onClick={() => setIsNearbyModalOpen(false)}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Calm Header */}
        <div className="bg-white px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#006948] shrink-0">
              <Compass className={`w-5 h-5 ${isLocating ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                หม้อแปลงใกล้ตำแหน่งของฉัน
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                ค้นหาพิกัดปัจจุบันและคำนวณระยะทางไปยังหม้อแปลงไฟฟ้าที่ใกล้ที่สุด
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsNearbyModalOpen(false)}
            className="w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Location Status Strip */}
        <div className="px-5 sm:px-6 py-3 bg-slate-50/90 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap text-sm">
            <MapPin className="w-4 h-4 text-[#006948] shrink-0" />
            <span className="font-semibold text-slate-700">พิกัดของคุณ:</span>

            {isLocating ? (
              <span className="inline-flex items-center gap-1.5 text-[#006948] font-medium">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                กำลังค้นหาพิกัด GPS...
              </span>
            ) : userLocation ? (
              <span className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
                </span>
                <span className="text-xs text-slate-500">
                  ({userLocation.isSimulated ? 'จุดทดสอบ กฟภ.บ้านโฮ่ง' : `±${userLocation.accuracy || 10} ม.`})
                </span>
              </span>
            ) : (
              <span className="text-slate-500">ยังไม่ได้ระบุพิกัด</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => locateUser({ simulated: false })}
              disabled={isLocating}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 min-h-[38px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              <span>ดึงพิกัดจริง</span>
            </button>
            <button
              type="button"
              onClick={() => locateUser({ simulated: true })}
              className="px-3.5 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium transition-colors cursor-pointer min-h-[38px]"
            >
              จำลองพิกัด
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Closest Transformer Spotlight */}
          {closest && !searchTerm && (
            <div className="bg-emerald-50/60 rounded-2xl p-5 border border-emerald-200 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#006948]">
                    หม้อแปลงที่ใกล้ที่สุด · {getTravelEstimate(closest.distanceKm)}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-1 leading-snug">
                    {closest.name}
                  </h3>
                  <p className="text-sm text-slate-600 mt-0.5 truncate">{closest.area}</p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs text-slate-500 block">ระยะห่าง</span>
                  <span className="font-mono text-2xl font-bold text-[#006948] tabular-nums">
                    {closest.distanceFormatted}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-emerald-200/70 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">รหัสหม้อแปลง</span>
                  <span className="font-mono font-bold text-slate-900">{closest.id}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">รหัสเสา กฟภ.</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">{closest.poleId}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">พิกัด / โหลด</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {closest.kva} kVA ({closest.percent}%)
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">อุปกรณ์ป้องกัน</span>
                  <span className="font-mono font-semibold text-amber-800 truncate block">
                    {closest.lineCutoutId || 'BGA02VF-158'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <a
                  href={getDirectionsUrl(closest.lat, closest.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 min-h-[42px]"
                >
                  <Navigation className="w-4 h-4 text-sky-600" />
                  <span>นำทาง Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>

                <button
                  type="button"
                  onClick={() => handleSelectTransformer(closest.id)}
                  className="px-5 py-2.5 bg-[#006948] hover:bg-[#005238] text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer min-h-[42px]"
                >
                  <Zap className="w-4 h-4" />
                  <span>ดูรายละเอียดหม้อแปลง</span>
                </button>
              </div>
            </div>
          )}

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="ค้นหาชื่อ รหัสหม้อแปลง หรือรหัสเสา..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#006948] focus:bg-white min-h-[42px]"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0 overflow-x-auto">
              {[
                { id: 'top5', label: '5 ใกล้สุด' },
                { id: 'top10', label: '10 ใกล้สุด' },
                { id: '1km', label: '< 1 กม.' },
                { id: '3km', label: '< 3 กม.' },
                { id: 'all', label: 'ทั้งหมด' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterRadius(opt.id as typeof filterRadius)}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    filterRadius === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hairline List */}
          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
            {filteredList.length === 0 ? (
              <div className="text-center py-10 bg-slate-50/50">
                <MapPin className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">ไม่พบหม้อแปลงตามเงื่อนไขที่ค้นหา</p>
                <p className="text-xs text-slate-500 mt-1">ลองขยายรัศมีการค้นหาหรือเปลี่ยนคำค้น</p>
              </div>
            ) : (
              filteredList.map((item, idx) => {
                const isCrit = item.percent > 90 || item.status === 'critical';
                const isWarn = !isCrit && (item.percent > 80 || item.status === 'warning');

                return (
                  <div
                    key={item.id}
                    className="p-4 bg-white hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span className="font-mono text-sm font-bold text-slate-400 w-7 shrink-0 pt-0.5 tabular-nums">
                        {idx + 1}.
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="font-semibold text-sm sm:text-base text-slate-900 truncate">
                            {item.name}
                          </span>
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              isCrit ? 'text-rose-700' : isWarn ? 'text-amber-700' : 'text-[#006948]'
                            }`}
                          >
                            โหลด {item.percent}%
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs sm:text-sm text-slate-500">
                          <span className="font-mono font-medium text-slate-700">{item.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>เสา {item.poleId}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.kva} kVA</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pl-10 sm:pl-0 shrink-0">
                      <div className="text-left sm:text-right">
                        <span className="font-mono text-sm sm:text-base font-bold text-[#006948] block leading-tight tabular-nums">
                          {item.distanceFormatted}
                        </span>
                        <span className="text-xs text-slate-500 block">
                          {getTravelEstimate(item.distanceKm)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSelectTransformer(item.id)}
                          className="px-3.5 py-2 bg-[#006948] hover:bg-[#005238] text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer min-h-[38px]"
                        >
                          ดูข้อมูล
                        </button>
                        <a
                          href={getDirectionsUrl(item.lat, item.lng)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors flex items-center justify-center"
                          title="นำทางด้วย Google Maps"
                          aria-label="นำทางด้วย Google Maps"
                        >
                          <Navigation className="w-4 h-4 text-sky-600" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-slate-600 shrink-0">
          <span>
            หม้อแปลงทั้งหมด <strong className="text-slate-900 font-semibold tabular-nums">{transformers.length}</strong> เครื่อง (แสดง {filteredList.length} รายการ)
          </span>
          <button
            type="button"
            onClick={() => setIsNearbyModalOpen(false)}
            className="px-5 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl font-semibold text-sm transition-colors cursor-pointer w-full sm:w-auto min-h-[40px]"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
