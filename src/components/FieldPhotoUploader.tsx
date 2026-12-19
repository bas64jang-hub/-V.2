import React, { useState, useRef } from 'react';
import { FieldPhoto, PhotoCategory } from '../types';
import {
  Camera,
  Upload,
  Image as ImageIcon,
  Trash2,
  Maximize2,
  X,
  Sparkles,
  CheckCircle,
  Tag,
  AlertCircle,
} from 'lucide-react';

interface FieldPhotoUploaderProps {
  photos: FieldPhoto[];
  onChangePhotos: (photos: FieldPhoto[]) => void;
  maxPhotos?: number;
  uploaderName?: string;
  title?: string;
  subtitle?: string;
}

const CATEGORY_LABELS: Record<PhotoCategory, { label: string; color: string; icon: string }> = {
  meter: { label: 'มิเตอร์ / Clamp Meter', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: '📟' },
  transformer: { label: 'ตัวถัง / หม้อแปลง', color: 'bg-emerald-100 text-emerald-800 border-emerald-200', icon: '🛢️' },
  fuse_bushing: { label: 'บุชชิ่ง / ดรอปเอาต์', color: 'bg-purple-100 text-purple-800 border-purple-200', icon: '⚡' },
  nameplate: { label: 'เนมเพลท / ป้ายเสา', color: 'bg-amber-100 text-amber-800 border-amber-200', icon: '📋' },
  defect: { label: 'จุดชำรุด / ผิดปกติ', color: 'bg-rose-100 text-rose-800 border-rose-200', icon: '⚠️' },
  other: { label: 'รูปภาพทั่วไปหน้างาน', color: 'bg-slate-100 text-slate-800 border-slate-200', icon: '📷' },
};

// Preset sample real PEA field photos for fast testing and demonstration
const SAMPLE_FIELD_PHOTOS: { name: string; url: string; caption: string; category: PhotoCategory }[] = [
  {
    name: 'หม้อแปลงและจุดติดตั้งหน้างาน.png',
    url: '/0074548e-a930-4474-adc7-abd040964db6.png',
    caption: 'ภาพหน้างานตัวถังหม้อแปลงและคานติดตั้งบนเสา กฟภ.',
    category: 'transformer',
  },
  {
    name: 'มิเตอร์วัดค่าแคลมป์หน้างาน.png',
    url: '/20181114112806_98990.png',
    caption: 'ภาพตรวจวัดกระแสโหลด 3 เฟสด้วยดิจิตอลแคลมป์มิเตอร์',
    category: 'meter',
  },
  {
    name: 'ระบบจำหน่ายและเสาไฟฟ้า.jpg',
    url: '/transformer-bg.jpg',
    caption: 'ภาพสภาพแวดล้อมเสาและระยะห่างปลอดภัยหน้างาน',
    category: 'other',
  },
];

export const FieldPhotoUploader: React.FC<FieldPhotoUploaderProps> = ({
  photos = [],
  onChangePhotos,
  maxPhotos = 6,
  uploaderName = 'ช่างเทคนิคหน้างาน',
  title = 'รูปภาพหลักฐานหน้างานช่วงบันทึกผล (Field Photos)',
  subtitle = 'ถ่ายภาพสดผ่านกล้องมือถือหน้างาน หรืออัปโหลดไฟล์ภาพหลักฐานการตรวจวัด',
}) => {
  const [selectedCategory, setSelectedCategory] = useState<PhotoCategory>('meter');
  const [captionInput, setCaptionInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewPhoto, setPreviewPhoto] = useState<FieldPhoto | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Compress image on client via Canvas to ensure fast sync & fit in database
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1200;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(e.target?.result as string);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          // Compress to lightweight high-quality JPEG (approx 80-150KB)
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error('Cannot decode image file'));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Cannot read file'));
      reader.readAsDataURL(file);
    });
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (photos.length >= maxPhotos) {
      alert(`แนบรูปภาพได้สูงสุด ${maxPhotos} รูป`);
      return;
    }

    setIsProcessing(true);
    const newPhotos: FieldPhoto[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        if (photos.length + newPhotos.length >= maxPhotos) break;
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;

        const compressedDataUrl = await compressImage(file);
        const photoItem: FieldPhoto = {
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: compressedDataUrl,
          name: file.name,
          caption: captionInput.trim() || CATEGORY_LABELS[selectedCategory].label,
          category: selectedCategory,
          timestamp: Date.now(),
          uploadedBy: uploaderName,
        };
        newPhotos.push(photoItem);
      }

      if (newPhotos.length > 0) {
        onChangePhotos([...photos, ...newPhotos]);
        setCaptionInput('');
      }
    } catch (err) {
      console.error('Error processing field photo:', err);
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleAddSamplePhoto = (sampleIdx: number) => {
    if (photos.length >= maxPhotos) {
      alert(`แนบรูปภาพได้สูงสุด ${maxPhotos} รูป`);
      return;
    }
    const sample = SAMPLE_FIELD_PHOTOS[sampleIdx % SAMPLE_FIELD_PHOTOS.length];
    const newPhoto: FieldPhoto = {
      id: `photo-sample-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: sample.url,
      name: sample.name,
      caption: sample.caption,
      category: sample.category,
      timestamp: Date.now(),
      uploadedBy: uploaderName,
    };
    onChangePhotos([...photos, newPhoto]);
  };

  const handleRemovePhoto = (id: string) => {
    onChangePhotos(photos.filter((p) => p.id !== id));
    if (previewPhoto?.id === id) setPreviewPhoto(null);
  };

  return (
    <div className="bg-slate-50/80 rounded-2xl border border-slate-200/90 p-3.5 sm:p-4.5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-[#006948] shrink-0">
            <Camera className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <span>{title}</span>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-[#006948]">
                {photos.length}/{maxPhotos} รูป
              </span>
            </h4>
            <p className="text-[11px] text-slate-500">{subtitle}</p>
          </div>
        </div>

        {/* Quick sample button */}
        <button
          type="button"
          onClick={() => handleAddSamplePhoto(photos.length)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
          title="ใส่รูปตัวอย่างหน้างาน กฟภ. เพื่อทดสอบระบบ"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>+ ใส่ภาพตัวอย่างหน้างาน</span>
        </button>
      </div>

      {/* Hidden file inputs for camera and picker */}
      <input
        type="file"
        ref={cameraInputRef}
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFilesSelected(e.target.files)}
      />
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFilesSelected(e.target.files)}
      />

      {/* Controls row: Category selector & Caption input & Capture buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
        {/* Category Picker */}
        <div className="sm:col-span-5 flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
            <Tag className="w-3 h-3 text-emerald-700" />
            <span>ประเภทภาพหน้างาน:</span>
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as PhotoCategory)}
            className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            {(Object.keys(CATEGORY_LABELS) as PhotoCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat].icon} {CATEGORY_LABELS[cat].label}
              </option>
            ))}
          </select>
        </div>

        {/* Caption */}
        <div className="sm:col-span-7 flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-600">คำอธิบายภาพ (ถ้ามี):</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="เช่น ภาพถ่ายมิเตอร์โหลดเฟส A-B-C, อุณหภูมิ 52°C"
              className="grow bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Action buttons to trigger camera or file upload */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          disabled={isProcessing || photos.length >= maxPhotos}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#006948] hover:bg-[#00573c] disabled:opacity-50 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
        >
          <Camera className="w-4 h-4 text-emerald-200" />
          <span>📸 ถ่ายภาพหน้างานสด (Live Camera)</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isProcessing || photos.length >= maxPhotos}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-800 border border-slate-300 font-bold text-xs shadow-2xs transition-all cursor-pointer"
        >
          <Upload className="w-4 h-4 text-slate-600" />
          <span>📁 เลือกรูปจากอัลบั้ม / แกลเลอรี่</span>
        </button>

        {isProcessing && (
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-800 font-medium animate-pulse">
            <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
            <span>กำลังประมวลผลและบีบอัดรูปภาพ...</span>
          </div>
        )}
      </div>

      {/* Photo Grid Preview */}
      {photos.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
          {photos.map((photo, idx) => {
            const catInfo = CATEGORY_LABELS[photo.category || 'other'];
            return (
              <div
                key={photo.id || idx}
                className="group relative bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                {/* Image display */}
                <div
                  className="aspect-4/3 w-full bg-slate-100 relative cursor-pointer overflow-hidden"
                  onClick={() => setPreviewPhoto(photo)}
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || photo.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-200"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = '/0074548e-a930-4474-adc7-abd040964db6.png';
                    }}
                  />
                  {/* Category Tag pill */}
                  <span
                    className={`absolute top-1.5 left-1.5 text-xs font-bold px-1.5 py-0.5 rounded-md border shadow-2xs ${catInfo.color}`}
                  >
                    {catInfo.icon} {catInfo.label}
                  </span>

                  {/* Zoom overlay hint */}
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-[11px] font-bold">
                    <Maximize2 className="w-4 h-4" />
                    <span>กดดูรูปใหญ่</span>
                  </div>
                </div>

                {/* Footer caption & remove button */}
                <div className="p-2 flex items-center justify-between gap-1.5 bg-white shrink-0">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-800 truncate" title={photo.caption}>
                      {photo.caption || photo.name}
                    </p>
                    <span className="text-xs text-slate-400 font-mono block truncate">
                      {photo.uploadedBy || 'ช่างหน้างาน'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemovePhoto(photo.id);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                    title="ลบรูปนี้"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center bg-white/50 flex flex-col items-center justify-center gap-1.5">
          <ImageIcon className="w-7 h-7 text-slate-300" />
          <p className="text-xs font-semibold text-slate-600">ยังไม่มีรูปภาพหน้างานที่แนบ</p>
          <p className="text-[11px] text-slate-400 max-w-sm">
            กดปุ่ม <strong>ถ่ายภาพหน้างานสด</strong> หรือ <strong>เลือกรูปจากอัลบั้ม</strong>{' '}
            เพื่อเป็นหลักฐานเชิงประจักษ์ส่งให้ผู้สังเกตการณ์หรือผู้ดูแลระบบพิจารณาอนุมัติ
          </p>
        </div>
      )}

      {/* Lightbox / Zoom Preview Modal */}
      {previewPhoto && (
        <div className="fixed inset-0 z-70 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Top */}
            <div className="bg-slate-800 px-4 py-3 border-b border-slate-700 flex items-center justify-between text-white">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-bold truncate">
                  {previewPhoto.caption || previewPhoto.name}
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    CATEGORY_LABELS[previewPhoto.category || 'other'].color
                  }`}
                >
                  {CATEGORY_LABELS[previewPhoto.category || 'other'].label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Image Body */}
            <div className="grow bg-black flex items-center justify-center p-2 overflow-auto">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.caption}
                className="max-h-[72vh] max-w-full object-contain rounded-lg shadow-lg"
              />
            </div>

            {/* Modal Bottom Details */}
            <div className="bg-slate-800 px-4 py-2.5 border-t border-slate-700 text-xs text-slate-300 flex items-center justify-between">
              <span>ถ่าย/บันทึกโดย: {previewPhoto.uploadedBy || 'ช่างเทคนิค กฟภ.'}</span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold text-xs"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
