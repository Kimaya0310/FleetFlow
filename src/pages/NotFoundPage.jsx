import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation, ArrowLeft } from 'lucide-react';
import { ROUTES } from '../constants/routes';
import { Button } from '../components/ui/Button';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-12 h-12 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center mb-4">
        <Navigation className="w-6 h-6" />
      </div>
      <p className="text-xs font-mono font-semibold uppercase tracking-widest text-[#2563EB]">
        404 • Route Not Found
      </p>
      <h1 className="text-2xl sm:text-3xl font-heading font-bold text-[#0F172A] dark:text-white mt-2">
        This dispatch route doesn&apos;t exist
      </h1>
      <p className="text-sm text-[#64748B] mt-2 max-w-md">
        The page you requested could not be located in the FleetFlow Operations Console.
      </p>
      <Button className="mt-6" onClick={() => navigate(ROUTES.ROOT)}>
        <ArrowLeft className="w-4 h-4" />
        Return to Console
      </Button>
    </div>
  );
}
