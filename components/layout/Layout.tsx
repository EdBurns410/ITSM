import React from 'react';
import { Logo } from '../ui/Logo';
import { useDiagnostic } from '../../context/DiagnosticContext';

export const Layout = ({ children }: { children: React.ReactNode }) => {
  const { config } = useDiagnostic();
  
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo className="h-10" />
            <div className="hidden md:block h-6 w-px bg-slate-200"></div>
            <span className="hidden md:block text-sm font-medium text-slate-500 uppercase tracking-wider">
              {config.name}
            </span>
          </div>
        </div>
      </header>
      <main className="flex-grow">
        {children}
      </main>
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-6 text-center text-slate-400 text-sm">
          &copy; {new Date().getFullYear()} UnifiedPraxis. All rights reserved.
        </div>
      </footer>
    </div>
  );
};