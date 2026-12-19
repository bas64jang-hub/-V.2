import React, { Component, useState, useEffect } from 'react';
import { TransformerProvider, useTransformers } from './context/TransformerContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MobileNavBar } from './components/MobileNavBar';
import { Toast } from './components/Toast';
import { LandingView } from './components/LandingView';
import { DashboardView } from './components/DashboardView';
import { DetailView } from './components/DetailView';
import { FuseCalculatorView } from './components/FuseCalculatorView';
import { AdminView } from './components/AdminView';
import { InspectionModuleView } from './components/InspectionModuleView';
import { NearbyTransformersModal } from './components/NearbyTransformersModal';
import { IncidentHistoryView } from './components/IncidentHistoryView';
import { ReliabilityView } from './components/ReliabilityView';
import { TransformerIncidentModal } from './components/TransformerIncidentModal';
import { FieldLogApprovalModal } from './components/FieldLogApprovalModal';
import { AuthLoginModal } from './components/AuthLoginModal';

const MainContent: React.FC = () => {
  const {
    activeTab,
    isApprovalModalOpen,
    setIsApprovalModalOpen,
    approvalModalInitialTab,
    isLoginModalOpen,
    closeLoginModal,
    loginModalTargetRole,
  } = useTransformers();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Automatically scroll to top whenever the active view/tab changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [activeTab]);

  // If in landing portal mode, show full-screen landing view matching the prompt's design
  if (activeTab === 'landing') {
    return (
      <div className="min-h-screen bg-[#f4f7f5] text-slate-900 font-sans">
        <Toast />
        <NearbyTransformersModal />
        <TransformerIncidentModal />
        <FieldLogApprovalModal
          isOpen={isApprovalModalOpen}
          onClose={() => setIsApprovalModalOpen(false)}
          initialTab={approvalModalInitialTab}
        />
        <AuthLoginModal
          isOpen={isLoginModalOpen}
          onClose={closeLoginModal}
          initialRole={loginModalTargetRole}
        />
        <LandingView />
      </div>
    );
  }

  const renderActiveView = () => (
    <>
      {activeTab === 'dashboard' && <DashboardView />}
      {activeTab === 'linecutout' && <DashboardView initialSubTab="linecutout" />}
      {activeTab === 'incidents' && <IncidentHistoryView />}
      {activeTab === 'reliability' && <ReliabilityView />}
      {activeTab === 'inspection' && <InspectionModuleView />}
      {activeTab === 'detail' && <DetailView />}
      {activeTab === 'calculator' && <FuseCalculatorView />}
      {activeTab === 'admin' && <AdminView />}
    </>
  );

  return (
    <div className="min-h-screen bg-[#f6f8f7] flex flex-col text-slate-900 font-sans selection:bg-emerald-100 selection:text-emerald-900 overflow-x-clip">
      <Toast />
      <NearbyTransformersModal />
      <TransformerIncidentModal />
      <FieldLogApprovalModal
        isOpen={isApprovalModalOpen}
        onClose={() => setIsApprovalModalOpen(false)}
        initialTab={approvalModalInitialTab}
      />
      <AuthLoginModal
        isOpen={isLoginModalOpen}
        onClose={closeLoginModal}
        initialRole={loginModalTargetRole}
      />
      <Header mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />

      <main className="flex-1 max-w-[1440px] w-full mx-auto pt-[56px] lg:pt-[64px] pb-24 lg:pb-10 px-3 sm:px-5 lg:px-6 xl:px-8 flex flex-col lg:flex-row gap-4 lg:gap-6">
        {/* Navigation Sidebar */}
        <Sidebar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />

        {/* Dynamic View Display */}
        <div className="flex-1 min-w-0 w-full flex flex-col py-3.5 sm:py-5 lg:py-6">
          {renderActiveView()}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <MobileNavBar />

      {/* Clean Minimal Footer */}
      <footer className="w-full bg-white border-t border-slate-200 py-4 px-4 sm:px-8 text-xs sm:text-[13px] text-slate-600 mt-auto hidden lg:block">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="truncate max-w-2xl">
            ระบบตรวจสอบและแสดงตำแหน่งอุปกรณ์ป้องกันในระบบจำหน่ายไฟฟ้าผ่านเว็บไซต์ : กรณีศึกษาตำบลป่าพลู อำเภอบ้านโฮ่ง จังหวัดลำพูน
          </span>
          <div className="flex items-center gap-2 text-slate-500 shrink-0 whitespace-nowrap">
            <span>มหาวิทยาลัยราชมงคลล้านนา ลำปาง (RMUTL)</span>
            <span aria-hidden="true">·</span>
            <span>กฟภ.บ้านโฮ่ง จ.ลำพูน</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: ErrorBoundaryProps;
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด' };
  }

  componentDidCatch(error: Error) {
    console.error('AppErrorBoundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f6f8f7] flex items-center justify-center p-6 text-slate-900">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center flex flex-col gap-3 shadow-sm">
            <h1 className="text-lg font-bold text-slate-900">ไม่สามารถแสดงผลหน้านี้ได้ชั่วคราว</h1>
            <p className="text-sm text-slate-600">{this.state.message}</p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="h-10 px-4 rounded-xl bg-[#006948] hover:bg-[#005238] text-white text-sm font-semibold cursor-pointer"
              >
                โหลดหน้าเว็บใหม่
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.clear();
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium cursor-pointer"
              >
                ล้างแคชและโหลดใหม่
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <TransformerProvider>
        <MainContent />
      </TransformerProvider>
    </AppErrorBoundary>
  );
}

