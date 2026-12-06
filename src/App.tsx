import { useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { TopNavbar } from './components/layout/TopNavbar';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { ToastContainer } from './components/common/ToastContainer';
import { SkeletonDashboard } from './components/common/SkeletonCard';
import { DashboardPage } from './pages/DashboardPage';
import { WaterMonitoringPage } from './pages/WaterMonitoringPage';
import { FiltrationSystemPage } from './pages/FiltrationSystemPage';
import { AIIntelligencePage } from './pages/AIIntelligencePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { HistoryPage } from './pages/HistoryPage';
import { DeviceManagementPage } from './pages/DeviceManagementPage';
import { SettingsPage } from './pages/SettingsPage';
import { useAquaSentinel } from './hooks/useAquaSentinel';

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const {
    activePage,
    navigateTo,
    isLoadingView,
    operationMode,
    switchOperationMode,
    controlMode,
    changeControlMode,
    pumpRunning,
    startFiltration,
    requestStopFiltration,
    confirmStopFiltration,
    confirmStopPumpOpen,
    setConfirmStopPumpOpen,
    surgeActive,
    setSurgeActive,
    simulatedAnomalyMode,
    setSimulatedAnomalyMode,
    currentSnapshot,
    liveAwaitingPacket,
    liveSeries,
    historicalRecords,
    stages,
    historyLogs,
    notifications,
    markAllNotificationsRead,
    clearNotifications,
    toasts,
    pushToast,
    dismissToast,
    geminiAvailable,
    isAnalyzing,
    analysisNotice,
    latestAnalysis,
    runAnalysis,
    mqttConfig,
    setMqttConfig,
    mqttStatus,
    mqttStatusMessage,
    connectLiveMqtt,
    disconnectMqtt,
    deviceInfo,
    settings,
    setSettings,
    resetSimulationData,
  } = useAquaSentinel();

  const renderPage = () => {
    if (isLoadingView) {
      return <SkeletonDashboard />;
    }

    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardPage
            snapshot={currentSnapshot}
            liveSeries={liveSeries}
            stages={stages}
            historyLogs={historyLogs}
            operationMode={operationMode}
            mqttStatus={mqttStatus}
            liveAwaitingPacket={liveAwaitingPacket}
            onNavigate={navigateTo}
          />
        );
      case 'monitoring':
        return (
          <WaterMonitoringPage
            snapshot={currentSnapshot}
            liveSeries={liveSeries}
            operationMode={operationMode}
          />
        );
      case 'filtration':
        return (
          <FiltrationSystemPage
            stages={stages}
            snapshot={currentSnapshot}
            pumpRunning={pumpRunning}
            controlMode={controlMode}
            operationMode={operationMode}
            surgeActive={surgeActive}
            onStartFiltration={startFiltration}
            onRequestStopFiltration={requestStopFiltration}
            onChangeControlMode={changeControlMode}
            onToggleSurge={() => setSurgeActive((prev) => !prev)}
          />
        );
      case 'intelligence':
        return (
          <AIIntelligencePage
            analysis={latestAnalysis}
            isAnalyzing={isAnalyzing}
            geminiAvailable={geminiAvailable}
            analysisNotice={analysisNotice}
            operationMode={operationMode}
            simulatedAnomalyMode={simulatedAnomalyMode}
            onToggleSimulatedAnomaly={() => setSimulatedAnomalyMode((prev) => !prev)}
            onRunAnalysis={runAnalysis}
          />
        );
      case 'analytics':
        return (
          <AnalyticsPage
            records={historicalRecords}
            onExportSuccess={(count) =>
              pushToast({
                title: 'CSV Diekspor',
                description: `Berhasil mengunduh ${count} baris data telemetri kualitas air.`,
                variant: 'success',
              })
            }
          />
        );
      case 'history':
        return <HistoryPage logs={historyLogs} />;
      case 'devices':
        return (
          <DeviceManagementPage
            deviceInfo={deviceInfo}
            snapshot={currentSnapshot}
            operationMode={operationMode}
            mqttConfig={mqttConfig}
            mqttStatus={mqttStatus}
            mqttStatusMessage={mqttStatusMessage}
            onConnectMqtt={connectLiveMqtt}
            onDisconnectMqtt={disconnectMqtt}
            onSwitchMode={switchOperationMode}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            settings={settings}
            mqttConfig={mqttConfig}
            operationMode={operationMode}
            onUpdateSettings={setSettings}
            onUpdateMqttConfig={setMqttConfig}
            onSwitchMode={switchOperationMode}
            onResetSimulationData={resetSimulationData}
            onNotifySaved={(section) =>
              pushToast({
                title: `${section} Disimpan`,
                description: 'Preferensi AquaSentinel AI berhasil diperbarui.',
                variant: 'success',
              })
            }
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F3F8FC] text-[#071B35] dark:bg-[#061326] dark:text-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={navigateTo}
        operationMode={operationMode}
        onSwitchMode={switchOperationMode}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          activePage={activePage}
          operationMode={operationMode}
          mqttStatus={mqttStatus}
          notifications={notifications}
          onMarkAllRead={markAllNotificationsRead}
          onClearNotifications={clearNotifications}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenProfileSettings={() => navigateTo('settings')}
          profile={settings.profile}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {renderPage()}
        </main>
      </div>

      {/* Mandatory Confirmation Dialog Before Stopping Pump */}
      <ConfirmDialog
        open={confirmStopPumpOpen}
        title="Hentikan Pompa Air DC?"
        description="Menghentikan pompa sirkulasi DC akan menjeda aliran air di seluruh empat tahap filtrasi. Konfirmasikan jika Anda bermaksud menjeda filtrasi aktif."
        confirmLabel="Hentikan Pompa"
        cancelLabel="Tetap Jalankan"
        danger
        onConfirm={confirmStopFiltration}
        onCancel={() => setConfirmStopPumpOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
