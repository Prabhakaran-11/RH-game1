import { describe, expect, it } from 'vitest';
import {
  CHARCOAL_COLLECT_AMOUNT,
  HOPPER_MAX_CHARCOAL,
  INITIAL_BAG_CHARCOAL,
  INITIAL_BIN_CHARCOAL,
  INITIAL_WATER_TANK_ML,
  OVERHEAT_TEMP,
  STEADY_HOLD_TARGET_SECONDS,
  TARGET_BAND_MAX,
  TARGET_BAND_MIN,
  createInitialCampProgress,
  isTaskCompleted,
  onAcceptCalibration,
  onAdjustScaleFactor,
  onAdjustZeroOffset,
  onCalculateMeanTemp,
  onCollectCharcoal,
  onConfirmSteadyHearth,
  onConvertMeanToPressure,
  onEstimateIsaElevation,
  onGradePracticalExam,
  onLightHearth,
  onLoadHopper,
  onOpenStation,
  onPumpBellows,
  onReadAssignment,
  onReadHypsometerPrinciple,
  onRecordTubeReading,
  onRefillBagFromBin,
  onRetryMissedExamSteps,
  onSelectCalibrationBath,
  onSetAirflow,
  onSubmitCampSurvey,
  onToggleTubeValve,
  onUpdateGearFrame,
  onVentHeat,
  onVerifyNotebookSteps,
  stepHearthSimulation,
} from './campProgress';

describe('campProgress', () => {
  it('starts with 50 incomplete tasks, 100 bin charcoal, 20 bag charcoal, 40-unit hopper, and 3000 mL water tank', () => {
    const state = createInitialCampProgress();
    expect(state.tasks).toHaveLength(50);
    expect(state.highRidgeUnlocked).toBe(false);
    expect(state.tasks.every((t) => !t.completed)).toBe(true);
    expect(state.waterTankMl).toBe(INITIAL_WATER_TANK_ML);
    expect(state.boilingTubes).toHaveLength(3);
    expect(state.binCharcoal).toBe(INITIAL_BIN_CHARCOAL);
    expect(state.bagCharcoal).toBe(INITIAL_BAG_CHARCOAL);
    expect(state.hopperCharcoal).toBe(0);
    expect(HOPPER_MAX_CHARCOAL).toBe(40);
  });

  it('completes tasks 1 to 5 only on their specific actions and prevents duplicate charcoal rewards', () => {
    let state = createInitialCampProgress();

    // Unrelated action does not complete any task
    state = onAcceptCalibration(state);
    expect(state.tasks.filter((t) => t.completed)).toHaveLength(0);

    state = onOpenStation(state, 'survey-desk');
    expect(isTaskCompleted(state, 'visit-desk')).toBe(true);

    state = onReadAssignment(state);
    expect(isTaskCompleted(state, 'read-assignment')).toBe(true);

    state = onOpenStation(state, 'hearth');
    expect(isTaskCompleted(state, 'inspect-hearth')).toBe(true);

    state = onOpenStation(state, 'charcoal-bin');
    expect(isTaskCompleted(state, 'find-fuel-bin')).toBe(true);

    state = onCollectCharcoal(state);
    expect(isTaskCompleted(state, 'collect-charcoal')).toBe(true);
    expect(state.binCharcoal).toBe(INITIAL_BIN_CHARCOAL - CHARCOAL_COLLECT_AMOUNT);
    expect(state.bagCharcoal).toBe(INITIAL_BAG_CHARCOAL + CHARCOAL_COLLECT_AMOUNT);

    // Duplicate reward prevention
    const afterSecond = onCollectCharcoal(state);
    expect(afterSecond).toBe(state);
  });

  it('completes tasks 6 to 13: loads up to 40 units, burns gradually, pumps bellows, and holds band for 10s', () => {
    let state = createInitialCampProgress();
    state = onCollectCharcoal(state); // bag now has 40

    // Task 6: Load hopper (caps at 40)
    state = onLoadHopper(state, 50);
    expect(state.hopperCharcoal).toBe(40);
    expect(state.bagCharcoal).toBe(0);
    expect(isTaskCompleted(state, 'load-hopper')).toBe(true);

    // Task 7: Light hearth
    state = onLightHearth(state);
    expect(state.hearthLit).toBe(true);
    expect(isTaskCompleted(state, 'light-hearth')).toBe(true);

    // Task 8: Visit bellows
    state = onOpenStation(state, 'bellows');
    expect(isTaskCompleted(state, 'visit-bellows')).toBe(true);

    // Task 9: Pump bellows raises temperature
    const beforePump = state.hearthTemp;
    state = onPumpBellows(state);
    expect(state.hearthTemp).toBeGreaterThan(beforePump);
    expect(isTaskCompleted(state, 'pump-bellows')).toBe(true);

    // Task 10: Adjust airflow damper
    state = onSetAirflow(state, 'medium');
    expect(isTaskCompleted(state, 'adjust-airflow')).toBe(true);

    // Pump into the target band (240..320°C)
    while (state.hearthTemp < TARGET_BAND_MIN) {
      state = onPumpBellows(state);
    }
    expect(state.hearthTemp).toBeGreaterThanOrEqual(TARGET_BAND_MIN);
    expect(state.hearthTemp).toBeLessThanOrEqual(TARGET_BAND_MAX);
    expect(isTaskCompleted(state, 'enter-band')).toBe(true);

    // Hold needle inside target band for 10 seconds; verify gradual fuel burn
    const fuelBeforeBurn = state.hopperCharcoal;
    for (let i = 0; i < 20; i++) {
      state = stepHearthSimulation(state, 0.5);
    }
    expect(state.hopperCharcoal).toBeLessThan(fuelBeforeBurn);
    expect(state.steadyHoldSeconds).toBeGreaterThanOrEqual(STEADY_HOLD_TARGET_SECONDS);
    expect(isTaskCompleted(state, 'hold-band-10s')).toBe(true);

    // Task 13: Confirm steady hearth
    state = onConfirmSteadyHearth(state);
    expect(isTaskCompleted(state, 'confirm-steady')).toBe(true);
  });

  it('recovers from overheating via venting/low airflow and from running out of fuel via refill + reload', () => {
    let state = createInitialCampProgress();
    state = onLoadHopper(state, 5);
    state = onLightHearth(state);

    // Trigger overheat by pumping repeatedly
    for (let i = 0; i < 8; i++) {
      state = onPumpBellows(state);
    }
    expect(state.hearthTemp).toBeGreaterThanOrEqual(OVERHEAT_TEMP);
    expect(state.overheated).toBe(true);

    // Recover from overheating by venting heat and setting airflow low
    state = onSetAirflow(state, 'low');
    state = onVentHeat(state);
    state = onVentHeat(state);
    expect(state.overheated).toBe(false);

    // Burn until out of fuel
    for (let i = 0; i < 40; i++) {
      state = stepHearthSimulation(state, 0.5);
    }
    expect(state.hopperCharcoal).toBe(0);
    expect(state.hearthLit).toBe(false);
    expect(state.outOfFuel).toBe(true);

    // Recover from out-of-fuel: refill bag from bin, reload hopper, and relight
    state = onRefillBagFromBin(state, 20);
    state = onLoadHopper(state, 20);
    state = onLightHearth(state);
    expect(state.outOfFuel).toBe(false);
    expect(state.hearthLit).toBe(true);
    expect(state.hopperCharcoal).toBe(20);
  });

  it('completes tasks 14 to 21 at the Gear Bench when powering the water pump at 20 RPM CW', () => {
    let state = createInitialCampProgress();
    state = onOpenStation(state, 'gear-bench');
    expect(isTaskCompleted(state, 'visit-gear-bench')).toBe(true);
    expect(isTaskCompleted(state, 'inspect-gear-frame')).toBe(true);

    state = onUpdateGearFrame(state, {
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: true,
    });

    expect(isTaskCompleted(state, 'fit-driver-12t')).toBe(true);
    expect(isTaskCompleted(state, 'fit-middle-24t')).toBe(true);
    expect(isTaskCompleted(state, 'clear-optional-slot')).toBe(true);
    expect(isTaskCompleted(state, 'fit-output-36t')).toBe(true);
    expect(isTaskCompleted(state, 'connect-pump-wire')).toBe(true);
    expect(isTaskCompleted(state, 'power-water-pump')).toBe(true);
    expect(state.waterPumpPowered).toBe(true);
  });

  it('completes tasks 22 to 27: pumps from 3000 mL tank, boils near 97.8°C, and allows reading only when filled and stabilized', () => {
    let state = createInitialCampProgress();

    // Power the pump and light the hearth
    state = onLoadHopper(state, 20);
    state = onLightHearth(state);
    state = onUpdateGearFrame(state, {
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: true,
    });

    // Cannot record reading while tube is empty
    state = onRecordTubeReading(state, 'tube-1');
    expect(state.boilingTubes[0].recordedReadingC).toBeNull();
    expect(isTaskCompleted(state, 'record-boil-reading')).toBe(false);

    // Task 22 & 23: Inspect water tank and open Tube 1 fill valve
    state = onOpenStation(state, 'water-tank');
    expect(isTaskCompleted(state, 'inspect-water-tank')).toBe(true);
    state = onToggleTubeValve(state, 'tube-1');
    expect(isTaskCompleted(state, 'open-fill-valve')).toBe(true);

    // Pump water for 1 second -> draws 120 mL from 3000 mL tank
    state = stepHearthSimulation(state, 1);
    expect(state.waterTankMl).toBeLessThan(INITIAL_WATER_TANK_ML);
    expect(state.boilingTubes[0].waterMl).toBeGreaterThanOrEqual(100);
    expect(isTaskCompleted(state, 'fill-boiling-tube')).toBe(true);

    // Still cannot record reading before boiling stabilizes
    state = onRecordTubeReading(state, 'tube-1');
    expect(state.boilingTubes[0].recordedReadingC).toBeNull();

    // Task 25: Inspect boiling tubes
    state = onOpenStation(state, 'boiling-tube');
    expect(isTaskCompleted(state, 'inspect-boiling-tubes')).toBe(true);

    // Step simulation until boiling stabilizes near 97.8°C
    for (let i = 0; i < 20; i++) {
      state = stepHearthSimulation(state, 0.5);
    }
    expect(state.boilingTubes[0].isStabilized).toBe(true);
    expect(state.boilingTubes[0].tempC).toBeCloseTo(97.8, 1);
    expect(isTaskCompleted(state, 'stabilize-boiling')).toBe(true);

    // Task 27: Now recording reading succeeds
    state = onRecordTubeReading(state, 'tube-1');
    expect(state.boilingTubes[0].recordedReadingC).toBeCloseTo(97.8, 1);
    expect(isTaskCompleted(state, 'record-boil-reading')).toBe(true);
  });

  it('completes tasks 28 to 35 when calibrating zero and scale within ±0.3°C of both references', () => {
    let state = createInitialCampProgress();

    // Task 28 & 29
    state = onOpenStation(state, 'thermometer');
    expect(isTaskCompleted(state, 'visit-thermometer')).toBe(true);
    state = onReadHypsometerPrinciple(state);
    expect(isTaskCompleted(state, 'read-hypsometer-note')).toBe(true);

    // Reject calibration while out of tolerance
    state = onAcceptCalibration(state);
    expect(state.thermometer.calibrated).toBe(false);
    expect(isTaskCompleted(state, 'accept-calibration')).toBe(false);

    // Tasks 30–34: Ice bath, zero offset, hot ref, scale factor
    state = onSelectCalibrationBath(state, 'ice-bath');
    expect(isTaskCompleted(state, 'test-ice-bath')).toBe(true);

    state = onAdjustZeroOffset(state, 1.4);
    expect(isTaskCompleted(state, 'adjust-zero')).toBe(true);

    state = onSelectCalibrationBath(state, 'hot-ref');
    expect(isTaskCompleted(state, 'test-hot-ref')).toBe(true);

    state = onAdjustScaleFactor(state, 0.966);
    expect(isTaskCompleted(state, 'adjust-scale')).toBe(true);
    expect(isTaskCompleted(state, 'verify-calibration-tolerance')).toBe(true);

    // Task 35: Accept calibration
    state = onAcceptCalibration(state);
    expect(state.thermometer.calibrated).toBe(true);
    expect(isTaskCompleted(state, 'accept-calibration')).toBe(true);
  });

  it('completes tasks 36 to 44 at the Survey Desk using full precision until display', () => {
    let state = createInitialCampProgress();
    state = onLoadHopper(state, 30);
    state = onLightHearth(state);
    state = onUpdateGearFrame(state, {
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: true,
    });

    // Open all 3 tube valves and step until filled and stabilized
    state = onToggleTubeValve(state, 'tube-1');
    state = onToggleTubeValve(state, 'tube-2');
    state = onToggleTubeValve(state, 'tube-3');
    for (let i = 0; i < 20; i++) {
      state = stepHearthSimulation(state, 0.5);
    }

    // Tasks 36–38: Collect 3 stable readings
    state = onRecordTubeReading(state, 'tube-1');
    expect(isTaskCompleted(state, 'collect-reading-1')).toBe(true);
    state = onRecordTubeReading(state, 'tube-2');
    expect(isTaskCompleted(state, 'collect-reading-2')).toBe(true);
    state = onRecordTubeReading(state, 'tube-3');
    expect(isTaskCompleted(state, 'collect-reading-3')).toBe(true);

    // Task 39–44: Survey Notebook steps
    state = onOpenStation(state, 'survey-desk');
    expect(isTaskCompleted(state, 'open-survey-notebook')).toBe(true);

    state = onCalculateMeanTemp(state);
    expect(state.notebook.meanTempC).toBeCloseTo(97.8137, 3);
    expect(isTaskCompleted(state, 'calc-mean-temp')).toBe(true);

    state = onConvertMeanToPressure(state);
    expect(state.notebook.computedPressureKpa).toBeCloseTo(93.65, 2);
    expect(isTaskCompleted(state, 'convert-antoine-pressure')).toBe(true);

    state = onEstimateIsaElevation(state);
    expect(state.notebook.estimatedElevationM).toBeGreaterThan(655);
    expect(state.notebook.estimatedElevationM).toBeLessThan(665);
    expect(isTaskCompleted(state, 'estimate-isa-elevation')).toBe(true);

    state = onVerifyNotebookSteps(state);
    expect(isTaskCompleted(state, 'verify-notebook-steps')).toBe(true);

    state = onSubmitCampSurvey(state);
    expect(state.notebook.surveySubmitted).toBe(true);
    expect(isTaskCompleted(state, 'submit-camp-survey')).toBe(true);
  });

  it('grades practical exam (tasks 45-50) on actual instrument values, supports retry, scores /100 + stars, and unlocks High Ridge Hearth only when all 6 pass', () => {
    let state = createInitialCampProgress();

    // Grading before completing instruments fails and keeps High Ridge Hearth locked
    state = onGradePracticalExam(state);
    expect(state.examReport?.allPassed).toBe(false);
    expect(state.examReport?.stars).toBe(0);
    expect(state.examReport?.missedSteps.length).toBe(6);
    expect(state.highRidgeUnlocked).toBe(false);

    // Retry missed steps clears report
    state = onRetryMissedExamSteps(state);
    expect(state.examReport).toBeNull();

    // Perform all 6 real instrument steps
    state = onCollectCharcoal(state);
    state = onLoadHopper(state, 40);
    state = onLightHearth(state);
    state = onSetAirflow(state, 'medium');
    while (state.hearthTemp < TARGET_BAND_MIN) {
      state = onPumpBellows(state);
    }
    state = onUpdateGearFrame(state, {
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: true,
    });
    state = onAdjustZeroOffset(state, 1.4);
    state = onAdjustScaleFactor(state, 0.966);
    state = onAcceptCalibration(state);

    state = onToggleTubeValve(state, 'tube-1');
    state = onToggleTubeValve(state, 'tube-2');
    state = onToggleTubeValve(state, 'tube-3');
    for (let i = 0; i < 22; i++) {
      state = stepHearthSimulation(state, 0.5);
    }
    state = onRecordTubeReading(state, 'tube-1');
    state = onRecordTubeReading(state, 'tube-2');
    state = onRecordTubeReading(state, 'tube-3');
    state = onCalculateMeanTemp(state);
    state = onConvertMeanToPressure(state);
    state = onEstimateIsaElevation(state);
    state = onVerifyNotebookSteps(state);
    state = onSubmitCampSurvey(state);

    // Grade exam now -> all 6 pass, 3 stars, High Ridge Hearth unlocked!
    state = onGradePracticalExam(state);
    expect(state.examReport?.allPassed).toBe(true);
    expect(state.examReport?.totalScore).toBeGreaterThanOrEqual(90);
    expect(state.examReport?.totalScore).toBeLessThanOrEqual(100);
    expect(state.examReport?.stars).toBe(3);
    expect(state.highRidgeUnlocked).toBe(true);
    expect(isTaskCompleted(state, 'exam-prepare-fuel')).toBe(true);
    expect(isTaskCompleted(state, 'exam-stabilize-heat')).toBe(true);
    expect(isTaskCompleted(state, 'exam-run-pump')).toBe(true);
    expect(isTaskCompleted(state, 'exam-calibrate-probe')).toBe(true);
    expect(isTaskCompleted(state, 'exam-fresh-boil')).toBe(true);
    expect(isTaskCompleted(state, 'exam-submit-elevation')).toBe(true);
  });
});
