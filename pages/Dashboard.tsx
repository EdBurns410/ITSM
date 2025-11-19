import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDiagnostic } from '../context/DiagnosticContext';
import { Button } from '../components/ui/Button';
import { RAG_COLORS, RAG_BG_COLORS, SCORING_THRESHOLDS } from '../constants';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  Cell, PieChart, Pie
} from 'recharts';
import { Download, RotateCcw, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';

export const Dashboard = () => {
  const { result, resetDiagnostic, config, answers } = useDiagnostic();
  const navigate = useNavigate();

  useEffect(() => {
    if (!result) navigate('/');
  }, [result, navigate]);

  if (!result) return null;

  const getRagColor = (score: number) => {
    if (score <= SCORING_THRESHOLDS.Red) return RAG_COLORS.Red;
    if (score <= SCORING_THRESHOLDS.Amber) return RAG_COLORS.Amber;
    return RAG_COLORS.Green;
  };

  // Prepare Data for Charts
  const ragDistributionData = Object.entries(result.ragCounts).map(([name, value]) => ({ name, value }));
  
  const maturityData = result.byLayer.map(item => ({
    subject: item.name,
    score: item.score,
    fullMark: 100
  }));

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Summary
    const summaryData = [
        ["UnifiedPraxis Diagnostic Results"],
        ["Date", new Date().toLocaleDateString()],
        ["Diagnostic", config.name],
        [""],
        ["Metric", "Value"],
        ["Overall Score", result.overallScore],
        ["Overall Maturity", result.overallRag],
        [""],
        ["Maturity Layer", "Score", "Status"],
        ...result.byLayer.map(l => [l.name, l.score, l.rag]),
        [""],
        ["Business Outcome", "Score", "Status"],
        ...result.byOutcome.map(o => [o.name, o.score, o.rag]),
        [""],
        ["MELT Signal", "Score", "Status"],
        ...result.bySignal.map(s => [s.name, s.score, s.rag])
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");

    // Sheet 2: Details
    const detailData = [
        ["ID", "Question", "Maturity Layer", "Topic", "Outcome", "Signal", "Answer", "Score", "Comment"],
        ...config.questions.map(q => {
            const ans = answers.find(a => a.questionId === q.id);
            return [
                q.id,
                q.text,
                q.maturityLayer,
                q.topic,
                q.businessOutcome,
                q.signalType,
                ans?.rag || 'N/A',
                ans?.rag && ans.rag !== 'N/A' ? (ans.rag === 'Green' ? 3 : ans.rag === 'Amber' ? 2 : 1) : 0,
                ans?.comment || ''
            ];
        })
    ];
    const wsDetails = XLSX.utils.aoa_to_sheet(detailData);
    XLSX.utils.book_append_sheet(wb, wsDetails, "Detailed Responses");

    XLSX.writeFile(wb, `UnifiedPraxis_Assessment_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Assessment Results</h1>
          <p className="text-slate-500 mt-1">Diagnostic completed on {new Date().toLocaleDateString()}</p>
        </div>
        <div className="flex gap-3 no-print">
            <Button variant="outline" onClick={() => { resetDiagnostic(); navigate('/'); }}>
                <RotateCcw size={16} /> Restart
            </Button>
            <Button variant="secondary" onClick={handleExportExcel}>
                <FileSpreadsheet size={16} /> Export Excel
            </Button>
            <Button onClick={() => window.print()}>
                <Download size={16} /> Export PDF
            </Button>
        </div>
      </div>

      {/* Top Cards Row */}
      <div className="grid md:grid-cols-3 gap-6">
        
        {/* Overall Score */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-center relative overflow-hidden">
            <div className={`absolute top-0 left-0 w-full h-2`} style={{ backgroundColor: getRagColor(result.overallScore) }}></div>
            <span className="text-slate-500 font-medium uppercase tracking-wider text-sm mb-2">Overall Maturity</span>
            <div className="flex items-baseline gap-1">
                <span className="text-6xl font-bold text-slate-900">{result.overallScore}</span>
                <span className="text-2xl text-slate-400">/100</span>
            </div>
            <span className={`mt-2 px-4 py-1 rounded-full text-sm font-bold border`} style={{ 
                borderColor: getRagColor(result.overallScore),
                color: getRagColor(result.overallScore),
                backgroundColor: `${getRagColor(result.overallScore)}10`
            }}>
                {result.overallRag.toUpperCase()}
            </span>
        </div>

        {/* RAG Distribution */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-slate-500 font-medium uppercase tracking-wider text-sm mb-4 text-center">Response Distribution</h3>
            <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={ragDistributionData}
                            cx="50%"
                            cy="50%"
                            innerRadius={40}
                            outerRadius={70}
                            paddingAngle={5}
                            dataKey="value"
                        >
                            {ragDistributionData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={RAG_COLORS[entry.name as keyof typeof RAG_COLORS]} />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend iconType="circle" iconSize={8} layout="vertical" verticalAlign="middle" align="right" />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>

        {/* Maturity Radar */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
             <h3 className="text-slate-500 font-medium uppercase tracking-wider text-sm mb-4 text-center">Maturity by Layer</h3>
             <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={maturityData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748B' }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar name="Score" dataKey="score" stroke="#0277B6" fill="#0277B6" fillOpacity={0.3} />
                        <Tooltip />
                    </RadarChart>
                </ResponsiveContainer>
             </div>
        </div>
      </div>

      {/* Business Outcomes Bar Chart */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-900 mb-6">Business Outcome Readiness</h3>
        <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.byOutcome} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12, fill: '#334155' }} />
                    <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px' }} />
                    <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={24}>
                        {result.byOutcome.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={getRagColor(entry.score)} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* Split Row: Signals & Heatmap */}
      <div className="grid lg:grid-cols-2 gap-8">
          
          {/* MELT Signal Coverage */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-6">MELT Signal Coverage</h3>
            <div className="space-y-4">
                {result.bySignal.map((signal) => (
                    <div key={signal.name}>
                        <div className="flex justify-between text-sm font-medium mb-1">
                            <span className="text-slate-700">{signal.name}</span>
                            <span style={{ color: getRagColor(signal.score) }}>{signal.score}%</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5">
                            <div 
                                className="h-2.5 rounded-full transition-all" 
                                style={{ width: `${signal.score}%`, backgroundColor: getRagColor(signal.score) }}
                            ></div>
                        </div>
                    </div>
                ))}
            </div>
          </div>

          {/* Topic Heatmap */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <h3 className="text-lg font-bold text-slate-900 mb-6">Topic Heatmap</h3>
            <div className="overflow-y-auto max-h-[400px] pr-2">
                <div className="grid grid-cols-1 gap-2">
                    {result.heatmap.map((item, idx) => (
                        <div key={idx} className="flex items-center p-2 rounded border border-slate-100" 
                             style={{ backgroundColor: RAG_BG_COLORS[item.rag] }}>
                            <div className={`w-3 h-3 rounded-full mr-3 flex-shrink-0`} style={{ backgroundColor: RAG_COLORS[item.rag] }}></div>
                            <span className="text-sm font-medium text-slate-700 flex-grow">{item.topic}</span>
                            <span className="text-xs text-slate-500 uppercase ml-2">{item.rag}</span>
                        </div>
                    ))}
                </div>
            </div>
          </div>
      </div>
    </div>
  );
};