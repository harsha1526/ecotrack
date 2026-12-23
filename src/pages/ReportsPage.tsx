import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2, Plus, Trash2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchWeeklyAiReport } from '../services/api.ts';
import {
  filterActivitiesByRange,
  getDateDaysAgoISO,
  getTodayISO,
  sumEmissions,
} from '../utils/analytics.ts';
import type { ReportType, SustainabilityReport } from '../types/index.ts';

export function ReportsPage() {
  const { activities, budget, profile, reports, addReport, removeReport } = useAuth();
  const [reportType, setReportType] = useState<ReportType>('weekly');
  const [includeAi, setIncludeAi] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGenerate = async () => {
    setGenerating(true);
    setNotice(null);
    try {
      const end = getTodayISO();
      const start =
        reportType === 'daily'
          ? end
          : reportType === 'weekly'
          ? getDateDaysAgoISO(6)
          : getDateDaysAgoISO(29);

      const slice = filterActivitiesByRange(
        activities,
        reportType === 'daily' ? 'today' : reportType === 'weekly' ? '7d' : '30d'
      );

      const transport = sumEmissions(slice.filter((a) => a.category === 'transportation'));
      const food = sumEmissions(slice.filter((a) => a.category === 'food'));
      const energy = sumEmissions(slice.filter((a) => a.category === 'energy'));
      const total = Number((transport + food + energy).toFixed(2));
      const budgetTarget =
        reportType === 'daily'
          ? budget?.dailyBudget ?? 12
          : reportType === 'weekly'
          ? budget?.weeklyBudget ?? 84
          : budget?.monthlyBudget ?? 360;

      let summary = `Recorded ${slice.length} activities totaling ${total.toFixed(2)} kg CO₂e (estimated) against a ${budgetTarget.toFixed(1)} kg CO₂e target. Transportation: ${transport.toFixed(2)} kg, Food: ${food.toFixed(2)} kg, Energy: ${energy.toFixed(2)} kg.`;

      if (includeAi && slice.length > 0) {
        try {
          const aiRes = await fetchWeeklyAiReport(profile, budget, slice);
          if (aiRes.summary) {
            summary = `${summary} ${aiRes.summary}`;
          }
        } catch {
          // Proceed transparently with factual numeric summary if AI is unavailable
          summary = `${summary} (AI commentary unavailable; numeric summary generated from stored records.)`;
        }
      }

      await addReport({
        reportType,
        dateRangeStart: start,
        dateRangeEnd: end,
        totalEmissions: total,
        transportationEmissions: transport,
        foodEmissions: food,
        energyEmissions: energy,
        budgetTarget,
        summary,
      });

      setNotice(`Generated ${reportType} report snapshot.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  const downloadPdf = (r: SustainabilityReport) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.setTextColor(21, 128, 61);
    doc.text('EcoTrack Sustainability Report', 16, 22);

    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Type: ${r.reportType.toUpperCase()} Report`, 16, 34);
    doc.text(`Period: ${r.dateRangeStart} to ${r.dateRangeEnd}`, 16, 41);
    doc.text(`User: ${profile?.fullName || 'EcoTrack User'}`, 16, 48);

    doc.setFontSize(13);
    doc.text('Emission Breakdown (Estimated kg CO2e)', 16, 62);
    doc.setFontSize(11);
    doc.text(`Total Emissions: ${r.totalEmissions.toFixed(2)} kg CO2e`, 16, 71);
    doc.text(`Budget Target: ${r.budgetTarget.toFixed(2)} kg CO2e`, 16, 78);
    doc.text(`Transportation: ${r.transportationEmissions.toFixed(2)} kg CO2e`, 16, 86);
    doc.text(`Food & Diet: ${r.foodEmissions.toFixed(2)} kg CO2e`, 16, 93);
    doc.text(`Household Energy: ${r.energyEmissions.toFixed(2)} kg CO2e`, 16, 100);

    doc.setFontSize(13);
    doc.text('Summary & Advisory Notes', 16, 114);
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(r.summary, 178);
    doc.text(lines, 16, 122);

    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Disclaimer: All emissions are estimates in kg CO2e derived from published average factors.', 16, 282);

    doc.save(`ecotrack-${r.reportType}-report-${r.dateRangeEnd}.pdf`);
  };

  const downloadCsv = (r: SustainabilityReport) => {
    const slice = activities.filter((a) => a.date >= r.dateRangeStart && a.date <= r.dateRangeEnd);
    const header = 'Date,Category,Activity Type,Description,Quantity,Unit,Factor (kg CO2e/unit),CO2e (kg),Source';
    const rows = slice.map((a) =>
      [
        a.date,
        a.category,
        `"${a.activityType.replace(/"/g, '""')}"`,
        `"${a.description.replace(/"/g, '""')}"`,
        a.quantity,
        a.unit,
        a.emissionFactor,
        a.co2Emission,
        `"${a.emissionSource.replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecotrack-${r.reportType}-${r.dateRangeEnd}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          Sustainability Reports
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Generate immutable carbon summaries and download them directly as PDF or CSV files.
        </p>
      </div>

      {/* Generator Panel */}
      <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1 max-w-xs">
            <label htmlFor="rep-type" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Report type
            </label>
            <select
              id="rep-type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1210]"
            >
              <option value="daily">Daily carbon footprint report</option>
              <option value="weekly">Weekly sustainability report</option>
              <option value="monthly">Monthly carbon footprint report</option>
              <option value="category">Category-wise emission report (30d)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pb-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAi}
              onChange={(e) => setIncludeAi(e.target.checked)}
              className="rounded border-slate-300 text-[#15803D]"
            />
            Include AI commentary (EcoBot)
          </label>
          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Generate report
          </button>
        </div>
        {notice && <p className="text-xs text-slate-600 dark:text-slate-300">{notice}</p>}
      </div>

      {/* Saved Reports */}
      <div className="space-y-4">
        {reports.length === 0 ? (
          <div className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
            <FileText className="w-8 h-8 mx-auto text-slate-400 mb-3" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">No reports generated yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Select a report type above to create a downloadable snapshot.
            </p>
          </div>
        ) : (
          reports.map((r) => (
            <article
              key={r.reportId}
              className="bg-white dark:bg-[#111A17] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    {r.reportType} report · {r.dateRangeStart} to {r.dateRangeEnd}
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums font-mono">
                    {r.totalEmissions.toFixed(2)} kg CO₂e
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadPdf(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadCsv(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeReport(r.reportId)}
                    aria-label="Delete report"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-slate-500">Transportation</span>
                  <p className="font-mono tabular-nums font-medium text-slate-900 dark:text-white mt-0.5">
                    {r.transportationEmissions.toFixed(2)} kg
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Food & Diet</span>
                  <p className="font-mono tabular-nums font-medium text-slate-900 dark:text-white mt-0.5">
                    {r.foodEmissions.toFixed(2)} kg
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Household Energy</span>
                  <p className="font-mono tabular-nums font-medium text-slate-900 dark:text-white mt-0.5">
                    {r.energyEmissions.toFixed(2)} kg
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Budget Target</span>
                  <p className="font-mono tabular-nums font-medium text-slate-900 dark:text-white mt-0.5">
                    {r.budgetTarget.toFixed(1)} kg
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{r.summary}</p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
