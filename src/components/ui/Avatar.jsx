import React from 'react';

const SIZES = {
  sm: 'w-8 h-8 text-xs rounded-xl',
  md: 'w-10 h-10 text-sm rounded-xl',
  lg: 'w-12 h-12 text-base rounded-2xl',
};

const STATUS_DOT = {
  Online: 'bg-[#22C55E]',
  Busy: 'bg-[#F59E0B]',
  Offline: 'bg-slate-400',
};

export function Avatar({ initials, name, status, size = 'md', className = '' }) {
  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        aria-label={name || initials}
        className={`${SIZES[size] || SIZES.md} bg-[#2563EB]/10 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400 font-heading font-bold flex items-center justify-center`}
      >
        {initials}
      </div>
      {status && (
        <span
          title={status}
          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 ${
            STATUS_DOT[status] || STATUS_DOT.Offline
          }`}
        />
      )}
    </div>
  );
}
