import { useState } from 'react';
import { ACHIEVEMENTS, AchievementCategory } from '../game/achievements';
import {
  FuelComparisonRow,
  MeasuredElevationRow,
  TempHistoryPoint,
  buildResultsCsv,
} from '../game/analytics';

interface AnalyticsModalProps {
  tempHistory: TempHistoryPoint[];
  fuelRows: FuelComparisonRow[];
  elevationRows: MeasuredElevationRow[];
  unlockedAchievementIds: string[];
  onClose: () => void;
}

export function AnalyticsModal({
  tempHistory,
  fuelRows,
  elevationRows,
  unlockedAchievementIds,
  onClose,
}: AnalyticsModalProps) {
  const [tab, setTab] = useState<'data' | 'achievements'>('data');
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const unlockedSet = new Set(unlockedAchievementIds);

  const handleExportCsv = () => {
    const csv = buildResultsCsv(elevationRows);
    if (!csv) {
      setExportMessage(
        'No measured elevation readings exist yet. Record boiling samples and calculate elevation at the Survey Desk before exporting.'
      );
      return;
    }

    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ember-hypsometer-results.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportMessage('Exported ember-hypsometer-results.csv');
    } catch {
      setExportMessage('CSV ready for export.');
    }
  };

  const maxTime =
    tempHistory.length > 0
      ? Math.max(10, tempHistory[tempHistory.length - 1].timeSec)
      : 10;
  const maxFuel = Math.max(40, ...fuelRows.map((r) => r.usedUnits));

  return (
    <div
      role="dialog"
      aria-label="Survey Data and Achievements"
      className="pointer-events-auto absolute inset-4 bg-stone-950/95 border border-amber-600/70 rounded-sm p-5 shadow-2xl flex flex-col gap-3 overflow-hidden"
    >
      <header className="flex items-center justify-between gap-4 border-b border-stone-800 pb-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('data')}
            className={`px-3 py-1 rounded-sm text-xs font-semibold cursor-pointer ${
              tab === 'data'
                ? 'bg-amber-500 text-stone-950'
                : 'bg-stone-800 text-stone-200 hover:bg-stone-700'
            }`}
          >
            Survey Data &amp; Graphs
          </button>
          <button
            type="button"
            onClick={() => setTab('achievements')}
            className={`px-3 py-1 rounded-sm text-xs font-semibold cursor-pointer ${
              tab === 'achievements'
                ? 'bg-amber-500 text-stone-950'
                : 'bg-stone-800 text-stone-200 hover:bg-stone-700'
            }`}
          >
            Achievements ({unlockedAchievementIds.length}/{ACHIEVEMENTS.length})
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 text-xs font-medium cursor-pointer"
        >
          Close
        </button>
      </header>

      {tab === 'data' && (
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Temperature Over Time Graph */}
            <section
              aria-label="Temperature Over Time Graph"
              className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-3 space-y-2"
            >
              <h3 className="font-semibold text-amber-200">
                Hearth Temperature Over Time
              </h3>
              {tempHistory.length < 2 ? (
                <p className="text-stone-400 py-8 text-center">
                  No temperature readings recorded yet. Light a hearth to plot
                  temperature (°C) over time (s).
                </p>
              ) : (
                <svg
                  width="100%"
                  height="150"
                  viewBox="0 0 320 150"
                  aria-label="Temperature Time Series SVG"
                >
                  {/* Axes */}
                  <line x1="42" y1="14" x2="42" y2="120" stroke="#78716c" strokeWidth="1.5" />
                  <line x1="42" y1="120" x2="306" y2="120" stroke="#78716c" strokeWidth="1.5" />
                  {/* Y-axis ticks & label */}
                  <text x="36" y="18" textAnchor="end" fill="#a8a29e" fontSize="9">450°C</text>
                  <text x="36" y="70" textAnchor="end" fill="#a8a29e" fontSize="9">225°C</text>
                  <text x="36" y="122" textAnchor="end" fill="#a8a29e" fontSize="9">0°C</text>
                  <text
                    x="12"
                    y="70"
                    textAnchor="middle"
                    fill="#fcd34d"
                    fontSize="9"
                    transform="rotate(-90 12 70)"
                  >
                    Temperature (°C)
                  </text>
                  {/* X-axis label */}
                  <text x="174" y="142" textAnchor="middle" fill="#fcd34d" fontSize="9">
                    Time (s) — 0s to {Math.round(maxTime)}s
                  </text>
                  {/* Polyline */}
                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2"
                    points={tempHistory
                      .map((pt) => {
                        const x = 42 + (pt.timeSec / maxTime) * 260;
                        const y = 120 - (Math.min(450, Math.max(0, pt.tempC)) / 450) * 104;
                        return `${x.toFixed(1)},${y.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                </svg>
              )}
            </section>

            {/* Fuel-Use Comparison Chart */}
            <section
              aria-label="Fuel Use Comparison"
              className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-3 space-y-2"
            >
              <h3 className="font-semibold text-amber-200">
                Fuel-Use Comparison (Charcoal Units)
              </h3>
              <svg
                width="100%"
                height="150"
                viewBox="0 0 320 150"
                aria-label="Fuel Comparison Bar Chart"
              >
                <line x1="46" y1="14" x2="46" y2="116" stroke="#78716c" strokeWidth="1.5" />
                <line x1="46" y1="116" x2="306" y2="116" stroke="#78716c" strokeWidth="1.5" />
                <text x="40" y="18" textAnchor="end" fill="#a8a29e" fontSize="9">
                  {Math.round(maxFuel)}u
                </text>
                <text x="40" y="118" textAnchor="end" fill="#a8a29e" fontSize="9">0u</text>
                <text
                  x="13"
                  y="68"
                  textAnchor="middle"
                  fill="#fcd34d"
                  fontSize="9"
                  transform="rotate(-90 13 68)"
                >
                  Charcoal Used (units)
                </text>
                <text x="176" y="144" textAnchor="middle" fill="#fcd34d" fontSize="9">
                  Camp
                </text>
                {fuelRows.map((row, idx) => {
                  const barH = (row.usedUnits / maxFuel) * 96;
                  const x = idx === 0 ? 96 : 210;
                  return (
                    <g key={row.camp}>
                      <rect
                        x={x}
                        y={116 - barH}
                        width="48"
                        height={Math.max(2, barH)}
                        fill={idx === 0 ? '#f59e0b' : '#38bdf8'}
                      />
                      <text
                        x={x + 24}
                        y={112 - barH}
                        textAnchor="middle"
                        fill="#fef3c7"
                        fontSize="10"
                      >
                        {row.usedUnits} u
                      </text>
                      <text
                        x={x + 24}
                        y={130}
                        textAnchor="middle"
                        fill="#d6d3d1"
                        fontSize="9"
                      >
                        {row.camp}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </section>
          </div>

          {/* Table of Measured Elevations + CSV Export */}
          <section
            aria-label="Measured Elevations Table"
            className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-amber-200">
                Measured Elevations
              </h3>
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1 rounded-sm bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-semibold cursor-pointer"
              >
                Export CSV
              </button>
            </div>

            {elevationRows.length === 0 ? (
              <p className="text-stone-400 py-4 text-center">
                No measured elevation readings exist yet. Record boiling samples and
                estimate elevation at the Survey Desk to populate this table.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-stone-700 text-amber-300">
                    <th className="py-1.5 pr-2">Camp</th>
                    <th className="py-1.5 pr-2">Mean Boil (°C)</th>
                    <th className="py-1.5 pr-2">Pressure (kPa)</th>
                    <th className="py-1.5 pr-2">Elevation (m)</th>
                    <th className="py-1.5">Charcoal Used (units)</th>
                  </tr>
                </thead>
                <tbody>
                  {elevationRows.map((row) => (
                    <tr key={row.camp} className="border-b border-stone-800 text-stone-200">
                      <td className="py-1.5 pr-2 font-medium">{row.camp}</td>
                      <td className="py-1.5 pr-2 font-mono">{row.meanTempC.toFixed(2)} °C</td>
                      <td className="py-1.5 pr-2 font-mono">{row.pressureKpa.toFixed(2)} kPa</td>
                      <td className="py-1.5 pr-2 font-mono">
                        {Math.round(row.elevationM).toLocaleString()} m
                      </td>
                      <td className="py-1.5 font-mono">{row.charcoalUsedUnits.toFixed(1)} u</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {exportMessage && (
              <p role="status" className="text-[11px] text-amber-300">
                {exportMessage}
              </p>
            )}
          </section>
        </div>
      )}

      {tab === 'achievements' && (
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
          {(['exploration', 'precision', 'efficiency'] as AchievementCategory[]).map(
            (cat) => {
              const items = ACHIEVEMENTS.filter((a) => a.category === cat);
              const earnedInCat = items.filter((a) => unlockedSet.has(a.id)).length;
              return (
                <section key={cat} className="space-y-1.5">
                  <h3 className="uppercase tracking-wider text-[11px] font-semibold text-amber-400">
                    {cat} ({earnedInCat}/{items.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {items.map((a) => {
                      const unlocked = unlockedSet.has(a.id);
                      return (
                        <div
                          key={a.id}
                          className={`p-2 rounded-sm border ${
                            unlocked
                              ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-100'
                              : 'bg-stone-900/70 border-stone-800 text-stone-400'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>{a.title}</span>
                            <span className="text-[10px]">
                              {unlocked ? '✓ Unlocked' : 'Locked'}
                            </span>
                          </div>
                          <p className="text-[11px] opacity-85 mt-0.5">{a.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            }
          )}
        </div>
      )}
    </div>
  );
}
