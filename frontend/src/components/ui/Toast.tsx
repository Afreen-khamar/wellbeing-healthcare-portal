import { CheckCircle2, X } from 'lucide-react';
import { usePreviewStore } from '../../context/PreviewStoreContext';

export function Toast() {
  const { toastMessage, dismissToast } = usePreviewStore();

  if (!toastMessage) return null;

  return (
    <div className="no-print fixed bottom-20 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 lg:bottom-6 lg:left-auto lg:right-6 lg:translate-x-0">
      <div
        role="status"
        className="flex items-center gap-2.5 rounded-[14px] border border-brand/20 bg-brand-deep px-4 py-3 text-sm font-medium text-white shadow-lg"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-lavender" />
        <span className="flex-1">{toastMessage}</span>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
