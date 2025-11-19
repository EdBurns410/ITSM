import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Activity, ShieldCheck, Settings, ArrowRight } from 'lucide-react';

export const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
          Unified Service Management Diagnostics
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto">
          Assess your operational maturity, identify gaps, and build a roadmap for transformation with our standardized assessment framework.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {/* Observability Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden hover:shadow-2xl transition-shadow group">
          <div className="h-2 bg-up-blue"></div>
          <div className="p-8">
            <div className="w-14 h-14 bg-up-blue-light rounded-xl flex items-center justify-center mb-6 text-up-blue">
              <Activity size={32} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">Observability</h3>
            <p className="text-slate-600 mb-8 leading-relaxed">
              Evaluate your monitoring capabilities across MELT signals, maturity layers, and business outcomes to ensure system reliability.
            </p>
            <Button onClick={() => navigate('/survey')} className="w-full justify-between group-hover:bg-blue-700">
              Start Assessment <ArrowRight size={18} />
            </Button>
          </div>
        </div>

        {/* ITSM Card (Placeholder) */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden opacity-60">
          <div className="h-2 bg-up-green"></div>
          <div className="p-8">
            <div className="w-14 h-14 bg-up-green-light rounded-xl flex items-center justify-center mb-6 text-up-green">
              <ShieldCheck size={32} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">ITSM</h3>
            <p className="text-slate-600 mb-8 leading-relaxed">
              Assess your Service Management practices including Incident, Problem, and Change management workflows.
            </p>
            <Button variant="outline" disabled className="w-full cursor-not-allowed">
              Coming Soon
            </Button>
          </div>
        </div>

        {/* Automation Card (Placeholder) */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden opacity-60">
          <div className="h-2 bg-up-orange"></div>
          <div className="p-8">
            <div className="w-14 h-14 bg-up-orange-light rounded-xl flex items-center justify-center mb-6 text-up-orange">
              <Settings size={32} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">Automation</h3>
            <p className="text-slate-600 mb-8 leading-relaxed">
              Analyze your automation footprint to reduce toil, improve consistency, and accelerate delivery velocity.
            </p>
            <Button variant="outline" disabled className="w-full cursor-not-allowed">
              Coming Soon
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};