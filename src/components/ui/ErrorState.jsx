import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({
  title = 'Unable to load data',
  description = 'An error occurred while communicating with FleetFlow telemetry.',
  onRetry,
}) {
  return (
    <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
      <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/40 text-[#EF4444] flex items-center justify-center mb-3">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-heading font-bold text-[#0F172A] dark:text-white">
        {title}
      </h3>
      <p className="text-xs text-[#64748B] mt-1 max-w-sm">{description}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RotateCcw className="w-3.5 h-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}
