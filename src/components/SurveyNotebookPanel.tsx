import {
  BoilingTubeState,
  SurveyNotebookState,
} from '../game/campProgress';
import { PracticalExamReport } from '../game/practicalExam';

interface SurveyNotebookPanelProps {
  tubes: BoilingTubeState[];
  notebook: SurveyNotebookState;
  examReport: PracticalExamReport | null;
  assignmentRead: boolean;
  onReadAssignment: () => void;
  onCalculateMean: () => void;
  onConvertPressure: () => void;
  onEstimateElevation: () => void;
  onVerifySteps: () => void;
  onSubmitSurvey: () => void;
  onGradeExam: () => void;
  onRetryMissed: () => void;
}

export function SurveyNotebookPanel({
  tubes,
  notebook,
  examReport,
  assignmentRead,
  onReadAssignment,
  onCalculateMean,
  onConvertPressure,
  onEstimateElevation,
  onVerifySteps,
  onSubmitSurvey,
  onGradeExam,
  onRetryMissed,
}: SurveyNotebookPanelProps) {
  const recordedCount = tubes.filter((t) => t.recordedReadingC !== null).length;

  return (
    <div className="mt-4 pt-3 border-t border-stone-800 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
          Surveyor&apos;s Notebook
        </span>
        <button
          type="button"
          disabled={assignmentRead}
          onClick={onReadAssignment}
          className="px-3 py-1 rounded-sm bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-400 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          {assignmentRead ? 'Assignment Read' : 'Read Assignment'}
        </button>
      </div>

      {/* Three stable readings */}
      <div className="bg-amber-50/95 text-stone-900 rounded-sm p-3 space-y-2 border border-amber-900/40">
        <div className="flex items-center justify-between text-[11px] font-semibold text-amber-950">
          <span>1. Three Stable Boiling Readings ({recordedCount}/3)</span>
          <span>Units: °C</span>
        </div>
        <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
          {tubes.map((t) => (
            <div
              key={t.id}
              className="bg-amber-100/80 border border-amber-900/20 rounded-xs px-2 py-1 text-center"
            >
              {t.label}:{' '}
              {t.recordedReadingC !== null
                ? `${t.recordedReadingC.toFixed(2)} °C`
                : '—'}
            </div>
          ))}
        </div>

        {/* Step 2: Mean */}
        <div className="flex items-center justify-between pt-1 border-t border-amber-900/15">
          <div>
            <span className="font-semibold">2. Mean Temperature: </span>
            <span className="font-mono">
              {notebook.meanTempC !== null
                ? `${notebook.meanTempC.toFixed(2)} °C`
                : 'Pending'}
            </span>
          </div>
          <button
            type="button"
            disabled={recordedCount < 3 || notebook.meanTempC !== null}
            onClick={onCalculateMean}
            className="px-2.5 py-1 rounded-sm bg-amber-700 hover:bg-amber-600 disabled:bg-stone-300 disabled:text-stone-500 text-amber-50 font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Calculate Mean
          </button>
        </div>

        {/* Step 3: Antoine Pressure */}
        <div className="flex items-center justify-between pt-1 border-t border-amber-900/15">
          <div>
            <span className="font-semibold">3. Pressure (Antoine): </span>
            <span className="font-mono">
              {notebook.computedPressureKpa !== null
                ? `${notebook.computedPressureKpa.toFixed(2)} kPa`
                : 'Pending'}
            </span>
          </div>
          <button
            type="button"
            disabled={
              notebook.meanTempC === null ||
              notebook.computedPressureKpa !== null
            }
            onClick={onConvertPressure}
            className="px-2.5 py-1 rounded-sm bg-amber-700 hover:bg-amber-600 disabled:bg-stone-300 disabled:text-stone-500 text-amber-50 font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Convert to kPa
          </button>
        </div>

        {/* Step 4: ISA Elevation */}
        <div className="flex items-center justify-between pt-1 border-t border-amber-900/15">
          <div>
            <span className="font-semibold">4. Elevation (ISA): </span>
            <span className="font-mono">
              {notebook.estimatedElevationM !== null
                ? `${notebook.estimatedElevationM.toFixed(1)} m`
                : 'Pending'}
            </span>
          </div>
          <button
            type="button"
            disabled={
              notebook.computedPressureKpa === null ||
              notebook.estimatedElevationM !== null
            }
            onClick={onEstimateElevation}
            className="px-2.5 py-1 rounded-sm bg-amber-700 hover:bg-amber-600 disabled:bg-stone-300 disabled:text-stone-500 text-amber-50 font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Estimate Elevation
          </button>
        </div>
      </div>

      {/* Verify & Submit */}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={notebook.estimatedElevationM === null || notebook.stepsVerified}
          onClick={onVerifySteps}
          className="px-3 py-1.5 rounded-sm bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-amber-100 border border-amber-700/40 font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          {notebook.stepsVerified ? 'Steps Verified' : 'Verify Steps & Units'}
        </button>
        <button
          type="button"
          disabled={!notebook.stepsVerified || notebook.surveySubmitted}
          onClick={onSubmitSurvey}
          className="px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          {notebook.surveySubmitted ? 'Survey Submitted' : 'Submit Survey'}
        </button>
        <button
          type="button"
          onClick={onGradeExam}
          className="px-3 py-1.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold cursor-pointer"
        >
          Grade Practical Exam
        </button>
      </div>

      {/* Practical Exam Report (Tasks 45–50) */}
      {examReport && (
        <div
          aria-label="Practical Exam Report"
          className="bg-stone-900/95 border border-amber-700/60 rounded-sm p-3 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-amber-200">
              Practical Exam: {examReport.totalScore}/100
            </span>
            <span className="text-amber-400 font-bold tracking-widest">
              {'★'.repeat(examReport.stars)}
              {'☆'.repeat(3 - examReport.stars)}
            </span>
          </div>
          <div className="flex gap-3 text-[11px] text-stone-300">
            <span>Accuracy: {examReport.accuracyScore}/40</span>
            <span>Fuel: {examReport.fuelScore}/30</span>
            <span>Stability: {examReport.stabilityScore}/30</span>
          </div>
          <ul className="space-y-0.5 text-[11px]">
            {examReport.steps.map((s) => (
              <li
                key={s.id}
                className={s.passed ? 'text-emerald-300' : 'text-amber-300'}
              >
                {s.passed ? '✓' : '✗'} {s.label} — {s.detail}
              </li>
            ))}
          </ul>
          {examReport.allPassed ? (
            <p className="text-emerald-300 font-semibold text-[11px]">
              All 6 exam tasks passed! High Ridge Hearth is now unlocked on the Survey Map.
            </p>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onRetryMissed}
                className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/50 font-semibold cursor-pointer"
              >
                Retry Missed Steps
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
