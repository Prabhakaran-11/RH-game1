import { describe, expect, it, vi } from 'vitest';
import { createInitialCampProgress } from './campProgress';
import { getMasteryTitle } from './finalExpedition';
import { createInitialEmbers } from './hearthRenderer';
import { GAME_WIDTH } from './hypsometry';
import {
  EXPOSED_COOLING_RATE_C_PER_SEC,
  GUST_CHALLENGE_LIMITED_BAG,
  GUST_CHALLENGE_LIMITED_HOPPER,
  RIDGE_INITIAL_BAG_CHARCOAL,
  RIDGE_INITIAL_BIN_CHARCOAL,
  RIDGE_INITIAL_WATER_TANK_ML,
  SHIELDED_COOLING_RATE_C_PER_SEC,
  createInitialRidgeProgress,
  getGustForecast,
  getRidgeCoolingRate,
  isEquipmentShielded,
  isRidgeProbeStable,
  isRidgeTaskCompleted,
  onAcceptRidgeCalibration,
  onCertifyFinalExpedition,
  onCheckGustForecast,
  onConfirmRidgeShelter,
  onInspectRidgeGear,
  onMoveWindShield,
  onOpenRidgeStation,
  onReadWindDirection,
  onRestoreGustCheckpoint,
  onRetryFinalExpedition,
  onRidgeAdjustCalibration,
  onRidgeCalculateMeanAndPressure,
  onRidgeCollectCharcoal,
  onRidgeCompareCamps,
  onRidgeEstimateElevation,
  onRidgeExplainBoilingPoint,
  onRidgeLoadAndLight,
  onRidgeLoadFuel,
  onRidgePumpBellows,
  onRidgeRecordSample,
  onRidgeSetAirflow,
  onRidgeToggleSampleValve,
  onStartGustChallenge,
  onStartRidgePump,
  onUpdateRidgeGear,
  stepRidgeSimulation,
} from './ridgeProgress';
import {
  RIDGE_WORKSHOP_STATIONS,
  renderRidgeWorkshopScene,
} from './ridgeWorkshopRenderer';
import {
  SURVEYOR_MAX_X,
  SURVEYOR_MIN_X,
  findNearestStation,
} from './surveyor';

function createMockContext2D(): CanvasRenderingContext2D {
  const gradient = { addColorStop: vi.fn() } as unknown as CanvasGradient;
  return {
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
}

describe('High Ridge Hearth snowy workshop & wind physics', () => {
  it('defines 10 reachable non-overlapping stations (original 8 + Wind Gauge + Wind Shield) and draws all labels', () => {
    expect(RIDGE_WORKSHOP_STATIONS).toHaveLength(10);
    const ids = RIDGE_WORKSHOP_STATIONS.map((s) => s.id);
    expect(ids).toContain('wind-gauge');
    expect(ids).toContain('wind-shield');

    for (let i = 0; i < RIDGE_WORKSHOP_STATIONS.length; i++) {
      const s = RIDGE_WORKSHOP_STATIONS[i];
      expect(s.x).toBeGreaterThanOrEqual(SURVEYOR_MIN_X);
      expect(s.x).toBeLessThanOrEqual(SURVEYOR_MAX_X);
      expect(s.x + s.width / 2).toBeLessThan(GAME_WIDTH);
      expect(findNearestStation(s.x, RIDGE_WORKSHOP_STATIONS)?.id).toBe(s.id);
      if (i > 0) {
        const prev = RIDGE_WORKSHOP_STATIONS[i - 1];
        expect(s.x - s.width / 2).toBeGreaterThan(prev.x + prev.width / 2);
      }
    }

    const ctx = createMockContext2D();
    renderRidgeWorkshopScene(ctx, 1.5, createInitialEmbers(12), 'west', 'west');
    const labels = vi.mocked(ctx.fillText).mock.calls.map((c) => c[0]);
    for (const s of RIDGE_WORKSHOP_STATIONS) {
      expect(labels).toContain(s.label);
    }
  });

  it('has its own supplies and cools exposed equipment significantly faster than shielded equipment', () => {
    const initial = createInitialRidgeProgress();
    expect(initial.binCharcoal).toBe(RIDGE_INITIAL_BIN_CHARCOAL);
    expect(initial.bagCharcoal).toBe(RIDGE_INITIAL_BAG_CHARCOAL);
    expect(initial.waterTankMl).toBe(RIDGE_INITIAL_WATER_TANK_ML);
    expect(initial.tasks).toHaveLength(60);

    // Compare cooling rate when unlit from 260°C: exposed vs shielded
    const exposedStart = { ...initial, hearthTemp: 260, shieldPosition: 'stowed' as const };
    const shieldedStart = { ...initial, hearthTemp: 260, shieldPosition: 'west' as const };

    expect(isEquipmentShielded(exposedStart)).toBe(false);
    expect(isEquipmentShielded(shieldedStart)).toBe(true);
    expect(getRidgeCoolingRate(exposedStart)).toBe(EXPOSED_COOLING_RATE_C_PER_SEC);
    expect(getRidgeCoolingRate(shieldedStart)).toBe(SHIELDED_COOLING_RATE_C_PER_SEC);

    const exposedAfter = stepRidgeSimulation(exposedStart, 2);
    const shieldedAfter = stepRidgeSimulation(shieldedStart, 2);
    expect(exposedAfter.hearthTemp).toBeLessThan(shieldedAfter.hearthTemp - 30);
  });

  it('completes ridge tasks 1 to 10 around exploring, reading wind, positioning shield, and verifying heat gain', () => {
    let state = createInitialRidgeProgress();

    state = onOpenRidgeStation(state, 'survey-desk');
    state = onOpenRidgeStation(state, 'hearth');
    state = onOpenRidgeStation(state, 'charcoal-bin');
    state = onOpenRidgeStation(state, 'wind-gauge');
    state = onReadWindDirection(state);
    state = onOpenRidgeStation(state, 'wind-shield');

    // Wrong shield position does not complete Task 7
    state = onMoveWindShield(state, 'east');
    expect(isRidgeTaskCompleted(state, 'ridge-position-shield')).toBe(false);

    // Correct shield position (matching west wind) completes Task 7
    state = onMoveWindShield(state, 'west');
    expect(isRidgeTaskCompleted(state, 'ridge-position-shield')).toBe(true);

    // Collect fuel, load & light hearth (Task 8)
    state = onRidgeCollectCharcoal(state, 20);
    state = onRidgeLoadAndLight(state);
    expect(isRidgeTaskCompleted(state, 'ridge-light-hearth')).toBe(true);

    // Step simulation while shielded -> reaches target band & completes Task 9
    for (let i = 0; i < 16; i++) {
      state = stepRidgeSimulation(state, 0.5);
    }
    expect(isRidgeTaskCompleted(state, 'ridge-observe-heat-gain')).toBe(true);

    // Confirm sheltered workshop (Task 10)
    state = onConfirmRidgeShelter(state);
    expect(isRidgeTaskCompleted(state, 'ridge-confirm-shelter')).toBe(true);
    expect(state.tasks.slice(0, 10).every((t) => t.completed)).toBe(true);
  });

  it('completes ridge tasks 11 to 20 through two repeatable gusts and recovers from empty hopper via checkpoint', () => {
    let state = createInitialRidgeProgress();

    // Task 11 & 12: Review forecast and save checkpoint with limited charcoal
    state = onCheckGustForecast(state);
    expect(isRidgeTaskCompleted(state, 'ridge-review-forecast')).toBe(true);

    state = onStartGustChallenge(state);
    expect(isRidgeTaskCompleted(state, 'ridge-save-checkpoint')).toBe(true);
    expect(state.binCharcoal).toBe(0);
    expect(state.bagCharcoal).toBe(GUST_CHALLENGE_LIMITED_BAG);
    expect(state.hopperCharcoal).toBe(GUST_CHALLENGE_LIMITED_HOPPER);
    expect(state.gustCheckpoint).not.toBeNull();

    // Forecast before Gust 1 shows approaching West gust
    const beforeGust1 = getGustForecast(1);
    expect(beforeGust1.nextGust?.direction).toBe('west');

    // Simulate burning the hopper completely empty (high airflow)
    let depleted = onRidgeSetAirflow(state, 'high');
    for (let i = 0; i < 40; i++) {
      depleted = stepRidgeSimulation(depleted, 0.5);
    }
    expect(depleted.hopperCharcoal).toBe(0);
    expect(depleted.outOfFuel).toBe(true);

    // Recover from empty hopper via pre-challenge checkpoint -> exact repeatable wind pattern
    let retry = onRestoreGustCheckpoint(depleted);
    expect(retry.outOfFuel).toBe(false);
    expect(retry.hopperCharcoal).toBe(GUST_CHALLENGE_LIMITED_HOPPER);
    expect(retry.gustChallengeElapsed).toBe(0);

    // Tasks 13–15: Load fuel, adjust airflow, pump bellows
    retry = onRidgeLoadFuel(retry, 10);
    retry = onRidgeSetAirflow(retry, 'medium');
    retry = onRidgePumpBellows(retry);
    expect(isRidgeTaskCompleted(retry, 'ridge-load-gust-fuel')).toBe(true);
    expect(isRidgeTaskCompleted(retry, 'ridge-adjust-airflow')).toBe(true);
    expect(isRidgeTaskCompleted(retry, 'ridge-pump-bellows')).toBe(true);

    // Step through Gust 1 (4s..10s, West) with shield West -> Task 16 completes
    for (let i = 0; i < 22; i++) {
      retry = stepRidgeSimulation(retry, 0.5);
    }
    expect(retry.gust1Survived).toBe(true);
    expect(isRidgeTaskCompleted(retry, 'ridge-survive-gust-1')).toBe(true);

    // Shift shield East for approaching Gust 2 -> Task 17 completes
    retry = onMoveWindShield(retry, 'east');
    expect(isRidgeTaskCompleted(retry, 'ridge-shift-shield-east')).toBe(true);

    // Step through Gust 2 (14s..20s, East) -> Tasks 18, 19, 20 complete
    for (let i = 0; i < 20; i++) {
      retry = stepRidgeSimulation(retry, 0.5);
    }
    expect(retry.gust2Survived).toBe(true);
    expect(isRidgeTaskCompleted(retry, 'ridge-survive-gust-2')).toBe(true);
    expect(isRidgeTaskCompleted(retry, 'ridge-conserve-fuel')).toBe(true);
    expect(isRidgeTaskCompleted(retry, 'ridge-complete-gust-challenge')).toBe(true);
  });

  it('completes ridge tasks 21 to 30 on the 6-slot compound gear bench after inspecting speed, torque, and lubrication', () => {
    let state = createInitialRidgeProgress();

    // Task 21: Visit Ridge Gear Bench
    state = onOpenRidgeStation(state, 'gear-bench');
    expect(isRidgeTaskCompleted(state, 'ridge-visit-gear-bench')).toBe(true);

    // Tasks 22–26: Fit 24T->36T, shared shaft 24T->60T, and lubricate
    state = onUpdateRidgeGear(state, {
      slot1Stage1Driver: 24,
      slot3Stage1Output: 36,
      slot4Stage2Driver: 24,
      slot6Stage2Output: 60,
      lubricated: true,
    });
    expect(isRidgeTaskCompleted(state, 'ridge-fit-stage1-24t')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-fit-stage1-36t')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-mount-stage2-24t')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-fit-stage2-60t')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-lubricate-gears')).toBe(true);

    // Starting pump before inspecting speed, torque, and lubrication is blocked
    state = onStartRidgePump(state);
    expect(state.ridgePumpRunning).toBe(false);
    expect(isRidgeTaskCompleted(state, 'ridge-start-pump')).toBe(false);

    // Tasks 27–29: Inspect speed, torque, and lubrication
    state = onInspectRidgeGear(state, 'speed');
    state = onInspectRidgeGear(state, 'torque');
    state = onInspectRidgeGear(state, 'lubrication');
    expect(isRidgeTaskCompleted(state, 'ridge-inspect-speed')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-inspect-torque')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-inspect-lubrication')).toBe(true);

    // Task 30: Start Ridge Water Pump now succeeds
    state = onStartRidgePump(state);
    expect(state.ridgePumpRunning).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-start-pump')).toBe(true);
  });

  it('completes ridge tasks 31 to 45: cold probe drift/warm-up, calibration, 3 samples near 90°C at 70.1 kPa (~3,001 m), and camp comparison', () => {
    let state = createInitialRidgeProgress();

    // Task 31: Visit Ridge Thermometer; probe starts cold & drifting
    state = onOpenRidgeStation(state, 'thermometer');
    expect(isRidgeTaskCompleted(state, 'ridge-visit-thermometer')).toBe(true);
    expect(isRidgeProbeStable(state)).toBe(false);
    expect(state.probeDriftC).not.toBe(0);

    // Calibration blocked while cold probe is drifting
    state = onRidgeAdjustCalibration(state, { zeroOffset: 1.4, scaleFactor: 0.966 });
    state = onAcceptRidgeCalibration(state);
    expect(state.thermometer.calibrated).toBe(false);

    // Light shielded hearth and run ridge pump
    state = onMoveWindShield(state, 'west');
    state = onRidgeCollectCharcoal(state, 20);
    state = onRidgeLoadAndLight(state);
    state = onUpdateRidgeGear(state, {
      slot1Stage1Driver: 24,
      slot3Stage1Output: 36,
      slot4Stage2Driver: 24,
      slot6Stage2Output: 60,
      lubricated: true,
    });
    state = onInspectRidgeGear(state, 'speed');
    state = onInspectRidgeGear(state, 'torque');
    state = onInspectRidgeGear(state, 'lubrication');
    state = onStartRidgePump(state);

    // Open water tank & all 3 sample valves
    state = onOpenRidgeStation(state, 'water-tank');
    state = onOpenRidgeStation(state, 'boiling-tube');
    state = onRidgeToggleSampleValve(state, 'tube-1');
    state = onRidgeToggleSampleValve(state, 'tube-2');
    state = onRidgeToggleSampleValve(state, 'tube-3');

    // Step until probe warms up & all 3 samples fill and stabilize near 90.0°C
    for (let i = 0; i < 24; i++) {
      state = stepRidgeSimulation(state, 0.5);
    }
    expect(isRidgeProbeStable(state)).toBe(true);
    expect(state.probeDriftC).toBe(0);
    expect(isRidgeTaskCompleted(state, 'ridge-warm-probe')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-fill-three-samples')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-stabilize-90c')).toBe(true);

    // Now calibration is accepted (Task 34)
    state = onAcceptRidgeCalibration(state);
    expect(state.thermometer.calibrated).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-accept-calibration')).toBe(true);

    // Tasks 39–41: Record 3 stable samples (~90.0°C)
    state = onRidgeRecordSample(state, 'tube-1');
    state = onRidgeRecordSample(state, 'tube-2');
    state = onRidgeRecordSample(state, 'tube-3');
    expect(isRidgeTaskCompleted(state, 'ridge-record-sample-1')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-record-sample-2')).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-record-sample-3')).toBe(true);

    // Tasks 42–43: Calculate mean (~90.0°C), pressure (70.1 kPa), elevation (~3,001 m)
    state = onRidgeCalculateMeanAndPressure(state);
    expect(state.notebook.meanTempC).toBeCloseTo(90.0, 1);
    expect(state.notebook.computedPressureKpa).toBeCloseTo(70.1, 1);
    expect(isRidgeTaskCompleted(state, 'ridge-calc-mean-pressure')).toBe(true);

    state = onRidgeEstimateElevation(state);
    expect(state.notebook.estimatedElevationM).toBeGreaterThan(2995);
    expect(state.notebook.estimatedElevationM).toBeLessThan(3008);
    expect(isRidgeTaskCompleted(state, 'ridge-estimate-elevation')).toBe(true);

    // Tasks 44–45: Compare both camps side by side & explain lower boiling point
    state = onRidgeCompareCamps(state);
    expect(isRidgeTaskCompleted(state, 'ridge-compare-camps')).toBe(true);

    state = onRidgeExplainBoilingPoint(state, 'colder-air');
    expect(isRidgeTaskCompleted(state, 'ridge-explain-boiling-point')).toBe(false);

    state = onRidgeExplainBoilingPoint(state, 'lower-pressure');
    expect(state.notebook.explanationCorrect).toBe(true);
    expect(isRidgeTaskCompleted(state, 'ridge-explain-boiling-point')).toBe(true);
  });

  it('completes ridge tasks 46 to 60 as a final expedition, lists failed checks for retry, builds dual-camp report, and awards mastery title', () => {
    const foothill = createInitialCampProgress();
    let state = createInitialRidgeProgress();

    // Certifying before completing expedition fails and lists failed checks
    state = onCertifyFinalExpedition(state, foothill);
    expect(state.finalReport?.allPassed).toBe(false);
    expect(state.finalReport?.failedChecks.length).toBeGreaterThan(0);
    expect(isRidgeTaskCompleted(state, 'exp-final-certified')).toBe(false);

    // Retry failed checks clears report
    state = onRetryFinalExpedition(state);
    expect(state.finalReport).toBeNull();

    // Complete wind gusts + conserve fuel
    state = onStartGustChallenge(state);
    state = onRidgeLoadFuel(state, 15);
    for (let i = 0; i < 20; i++) {
      state = stepRidgeSimulation(state, 0.5);
    }
    state = onMoveWindShield(state, 'east');
    for (let i = 0; i < 18; i++) {
      state = stepRidgeSimulation(state, 0.5);
    }

    // Power 6-slot compound pump after inspections
    state = onUpdateRidgeGear(state, {
      slot1Stage1Driver: 24,
      slot3Stage1Output: 36,
      slot4Stage2Driver: 24,
      slot6Stage2Output: 60,
      lubricated: true,
    });
    state = onInspectRidgeGear(state, 'speed');
    state = onInspectRidgeGear(state, 'torque');
    state = onInspectRidgeGear(state, 'lubrication');
    state = onStartRidgePump(state);

    // Calibrate warmed probe
    state = onRidgeAdjustCalibration(state, { zeroOffset: 1.4, scaleFactor: 0.966 });
    state = onAcceptRidgeCalibration(state);

    // Heat & record 3 samples at 70.1 kPa (~90°C)
    state = onRidgeToggleSampleValve(state, 'tube-1');
    state = onRidgeToggleSampleValve(state, 'tube-2');
    state = onRidgeToggleSampleValve(state, 'tube-3');
    state = onRidgeLoadFuel(state, 5);
    for (let i = 0; i < 16; i++) {
      state = stepRidgeSimulation(state, 0.5);
    }
    state = onRidgeRecordSample(state, 'tube-1');
    state = onRidgeRecordSample(state, 'tube-2');
    state = onRidgeRecordSample(state, 'tube-3');
    state = onRidgeCalculateMeanAndPressure(state);
    state = onRidgeEstimateElevation(state);
    state = onRidgeCompareCamps(state);
    state = onRidgeExplainBoilingPoint(state, 'lower-pressure');

    // Certify final expedition -> all 14 checks + Task 60 pass!
    state = onCertifyFinalExpedition(state, foothill);
    expect(state.finalReport?.failedChecks).toEqual([]);
    expect(state.finalReport?.allPassed).toBe(true);
    expect(isRidgeTaskCompleted(state, 'exp-final-certified')).toBe(true);
    expect(state.finalReport?.measuredHeightDifferenceM).toBeGreaterThan(2330);
    expect(state.finalReport?.measuredHeightDifferenceM).toBeLessThan(2355);
    expect(state.finalReport?.masteryTitle).toBe(
      getMasteryTitle(state.finalReport!.score)
    );
  });
});
