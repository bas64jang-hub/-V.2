import React, { createContext, useContext, useState, useEffect, useRef, useMemo, ReactNode } from 'react';
import { Transformer, UserRole, AccountRecord, AuditLogItem, NavTab, LineCutout, UserLocation, InspectionRecord, LineCutoutRecord, QuickFieldLog, TransformerIncidentLog } from '../types';
import { DEFAULT_TRANSFORMERS, DEFAULT_ACCOUNTS, INITIAL_AUDIT_LOGS } from '../data/defaultData';
import { INITIAL_INSPECTIONS, DEFAULT_VISUAL_CHECKS } from '../data/defaultInspections';
import { INITIAL_LINE_CUTOUT_RECORDS, INITIAL_QUICK_FIELD_LOGS } from '../data/defaultLineCutoutRecords';
import { INITIAL_TRANSFORMER_INCIDENTS } from '../data/defaultIncidents';
import { DEFAULT_LINE_CUTOUTS, getLineCutoutAssignment } from '../data/lineCutoutData';
import { DEMO_BAN_HONG_COORDS } from '../lib/geoUtils';
import {
  fetchTransformersApi,
  saveTransformersApi,
  saveSingleTransformerApi,
  deleteTransformerApi,
  resetTransformersApi,
  fetchAccountsApi,
  saveAccountApi,
  updateAccountApi,
  fetchAuditLogsApi,
  addAuditLogApi,
  fetchSyncStatusApi,
  fetchInspectionsApi,
  saveInspectionApi,
  deleteInspectionApi,
  resetInspectionsApi,
  saveLineCutoutRecordApi,
  deleteLineCutoutRecordApi,
  saveQuickFieldLogApi,
  deleteQuickFieldLogApi,
  fetchTransformerIncidentsApi,
  saveTransformerIncidentApi,
  deleteTransformerIncidentApi,
} from '../lib/api';
import {
  subscribeToTransformers,
  saveTransformerToFirestore,
  deleteTransformerFromFirestore,
  resetTransformersInFirestore,
  seedInitialTransformersIfEmpty,
  subscribeToAccounts,
  saveAccountToFirestore,
  updateAccountInFirestore,
  seedInitialAccountsIfEmpty,
  subscribeToAuditLogs,
  addAuditLogToFirestore,
  subscribeToInspections,
  saveInspectionToFirestore,
  deleteInspectionFromFirestore,
  seedInitialInspectionsIfEmpty,
  subscribeToLineCutoutRecords,
  saveLineCutoutRecordToFirestore,
  deleteLineCutoutRecordFromFirestore,
  seedInitialLineCutoutRecordsIfEmpty,
  subscribeToQuickFieldLogs,
  saveQuickFieldLogToFirestore,
  deleteQuickFieldLogFromFirestore,
  seedInitialQuickFieldLogsIfEmpty,
  subscribeToTransformerIncidents,
  saveTransformerIncidentToFirestore,
  deleteTransformerIncidentFromFirestore,
  seedInitialTransformerIncidentsIfEmpty,
} from '../lib/firebase';

const STORAGE_KEY = 'smart_transformer_db';
const LINECUTOUTS_STORAGE_KEY = 'pea_line_cutouts_db';
const LINECUTOUT_RECORDS_KEY = 'pea_line_cutout_records_db';
const QUICK_FIELD_LOGS_KEY = 'pea_quick_field_logs_db';
const TRANSFORMER_INCIDENTS_KEY = 'pea_transformer_incidents_db';
const ACCOUNTS_STORAGE_KEY = 'pea_access_requests';
const INSPECTIONS_STORAGE_KEY = 'pea_inspections_db';
const SESSION_USER_KEY = 'pea_admin_user';
const SESSION_STATUS_KEY = 'pea_admin_session';
const BROADCAST_CHANNEL_NAME = 'pea_smart_grid_sync';

export function ensureLineCutoutsAssigned(list: Transformer[]): Transformer[] {
  let changed = false;
  const mapped = list.map((t) => {
    if (!t.lineCutoutId || !t.lineCutoutName) {
      changed = true;
      const assigned = getLineCutoutAssignment(t);
      return { ...t, lineCutoutId: assigned.id, lineCutoutName: assigned.name };
    }
    return t;
  });
  return changed ? mapped : list;
}

interface ToastState {
  show: boolean;
  message: string;
  badge: string;
  timestamp: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

interface TransformerContextType {
  transformers: Transformer[];
  selectedId: string;
  setSelectedId: (id: string) => void;
  selectTransformer: (id: string) => void;
  selectedTransformer: Transformer | undefined;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
  currentUser: AccountRecord | null;
  accounts: AccountRecord[];
  auditLogs: AuditLogItem[];
  toast: ToastState;
  showToast: (message: string, badge?: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  hideToast: () => void;
  saveTransformer: (transformer: Partial<Transformer> & { id: string }) => void;
  deleteTransformer: (id: string) => void;
  resetToDefaults: () => void;
  login: (empid: string, pass: string, otp?: string) => { success: boolean; message: string; account?: AccountRecord };
  loginWithGoogle: (email: string, name?: string, avatar?: string) => { success: boolean; status: 'approved' | 'pending' | 'rejected'; message: string; account: AccountRecord };
  logout: () => void;
  switchRole: (role: UserRole) => void;
  approveRequest: (id: string | number) => void;
  rejectRequest: (id: string | number) => void;
  temporaryGrant: (id: string | number) => void;
  revokeAccess: (id: string | number) => void;
  submitRequest: (data: Omit<AccountRecord, 'id' | 'status' | 'timeText' | 'pass' | 'otp'> & { pass?: string; otp?: string }) => void;
  addAuditLog: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  triggerSync: () => void;
  lineCutouts: LineCutout[];
  selectedLineCutoutId: string;
  setSelectedLineCutoutId: (id: string) => void;
  updateLineCutout: (id: string, updates: Partial<LineCutout>) => void;
  saveLineCutout: (cutout: LineCutout) => void;
  reassignTransformerLineCutout: (transformerId: string, lineCutoutId: string) => void;
  lineCutoutRecords: LineCutoutRecord[];
  saveLineCutoutRecord: (record: LineCutoutRecord) => void;
  deleteLineCutoutRecord: (id: string) => void;
  quickFieldLogs: QuickFieldLog[];
  saveQuickFieldLog: (log: QuickFieldLog) => void;
  deleteQuickFieldLog: (id: string) => void;
  approveQuickFieldLog: (
    id: string,
    approverName: string,
    approverRole: string,
    approvalNotes?: string,
    broadcast?: boolean
  ) => void;
  rejectQuickFieldLog: (id: string, rejectReason: string, rejectorName?: string) => void;
  latestPublicAlert: QuickFieldLog | null;
  dismissPublicAlert: () => void;
  isApprovalModalOpen: boolean;
  setIsApprovalModalOpen: (open: boolean) => void;
  openApprovalModal: (initialLogId?: string, initialTab?: 'pending' | 'approved' | 'rejected' | 'all') => void;
  approvalModalInitialTab: 'pending' | 'approved' | 'rejected' | 'all';
  pendingQuickFieldLogsCount: number;
  rejectedQuickFieldLogsCount: number;
  isLoginModalOpen: boolean;
  setIsLoginModalOpen: (open: boolean) => void;
  openLoginModal: (targetRole?: 'admin' | 'superadmin') => void;
  closeLoginModal: () => void;
  loginModalTargetRole: 'admin' | 'superadmin';
  userLocation: UserLocation | null;
  setUserLocation: (loc: UserLocation | null) => void;
  isLocating: boolean;
  locateUser: (options?: { simulated?: boolean; silent?: boolean }) => Promise<UserLocation | null>;
  isNearbyModalOpen: boolean;
  setIsNearbyModalOpen: (open: boolean) => void;
  openNearbyModal: () => void;
  inspections: InspectionRecord[];
  selectedInspectionId: string | null;
  setSelectedInspectionId: (id: string | null) => void;
  saveInspection: (record: InspectionRecord) => void;
  deleteInspection: (id: string) => void;
  resetInspections: () => void;
  createInspectionForTransformer: (transformerId: string) => void;
  transformerIncidents: TransformerIncidentLog[];
  saveTransformerIncident: (incident: TransformerIncidentLog) => void;
  deleteTransformerIncident: (id: string) => void;
  getIncidentsForTransformer: (transformerId: string) => TransformerIncidentLog[];
  getActiveMismatchNotice: (transformerId: string) => TransformerIncidentLog | null;
  isIncidentModalOpen: boolean;
  setIsIncidentModalOpen: (open: boolean) => void;
  incidentTargetTransformerId: string | null;
  setIncidentTargetTransformerId: (id: string | null) => void;
  editingIncident: TransformerIncidentLog | null;
  setEditingIncident: (inc: TransformerIncidentLog | null) => void;
  openIncidentModalForTransformer: (transformerId?: string) => void;
  metrics: {
    total: number;
    normal: number;
    warning: number;
    critical: number;
    totalKva: number;
    totalActiveKva: number;
    totalMva: string;
    avgLoadPercent: number;
    activeMw: string;
  };
}

const TransformerContext = createContext<TransformerContextType | undefined>(undefined);

export const TransformerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // 1. Transformer Fleet State
  const [transformers, setTransformers] = useState<Transformer[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validIds = new Set(DEFAULT_TRANSFORMERS.map((t) => t.id));
          const filtered = parsed.filter((t: Transformer) => validIds.has(t.id));
          if (filtered.length === DEFAULT_TRANSFORMERS.length) {
            return ensureLineCutoutsAssigned(filtered);
          }
        }
      }
    } catch (e) {
      console.warn('Error reading transformers from localStorage', e);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_TRANSFORMERS));
    return ensureLineCutoutsAssigned(DEFAULT_TRANSFORMERS);
  });

  const [selectedId, setSelectedId] = useState<string>(() => DEFAULT_TRANSFORMERS[0]?.id || 'TR41-001773');
  const selectTransformer = (id: string) => {
    setSelectedId(id);
  };
  const [activeTab, setActiveTab] = useState<NavTab>('landing');

  // Line Cutouts State
  const [lineCutouts, setLineCutouts] = useState<LineCutout[]>(() => {
    try {
      const stored = localStorage.getItem(LINECUTOUTS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Error reading line cutouts from localStorage', e);
    }
    return DEFAULT_LINE_CUTOUTS;
  });

  const [selectedLineCutoutId, setSelectedLineCutoutId] = useState<string>(
    () => DEFAULT_LINE_CUTOUTS[0]?.id || 'BGA02VF-158'
  );

  const updateLineCutout = (id: string, updates: Partial<LineCutout>) => {
    setLineCutouts((prev) => {
      const updated = prev.map((lc) => (lc.id === id ? { ...lc, ...updates } : lc));
      localStorage.setItem(LINECUTOUTS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    showToast(`อัปเดตข้อมูลฟิวส์ตัดไลน์ ${id} สำเร็จ`, 'CUTOUT_UPDATED', 'success');
  };

  const reassignTransformerLineCutout = (transformerId: string, lineCutoutId: string) => {
    const targetCutout = lineCutouts.find((lc) => lc.id === lineCutoutId) || DEFAULT_LINE_CUTOUTS.find((lc) => lc.id === lineCutoutId);
    const cutoutName = targetCutout ? targetCutout.name : lineCutoutId;

    let updatedTransformer: Transformer | undefined;

    setTransformers((prev) => {
      const updated = prev.map((t) => {
        if (t.id === transformerId) {
          const mod = { ...t, lineCutoutId, lineCutoutName: cutoutName };
          updatedTransformer = mod;
          return mod;
        }
        return t;
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    if (updatedTransformer) {
      saveSingleTransformerApi(transformerId, updatedTransformer).catch(console.warn);
      saveTransformerToFirestore(updatedTransformer).catch(console.warn);
    }

    showToast(`ย้ายหม้อแปลง ${transformerId} ไปยังฟิวส์ตัดไลน์ ${lineCutoutId} เรียบร้อย`, 'REASSIGN_OK', 'info');
  };

  const saveLineCutout = (cutout: LineCutout) => {
    setLineCutouts((prev) => {
      const idx = prev.findIndex((lc) => lc.id === cutout.id);
      let updated: LineCutout[];
      if (idx >= 0) {
        updated = [...prev];
        updated[idx] = cutout;
      } else {
        updated = [cutout, ...prev];
      }
      localStorage.setItem(LINECUTOUTS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    showToast(`บันทึกข้อมูลฟิวส์ตัดไลน์ ${cutout.id} (${cutout.name}) เรียบร้อย`, 'CUTOUT_SAVED', 'success');
    addAuditLog(`ปรับปรุงข้อมูลพิกัดฟิวส์ตัดไลน์ ${cutout.id} (${cutout.installedFuse})`, 'info');
  };

  // Line Cutout Calculation & Survey Records State
  const [lineCutoutRecords, setLineCutoutRecords] = useState<LineCutoutRecord[]>(() => {
    try {
      const stored = localStorage.getItem(LINECUTOUT_RECORDS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Error reading line cutout records from localStorage', e);
    }
    return INITIAL_LINE_CUTOUT_RECORDS;
  });

  const saveLineCutoutRecord = (record: LineCutoutRecord) => {
    setLineCutoutRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === record.id);
      let updated: LineCutoutRecord[];
      if (idx >= 0) {
        updated = [...prev];
        updated[idx] = record;
      } else {
        updated = [record, ...prev];
      }
      localStorage.setItem(LINECUTOUT_RECORDS_KEY, JSON.stringify(updated));
      return updated;
    });
    saveLineCutoutRecordApi(record).catch(console.warn);
    saveLineCutoutRecordToFirestore(record).catch(console.warn);

    // If an action updated the fuse link, also sync to the line cutout
    if (record.installedFuseAfter) {
      updateLineCutout(record.cutoutId, {
        installedFuse: record.installedFuseAfter,
        fuseType: record.fuseType,
      });
    }

    showToast(`บันทึกผลการคำนวณและสำรวจฟิวส์ตัดไลน์ ${record.cutoutId} เรียบร้อยแล้ว`, 'RECORD_SAVED', 'success');
    addAuditLog(`บันทึกค่าการประเมินฟิวส์ตัดไลน์ ${record.cutoutId} (แนะนำ ${record.recommendedFuse}) โดย ${record.engineerName}`, 'success');
  };

  const deleteLineCutoutRecord = (id: string) => {
    setLineCutoutRecords((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      localStorage.setItem(LINECUTOUT_RECORDS_KEY, JSON.stringify(updated));
      return updated;
    });
    deleteLineCutoutRecordApi(id).catch(console.warn);
    deleteLineCutoutRecordFromFirestore(id).catch(console.warn);
    showToast(`ลบประวัติการบันทึก ${id} เรียบร้อยแล้ว`, 'RECORD_DELETED', 'info');
    addAuditLog(`ลบประวัติผลคำนวณฟิวส์ตัดไลน์ ${id}`, 'info');
  };

  // Quick Field Logs State
  const [quickFieldLogs, setQuickFieldLogs] = useState<QuickFieldLog[]>(() => {
    try {
      const stored = localStorage.getItem(QUICK_FIELD_LOGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Error reading quick field logs from localStorage', e);
    }
    return INITIAL_QUICK_FIELD_LOGS;
  });

  // Approval Modal & Public Alert State
  const [latestPublicAlert, setLatestPublicAlert] = useState<QuickFieldLog | null>(() => {
    const approved = INITIAL_QUICK_FIELD_LOGS.find(
      (l) => l.approvalStatus === 'approved' && l.publicBroadcast !== false
    );
    return approved || null;
  });
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [approvalModalLogId, setApprovalModalLogId] = useState<string | undefined>(undefined);
  const [approvalModalInitialTab, setApprovalModalInitialTab] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  const openApprovalModal = (initialLogId?: string, initialTab: 'pending' | 'approved' | 'rejected' | 'all' = 'pending') => {
    setApprovalModalLogId(initialLogId);
    setApprovalModalInitialTab(initialTab);
    setIsApprovalModalOpen(true);
  };

  const dismissPublicAlert = () => {
    setLatestPublicAlert(null);
  };

  // Auth Login Modal State
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalTargetRole, setLoginModalTargetRole] = useState<'admin' | 'superadmin'>('admin');

  const openLoginModal = (targetRole: 'admin' | 'superadmin' = 'admin') => {
    setLoginModalTargetRole(targetRole);
    setIsLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setIsLoginModalOpen(false);
  };

  const pendingQuickFieldLogsCount = useMemo(() => {
    return (quickFieldLogs || []).filter((l) => (l.approvalStatus || 'pending') === 'pending').length;
  }, [quickFieldLogs]);

  const rejectedQuickFieldLogsCount = useMemo(() => {
    return (quickFieldLogs || []).filter((l) => l.approvalStatus === 'rejected').length;
  }, [quickFieldLogs]);

  // Apply measurements to target transformer when approved
  const applyQuickLogToTarget = (log: QuickFieldLog) => {
    if (log.targetType === 'transformer') {
      const existing = transformers.find((t) => t.id === log.targetId);
      if (existing) {
        const updates: Partial<Transformer> & { id: string } = {
          id: existing.id,
          status: log.status,
        };
        if (log.currentA !== undefined) updates.currentA = log.currentA;
        if (log.currentB !== undefined) updates.currentB = log.currentB;
        if (log.currentC !== undefined) updates.currentC = log.currentC;
        if (log.currentN !== undefined) updates.currentN = log.currentN;
        if (log.loadKva !== undefined) {
          updates.loadKva = log.loadKva;
          updates.loadKw = +(log.loadKva * 0.9).toFixed(1);
          if (existing.kva > 0) {
            updates.percent = +( (log.loadKva / existing.kva) * 100 ).toFixed(1);
          }
        }
        if (log.tempC !== undefined) updates.windingTemp = log.tempC;
        if (log.oilPercent !== undefined) updates.oilLevel = log.oilPercent;
        if (log.installedFuse) updates.fuse = log.installedFuse;
        saveTransformer(updates);
      }
    } else if (log.targetType === 'linecutout' && log.installedFuse) {
      updateLineCutout(log.targetId, { installedFuse: log.installedFuse });
    }
  };

  const saveQuickFieldLog = (log: QuickFieldLog) => {
    // Security check: Only Admin or Superadmin can create pre-approved logs
    const isAuthorizedApprover = userRole === 'admin' || userRole === 'superadmin';
    let safeLog = { ...log };
    if (safeLog.approvalStatus === 'approved' && !isAuthorizedApprover) {
      safeLog.approvalStatus = 'pending';
      safeLog.publicBroadcast = false;
    }

    setQuickFieldLogs((prev) => {
      const idx = prev.findIndex((l) => l.id === safeLog.id);
      let updated: QuickFieldLog[];
      if (idx >= 0) {
        updated = [...prev];
        updated[idx] = safeLog;
      } else {
        updated = [safeLog, ...prev.slice(0, 49)];
      }
      localStorage.setItem(QUICK_FIELD_LOGS_KEY, JSON.stringify(updated));
      return updated;
    });
    saveQuickFieldLogApi(safeLog).catch(console.warn);
    saveQuickFieldLogToFirestore(safeLog).catch(console.warn);

    // Only apply parameters to live system if log is officially approved
    if (safeLog.approvalStatus === 'approved') {
      applyQuickLogToTarget(safeLog);
      if (safeLog.publicBroadcast !== false) {
        setLatestPublicAlert(safeLog);
      }
      showToast(`อนุมัติและอัปเดตข้อมูล ${safeLog.targetId} เรียบร้อยแล้ว`, 'FIELD_LOG_APPROVED', 'success');
      addAuditLog(`อนุมัติค่าพารามิเตอร์หน้างาน ${safeLog.targetId} โดย ${safeLog.approvedBy || safeLog.engineerName}`, 'success');
    } else if (safeLog.approvalStatus === 'rejected') {
      showToast(`ส่งกลับแก้ไขรายการ ${safeLog.targetId} เรียบร้อย`, 'FIELD_LOG_REJECTED', 'warning');
      addAuditLog(`ส่งกลับแก้ไขค่าด่วนหน้างาน ${safeLog.targetId}: ${safeLog.approvalNotes || ''}`, 'warning');
    } else {
      showToast(`บันทึกค่าด่วน ${safeLog.targetId} ส่งเสนอรอผู้ดูแลระบบอนุมัติ`, 'FIELD_LOG_PENDING', 'info');
      addAuditLog(`ส่งเสนอค่าด่วนหน้างาน ${safeLog.targetId} (${safeLog.targetName}) รอแอดมินอนุมัติ`, 'info');
    }
  };

  const approveQuickFieldLog = (
    id: string,
    approverName: string,
    approverRole?: string,
    approvalNotes?: string,
    broadcast: boolean = true
  ) => {
    if (userRole !== 'admin' && userRole !== 'superadmin') {
      showToast('ปฏิเสธการดำเนินการ: อนุญาตเฉพาะแอดมินหรือซูเปอร์แอดมินเท่านั้นที่สามารถอนุมัติได้', 'AUTH_ERROR', 'error');
      return;
    }

    const existing = (quickFieldLogs || []).find((l) => l.id === id);
    if (!existing) return;

    const roleTitle = userRole === 'superadmin' ? 'ซูเปอร์แอดมิน (Superadmin)' : 'ผู้ดูแลระบบ (Admin)';
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const updated: QuickFieldLog = {
      ...existing,
      approvalStatus: 'approved',
      approvedBy: approverName || (userRole === 'superadmin' ? 'ซูเปอร์แอดมิน กฟภ.' : 'ผู้ดูแลระบบ กฟภ.'),
      approverRole: approverRole || roleTitle,
      approvedAt: nowStr,
      approvalNotes: approvalNotes || 'ตรวจสอบหลักฐานภาพถ่ายและค่ากระแสแล้ว อนุมัติโดยผู้ดูแลระบบ กฟภ.',
      publicBroadcast: broadcast,
      broadcastAt: broadcast ? nowStr : undefined,
    };

    saveQuickFieldLog(updated);
  };

  const rejectQuickFieldLog = (id: string, rejectReason: string, rejectorName?: string) => {
    if (userRole !== 'admin' && userRole !== 'superadmin') {
      showToast('ปฏิเสธการดำเนินการ: อนุญาตเฉพาะแอดมินหรือซูเปอร์แอดมินเท่านั้นที่สามารถสั่งส่งกลับแก้ไขได้', 'AUTH_ERROR', 'error');
      return;
    }

    const existing = (quickFieldLogs || []).find((l) => l.id === id);
    if (!existing) return;

    const roleTitle = userRole === 'superadmin' ? 'ซูเปอร์แอดมิน (Superadmin)' : 'ผู้ดูแลระบบ (Admin)';
    const updated: QuickFieldLog = {
      ...existing,
      approvalStatus: 'rejected',
      approvalNotes: rejectReason,
      approvedBy: rejectorName || (userRole === 'superadmin' ? 'ซูเปอร์แอดมิน กฟภ.' : 'ผู้ดูแลระบบ กฟภ.'),
      approverRole: roleTitle,
      publicBroadcast: false,
    };

    saveQuickFieldLog(updated);
  };

  const deleteQuickFieldLog = (id: string) => {
    setQuickFieldLogs((prev) => {
      const updated = prev.filter((l) => l.id !== id);
      localStorage.setItem(QUICK_FIELD_LOGS_KEY, JSON.stringify(updated));
      return updated;
    });
    deleteQuickFieldLogApi(id).catch(console.warn);
    deleteQuickFieldLogFromFirestore(id).catch(console.warn);
    showToast(`ลบรายการบันทึก ${id} เรียบร้อย`, 'LOG_DELETED', 'info');
  };

  // 1.5 Geolocation & Nearby Detection State
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [isNearbyModalOpen, setIsNearbyModalOpen] = useState<boolean>(false);

  const locateUser = async (options?: { simulated?: boolean; silent?: boolean }): Promise<UserLocation | null> => {
    if (options?.simulated) {
      const sim: UserLocation = {
        lat: DEMO_BAN_HONG_COORDS.lat,
        lng: DEMO_BAN_HONG_COORDS.lng,
        accuracy: 10,
        timestamp: Date.now(),
        isSimulated: true,
      };
      setUserLocation(sim);
      if (!options?.silent) {
        showToast('ตั้งพิกัดทดสอบในพื้นที่ กฟภ.บ้านโฮ่ง เรียบร้อยแล้ว', 'GPS_SIM', 'info');
      }
      return sim;
    }

    if (typeof window === 'undefined' || !navigator.geolocation) {
      showToast('เบราว์เซอร์ไม่รองรับ GPS สลับใช้พิกัดหน้างาน กฟภ.บ้านโฮ่ง', 'GPS_UNSUPPORTED', 'warning');
      const fallback: UserLocation = {
        lat: DEMO_BAN_HONG_COORDS.lat,
        lng: DEMO_BAN_HONG_COORDS.lng,
        accuracy: 25,
        timestamp: Date.now(),
        isSimulated: true,
      };
      setUserLocation(fallback);
      return fallback;
    }

    setIsLocating(true);
    return new Promise<UserLocation | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsLocating(false);
          const loc: UserLocation = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
            timestamp: pos.timestamp,
            isSimulated: false,
          };
          setUserLocation(loc);
          if (!options?.silent) {
            showToast(`ตรวจพบตำแหน่งของคุณสำเร็จ (ความแม่นยำ ±${loc.accuracy} ม.)`, 'GPS_FOUND', 'success');
          }
          resolve(loc);
        },
        (err) => {
          setIsLocating(false);
          console.warn('Geolocation error or permission denied:', err);
          showToast(
            'ไม่สามารถเข้าถึง GPS ได้ (สลับมาใช้พิกัดจุดติดตั้งหน้างาน กฟภ.บ้านโฮ่ง อัตโนมัติ)',
            'GPS_FALLBACK',
            'info'
          );
          const fallback: UserLocation = {
            lat: DEMO_BAN_HONG_COORDS.lat,
            lng: DEMO_BAN_HONG_COORDS.lng,
            accuracy: 20,
            timestamp: Date.now(),
            isSimulated: true,
          };
          setUserLocation(fallback);
          resolve(fallback);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  };

  const openNearbyModal = async () => {
    setIsNearbyModalOpen(true);
    if (!userLocation) {
      await locateUser({ silent: false });
    }
  };

  // 1.8 Inspection Records State (แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง 19 ข้อ มาตรฐาน กฟภ.)
  const [inspections, setInspections] = useState<InspectionRecord[]>(() => {
    try {
      const stored = localStorage.getItem(INSPECTIONS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Error reading inspections from localStorage', e);
    }
    return INITIAL_INSPECTIONS;
  });

  const [selectedInspectionId, setSelectedInspectionId] = useState<string | null>(() => {
    return INITIAL_INSPECTIONS[0]?.id || null;
  });

  const saveInspection = (record: InspectionRecord) => {
    setInspections((prev) => {
      const idx = prev.findIndex((ins) => ins.id === record.id);
      let updated: InspectionRecord[];
      if (idx >= 0) {
        updated = [...prev];
        updated[idx] = { ...record, updatedAt: Date.now() };
      } else {
        updated = [{ ...record, createdAt: record.createdAt || Date.now(), updatedAt: Date.now() }, ...prev];
      }
      localStorage.setItem(INSPECTIONS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    saveInspectionApi(record).catch(console.warn);
    saveInspectionToFirestore(record).catch(console.warn);
    setSelectedInspectionId(record.id);

    showToast(
      `บันทึกผลการตรวจสอบตามแบบฟอร์ม กฟภ. หม้อแปลง ${record.transformerId} เรียบร้อยแล้ว`,
      'INSPECTION_SAVED',
      'success'
    );
    addAuditLog(
      `บันทึกผลตรวจบำรุงรักษา กฟภ.: ${record.transformerId} (${record.overallResult.toUpperCase()})`,
      record.overallResult === 'pass' ? 'success' : record.overallResult === 'warning' ? 'warning' : 'error'
    );
  };

  const deleteInspection = (id: string) => {
    setInspections((prev) => {
      const updated = prev.filter((ins) => ins.id !== id);
      localStorage.setItem(INSPECTIONS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    deleteInspectionApi(id).catch(console.warn);
    deleteInspectionFromFirestore(id).catch(console.warn);

    if (selectedInspectionId === id) {
      setSelectedInspectionId(null);
    }

    showToast(`ลบใบบันทึกผลตรวจ ${id} เรียบร้อยแล้ว`, 'INSPECTION_DELETED', 'info');
    addAuditLog(`ลบใบบันทึกผลตรวจบำรุงรักษา (${id})`, 'info');
  };

  const resetInspections = () => {
    setInspections(INITIAL_INSPECTIONS);
    localStorage.setItem(INSPECTIONS_STORAGE_KEY, JSON.stringify(INITIAL_INSPECTIONS));
    resetInspectionsApi().catch(console.warn);
    seedInitialInspectionsIfEmpty(INITIAL_INSPECTIONS).catch(console.warn);
    setSelectedInspectionId(INITIAL_INSPECTIONS[0]?.id || null);
    showToast('รีเซ็ตข้อมูลผลการตรวจเช็กเป็นค่ามาตรฐานเริ่มต้นเรียบร้อย', 'INSPECTION_RESET', 'info');
  };

  const createInspectionForTransformer = (transformerId: string) => {
    const target = transformers.find((t) => t.id === transformerId) || transformers[0];
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const newId = `INS-68-${Date.now().toString().slice(-5)}`;

    const kvaVal = target ? target.kva : 250;
    const priVolt = target?.voltage?.includes('33') ? 33 : 22;

    const newRecord: InspectionRecord = {
      id: newId,
      docNumber: 'แบบฟอร์มผลการตรวจสอบและบำรุงรักษาหม้อแปลง',
      transformerId: target?.id || transformerId,
      transformerName: target?.name || `หม้อแปลง ${transformerId}`,
      poleId: target?.poleId || '1000001370',
      feeder: target?.lineCutoutName?.includes('BGA') ? 'BGA01' : 'BGA01',
      substationArea: target?.area || 'กฟภ.บ้านโฮ่ง จ.ลำพูน',
      brand: 'Ekarat',
      serialNo: `SN-${transformerId}`,
      ratedKva: kvaVal,
      hvVoltageKv: priVolt,
      lvVoltageV: 400,
      phase: '3 Phase 4 Wires',
      vectorGroup: 'Dyn11',
      impedanceZPercent: 4.0,
      tapPosition: '3 (0%)',
      mfgYear: '2022',
      inspectionDate: today,
      inspectionTime: nowTime,
      purpose: 'routine_pm',
      purposeDetail: `การตรวจสอบและทดสอบบำรุงรักษาตามวาระประจำปี 2568 ณ จุดติดตั้งเสา ${target?.poleId || '-'}`,
      visualChecks: DEFAULT_VISUAL_CHECKS,
      insulationTest: {
        testVoltage: '2500V',
        hvGround1Min: 3500,
        hvGround10Min: 7200,
        polarizationIndex: 2.05,
        lvGround1Min: 1800,
        hvLv1Min: 4000,
        ambientTempC: 32,
        humidityPercent: 65,
      },
      oilTest: {
        shot1: 45.0,
        shot2: 48.0,
        shot3: 46.5,
        shot4: 47.0,
        shot5: 49.0,
        shot6: 48.5,
        averageKv: 47.3,
        oilColor: '0.5 สีเหลืองอ่อนใส',
        appearance: 'ใสบริสุทธิ์ ไม่มีตะกอนหรือกลิ่นไหม้',
        moisturePpm: 16,
      },
      groundTest: {
        surgeArresterGroundOhm: 3.5,
        lvNeutralGroundOhm: 2.9,
        tankGroundOhm: 3.2,
        groundRodCondition: 'good',
      },
      windingResistance: {
        h1h2: 14.5,
        h2h3: 14.4,
        h3h1: 14.6,
        x1x2: 21.0,
        x2x3: 20.9,
        x3x1: 21.1,
        unbalanceHvPercent: 0.69,
        unbalanceLvPercent: 0.95,
      },
      loadMeasurement: {
        vAb: 400,
        vBc: 401,
        vCa: 399,
        vAn: 231,
        vBn: 232,
        vCn: 230,
        iA: Math.round(((target?.loadKva || 150) * 1000) / (Math.sqrt(3) * 400)),
        iB: Math.round(((target?.loadKva || 150) * 1000) / (Math.sqrt(3) * 400) * 0.97),
        iC: Math.round(((target?.loadKva || 150) * 1000) / (Math.sqrt(3) * 400) * 1.02),
        iNeutral: 15,
        currentUnbalancePercent: 2.8,
        calculatedLoadKva: target?.loadKva || 150,
        loadPercent: target?.percent || 60,
      },
      overallResult: 'pass',
      summaryNotes: `การตรวจสอบและทดสอบหม้อแปลง ${target?.id || transformerId} อยู่ในเกณฑ์มาตรฐาน กฟภ. พร้อมจ่ายไฟ`,
      actionItems: 'ตรวจเช็กแคลมป์สายดิน ทำความสะอาดลูกถ้วยภายนอก และบันทึกประวัติเข้าระบบ',
      workOrderNo: `WO-PM68-${target?.poleId || '001'}`,
      inspectorName: currentUser?.name || 'นายสุรชัย มั่นจิตต์',
      inspectorPosition: currentUser?.position || 'ช่างเทคนิคสายอากาศ 5',
      inspectorDept: currentUser?.dept || 'แผนกปฏิบัติการและบำรุงรักษา (ผบห.) กฟภ.บ้านโฮ่ง',
      approverName: 'นายสมศักดิ์ วงศ์สวรรค์',
      approverPosition: 'วิศวกรไฟฟ้า 7 (หัวหน้าแผนกบำรุงรักษา)',
      approvedDate: today,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    saveInspection(newRecord);
    setActiveTab('inspection');
  };

  // 1.9 Transformer Incident & Fuse Replacement Logs State
  const [transformerIncidents, setTransformerIncidents] = useState<TransformerIncidentLog[]>(() => {
    const sampleIds = new Set(['INC-68-001', 'INC-68-002', 'INC-68-003', 'INC-68-004']);
    try {
      const stored = localStorage.getItem(TRANSFORMER_INCIDENTS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((item) => item && !sampleIds.has(item.id));
          if (cleaned.length !== parsed.length) {
            localStorage.setItem(TRANSFORMER_INCIDENTS_KEY, JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch (e) {
      console.warn('Error reading incidents from localStorage', e);
    }
    return INITIAL_TRANSFORMER_INCIDENTS;
  });

  const [isIncidentModalOpen, setIsIncidentModalOpen] = useState<boolean>(false);
  const [incidentTargetTransformerId, setIncidentTargetTransformerId] = useState<string | null>(null);
  const [editingIncident, setEditingIncident] = useState<TransformerIncidentLog | null>(null);

  const saveTransformerIncident = (incident: TransformerIncidentLog) => {
    setTransformerIncidents((prev) => {
      const idx = prev.findIndex((item) => item.id === incident.id);
      let updated: TransformerIncidentLog[];
      if (idx >= 0) {
        updated = [...prev];
        updated[idx] = { ...incident, updatedAt: Date.now() };
      } else {
        updated = [{ ...incident, createdAt: incident.createdAt || Date.now(), updatedAt: Date.now() }, ...prev];
      }
      localStorage.setItem(TRANSFORMER_INCIDENTS_KEY, JSON.stringify(updated));
      return updated;
    });

    saveTransformerIncidentApi(incident).catch(console.warn);
    saveTransformerIncidentToFirestore(incident).catch(console.warn);

    // Sync transformer's active fuse and outage metrics in the fleet
    const tr = transformers.find((t) => t.id === incident.transformerId);
    if (tr) {
      // Re-calculate all outage events for this transformer including this newly saved one
      const allForTr = [
        ...transformerIncidents.filter((i) => i.transformerId === incident.transformerId && i.id !== incident.id),
        incident,
      ];
      const outageLogs = allForTr.filter((i) => i.isPowerOutage !== false);
      const totalOutageCount = outageLogs.reduce((acc, curr) => acc + (curr.outageCount || 1), 0);
      const totalOutageMins = outageLogs.reduce((acc, curr) => acc + (curr.outageDurationMinutes || 0), 0);

      const updates: Partial<Transformer> & { id: string } = {
        id: tr.id,
        outageCount: totalOutageCount,
        totalOutageMinutes: totalOutageMins,
        lastOutageDate: incident.incidentDate,
        lastOutageDurationMinutes: incident.outageDurationMinutes || 0,
      };

      if (incident.newFuseInstalled) {
        updates.fuse = incident.newFuseInstalled;
      }

      saveTransformer(updates);
    }

    showToast(
      incident.isFuseMatchOriginal
        ? `บันทึกรายงานเหตุการณ์หม้อแปลง ${incident.transformerId} (ฟิวส์ตรงมาตรฐาน) สำเร็จ`
        : `บันทึกรายงานเหตุการณ์หม้อแปลง ${incident.transformerId} (⚠️ ฟิวส์ไม่ตรงมาตรฐาน ต้องเปลี่ยนในงานซ่อมครั้งหน้า)`,
      incident.isFuseMatchOriginal ? 'INCIDENT_SAVED' : 'FUSE_MISMATCH_ALERT',
      incident.isFuseMatchOriginal ? 'success' : 'warning'
    );

    addAuditLog(
      `บันทึกเหตุการณ์ ${incident.id} (${incident.transformerId}): ฟิวส์ใหม่ ${incident.newFuseInstalled} (เดิม ${incident.originalFuse}) โดย ${incident.linemanName} - ${incident.verificationStatus === 'match' ? 'ตรงมาตรฐาน' : 'รอเปลี่ยนให้ตรงมาตรฐานในอนาคต'}`,
      incident.isFuseMatchOriginal ? 'success' : 'warning'
    );
  };

  const deleteTransformerIncident = (id: string) => {
    setTransformerIncidents((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      localStorage.setItem(TRANSFORMER_INCIDENTS_KEY, JSON.stringify(updated));
      return updated;
    });
    deleteTransformerIncidentApi(id).catch(console.warn);
    deleteTransformerIncidentFromFirestore(id).catch(console.warn);
    showToast(`ลบประวัติเหตุการณ์ ${id} เรียบร้อย`, 'INCIDENT_DELETED', 'info');
    addAuditLog(`ลบประวัติเหตุการณ์ ${id}`, 'info');
  };

  const getIncidentsForTransformer = (transformerId: string): TransformerIncidentLog[] => {
    return transformerIncidents.filter((inc) => inc.transformerId === transformerId);
  };

  const getActiveMismatchNotice = (transformerId: string): TransformerIncidentLog | null => {
    const list = transformerIncidents.filter((inc) => inc.transformerId === transformerId);
    const pending = list.find((inc) => inc.status === 'pending_standard_replacement' || !inc.isFuseMatchOriginal);
    return pending || null;
  };

  const openIncidentModalForTransformer = (transformerId?: string) => {
    const targetId = transformerId || selectedId || transformers[0]?.id;
    setIncidentTargetTransformerId(targetId);
    setEditingIncident(null);
    setIsIncidentModalOpen(true);
  };

  // 2. User & Auth State
  const [userRole, setUserRole] = useState<UserRole>(() => {
    const isAuth = localStorage.getItem(SESSION_STATUS_KEY) === 'true';
    if (isAuth) {
      try {
        const user = JSON.parse(localStorage.getItem(SESSION_USER_KEY) || '{}');
        if (user.empid && (user.empid.toLowerCase() === 'super9955' || user.empid === 'PEA-SUPERADMIN-01')) return 'superadmin';
        return 'admin';
      } catch {
        return 'admin';
      }
    }
    return 'guest';
  });

  const [currentUser, setCurrentUser] = useState<AccountRecord | null>(() => {
    try {
      const storedUser = localStorage.getItem(SESSION_USER_KEY);
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  const [accounts, setAccounts] = useState<AccountRecord[]>(() => {
    let list = DEFAULT_ACCOUNTS;
    try {
      const stored = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed;
        }
      }
    } catch (e) {
      console.warn('Error reading accounts from localStorage', e);
    }
    // Ensure Super9955 is present and configured
    const superIdx = list.findIndex(a => a.empid.toLowerCase() === 'super9955');
    if (superIdx >= 0) {
      list[superIdx] = {
        ...list[superIdx],
        empid: 'Super9955',
        pass: '13579',
        status: 'approved',
        role: 'Super Administrator',
      };
      return list;
    }
    return [
      {
        id: 'super-9955',
        empid: 'Super9955',
        name: 'Super Admin (Super9955)',
        role: 'Super Administrator',
        position: 'หัวหน้างานวิศวกรรมระบบสายส่งและหม้อแปลง (ผู้อนุมัติระบบ)',
        dept: 'กฟภ. สำนักงานใหญ่',
        status: 'approved',
        reason: 'ผู้ดูแลระบบสูงสุด มีสิทธิ์เห็นคำสั่งควบคุมการอนุมัติสิทธิ์',
        timeText: 'สิทธิ์ถาวรระดับ Tier-3 Super Admin',
        pass: '13579',
        otp: '13579',
        email: 'superadmin@pea.co.th',
        provider: 'pea',
      },
      ...list,
    ];
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);

  // 3. Toast Notifications
  const [toast, setToast] = useState<ToastState>({
    show: false,
    message: '',
    badge: 'SCADA_SYNC_OK',
    timestamp: '',
    type: 'success',
  });

  const showToast = (
    message: string,
    badge: string = 'SCADA_SYNC_OK',
    type: 'success' | 'info' | 'warning' | 'error' = 'success'
  ) => {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')} UTC+7`;
    setToast({
      show: true,
      message,
      badge,
      timestamp: timeStr,
      type,
    });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, show: false }));
  };

  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => {
        hideToast();
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [toast.show]);

  const lastSyncTimestamp = useRef<number>(0);
  const isSyncing = useRef<boolean>(false);

  // Sync latest data from server to ensure all devices show identical data
  const syncFromServer = async (showNotification = false) => {
    if (isSyncing.current) return;
    isSyncing.current = true;
    try {
      const [trRes, accRes, logRes, insRes, incRes] = await Promise.all([
        fetchTransformersApi(),
        fetchAccountsApi(),
        fetchAuditLogsApi(),
        fetchInspectionsApi(),
        fetchTransformerIncidentsApi(),
      ]);

      if (trRes && Array.isArray(trRes.data) && trRes.data.length > 0) {
        const validIds = new Set(DEFAULT_TRANSFORMERS.map((t) => t.id));
        const filtered = trRes.data.filter((t: Transformer) => validIds.has(t.id));
        const finalData = filtered.length === DEFAULT_TRANSFORMERS.length ? filtered : DEFAULT_TRANSFORMERS;
        const assigned = ensureLineCutoutsAssigned(finalData);
        setTransformers(assigned);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(assigned));
        if (trRes.lastUpdated) {
          lastSyncTimestamp.current = Math.max(lastSyncTimestamp.current, trRes.lastUpdated);
        }
      }

      if (accRes && Array.isArray(accRes.data) && accRes.data.length > 0) {
        setAccounts(accRes.data);
        localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accRes.data));
      }

      if (logRes && Array.isArray(logRes.data) && logRes.data.length > 0) {
        setAuditLogs(logRes.data);
      }

      if (insRes && Array.isArray(insRes.data) && insRes.data.length > 0) {
        setInspections(insRes.data);
        localStorage.setItem(INSPECTIONS_STORAGE_KEY, JSON.stringify(insRes.data));
      }

      if (incRes && Array.isArray(incRes.data)) {
        const sampleIds = new Set(['INC-68-001', 'INC-68-002', 'INC-68-003', 'INC-68-004']);
        const cleanedInc = incRes.data.filter((item) => item && !sampleIds.has(item.id));
        if (cleanedInc.length > 0 || incRes.data.length === 0) {
          setTransformerIncidents(cleanedInc);
          localStorage.setItem(TRANSFORMER_INCIDENTS_KEY, JSON.stringify(cleanedInc));
        }
      }

      if (showNotification) {
        showToast('ซิงก์ข้อมูลกับเซิร์ฟเวอร์กลางสำเร็จ ข้อมูลตรงกันทุกอุปกรณ์', 'SERVER_SYNC_OK', 'info');
      }
    } catch (e) {
      console.warn('Sync from server error:', e);
    } finally {
      isSyncing.current = false;
    }
  };

  // Real-time Firestore sync & initial seeding (enables live cross-device sync for guests and all Google accounts)
  useEffect(() => {
    // 1. Seed initial data if Firestore is currently empty
    seedInitialTransformersIfEmpty(DEFAULT_TRANSFORMERS);
    seedInitialAccountsIfEmpty(DEFAULT_ACCOUNTS);
    seedInitialInspectionsIfEmpty(INITIAL_INSPECTIONS);
    seedInitialLineCutoutRecordsIfEmpty(INITIAL_LINE_CUTOUT_RECORDS);
    seedInitialQuickFieldLogsIfEmpty(INITIAL_QUICK_FIELD_LOGS);
    seedInitialTransformerIncidentsIfEmpty(INITIAL_TRANSFORMER_INCIDENTS);

    // 2. Real-time Firestore listener for transformers (instant push across all devices worldwide)
    const unsubTransformers = subscribeToTransformers((remoteTransformers) => {
      if (Array.isArray(remoteTransformers) && remoteTransformers.length > 0) {
        const validIds = new Set(DEFAULT_TRANSFORMERS.map((t) => t.id));
        const filtered = remoteTransformers.filter((t) => validIds.has(t.id));
        const finalData = filtered.length === DEFAULT_TRANSFORMERS.length ? filtered : DEFAULT_TRANSFORMERS;
        const assigned = ensureLineCutoutsAssigned(finalData);
        setTransformers(assigned);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(assigned));
      }
    });

    // 3. Real-time Firestore listener for accounts & permissions
    const unsubAccounts = subscribeToAccounts((remoteAccounts) => {
      if (Array.isArray(remoteAccounts) && remoteAccounts.length > 0) {
        setAccounts(remoteAccounts);
        localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(remoteAccounts));
      }
    });

    // 4. Real-time Firestore listener for audit logs
    const unsubLogs = subscribeToAuditLogs((remoteLogs) => {
      if (Array.isArray(remoteLogs) && remoteLogs.length > 0) {
        setAuditLogs(remoteLogs);
      }
    });

    // 5. Real-time Firestore listener for inspections (แบบฟอร์ม 19 ข้อมาตรฐาน กฟภ.)
    const unsubInspections = subscribeToInspections((remoteInspections) => {
      if (Array.isArray(remoteInspections) && remoteInspections.length > 0) {
        setInspections(remoteInspections);
        localStorage.setItem(INSPECTIONS_STORAGE_KEY, JSON.stringify(remoteInspections));
      }
    });

    // 6. Real-time Firestore listener for line cutout calculation records
    const unsubLineCutoutRecords = subscribeToLineCutoutRecords((remoteRecords) => {
      if (Array.isArray(remoteRecords) && remoteRecords.length > 0) {
        setLineCutoutRecords(remoteRecords);
        localStorage.setItem(LINECUTOUT_RECORDS_KEY, JSON.stringify(remoteRecords));
      }
    });

    // 7. Real-time Firestore listener for quick field logs
    const unsubQuickFieldLogs = subscribeToQuickFieldLogs((remoteLogs) => {
      if (Array.isArray(remoteLogs) && remoteLogs.length > 0) {
        setQuickFieldLogs(remoteLogs);
        localStorage.setItem(QUICK_FIELD_LOGS_KEY, JSON.stringify(remoteLogs));
      }
    });

    // 8. Real-time Firestore listener for emergency incident logs
    const unsubTransformerIncidents = subscribeToTransformerIncidents((remoteIncidents) => {
      if (Array.isArray(remoteIncidents)) {
        const sampleIds = new Set(['INC-68-001', 'INC-68-002', 'INC-68-003', 'INC-68-004']);
        const cleanedInc = remoteIncidents.filter((item) => item && !sampleIds.has(item.id));
        setTransformerIncidents(cleanedInc);
        localStorage.setItem(TRANSFORMER_INCIDENTS_KEY, JSON.stringify(cleanedInc));
      }
    });

    return () => {
      unsubTransformers();
      unsubAccounts();
      unsubLogs();
      unsubInspections();
      unsubLineCutoutRecords();
      unsubQuickFieldLogs();
      unsubTransformerIncidents();
    };
  }, []);

  // Initial load from server on mount
  useEffect(() => {
    syncFromServer();
  }, []);

  // Periodic polling (every 3s) & instant sync when tab is focused/visible
  useEffect(() => {
    const pollInterval = setInterval(async () => {
      try {
        const status = await fetchSyncStatusApi();
        if (status && status.lastUpdated > lastSyncTimestamp.current) {
          await syncFromServer();
        }
      } catch {}
    }, 3000);

    const handleFocus = () => {
      syncFromServer();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromServer();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Persist transformers to localStorage, BroadcastChannel & Server API (all devices)
  const persistTransformers = (newList: Transformer[], broadcast = true) => {
    setTransformers(newList);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newList));
      if (broadcast) {
        if ('BroadcastChannel' in window) {
          const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
          channel.postMessage({ type: 'DB_UPDATED', data: newList, timestamp: Date.now() });
          channel.close();
        }
      }
      // Cross-device server persistence
      saveTransformersApi(newList).then(() => {
        lastSyncTimestamp.current = Date.now();
      });
    } catch (e) {
      console.error('Storage write error', e);
    }
  };

  // Persist accounts
  const persistAccounts = (newAccounts: AccountRecord[]) => {
    setAccounts(newAccounts);
    try {
      localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(newAccounts));
    } catch (e) {
      console.error('Account storage write error', e);
    }
  };

  // Cross-tab broadcast listener (same device tabs)
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (event.data?.type === 'DB_UPDATED' && Array.isArray(event.data.data)) {
            setTransformers(event.data.data);
            showToast('ซิงก์ข้อมูลเรียลไทม์จากระบบเครือข่ายสำเร็จ', 'BROADCAST_SYNC', 'info');
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel error', e);
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setTransformers(parsed);
          }
        } catch {}
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      if (channel) channel.close();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const addAuditLog = (message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const newItem: AuditLogItem = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: 'เมื่อสักครู่',
      message,
      type,
    };
    setAuditLogs(prev => [newItem, ...prev.slice(0, 49)]);
    addAuditLogApi(message, type);
    addAuditLogToFirestore(newItem).catch(() => {});
  };

  // Transformer actions
  const saveTransformer = (record: Partial<Transformer> & { id: string }) => {
    const index = transformers.findIndex(t => t.id === record.id);
    const existing = index >= 0 ? transformers[index] : undefined;
    const kva = record.kva !== undefined ? record.kva : (existing?.kva ?? 100);
    const loadKva = record.loadKva !== undefined ? record.loadKva : (existing?.loadKva ?? 0);
    const percent = kva > 0 ? Math.min(150, Math.round((loadKva / kva) * 100 * 10) / 10) : 0;
    const loadKw = Math.round(loadKva * 0.92);

    let status = record.status || existing?.status || 'normal';
    if (percent > 90) status = 'critical';
    else if (percent > 80) status = 'warning';
    else if (status === 'critical' || status === 'warning') status = 'normal';

    let updated: Transformer[];

    if (index >= 0 && existing) {
      const merged: Transformer = {
        ...existing,
        ...record,
        kva,
        loadKva,
        loadKw,
        percent,
        status,
        note: record.area || existing.note,
      };
      if ('customerCount' in record && record.customerCount === undefined) {
        delete merged.customerCount;
      }
      updated = [...transformers];
      updated[index] = merged;
      persistTransformers(updated);
      saveSingleTransformerApi(record.id, merged);
      saveTransformerToFirestore(merged).catch((e) => console.warn('Firestore save error', e));
      showToast(`ซิงก์ข้อมูลสำเร็จ! อัปเดตข้อมูล ${record.id} เรียบร้อยแล้ว (ซิงก์ทุกอุปกรณ์ทันที)`, 'SCADA_SYNC_OK', 'success');
      addAuditLog(`${record.id}: ปรับปรุงข้อมูลและพิกัดเสร็จสมบูรณ์ (${loadKva} kVA / ${percent}%)`, 'success');
    } else {
      const newTr: Transformer = {
        id: record.id,
        name: record.name || `หม้อแปลง ${record.id}`,
        area: record.area || 'พื้นที่ให้บริการ กฟภ.',
        kva,
        loadKva,
        loadKw,
        percent,
        voltage: record.voltage || '22 kV / 400-230 V',
        pf: record.pf || '0.92 Lag',
        fuse: record.fuse || '25T Type K',
        mccb: record.mccb || '800A 3P 36kA ICS',
        lat: record.lat || '18.3018',
        lng: record.lng || '98.8238',
        poleId: record.poleId || 'PEA-BH-NEW',
        mountType: record.mountType || 'นั่งร้านเสาคู่ H-Beam 12 ม.',
        status,
        note: record.area,
        isNew: true,
        windingTemp: 52.0,
        oilLevel: 95.0,
        altitude: '185 ม.',
      };
      updated = [...transformers, newTr];
      persistTransformers(updated);
      saveSingleTransformerApi(record.id, newTr);
      saveTransformerToFirestore(newTr).catch((e) => console.warn('Firestore save error', e));
      showToast(`เพิ่มหม้อแปลงใหม่ ${record.id} เข้าสู่ระบบและบรอดแคสต์เรียบร้อย!`, 'NEW_RECORD_SYNC', 'success');
      addAuditLog(`${record.id}: บรรจุเข้าฐานข้อมูลหม้อแปลงลูกใหม่ (${kva} kVA)`, 'info');
    }
  };

  const deleteTransformer = (id: string) => {
    const updated = transformers.filter(t => t.id !== id);
    persistTransformers(updated);
    deleteTransformerApi(id);
    deleteTransformerFromFirestore(id).catch((e) => console.warn('Firestore delete error', e));
    if (selectedId === id && updated.length > 0) {
      setSelectedId(updated[0].id);
    }
    showToast(`ลบหม้อแปลง ${id} ออกจากระบบเรียบร้อยแล้ว`, 'RECORD_DELETED', 'warning');
    addAuditLog(`${id}: ถูกปลดออกจากระบบฐานข้อมูลควบคุม กฟภ.`, 'error');
  };

  const resetToDefaults = () => {
    persistTransformers(DEFAULT_TRANSFORMERS);
    resetTransformersApi();
    resetTransformersInFirestore(DEFAULT_TRANSFORMERS).catch((e) => console.warn('Firestore reset error', e));
    setSelectedId(DEFAULT_TRANSFORMERS[0]?.id || 'TR41-001773');
    showToast(`รีเซ็ตฐานข้อมูลหม้อแปลงเป็นค่ามาตรฐานเริ่มต้น กฟภ.บ้านโฮ่ง ทั้งหมด ${DEFAULT_TRANSFORMERS.length} เครื่องแล้ว (ซิงก์ทุกอุปกรณ์)`, 'DB_RESET', 'info');
    addAuditLog(`รีเซ็ตฐานข้อมูลกลางเป็นค่าเริ่มต้น กฟภ.บ้านโฮ่ง ${DEFAULT_TRANSFORMERS.length} เครื่อง`, 'info');
  };

  const triggerSync = () => {
    persistTransformers([...transformers]);
    saveTransformersApi(transformers).then(() => {
      lastSyncTimestamp.current = Date.now();
    });
    for (const item of transformers) {
      saveTransformerToFirestore(item).catch(() => {});
    }
    showToast('⚡ ซิงก์ข้อมูลขึ้นคลาวด์ Firebase และเซิร์ฟเวอร์เรียบร้อย ค่าตรงกันทุกอุปกรณ์ทันที', 'BROADCAST_OK', 'success');
  };

  // Auth actions
  const login = (empid: string, pass: string, otp?: string) => {
    const cleanId = empid.trim();
    if (!cleanId) {
      showToast('กรุณาระบุชื่อผู้ใช้งาน / รหัสเข้าใช้งาน', 'INPUT_REQUIRED', 'error');
      return { success: false, message: 'กรุณาระบุชื่อผู้ใช้งาน / รหัสเข้าใช้งาน' };
    }

    // 1. Super Admin Check: Super9955 / 13579
    if (cleanId.toLowerCase() === 'super9955') {
      if (pass !== '13579') {
        showToast('รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง', 'AUTH_ERROR', 'error');
        return { success: false, message: 'รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' };
      }
      let superAccount = accounts.find(a => a.empid.toLowerCase() === 'super9955');
      if (!superAccount) {
        superAccount = {
          id: 'super-9955',
          empid: 'Super9955',
          name: 'Super Admin (Super9955)',
          role: 'Super Administrator',
          position: 'หัวหน้างานวิศวกรรมระบบสายส่งและหม้อแปลง (ผู้อนุมัติระบบ)',
          dept: 'กฟภ. สำนักงานใหญ่',
          status: 'approved',
          reason: 'ผู้ดูแลระบบสูงสุด มีสิทธิ์เห็นคำสั่งควบคุมการอนุมัติสิทธิ์',
          timeText: 'สิทธิ์ถาวรระดับ Tier-3 Super Admin',
          pass: '13579',
          otp: '13579',
          email: 'superadmin@pea.co.th',
          provider: 'pea',
        };
      }
      localStorage.setItem(SESSION_STATUS_KEY, 'true');
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(superAccount));
      setCurrentUser(superAccount);
      setUserRole('superadmin');
      showToast('ยืนยันตัวตนสำเร็จ เข้าถึงคำสั่งควบคุมการอนุมัติสิทธิ์แล้ว', 'AUTH_GRANTED', 'success');
      addAuditLog('ยืนยันตัวตนสำเร็จ เข้าสู่ระบบจัดการสิทธิ์', 'success');
      return { success: true, message: 'เข้าสู่ระบบสำเร็จ', account: superAccount };
    }

    // 2. Regular Admin Lookup by Username (empid) or Email
    const account = accounts.find(
      a => a.empid.toLowerCase() === cleanId.toLowerCase() || (a.email && a.email.toLowerCase() === cleanId.toLowerCase())
    );

    if (!account) {
      showToast(`ไม่พบชื่อผู้ใช้งาน "${cleanId}" ในระบบ กรุณากดขอสิทธิ์เข้าถึง`, 'AUTH_NOT_FOUND', 'error');
      return { success: false, message: `ไม่พบชื่อผู้ใช้งาน "${cleanId}" ในระบบ กรุณากดขอสิทธิ์เข้าถึง` };
    }

    // Check Approval Status
    if (account.status === 'pending') {
      showToast(`บัญชี "${account.empid}" อยู่ระหว่างรอการอนุมัติสิทธิ์`, 'AUTH_PENDING', 'warning');
      return { success: false, message: `บัญชี "${account.empid}" ยังไม่ได้รับการยืนยันตัวตน กรุณารอการอนุมัติก่อนเข้าใช้งาน`, account };
    }

    if (account.status === 'rejected') {
      showToast(`บัญชี "${account.name}" ถูกระงับสิทธิ์การเข้าใช้งาน`, 'AUTH_REJECTED', 'error');
      return { success: false, message: `คำขอของบัญชีนี้ถูกปฏิเสธ กรุณาติดต่อผู้ดูแลระบบ`, account };
    }

    // Check password if set on account
    if (account.pass && pass && account.pass !== pass) {
      showToast('รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง', 'AUTH_ERROR', 'error');
      return { success: false, message: 'รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง', account };
    }

    // Success login for regular approved admin
    localStorage.setItem(SESSION_STATUS_KEY, 'true');
    localStorage.setItem(SESSION_USER_KEY, JSON.stringify(account));
    setCurrentUser(account);
    setUserRole('admin');

    showToast(`ยินดีต้อนรับ ${account.name} เข้าสู่หน้าแก้ไขคำสั่งต่างๆ`, 'AUTH_GRANTED', 'success');
    addAuditLog(`${account.empid} (${account.name}): ยืนยันตัวตนสำเร็จ เข้าสู่หน้าแก้ไข`, 'success');

    return { success: true, message: 'เข้าสู่ระบบสำเร็จ', account };
  };

  // Google / Gmail Login with First-Time Super Admin Approval Workflow
  const loginWithGoogle = (email: string, name?: string, avatar?: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      showToast('กรุณาระบุที่อยู่อีเมล Gmail ให้ถูกต้อง', 'INVALID_EMAIL', 'error');
      const dummy: AccountRecord = {
        id: 0,
        empid: 'INVALID',
        name: 'Invalid Email',
        role: 'None',
        position: '',
        dept: '',
        status: 'rejected',
        reason: 'อีเมลไม่ถูกต้อง',
        timeText: '',
        pass: '',
        otp: '',
      };
      return {
        success: false,
        status: 'rejected' as const,
        message: 'รูปแบบอีเมลไม่ถูกต้อง กรุณากรอกอีเมล @gmail.com หรือ Google Workspace',
        account: dummy,
      };
    }

    // Check if account is already registered (matched by email or empid)
    const existing = accounts.find(
      a => (a.email && a.email.toLowerCase() === cleanEmail) || a.empid.toLowerCase() === cleanEmail
    );

    if (existing) {
      if (existing.status === 'approved') {
        // Already approved by Super Admin -> Enter immediately without approval!
        localStorage.setItem(SESSION_STATUS_KEY, 'true');
        localStorage.setItem(SESSION_USER_KEY, JSON.stringify(existing));
        setCurrentUser(existing);

        if (existing.role === 'Super Administrator' || existing.empid === 'PEA-SUPERADMIN-01') {
          setUserRole('superadmin');
        } else {
          setUserRole('admin');
        }

        showToast(
          `เข้าสู่ระบบด้วย Gmail (${cleanEmail}) สำเร็จแล้ว! ยินดีต้อนรับ ${existing.name}`,
          'GMAIL_LOGIN_OK',
          'success'
        );
        addAuditLog(`${cleanEmail} (${existing.name}): ซิงก์ล็อกอินผ่าน Gmail สำเร็จ (สิทธิ์อนุมัติแล้ว)`, 'success');

        return {
          success: true,
          status: 'approved' as const,
          message: 'เข้าสู่ระบบสำเร็จ บัญชี Gmail นี้ได้รับอนุมัติจาก Super Admin เรียบร้อยแล้ว',
          account: existing,
        };
      }

      if (existing.status === 'pending') {
        showToast(
          `บัญชี Gmail (${cleanEmail}) อยู่ระหว่างรอ Super Admin อนุมัติครั้งแรก`,
          'AUTH_PENDING',
          'warning'
        );
        return {
          success: false,
          status: 'pending' as const,
          message: 'บัญชี Gmail นี้อยู่ระหว่างรอการอนุมัติครั้งแรกจาก Super Admin เมื่อได้รับการอนุมัติแล้ว ครั้งต่อไปจะเข้าได้ทันที',
          account: existing,
        };
      }

      if (existing.status === 'rejected') {
        showToast(`บัญชี Gmail (${cleanEmail}) ถูกระงับสิทธิ์การใช้งาน`, 'AUTH_REJECTED', 'error');
        return {
          success: false,
          status: 'rejected' as const,
          message: 'บัญชีนี้ถูกปฏิเสธหรือระงับสิทธิ์การเข้าใช้งาน กรุณาติดต่อ Super Admin',
          account: existing,
        };
      }
    }

    // FIRST-TIME LOGIN WITH THIS GMAIL:
    // Create new account with status = 'pending' (requires Super Admin approval on first login)
    const username = cleanEmail.split('@')[0];
    const formattedName = name || username.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const newAccount: AccountRecord = {
      id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      empid: `GMAIL-${username.toUpperCase().slice(0, 10)}`,
      email: cleanEmail,
      name: formattedName,
      role: 'Transformer Editor',
      position: 'วิศวกรประจำเขต (เข้าสู่ระบบด้วย Gmail SSO)',
      dept: 'กฟภ. การไฟฟ้าส่วนภูมิภาค (ระบบคลาวด์ Google Workspace)',
      status: 'pending', // <--- Requires Super Admin approval on first login!
      reason: 'เข้าสู่ระบบครั้งแรกผ่านบัญชี Gmail รอการอนุมัติสิทธิ์จาก Super Admin เมื่ออนุมัติแล้วครั้งต่อไปจะเข้าได้อัตโนมัติ',
      timeText: `ล็อกอินครั้งแรกเมื่อสักครู่ (${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })})`,
      pass: 'GOOGLE_OAUTH_TOKEN',
      otp: 'G-AUTH',
      provider: 'google',
      avatar: avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanEmail)}`,
    };

    const updated = [newAccount, ...accounts];
    persistAccounts(updated);
    saveAccountApi(newAccount);
    saveAccountToFirestore(newAccount).catch(() => {});

    showToast(
      `ลงทะเบียน Gmail (${cleanEmail}) สำเร็จ! ระบบส่งคำขอไปยัง Super Admin เพื่ออนุมัติครั้งแรกเรียบร้อย`,
      'GMAIL_FIRST_PENDING',
      'warning'
    );
    addAuditLog(`${cleanEmail}: เข้าใช้งานครั้งแรกผ่าน Gmail ระบบส่งคำขอรอ Super Admin อนุมัติ`, 'warning');

    return {
      success: false,
      status: 'pending' as const,
      message: 'เข้าสู่ระบบครั้งแรกสำเร็จ! บัญชีของคุณถูกส่งเข้าคิวรอ Super Admin อนุมัติครั้งแรก เมื่อได้รับการอนุมัติแล้ว ในครั้งต่อไปจะสามารถเข้าใช้งานได้ทันที',
      account: newAccount,
    };
  };

  const logout = () => {
    localStorage.removeItem(SESSION_STATUS_KEY);
    localStorage.removeItem(SESSION_USER_KEY);
    setCurrentUser(null);
    setUserRole('guest');
    showToast('ออกจากระบบเรียบร้อย สิ้นสุด Session แล้ว', 'LOGOUT_OK', 'info');
    addAuditLog('ผู้ดูแลระบบออกจากระบบ สิ้นสุดการทำงาน Session', 'info');
  };

  const switchRole = (role: UserRole) => {
    setUserRole(role);
    if (role === 'guest') {
      logout();
    } else if (role === 'admin') {
      const adminAcc = accounts.find(a => a.empid === 'PEA-108842') || accounts[0];
      setCurrentUser(adminAcc);
      localStorage.setItem(SESSION_STATUS_KEY, 'true');
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(adminAcc));
      showToast('สลับเข้าสู่โหมด Admin (นายสมศักดิ์ มั่นคง)', 'ROLE_SWITCHED', 'success');
    } else if (role === 'superadmin') {
      const superAcc = accounts.find(a => a.empid === 'PEA-SUPERADMIN-01') || accounts[3];
      setCurrentUser(superAcc);
      localStorage.setItem(SESSION_STATUS_KEY, 'true');
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(superAcc));
      showToast('สลับเข้าสู่โหมด Super Admin (นายช่างวิศวกรอาวุโส)', 'ROLE_SWITCHED', 'success');
    }
  };

  const approveRequest = (id: string | number) => {
    const timeText = `อนุมัติโดย Super Admin เมื่อสักครู่ (${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })})`;
    const approvedAt = new Date().toISOString();
    const approvedBy = 'นายช่างวิศวกรอาวุโส (Super Admin)';
    const updated = accounts.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status: 'approved' as const,
          timeText,
          approvedAt,
          approvedBy,
        };
      }
      return a;
    });
    persistAccounts(updated);
    updateAccountApi(id, { status: 'approved', timeText, approvedAt, approvedBy });
    updateAccountInFirestore(id, { status: 'approved', timeText, approvedAt, approvedBy }).catch(() => {});
    const target = updated.find(a => a.id === id);
    showToast(`อนุมัติสิทธิ์ให้ "${target?.name}" (${target?.email || target?.empid}) สำเร็จแล้ว! สามารถเข้าใช้งานได้ทันที`, 'REQUEST_APPROVED', 'success');
    addAuditLog(`Super Admin อนุมัติสิทธิ์ให้ ${target?.email || target?.empid} (${target?.name})`, 'success');
  };

  const rejectRequest = (id: string | number) => {
    const timeText = `ปฏิเสธคำขอเมื่อสักครู่ (${new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })})`;
    const updated = accounts.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status: 'rejected' as const,
          timeText,
        };
      }
      return a;
    });
    persistAccounts(updated);
    updateAccountApi(id, { status: 'rejected', timeText });
    updateAccountInFirestore(id, { status: 'rejected', timeText }).catch(() => {});
    const target = updated.find(a => a.id === id);
    showToast(`ปฏิเสธคำขอของ "${target?.name}" เรียบร้อยแล้ว`, 'REQUEST_REJECTED', 'warning');
    addAuditLog(`Super Admin ปฏิเสธคำขอของ ${target?.empid} (${target?.name})`, 'warning');
  };

  const temporaryGrant = (id: string | number) => {
    const timeText = 'อนุมัติชั่วคราว 24 ชั่วโมง (Auto-expire)';
    const updated = accounts.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status: 'approved' as const,
          timeText,
        };
      }
      return a;
    });
    persistAccounts(updated);
    updateAccountApi(id, { status: 'approved', timeText });
    updateAccountInFirestore(id, { status: 'approved', timeText }).catch(() => {});
    const target = updated.find(a => a.id === id);
    showToast(`อนุมัติสิทธิ์ชั่วคราว (24 ชม.) ให้ "${target?.name}" สำเร็จ`, 'TEMP_GRANT_OK', 'info');
    addAuditLog(`อนุมัติสิทธิ์ชั่วคราว (24h) ให้ ${target?.empid} (${target?.name})`, 'info');
  };

  const revokeAccess = (id: string | number) => {
    const timeText = 'เพิกถอนสิทธิ์การใช้งานโดย Super Admin';
    const updated = accounts.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status: 'rejected' as const,
          timeText,
        };
      }
      return a;
    });
    persistAccounts(updated);
    updateAccountApi(id, { status: 'rejected', timeText });
    updateAccountInFirestore(id, { status: 'rejected', timeText }).catch(() => {});
    const target = updated.find(a => a.id === id);
    showToast(`เพิกถอนสิทธิ์ของ "${target?.name}" สำเร็จ ระบบตัดการเชื่อมต่อทันที`, 'ACCESS_REVOKED', 'warning');
    addAuditLog(`เพิกถอนสิทธิ์ของ ${target?.empid} (${target?.name})`, 'error');
  };

  const submitRequest = (data: Omit<AccountRecord, 'id' | 'status' | 'timeText' | 'pass' | 'otp'> & { pass?: string; otp?: string }) => {
    const newAccount: AccountRecord = {
      ...data,
      id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      status: 'pending',
      timeText: 'ยื่นคำขอเมื่อสักครู่ • รอการอนุมัติสิทธิ์',
      pass: data.pass || '123456',
      otp: data.otp || '784912',
    };
    const updated = [newAccount, ...accounts];
    persistAccounts(updated);
    saveAccountApi(newAccount);
    saveAccountToFirestore(newAccount).catch(() => {});
    showToast(`ส่งคำขอสิทธิ์สำหรับ "${data.name}" (${data.empid}) สำเร็จ รอการอนุมัติสิทธิ์`, 'REQUEST_SUBMITTED', 'info');
    addAuditLog(`${data.empid} (${data.name}) ยื่นขอสิทธิ์เข้าใช้งาน`, 'info');
  };

  // Aggregated metrics computation
  const selectedTransformer = transformers.find(t => t.id === selectedId) || transformers[0];

  const total = transformers.length;
  let normal = 0, warning = 0, critical = 0;
  let totalKva = 0, totalActiveKva = 0;

  transformers.forEach(t => {
    totalKva += t.kva;
    totalActiveKva += t.loadKva;
    if (t.percent > 90 || t.status === 'critical') critical++;
    else if (t.percent > 80 || t.status === 'warning') warning++;
    else normal++;
  });

  const totalMva = (totalKva / 1000).toFixed(1);
  const avgLoadPercent = totalKva > 0 ? Math.round((totalActiveKva / totalKva) * 100) : 0;
  const activeMw = ((totalActiveKva * 0.90) / 1000).toFixed(2);

  const metrics = {
    total,
    normal,
    warning,
    critical,
    totalKva,
    totalActiveKva,
    totalMva,
    avgLoadPercent,
    activeMw,
  };

  return (
    <TransformerContext.Provider
      value={{
        transformers,
        selectedId,
        setSelectedId,
        selectTransformer,
        selectedTransformer,
        activeTab,
        setActiveTab,
        userRole,
        setUserRole,
        currentUser,
        accounts,
        auditLogs,
        toast,
        showToast,
        hideToast,
        saveTransformer,
        deleteTransformer,
        resetToDefaults,
        login,
        loginWithGoogle,
        logout,
        switchRole,
        approveRequest,
        rejectRequest,
        temporaryGrant,
        revokeAccess,
        submitRequest,
        addAuditLog,
        triggerSync,
        lineCutouts,
        selectedLineCutoutId,
        setSelectedLineCutoutId,
        updateLineCutout,
        saveLineCutout,
        reassignTransformerLineCutout,
        lineCutoutRecords,
        saveLineCutoutRecord,
        deleteLineCutoutRecord,
        quickFieldLogs,
        saveQuickFieldLog,
        deleteQuickFieldLog,
        approveQuickFieldLog,
        rejectQuickFieldLog,
        latestPublicAlert,
        dismissPublicAlert,
        isApprovalModalOpen,
        setIsApprovalModalOpen,
        openApprovalModal,
        approvalModalInitialTab,
        pendingQuickFieldLogsCount,
        rejectedQuickFieldLogsCount,
        isLoginModalOpen,
        setIsLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        loginModalTargetRole,
        userLocation,
        setUserLocation,
        isLocating,
        locateUser,
        isNearbyModalOpen,
        setIsNearbyModalOpen,
        openNearbyModal,
        inspections,
        selectedInspectionId,
        setSelectedInspectionId,
        saveInspection,
        deleteInspection,
        resetInspections,
        createInspectionForTransformer,
        transformerIncidents,
        saveTransformerIncident,
        deleteTransformerIncident,
        getIncidentsForTransformer,
        getActiveMismatchNotice,
        isIncidentModalOpen,
        setIsIncidentModalOpen,
        incidentTargetTransformerId,
        setIncidentTargetTransformerId,
        editingIncident,
        setEditingIncident,
        openIncidentModalForTransformer,
        metrics,
      }}
    >
      {children}
    </TransformerContext.Provider>
  );
};

export const useTransformers = () => {
  const context = useContext(TransformerContext);
  if (!context) {
    throw new Error('useTransformers must be used within a TransformerProvider');
  }
  return context;
};
