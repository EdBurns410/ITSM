import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDiagnostic } from '../context/DiagnosticContext';
import { Button } from '../components/ui/Button';
import { RAG_COLORS, RAG_BG_COLORS, SCORING_THRESHOLDS } from '../constants';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  Cell, PieChart, Pie
} from 'recharts';
import { FileSpreadsheet, CheckCircle, AlertTriangle, XCircle, Loader2, Printer, RotateCcw } from 'lucide-react';
import * as XLSX from 'xlsx';

export const Dashboard = () => {
  const { result, resetDiagnostic, config, answers } = useDiagnostic();
  const navigate = useNavigate();
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    if (!result) navigate('/');
  }, [result, navigate]);

  if (!result) return null;

  const getRagColor = (score: number) => {
    if (score <= SCORING_THRESHOLDS.Red) return RAG_COLORS.Red;
    if (score <= SCORING_THRESHOLDS.Amber) return RAG_COLORS.Amber;
    return RAG_COLORS.Green;
  };

  // Calculate Completeness excluding N/A
  const countNA = answers.filter(a => a.rag === 'N/A').length;
  const countApplicable = config.questions.length - countNA;
  const countAnsweredReal = answers.filter(a => a.rag !== 'N/A').length;
  const overallCompletenessPct = countApplicable === 0 ? 0 : Math.round((countAnsweredReal / countApplicable) * 100);

  // Prepare Data for Charts
  const ragDistributionData = Object.entries(result.ragCounts).map(([name, value]) => ({ name, value }));
  
  const maturityData = result.byLayer.map(item => ({
    subject: item.name,
    score: item.score,
    completeness: item.completeness,
    fullMark: 100
  }));

  // Condensed height for Web View
  const outcomeChartHeight = Math.max(250, result.byOutcome.length * 35);

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    // --- Sheet 1: Executive Summary ---
    const summaryHeaders = ["Metric / Category", "Score %", "Completeness %", "Status", "Completed Questions", "Total Questions"];
    const summaryRows = [];
    
    // Overall
    summaryRows.push(["OVERALL MATURITY", `${result.overallScore}%`, `${overallCompletenessPct}%`, result.overallRag, countAnsweredReal, countApplicable]);
    summaryRows.push(["", "", "", "", "", ""]); // Spacer
    
    // Maturity Layers
    summaryRows.push(["MATURITY LAYER", "", "", "", "", ""]);
    result.byLayer.forEach(l => {
        summaryRows.push([l.name, `${l.score}%`, `${l.completeness}%`, l.rag, l.answeredQuestions, l.totalQuestions]);
    });
    summaryRows.push(["", "", "", "", "", ""]);

    // Business Outcomes
    summaryRows.push(["BUSINESS OUTCOME", "", "", "", "", ""]);
    result.byOutcome.forEach(o => {
        summaryRows.push([o.name, `${o.score}%`, `${o.completeness}%`, o.rag, o.answeredQuestions, o.totalQuestions]);
    });

    const wsSummary = XLSX.utils.aoa_to_sheet([summaryHeaders, ...summaryRows]);
    wsSummary['!cols'] = [{ wch: 35 }, { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, "Executive Summary");

    // --- Sheet 2: Detailed Assessment ---
    const detailHeaders = ["Maturity Layer", "Topic", "Business Outcome", "Question", "What", "Why", "Who", "Signal", "RAG Score", "Score Val", "Comments"];
    const detailRows = config.questions.map(q => {
        const ans = answers.find(a => a.questionId === q.id);
        const rag = ans?.rag || 'N/A';
        let numericScore = 0;
        if (rag === 'Red') numericScore = 1;
        if (rag === 'Amber') numericScore = 2;
        if (rag === 'Green') numericScore = 3;
        
        return [q.maturityLayer, q.topic, q.businessOutcome, q.text, q.what, q.why, q.who, q.signalType, rag, numericScore, ans?.comment || ''];
    });

    const wsDetails = XLSX.utils.aoa_to_sheet([detailHeaders, ...detailRows]);
    wsDetails['!cols'] = [{ wch: 15 }, { wch: 30 }, { wch: 30 }, { wch: 60 }, { wch: 40 }, { wch: 40 }, { wch: 20 }, { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 50 }];
    XLSX.utils.book_append_sheet(wb, wsDetails, "Detailed Assessment");

    XLSX.writeFile(wb, `UnifiedPraxis_Assessment_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleExportPDF = async () => {
    setIsGeneratingPdf(true);
    
    // Wait for the overlay to render and charts to stabilize
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const element = document.getElementById('pdf-report-container');
    
    if (!element) {
        console.error('PDF Element not found');
        setIsGeneratingPdf(false);
        return;
    }

    const opt = {
      margin: 0,
      filename: `UnifiedPraxis_Report_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg', quality: 1 },
      html2canvas: { 
          scale: 2, 
          useCORS: true, 
          logging: false,
          scrollY: 0,
      },
      jsPDF: { unit: 'pt', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    try {
        // @ts-ignore
        if (window.html2pdf) {
            // @ts-ignore
            await window.html2pdf().set(opt).from(element).save();
        } else {
            alert('PDF generation library not ready. Please check connection.');
        }
    } catch (err) {
        console.error('PDF generation failed:', err);
        alert('Failed to generate PDF.');
    } finally {
        setIsGeneratingPdf(false);
    }
  };

  const renderHeatmapGrid = (layer: string) => {
      const items = result.heatmap.filter(h => h.dimension === layer);
      if (items.length === 0) return null;
      
      return (
          <div className="mb-6 break-inside-avoid">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 pb-1 border-b border-slate-200 flex justify-between">
                {layer} <span className="text-slate-400 font-normal">{items.length}</span>
              </h4>
              <div className="grid grid-cols-1 gap-2">
                  {items.map((item, idx) => (
                      <div key={idx} className="flex items-center p-2 rounded border border-slate-100 text-xs" 
                           style={{ backgroundColor: RAG_BG_COLORS[item.rag] }}>
                          <div className={`w-2.5 h-2.5 rounded-full mr-2 flex-shrink-0`} style={{ backgroundColor: RAG_COLORS[item.rag] }}></div>
                          <span className="font-semibold text-slate-800 truncate">{item.topic}</span>
                      </div>
                  ))}
              </div>
          </div>
      );
  };

  // Independent Logo for PDF to ensure reliable rendering
  const PdfLogo = () => (
    <svg width="200" height="32" viewBox="0 0 380 60" xmlns="http://www.w3.org/2000/svg">
      <circle cx="30" cy="30" r="20" fill="#0277B6" />
      <path d="M16 30 C20 20, 40 20, 44 30 C40 40, 20 40, 16 30 Z" fill="none" stroke="white" strokeWidth="2.5" />
      <circle cx="30" cy="30" r="4" fill="none" stroke="white" strokeWidth="2.5" />
      <rect x="55" y="10" width="35" height="40" rx="4" fill="#008001" />
      <path d="M95 10 L135 30 L95 50 Z" fill="#FF7518" strokeLinejoin="round" />
      <text x="150" y="39" fontFamily="sans-serif" fontSize="32" fontWeight="700" fill="#000" letterSpacing="-0.5">
        Unified<tspan fontWeight="300">Praxis</tspan>
      </text>
    </svg>
  );

  // --- NEW PDF REPORT COMPONENT ---
  const PdfReport = () => (
    <div id="pdf-report-container" className="pdf-container">
        <style>{`
            .pdf-container {
                width: 794px; /* Strict A4 Width in pixels */
                min-width: 794px;
                background-color: white;
                color: #0f172a;
                font-family: 'Inter', sans-serif;
            }
            .pdf-page {
                width: 100%;
                padding: 40px 50px;
                box-sizing: border-box;
                position: relative;
                background: white;
                overflow: hidden;
            }
            .pdf-break-after { page-break-after: always; }
            
            .pdf-header {
                border-bottom: 2px solid #0277B6;
                padding-bottom: 15px;
                margin-bottom: 25px;
                display: flex;
                justify-content: space-between;
                align-items: flex-end;
            }
            .pdf-title { font-size: 24px; font-weight: 800; color: #0f172a; margin: 0; line-height: 1.2; }
            .pdf-meta { font-size: 10px; color: #64748B; margin-top: 4px; }
            
            /* Metrics Row */
            .metrics-row {
                display: flex;
                gap: 15px;
                margin-bottom: 30px;
            }
            .metric-card {
                flex: 1;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                padding: 15px;
                background: #f8fafc;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
            }
            .metric-val { font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1; }
            .metric-label { font-size: 8px; font-weight: 700; text-transform: uppercase; color: #64748B; margin-top: 4px; }
            
            .big-score-card {
                flex: 1.5;
                background: #fff;
                border: 1px solid ${getRagColor(result.overallScore)};
                background-color: ${getRagColor(result.overallScore)}10;
                display: flex; 
                align-items: center; 
                justify-content: space-between;
                padding: 15px 25px;
            }

            .pdf-section-head {
                font-size: 12px;
                font-weight: 700;
                text-transform: uppercase;
                color: #475569;
                border-bottom: 1px solid #e2e8f0;
                padding-bottom: 8px;
                margin-bottom: 15px;
                letter-spacing: 0.05em;
                margin-top: 20px;
            }
            
            /* Charts Area */
            .charts-row {
                display: flex;
                gap: 20px;
                margin-bottom: 20px;
                height: 220px;
            }
            .chart-box {
                flex: 1;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                padding: 15px;
                display: flex;
                align-items: center;
            }
            
            /* Data Tables for Charts */
            .chart-table { width: 100%; font-size: 9px; border-collapse: collapse; }
            .chart-table td { padding: 3px 0; border-bottom: 1px solid #f1f5f9; }
            .ct-label { font-weight: 600; color: #475569; }
            .ct-val { text-align: right; font-weight: 700; color: #0f172a; }

            /* MELT Signal Coverage Styles */
            .melt-grid {
                display: flex;
                gap: 15px;
                margin-bottom: 20px;
            }
            .melt-card {
                flex: 1;
                border: 1px solid #e2e8f0;
                border-radius: 6px;
                padding: 12px;
                background: #f8fafc;
            }
            .melt-head {
                display: flex;
                justify-content: space-between;
                align-items: flex-end;
                margin-bottom: 8px;
            }
            .melt-name { font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; }
            .melt-score { font-size: 16px; font-weight: 800; color: #0f172a; line-height: 1; }
            .melt-bar-bg { width: 100%; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; }

            /* Outcome Bars */
            .outcome-item {
                display: grid;
                grid-template-columns: 35% 55% 10%;
                align-items: center;
                margin-bottom: 8px;
                font-size: 10px;
            }
            .outcome-name { font-weight: 600; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 10px; }
            .outcome-bar-bg { width: 100%; height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
            .outcome-pct { text-align: right; font-weight: 700; }

            /* Detailed Findings Table */
            .details-table { width: 100%; border-collapse: collapse; font-size: 9px; }
            .details-table th { background: #f8fafc; padding: 8px; text-align: left; font-weight: 700; color: #475569; border-bottom: 2px solid #cbd5e1; }
            .details-table td { padding: 10px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
            .details-row { page-break-inside: avoid; }

            .rag-badge {
                display: inline-block;
                padding: 2px 6px;
                border-radius: 4px;
                font-size: 8px;
                font-weight: 700;
                text-transform: uppercase;
                text-align: center;
                min-width: 60px;
            }
        `}</style>

        {/* --- PAGE 1: SUMMARY --- */}
        <div className="pdf-page pdf-break-after">
            <div className="pdf-header">
                <div>
                    <h1 className="pdf-title">Diagnostic Assessment Report</h1>
                    <div className="pdf-meta">{config.name} • {new Date().toLocaleDateString()}</div>
                </div>
                <PdfLogo />
            </div>

            {/* Top Metrics Row */}
            <div className="metrics-row">
                <div className="metric-card big-score-card">
                    <div>
                        <div className="metric-label" style={{ color: getRagColor(result.overallScore) }}>Overall Score</div>
                        <div style={{ fontSize: '36px', fontWeight: '800', color: getRagColor(result.overallScore) }}>
                            {result.overallScore}%
                        </div>
                    </div>
                    <div style={{ 
                        backgroundColor: getRagColor(result.overallScore), 
                        color: 'white', padding: '6px 12px', borderRadius: '20px', 
                        fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' 
                    }}>
                        {result.overallRag} Maturity
                    </div>
                </div>
                <div className="metric-card">
                    <div className="metric-val">{countApplicable}</div>
                    <div className="metric-label">Applicable</div>
                </div>
                <div className="metric-card">
                    <div className="metric-val">{countAnsweredReal}</div>
                    <div className="metric-label">Answered</div>
                </div>
                <div className="metric-card">
                    <div className="metric-val">{overallCompletenessPct}%</div>
                    <div className="metric-label">Complete</div>
                </div>
            </div>

            {/* Charts Section */}
            <div className="charts-row">
                {/* Radar Chart */}
                <div className="chart-box" style={{ flex: 1.3 }}>
                    <div style={{ width: '160px', height: '100%', flexShrink: 0 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={maturityData}>
                                <PolarGrid stroke="#e2e8f0" />
                                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 8, fill: '#64748B', fontWeight: 600 }} />
                                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                <Radar name="Score" dataKey="score" stroke="#0277B6" fill="#0277B6" fillOpacity={0.4} isAnimationActive={false} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                    <div style={{ flex: 1, paddingLeft: '10px' }}>
                        <div style={{ fontSize: '10px', fontWeight: '700', marginBottom: '8px', color: '#0f172a' }}>Maturity Profile</div>
                        <table className="chart-table">
                            <tbody>
                                {result.byLayer.map((l, i) => (
                                    <tr key={i}>
                                        <td className="ct-label">{l.name}</td>
                                        <td className="ct-val" style={{ color: getRagColor(l.score) }}>{l.score}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pie Chart */}
                <div className="chart-box" style={{ flex: 1 }}>
                    <div style={{ width: '100px', height: '100%', flexShrink: 0, position: 'relative' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={ragDistributionData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={25}
                                    outerRadius={40}
                                    paddingAngle={0}
                                    dataKey="value"
                                    isAnimationActive={false}
                                >
                                    {ragDistributionData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={RAG_COLORS[entry.name as keyof typeof RAG_COLORS]} strokeWidth={0} />
                                    ))}
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                            <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>{answers.length}</div>
                        </div>
                    </div>
                    <div style={{ flex: 1, paddingLeft: '10px' }}>
                         <div style={{ fontSize: '10px', fontWeight: '700', marginBottom: '8px', color: '#0f172a' }}>Response Breakdown</div>
                         <table className="chart-table">
                             <tbody>
                                 {ragDistributionData.map((d, i) => (
                                     <tr key={i}>
                                         <td className="ct-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                             <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: RAG_COLORS[d.name as keyof typeof RAG_COLORS] }}></div>
                                             {d.name}
                                         </td>
                                         <td className="ct-val">{d.value}</td>
                                     </tr>
                                 ))}
                             </tbody>
                         </table>
                    </div>
                </div>
            </div>

            {/* MELT Signal Coverage */}
            <div className="pdf-section-head">MELT Signal Coverage (Maturity)</div>
            <div className="melt-grid">
                {result.bySignal.map((signal, i) => (
                    <div key={i} className="melt-card">
                        <div className="melt-head">
                            <div className="melt-name">{signal.name}</div>
                            <div className="melt-score" style={{ color: getRagColor(signal.score) }}>{signal.score}%</div>
                        </div>
                        <div className="melt-bar-bg">
                            <div style={{ width: `${signal.score}%`, height: '100%', backgroundColor: getRagColor(signal.score) }}></div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Business Outcomes */}
            <div className="pdf-section-head">Business Outcome Readiness</div>
            <div style={{ marginBottom: '30px' }}>
                {result.byOutcome.map((o, i) => (
                    <div key={i} className="outcome-item">
                        <div className="outcome-name">{o.name}</div>
                        <div className="outcome-bar-bg">
                            <div style={{ width: `${o.score}%`, height: '100%', backgroundColor: getRagColor(o.score), borderRadius: '4px' }}></div>
                        </div>
                        <div className="outcome-pct" style={{ color: getRagColor(o.score) }}>{o.score}%</div>
                    </div>
                ))}
            </div>
            
            <div style={{ fontSize: '8px', color: '#cbd5e1', textAlign: 'center', marginTop: 'auto' }}>
                &copy; {new Date().getFullYear()} UnifiedPraxis. All rights reserved.
            </div>
        </div>

        {/* --- PAGE 2+: DETAILED TABLE --- */}
        <div className="pdf-page">
            <div className="pdf-header">
                <div>
                    <div className="pdf-meta" style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f172a' }}>Detailed Findings</div>
                    <div className="pdf-meta">Assessment Breakdown</div>
                </div>
                <PdfLogo />
            </div>
            
            <table className="details-table">
                <thead>
                    <tr>
                        <th style={{ width: '12%' }}>Status</th>
                        <th style={{ width: '25%' }}>Topic</th>
                        <th style={{ width: '63%' }}>Notes & Observations</th>
                    </tr>
                </thead>
                <tbody>
                    {config.questions.map((q, i) => {
                        const ans = answers.find(a => a.questionId === q.id);
                        const rag = ans?.rag || 'N/A';
                        return (
                            <tr key={i} className="details-row" style={{ backgroundColor: i % 2 === 0 ? '#fff' : '#fcfcfc' }}>
                                <td>
                                    <span className="rag-badge" style={{ 
                                        backgroundColor: RAG_BG_COLORS[rag], 
                                        color: RAG_COLORS[rag],
                                        border: `1px solid ${RAG_COLORS[rag]}40`
                                    }}>
                                        {rag}
                                    </span>
                                </td>
                                <td>
                                    <div style={{ fontWeight: '700', fontSize: '10px', color: '#0f172a' }}>{q.topic}</div>
                                    <div style={{ fontSize: '8px', color: '#64748B', marginTop: '2px' }}>{q.maturityLayer}</div>
                                </td>
                                <td>
                                    <div style={{ fontSize: '9px', fontStyle: 'italic', color: '#64748B', marginBottom: '4px' }}>{q.text}</div>
                                    {ans?.comment ? (
                                        <div style={{ fontSize: '9px', color: '#334155', background: '#f1f5f9', padding: '6px', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                                            {ans.comment}
                                        </div>
                                    ) : (
                                        <div style={{ fontSize: '8px', color: '#cbd5e1' }}>-</div>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div style={{ fontSize: '8px', color: '#cbd5e1', textAlign: 'center', marginTop: '30px' }}>
                &copy; {new Date().getFullYear()} UnifiedPraxis. All rights reserved.
            </div>
        </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 relative">
      {/* 
        PDF PREVIEW OVERLAY
      */}
      {isGeneratingPdf && (
        <div className="fixed inset-0 z-[9999] bg-slate-800/80 backdrop-blur-sm overflow-y-auto flex justify-center pt-10 pb-20">
            <div className="relative h-fit">
                <div className="absolute -top-10 left-0 w-full text-center text-white font-bold flex items-center justify-center gap-2">
                    <Loader2 className="animate-spin" size={20} /> Generating PDF Report...
                </div>
                <div className="shadow-2xl">
                    <PdfReport />
                </div>
            </div>
        </div>
      )}

      {/* Main Screen Dashboard */}
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div>
                <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-3xl font-bold text-slate-900">Diagnostic Results</h1>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 uppercase tracking-wide">
                        {config.name}
                    </span>
                </div>
                <p className="text-slate-500 flex items-center gap-2">
                    Assessment completed on {new Date().toLocaleDateString('en-GB')}
                </p>
            </div>
            <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => { resetDiagnostic(); navigate('/'); }}>
                    <RotateCcw size={16} /> Restart
                </Button>
                <Button variant="secondary" onClick={handleExportExcel}>
                    <FileSpreadsheet size={16} /> Export Excel
                </Button>
                <Button onClick={handleExportPDF} disabled={isGeneratingPdf}>
                    {isGeneratingPdf ? <Loader2 className="animate-spin" size={16} /> : <Printer size={16} />} 
                    {isGeneratingPdf ? 'Generating...' : 'Print / PDF'}
                </Button>
            </div>
        </div>

        <div className="grid md:grid-cols-12 gap-6">
            {/* Overall Score */}
            <div className="md:col-span-4 bg-white p-8 rounded-2xl shadow-sm border border-slate-200 flex flex-col relative overflow-hidden min-h-96">
                <div className={`absolute top-0 left-0 w-full h-3`} style={{ backgroundColor: getRagColor(result.overallScore) }}></div>
                <h3 className="text-slate-500 font-bold uppercase tracking-wider text-sm mb-6 text-center z-10">Overall Maturity Score</h3>
                <div className="flex-1 min-h-0 w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={[{ value: result.overallScore }, { value: 100 - result.overallScore }]}
                                cx="50%"
                                cy="50%"
                                startAngle={90}
                                endAngle={-270}
                                innerRadius="65%"
                                outerRadius="85%"
                                dataKey="value"
                                stroke="none"
                            >
                                <Cell fill={getRagColor(result.overallScore)} />
                                <Cell fill="#f1f5f9" />
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none z-10">
                        <span className="text-5xl font-bold text-slate-900">{result.overallScore}</span>
                        <span className="text-sm text-slate-400 font-medium">/ 100</span>
                    </div>
                </div>
                <div className="mt-6 flex justify-center z-10">
                    <div className={`px-6 py-2 rounded-full text-sm font-bold border flex items-center gap-2`} style={{ 
                        borderColor: getRagColor(result.overallScore),
                        color: getRagColor(result.overallScore),
                        backgroundColor: `${getRagColor(result.overallScore)}10`
                    }}>
                        {result.overallRag === 'Green' && <CheckCircle size={16} />}
                        {result.overallRag === 'Amber' && <AlertTriangle size={16} />}
                        {result.overallRag === 'Red' && <XCircle size={16} />}
                        {result.overallRag.toUpperCase()} MATURITY
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="md:col-span-8 grid md:grid-cols-2 gap-6">
                 <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
                    <h3 className="text-slate-700 font-bold text-sm uppercase tracking-wider mb-4 text-center flex-shrink-0">Maturity Profile</h3>
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={maturityData}>
                                <PolarGrid stroke="#e2e8f0" />
                                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748B', fontWeight: 600 }} />
                                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                <Radar name="Score" dataKey="score" stroke="#0277B6" fill="#0277B6" fillOpacity={0.4} />
                                <Tooltip contentStyle={{ borderRadius: '8px' }} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                 </div>

                 <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col relative">
                    <h3 className="text-slate-700 font-bold text-sm uppercase tracking-wider mb-4 text-center flex-shrink-0">Response Breakdown</h3>
                    <div className="flex-1 min-h-0 relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={ragDistributionData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius="50%"
                                    outerRadius="70%"
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {ragDistributionData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={RAG_COLORS[entry.name as keyof typeof RAG_COLORS]} strokeWidth={0} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36} iconType="circle" />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none pb-9 z-10">
                            <span className="text-3xl font-bold text-slate-900">{answers.length}</span>
                            <span className="text-xs text-slate-500 uppercase">Questions</span>
                        </div>
                    </div>
                 </div>
            </div>
        </div>

        {/* MELT Signal Coverage - Full Width Grid Container */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 w-full">
            <h3 className="text-lg font-bold text-slate-900 mb-6">MELT Signal Coverage (Maturity)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
                {result.bySignal.map((signal) => (
                    <div key={signal.name} className="bg-slate-50 p-4 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors">
                        <div className="flex justify-between items-end mb-2">
                            <span className="text-slate-700 font-bold text-sm uppercase tracking-wide">{signal.name}</span>
                            <span className="text-xl font-bold" style={{ color: getRagColor(signal.score) }}>{signal.score}%</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                            <div 
                                className="h-full rounded-full transition-all duration-1000 ease-out" 
                                style={{ width: `${signal.score}%`, backgroundColor: getRagColor(signal.score) }}
                            ></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>

        {/* Business Outcome Readiness - Full Width & Condensed */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">Business Outcome Readiness</h3>
                <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-500">Goal: 100%</span>
            </div>
            {/* Condensed Height Calculation */}
            <div style={{ height: `${outcomeChartHeight}px`, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.byOutcome} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                        <XAxis type="number" domain={[0, 100]} hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          width={260} 
                          tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }} 
                          interval={0} 
                        />
                        <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '8px' }} />
                        <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={12}>
                            {result.byOutcome.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={getRagColor(entry.score)} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
        
        {/* Heatmap Section */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="mb-8">
                <h3 className="text-xl font-bold text-slate-900">Capability Heatmap</h3>
                <p className="text-slate-500 text-sm">Detailed breakdown of maturity across all assessed topics.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {renderHeatmapGrid('Core')}
                {renderHeatmapGrid('Specialised')}
                {renderHeatmapGrid('Differentiated')}
            </div>
        </div>

        {/* Detailed Notes Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-8 border-b border-slate-100">
                <h3 className="text-xl font-bold text-slate-900">Assessment Notes & Observations</h3>
                <p className="text-slate-500 text-sm mt-1">Review the detailed notes and RAG status for each capability assessed.</p>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 font-bold">
                            <th className="px-6 py-4 w-1/3">Capability</th>
                            <th className="px-6 py-4 w-32">Status</th>
                            <th className="px-6 py-4">Observations</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {config.questions.map((q) => {
                            const answer = answers.find(a => a.questionId === q.id);
                            if (!answer) return null;

                            return (
                                <tr key={q.id} className="hover:bg-slate-50/50">
                                    <td className="px-6 py-4 align-top">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs font-bold text-slate-400 uppercase">{q.maturityLayer}</span>
                                            <span className="font-bold text-slate-900 text-base">{q.topic}</span>
                                            <span className="text-slate-500 text-xs">{q.text}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 align-top">
                                         <span className="inline-flex items-center justify-center px-3 py-1 rounded-full text-xs font-bold border min-w-[80px]" style={{ 
                                             backgroundColor: RAG_BG_COLORS[answer.rag],
                                             color: RAG_COLORS[answer.rag],
                                             borderColor: `${RAG_COLORS[answer.rag]}30`
                                         }}>
                                             {answer.rag}
                                         </span>
                                    </td>
                                    <td className="px-6 py-4 align-top">
                                        {answer.comment ? (
                                            <div className="text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50 p-3 rounded-lg border border-slate-100">
                                                {answer.comment}
                                            </div>
                                        ) : (
                                            <span className="text-slate-400 italic text-xs">-</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
      </div>
    </div>
  );
};