import { CampProgressState } from './campProgress';
import { evaluateCompoundGearTrain } from './compoundGearTrain';
import {
  FOOTHILL_FORGE_PRESSURE_KPA,
  antoineBoilingPointC,
  elevationFromPressureIsa,
} from './hypsometry';
import {
  RidgeProgressState,
  isEquipmentShielded,
  isRidgeProbeStable,
} from './ridgeProgress';
import { evaluateCalibration } from './thermometerCalibration';

export type MasteryTitle =
  | 'Grand Alpine Hypsometrist'
  | 'Master Mountain Surveyor'
  | 'Certified Ridge Surveyor'
  | 'Field Apprentice';

export interface ExpeditionCheck {
  taskNumber: number;
  id:
    | 'exp-wind-shielded'
    | 'exp-gust-1'
    | 'exp-gust-2'
    | 'exp-fuel-conserved'
    | 'exp-hearth-steady'
    | 'exp-gear-valid'
    | 'exp-gear-inspected'
    | 'exp-pump-powered'
    | 'exp-probe-stable'
    | 'exp-probe-calibrated'
    | 'exp-three-samples'
    | 'exp-mean-pressure'
    | 'exp-elevation-verified'
    | 'exp-boiling-explained';
  label: string;
  passed: boolean;
  detail: string;
}

export interface CampReadingSummary {
  campName: string;
  meanTempC: number;
  pressureKpa: number;
  elevationM: number;
}

export interface FinalExpeditionReport {
  checks: ExpeditionCheck[];
  failedChecks: ExpeditionCheck[];
  allPassed: boolean;
  score: number; // 0..100
  masteryTitle: MasteryTitle;
  foothillSummary: CampReadingSummary;
  ridgeSummary: CampReadingSummary;
  measuredHeightDifferenceM: number;
}

export function getMasteryTitle(score: number): MasteryTitle {
  if (score >= 92) return 'Grand Alpine Hypsometrist';
  if (score >= 80) return 'Master Mountain Surveyor';
  if (score >= 65) return 'Certified Ridge Surveyor';
  return 'Field Apprentice';
}

/**
 * Evaluates Ridge Tasks 46–59 against live expedition state, generates the
 * dual-camp final survey report from both camps' actual readings, computes
 * the measured height difference, and awards a mastery title based on score.
 */
export function evaluateFinalExpedition(
  ridge: RidgeProgressState,
  foothill: CampProgressState
): FinalExpeditionReport {
  const gearEval = evaluateCompoundGearTrain(ridge.sixSlotGear);
  const calEval = evaluateCalibration(ridge.thermometer);
  const trueRidgeElevM = elevationFromPressureIsa(ridge.pressureKpa);
  const remainingFuel =
    ridge.binCharcoal + ridge.bagCharcoal + ridge.hopperCharcoal;

  const ridgeElevErr =
    ridge.notebook.estimatedElevationM !== null
      ? Math.abs(ridge.notebook.estimatedElevationM - trueRidgeElevM)
      : Infinity;

  const checks: ExpeditionCheck[] = [
    {
      taskNumber: 46,
      id: 'exp-wind-shielded',
      label: 'Wind shield positioned',
      passed: isEquipmentShielded(ridge),
      detail: isEquipmentShielded(ridge)
        ? `Shield blocks ${ridge.windDirection.toUpperCase()} wind`
        : 'Shield does not block current wind direction.',
    },
    {
      taskNumber: 47,
      id: 'exp-gust-1',
      label: 'Gust 1 managed',
      passed: ridge.gust1Survived,
      detail: ridge.gust1Survived ? 'Gust 1 survived' : 'Gust 1 not completed.',
    },
    {
      taskNumber: 48,
      id: 'exp-gust-2',
      label: 'Gust 2 managed',
      passed: ridge.gust2Survived,
      detail: ridge.gust2Survived ? 'Gust 2 survived' : 'Gust 2 not completed.',
    },
    {
      taskNumber: 49,
      id: 'exp-fuel-conserved',
      label: 'Fuel conserved',
      passed: remainingFuel >= 10 && !ridge.outOfFuel,
      detail:
        remainingFuel >= 10 && !ridge.outOfFuel
          ? `${Math.round(remainingFuel)} units remaining`
          : 'Insufficient fuel remaining or hopper ran empty.',
    },
    {
      taskNumber: 50,
      id: 'exp-hearth-steady',
      label: 'Hearth steady',
      passed: ridge.hearthLit && !ridge.overheated,
      detail:
        ridge.hearthLit && !ridge.overheated
          ? `Lit at ${Math.round(ridge.hearthTemp)}°C`
          : 'Hearth must be lit and not overheated.',
    },
    {
      taskNumber: 51,
      id: 'exp-gear-valid',
      label: '6-slot gear train valid',
      passed: gearEval.isValidForPump,
      detail: gearEval.isValidForPump
        ? `${gearEval.outputRpm} RPM ${gearEval.outputDirection}`
        : gearEval.failureReason ?? 'Invalid gear setup.',
    },
    {
      taskNumber: 52,
      id: 'exp-gear-inspected',
      label: 'Speed, torque & lube inspected',
      passed:
        ridge.inspectedSpeed &&
        ridge.inspectedTorque &&
        ridge.inspectedLubrication,
      detail:
        ridge.inspectedSpeed &&
        ridge.inspectedTorque &&
        ridge.inspectedLubrication
          ? 'All pre-start checks logged'
          : 'Complete all three pre-start gear inspections.',
    },
    {
      taskNumber: 53,
      id: 'exp-pump-powered',
      label: 'Ridge pump powered',
      passed: ridge.ridgePumpRunning,
      detail: ridge.ridgePumpRunning ? 'Pump running' : 'Start the Ridge Water Pump.',
    },
    {
      taskNumber: 54,
      id: 'exp-probe-stable',
      label: 'Cold probe stabilized',
      passed: isRidgeProbeStable(ridge),
      detail: isRidgeProbeStable(ridge)
        ? 'Drift cleared (0.00°C)'
        : 'Cold probe still warming up.',
    },
    {
      taskNumber: 55,
      id: 'exp-probe-calibrated',
      label: 'Probe calibrated',
      passed: ridge.thermometer.calibrated && calEval.withinTolerance,
      detail:
        ridge.thermometer.calibrated && calEval.withinTolerance
          ? 'Within ±0.3°C'
          : 'Calibrate and accept probe within ±0.3°C.',
    },
    {
      taskNumber: 56,
      id: 'exp-three-samples',
      label: 'Three samples recorded',
      passed: ridge.boilingTubes.every((t) => t.recordedReadingC !== null),
      detail: `${ridge.boilingTubes.filter((t) => t.recordedReadingC !== null).length}/3 samples recorded`,
    },
    {
      taskNumber: 57,
      id: 'exp-mean-pressure',
      label: 'Mean & pressure computed',
      passed:
        ridge.notebook.meanTempC !== null &&
        ridge.notebook.computedPressureKpa !== null,
      detail:
        ridge.notebook.computedPressureKpa !== null
          ? `${ridge.notebook.computedPressureKpa.toFixed(1)} kPa`
          : 'Compute mean temperature and Antoine pressure.',
    },
    {
      taskNumber: 58,
      id: 'exp-elevation-verified',
      label: 'Elevation verified',
      passed: ridgeElevErr <= 30,
      detail:
        ridge.notebook.estimatedElevationM !== null
          ? `${Math.round(ridge.notebook.estimatedElevationM)} m (±${ridgeElevErr.toFixed(1)} m)`
          : 'Estimate ISA elevation at the Survey Desk.',
    },
    {
      taskNumber: 59,
      id: 'exp-boiling-explained',
      label: 'Lower boiling point explained',
      passed: ridge.notebook.comparedCamps && ridge.notebook.explanationCorrect,
      detail:
        ridge.notebook.comparedCamps && ridge.notebook.explanationCorrect
          ? 'Pressure-altitude relationship verified'
          : 'Compare camps and explain the lower boiling point.',
    },
  ];

  const failedChecks = checks.filter((c) => !c.passed);
  const allPassed = failedChecks.length === 0;

  // Score out of 100: Wind (25) + Fuel (25) + Pump/Calibration (25) + Accuracy (25)
  const windScore =
    (isEquipmentShielded(ridge) ? 9 : 0) +
    (ridge.gust1Survived ? 8 : 0) +
    (ridge.gust2Survived ? 8 : 0);
  const fuelScore =
    remainingFuel >= 25
      ? 25
      : remainingFuel >= 15
      ? 20
      : remainingFuel >= 10
      ? 15
      : 5;
  const equipmentScore =
    (gearEval.isValidForPump ? 9 : 0) +
    (ridge.ridgePumpRunning ? 8 : 0) +
    (ridge.thermometer.calibrated && calEval.withinTolerance ? 8 : 0);
  const accuracyScore =
    ridgeElevErr <= 5
      ? 25
      : ridgeElevErr <= 15
      ? 20
      : ridgeElevErr <= 30
      ? 15
      : 0;

  const score = Math.min(100, windScore + fuelScore + equipmentScore + accuracyScore);

  // Build dual-camp summary from both camps' actual readings
  const foothillPressureKpa =
    foothill.notebook.computedPressureKpa ?? FOOTHILL_FORGE_PRESSURE_KPA;
  const foothillMeanTempC =
    foothill.notebook.meanTempC ?? antoineBoilingPointC(foothillPressureKpa);
  const foothillElevationM =
    foothill.notebook.estimatedElevationM ??
    elevationFromPressureIsa(foothillPressureKpa);

  const ridgePressureKpa =
    ridge.notebook.computedPressureKpa ?? ridge.pressureKpa;
  const ridgeMeanTempC =
    ridge.notebook.meanTempC ?? antoineBoilingPointC(ridgePressureKpa);
  const ridgeElevationM =
    ridge.notebook.estimatedElevationM ??
    elevationFromPressureIsa(ridgePressureKpa);

  const measuredHeightDifferenceM = ridgeElevationM - foothillElevationM;

  return {
    checks,
    failedChecks,
    allPassed,
    score,
    masteryTitle: getMasteryTitle(score),
    foothillSummary: {
      campName: 'Foothill Forge',
      meanTempC: foothillMeanTempC,
      pressureKpa: foothillPressureKpa,
      elevationM: foothillElevationM,
    },
    ridgeSummary: {
      campName: 'High Ridge Hearth',
      meanTempC: ridgeMeanTempC,
      pressureKpa: ridgePressureKpa,
      elevationM: ridgeElevationM,
    },
    measuredHeightDifferenceM,
  };
}
