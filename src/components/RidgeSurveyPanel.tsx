import { BoilingTubeState } from '../game/campProgress';
import { FinalExpeditionReport } from '../game/finalExpedition';
import {
  FOOTHILL_FORGE_PRESSURE_KPA,
  antoineBoilingPointC,
  elevationFromPressureIsa,
} from '../game/hypsometry';
import {
  BoilingExplanationChoice,
  RidgeNotebookState,
} from '../game/ridgeProgress';

interface RidgeSurveyPanelProps {
  tubes: BoilingTubeState[];
  notebook: RidgeNotebookState;
  finalReport: FinalExpeditionReport | null;
  foothillElevationM: number | null;
  onCalculateMeanPressure: () => void;
  onEstimateElevation: () => void;
  onCompareCamps: () => void;
  onExplain: (choice: BoilingExplanationChoice) => void;
  onCertifyExpedition: () => void;
  onRetryExpedition: () => void;
}

export function RidgeSurveyPanel({
  tubes,
  notebook,
  finalReport,
  foothillElevationM,
  onCalculateMeanPressure,
  onEstimateElevation,
  onCompareCamps,
  onExplain,
  onCertifyExpedition,
  onRetryExpedition,
}: RidgeSurveyPanelProps) {
  const recordedCount = tubes.filter((t) => t.recordedReadingC !== null).length;
  const foothillBoilC = antoineBoilingPointC(FOOTHILL_FORGE_PRESSURE_KPA);
  const foothillElev =
    foothillElevationM ?? elevationFromPressureIsa(FOOTHILL_FORGE_PRESSURE_KPA);

  return (
    <div className="mt-3 pt-3 border-t border-stone-800 space-y-2.5 text-xs">
      {/* 3 sample readings & ISA calculation */}
      <div className="bg-amber-50/95 text-stone-900 rounded-sm p-2.5 space-y-1.5 border border-amber-900/40">
        <div className="flex justify-between font-semibold text-[11px] text-amber-950">
          <span>Ridge Samples ({recordedCount}/3)</span>
          <span>Target: ~90.0°C at 70.1 kPa</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
          {tubes.map((t) => (
            <div
              key={t.id}
              className="bg-amber-100/80 border border-amber-900/20 rounded-xs px-1.5 py-0.5 text-center"
            >
              {t.label}:{' '}
              {t.recordedReadingC !== null
                ? `${t.recordedReadingC.toFixed(2)}°C`
                : '—'}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-amber-900/15">
          <span>
            Mean / Pressure:{' '}
            <strong className="font-mono">
              {notebook.meanTempC !== null && notebook.computedPressureKpa !== null
                ? `${notebook.meanTempC.toFixed(2)}°C / ${notebook.computedPressureKpa.toFixed(1)} kPa`
                : 'Pending'}
            </strong>
          </span>
          <button
            type="button"
            disabled={recordedCount < 3 || notebook.computedPressureKpa !== null}
            onClick={onCalculateMeanPressure}
            className="px-2 py-0.5 rounded-sm bg-amber-700 hover:bg-amber-600 disabled:bg-stone-300 disabled:text-stone-500 text-amber-50 font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Calculate
          </button>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-amber-900/15">
          <span>
            Elevation (ISA):{' '}
            <strong className="font-mono">
              {notebook.estimatedElevationM !== null
                ? `${Math.round(notebook.estimatedElevationM).toLocaleString()} m`
                : 'Pending'}
            </strong>
          </span>
          <button
            type="button"
            disabled={
              notebook.computedPressureKpa === null ||
              notebook.estimatedElevationM !== null
            }
            onClick={onEstimateElevation}
            className="px-2 py-0.5 rounded-sm bg-amber-700 hover:bg-amber-600 disabled:bg-stone-300 disabled:text-stone-500 text-amber-50 font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Estimate (m)
          </button>
        </div>
      </div>

      {/* Side-by-side Camp Comparison */}
      <div
        aria-label="Camp Comparison"
        className="bg-stone-900/95 border border-sky-800/60 rounded-sm p-2.5 space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold">
            Side-by-Side Camp Comparison
          </span>
          <button
            type="button"
            disabled={notebook.comparedCamps}
            onClick={onCompareCamps}
            className="px-2 py-0.5 rounded-sm bg-sky-600 hover:bg-sky-500 disabled:bg-stone-800 disabled:text-stone-400 text-stone-950 font-semibold text-[10px] cursor-pointer disabled:cursor-not-allowed"
          >
            {notebook.comparedCamps ? 'Compared' : 'Log Comparison'}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="bg-stone-950/80 border border-amber-800/40 rounded-xs p-2">
            <div className="font-semibold text-amber-200">Foothill Forge</div>
            <div className="text-stone-300">Pressure: {FOOTHILL_FORGE_PRESSURE_KPA} kPa</div>
            <div className="text-stone-300">Boil: {foothillBoilC.toFixed(1)}°C</div>
            <div className="text-stone-300">Elevation: ~{Math.round(foothillElev)} m</div>
          </div>
          <div className="bg-stone-950/80 border border-sky-800/50 rounded-xs p-2">
            <div className="font-semibold text-sky-200">High Ridge Hearth</div>
            <div className="text-stone-300">
              Pressure: {(notebook.computedPressureKpa ?? 70.1).toFixed(1)} kPa
            </div>
            <div className="text-stone-300">
              Boil: {(notebook.meanTempC ?? 90.0).toFixed(1)}°C
            </div>
            <div className="text-stone-300">
              Elevation: ~{Math.round(notebook.estimatedElevationM ?? 3001).toLocaleString()} m
            </div>
          </div>
        </div>

        {/* Explain why boiling point is lower */}
        <div className="pt-1 border-t border-stone-800 space-y-1.5">
          <p className="text-[11px] text-amber-100 font-medium">
            Why does water boil at ~90°C on High Ridge Hearth instead of ~97.8°C?
          </p>
          <div className="flex flex-col gap-1">
            {(
              [
                {
                  id: 'lower-pressure',
                  text: 'Lower atmospheric pressure at higher elevation (70.1 vs 93.65 kPa) lets water boil at a lower temperature.',
                },
                {
                  id: 'colder-air',
                  text: 'Cold snowy air lowers the boiling temperature directly.',
                },
                {
                  id: 'less-charcoal',
                  text: 'Using less charcoal reduces the boiling point of water.',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onExplain(opt.id)}
                className={`text-left px-2 py-1 rounded-sm text-[11px] border cursor-pointer ${
                  notebook.explanationChoice === opt.id
                    ? opt.id === 'lower-pressure'
                      ? 'bg-emerald-950/70 border-emerald-500 text-emerald-200'
                      : 'bg-red-950/70 border-red-500 text-red-200'
                    : 'bg-stone-800 border-stone-700 text-stone-200 hover:bg-stone-700'
                }`}
              >
                {opt.text}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Final Expedition Certification (Tasks 46–60) */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onCertifyExpedition}
          className="px-3 py-1.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold cursor-pointer"
        >
          Certify Final Expedition
        </button>
      </div>

      {finalReport && (
        <div
          aria-label="Final Survey Report"
          className="bg-stone-900/95 border border-amber-600/70 rounded-sm p-2.5 space-y-2 text-[11px]"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-amber-200">
              Final Expedition: {finalReport.score}/100
            </span>
            <span className="px-2 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold">
              {finalReport.masteryTitle}
            </span>
          </div>

          {finalReport.allPassed ? (
            <div className="space-y-1 text-emerald-200">
              <p className="font-semibold">
                Final Survey Report Certified — Measured Height Difference: +
                {Math.round(finalReport.measuredHeightDifferenceM).toLocaleString()} m
              </p>
              <p className="text-stone-300">
                Foothill Forge: {finalReport.foothillSummary.meanTempC.toFixed(1)}°C ·{' '}
                {finalReport.foothillSummary.pressureKpa.toFixed(1)} kPa ·{' '}
                {Math.round(finalReport.foothillSummary.elevationM)} m
              </p>
              <p className="text-stone-300">
                High Ridge Hearth: {finalReport.ridgeSummary.meanTempC.toFixed(1)}°C ·{' '}
                {finalReport.ridgeSummary.pressureKpa.toFixed(1)} kPa ·{' '}
                {Math.round(finalReport.ridgeSummary.elevationM).toLocaleString()} m
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <p className="text-amber-300 font-medium">
                Failed checks ({finalReport.failedChecks.length}):
              </p>
              <ul className="max-h-24 overflow-y-auto space-y-0.5 text-amber-200/90">
                {finalReport.failedChecks.map((c) => (
                  <li key={c.id}>
                    ✗ {c.label} — {c.detail}
                  </li>
                ))}
              </ul>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onRetryExpedition}
                  className="px-2.5 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/50 font-semibold cursor-pointer"
                >
                  Retry Failed Checks
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
