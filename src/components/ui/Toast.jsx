import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const ICONS = {
  success: <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />,
  danger: <AlertCircle className="w-4 h-4 text-[#EF4444]" />,
  warning: <AlertCircle className="w-4 h-4 text-[#F59E0B]" />,
  info: <Info className="w-4 h-4 text-[#06B6D4]" />,
};

export function ToastContainer() {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 p-3.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-elevated animate-slideUp"
        >
          <div className="mt-0.5 shrink-0">{ICONS[toast.type] || ICONS.info}</div>
          <div className="flex-1 min-w-0">
            {toast.title && (
              <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
                {toast.title}
              </p>
            )}
            <p className="text-xs text-[#64748B] dark:text-slate-300 mt-0.5">
              {toast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-white p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
