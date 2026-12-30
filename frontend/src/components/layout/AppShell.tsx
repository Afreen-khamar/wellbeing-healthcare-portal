import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { usePreviewStore } from '../../context/PreviewStoreContext';
import { Button } from '../ui/Button';
import { LoadingState } from '../ui/EmptyState';
import { Toast } from '../ui/Toast';
import { AppHeader } from './AppHeader';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  children: React.ReactNode;
  showBack?: boolean;
  backTo?: string;
}

export function AppShell({ children, showBack = false, backTo }: AppShellProps) {
  const { isLoadingData, dataError, refreshAllData } = usePreviewStore();

  return (
    <div className="min-h-screen bg-lavender-muted/60 lg:bg-surface-subtle">
      <Sidebar />

      <div className="flex min-h-screen flex-col lg:pl-[276px]">
        <AppHeader showBack={showBack} backTo={backTo} />

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 lg:max-w-[1200px] lg:px-8 lg:pb-12 lg:pt-7">
          {dataError && (
            <div
              role="alert"
              className="no-print mb-5 flex flex-col gap-3 rounded-[14px] border border-danger-bg bg-danger-bg/70 px-4 py-3 text-sm text-danger-text sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="font-medium">{dataError}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void refreshAllData();
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </Button>
            </div>
          )}

          {isLoadingData ? (
            <LoadingState label="Loading workspace data..." />
          ) : (
            children
          )}
        </main>
      </div>

      <BottomNav />
      <Toast />
    </div>
  );
}
