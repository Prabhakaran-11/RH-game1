import { CampProgressState } from './campProgress';
import { evaluateGearTrain } from './gearTrain';
import { elevationFromPressureIsa } from './hypsometry';
import { evaluateCalibration } from './thermometerCalibration';

export interface ExamStepResult {
  taskNumber: 45 | 46 | 47 | 48 | 49 | 50;
  id:
    | 'exam-prepare-fuel'
    | 'exam-stabilize-heat'
    | 'exam-run-pump'
    | 'exam-calibrate-probe'
    | 'exam-fresh-boil'
    | 'exam-submit-elevation';
  label: string;
  passed: boolean;
  detail: string;
}

export interface PracticalExamReport {
  steps: ExamStepResult[];
  allPassed: boolean;
  accuracyScore: number; // out of 40
  fuelScore: number; // out of 30
  stabilityScore: number; // out of 30
  totalScore: number; // out of 100
  stars: 0 | 1 | 2 | 3;
  missedSteps: ExamStepResult[];
}

/**
 * Evaluates Tasks 45–50 against actual live instrument values.
 * Scores accuracy (40), fuel use (30), and stability (30) out of 100 total,
 * awards up to 3 stars, and reports any missed steps for retry.
 */
export function evaluatePracticalExam(
  state: CampProgressState
): PracticalExamReport {
  const trueElevationM = elevationFromPressureIsa(state.pressureKpa);
  const gearResult = evaluateGearTrain(state.gearFrame);
  const calCheck = evaluateCalibration(state.thermometer);

  const fuelPrepared = state.hopperCharcoal >= 10;
  const heatStabilized =
    state.hearthLit &&
    !state.overheated &&
    state.hearthTemp >= 240 &&
    state.hearthTemp <= 320 &&
    state.steadyHoldSeconds >= 10;
  const pumpRunning = gearResult.isPowered;
  const probeCalibrated = state.thermometer.calibrated && calCheck.withinTolerance;
  const freshBoilRecorded = state.boilingTubes.some(
    (t) => t.waterMl > 0 && t.isStabilized && t.recordedReadingC !== null
  );
  const elevationErrorM =
    state.notebook.estimatedElevationM !== null
      ? Math.abs(state.notebook.estimatedElevationM - trueElevationM)
      : Infinity;
  const elevationSubmitted =
    state.notebook.surveySubmitted && elevationErrorM <= 25;

  const steps: ExamStepResult[] = [
    {
      taskNumber: 45,
      id: 'exam-prepare-fuel',
      label: 'Prepare fuel in hopper',
      passed: fuelPrepared,
      detail: fuelPrepared
        ? `Hopper loaded (${Math.round(state.hopperCharcoal)} units)`
        : 'Load at least 10 units of charcoal into the Hearth hopper.',
    },
    {
      taskNumber: 46,
      id: 'exam-stabilize-heat',
      label: 'Stabilize hearth heat',
      passed: heatStabilized,
      detail: heatStabilized
        ? `Steady at ${Math.round(state.hearthTemp)}°C (${state.steadyHoldSeconds.toFixed(0)}s)`
        : 'Keep hearth lit in 240–320°C band without overheating for 10s.',
    },
    {
      taskNumber: 47,
      id: 'exam-run-pump',
      label: 'Run water pump (20 RPM CW)',
      passed: pumpRunning,
      detail: pumpRunning
        ? 'Pump running at 20 RPM CW'
        : gearResult.failureReason ?? 'Configure the Gear Bench for 20 RPM CW.',
    },
    {
      taskNumber: 48,
      id: 'exam-calibrate-probe',
      label: 'Calibrate thermometer probe',
      passed: probeCalibrated,
      detail: probeCalibrated
        ? 'Probe calibrated within ±0.3°C'
        : 'Calibrate zero & scale within ±0.3°C and accept at the Thermometer.',
    },
    {
      taskNumber: 49,
      id: 'exam-fresh-boil',
      label: 'Record a fresh boil',
      passed: freshBoilRecorded,
      detail: freshBoilRecorded
        ? 'Stabilized boiling reading recorded'
        : 'Fill a vented tube, stabilize boiling, and record a fresh reading.',
    },
    {
      taskNumber: 50,
      id: 'exam-submit-elevation',
      label: 'Submit elevation estimate',
      passed: elevationSubmitted,
      detail: elevationSubmitted
        ? `Submitted ${Math.round(state.notebook.estimatedElevationM!)} m (±${elevationErrorM.toFixed(1)} m)`
        : 'Compute and submit the ISA elevation at the Survey Desk.',
    },
  ];

  // Accuracy score (0..40)
  let accuracyScore = 0;
  if (elevationSubmitted) {
    if (elevationErrorM <= 2) accuracyScore = 40;
    else if (elevationErrorM <= 10) accuracyScore = 34;
    else accuracyScore = 26;
  } else if (state.notebook.estimatedElevationM !== null) {
    accuracyScore = Math.max(0, Math.round(20 - elevationErrorM * 0.4));
  }

  // Fuel use score (0..30)
  const totalRemainingCharcoal =
    state.binCharcoal + state.bagCharcoal + state.hopperCharcoal;
  let fuelScore = 10;
  if (totalRemainingCharcoal >= 80) fuelScore = 30;
  else if (totalRemainingCharcoal >= 50) fuelScore = 24;
  else if (totalRemainingCharcoal >= 25) fuelScore = 18;

  // Stability score (0..30)
  const stabilityScore =
    (state.steadyHoldSeconds >= 10 ? 20 : Math.round((state.steadyHoldSeconds / 10) * 20)) +
    (!state.overheated && !state.outOfFuel ? 10 : 0);

  const totalScore = Math.min(100, accuracyScore + fuelScore + stabilityScore);
  const missedSteps = steps.filter((s) => !s.passed);
  const allPassed = missedSteps.length === 0;

  let stars: 0 | 1 | 2 | 3 = 0;
  if (allPassed) {
    if (totalScore >= 90) stars = 3;
    else if (totalScore >= 75) stars = 2;
    else stars = 1;
  }

  return {
    steps,
    allPassed,
    accuracyScore,
    fuelScore,
    stabilityScore,
    totalScore,
    stars,
    missedSteps,
  };
}
