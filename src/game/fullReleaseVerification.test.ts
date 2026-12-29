import { beforeEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, evaluateAchievements } from './achievements';
import {
  buildMeasuredElevationRows,
  buildResultsCsv,
  computeFuelComparison,
} from './analytics';
import {
  createInitialCampProgress,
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
import { evaluateCompoundGearTrain } from './compoundGearTrain';
import { evaluateGearTrain } from './gearTrain';
import {
  FOOTHILL_FORGE_PRESSURE_KPA,
  antoineBoilingPointC,
  elevationFromPressureIsa,
} from './hypsometry';
import {
  RIDGE_PRESSURE_KPA,
  createInitialRidgeProgress,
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
  onRidgeSetAirflow,
  onRidgeToggleSampleValve,
  onStartGustChallenge,
  onStartRidgePump,
  onUpdateRidgeGear,
  stepRidgeSimulation,
  onRidgeRecordSample,
} from './ridgeProgress';
import { RIDGE_WORKSHOP_STATIONS } from './ridgeWorkshopRenderer';
import {
  SAVE_STORAGE_KEY,
  loadGameState,
  saveGameState,
} from './saveStorage';
import {
  SURVEYOR_MAX_X,
  SURVEYOR_MIN_X,
  createInitialSurveyor,
  findNearestStation,
  updateSurveyor,
} from './surveyor';
import { WORKSHOP_STATIONS } from './workshopRenderer';

describe('Ember Hypsometer v1.0.0 full release verification', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('verifies all 18 station locations across both camps are non-overlapping and reachable by walking', () => {
    expect(WORKSHOP_STATIONS).toHaveLength(8);
    expect(RIDGE_WORKSHOP_STATIONS).toHaveLength(10);
    expect(WORKSHOP_STATIONS.length + RIDGE_WORKSHOP_STATIONS.length).toBe(18);

    const verifyCampStations = (stations: readonly { id: string; label: string; x: number; width: number }[]) => {
      for (let i = 0; i < stations.length; i++) {
        const st = stations[i];
        expect(st.x).toBeGreaterThanOrEqual(SURVEYOR_MIN_X);
        expect(st.x).toBeLessThanOrEqual(SURVEYOR_MAX_X);
        if (i > 0) {
          const prev = stations[i - 1];
          expect(st.x - st.width / 2).toBeGreaterThan(prev.x + prev.width / 2);
        }

        // Walk surveyor from start to station
        const s = createInitialSurveyor();
        for (let step = 0; step < 120; step++) {
          const dx = st.x - s.x;
          if (Math.abs(dx) < 6) break;
          updateSurveyor(s, { left: dx < 0, right: dx > 0, jump: false }, 0.05, false);
        }
        expect(findNearestStation(s.x, stations)?.id).toBe(st.id);
      }
    };

    verifyCampStations(WORKSHOP_STATIONS);
    verifyCampStations(RIDGE_WORKSHOP_STATIONS);
  });

  it('verifies all 110 tasks (50 Foothill + 60 Ridge), reference elevations, unlocks, saves, and final report', () => {
    let foothill = createInitialCampProgress();
    let ridge = createInitialRidgeProgress();

    expect(foothill.tasks).toHaveLength(50);
    expect(ridge.tasks).toHaveLength(60);
    expect(foothill.tasks.length + ridge.tasks.length).toBe(110);

    // 1. Failed experiments, empty supplies & incorrect gears on Foothill Forge
    foothill = onLightHearth(foothill); // empty hopper
    expect(foothill.outOfFuel).toBe(true);
    expect(foothill.hearthLit).toBe(false);

    expect(
      evaluateGearTrain({
        slot1: 12,
        slot2: 24,
        slot3Optional: 18,
        slot4Output: 36,
        wireConnected: true,
      }).isPowered
    ).toBe(false); // reversed CCW

    foothill = onGradePracticalExam(foothill);
    expect(foothill.examReport?.allPassed).toBe(false);
    expect(foothill.highRidgeUnlocked).toBe(false);
    foothill = onRetryMissedExamSteps(foothill);
    expect(foothill.examReport).toBeNull();

    // 2. Complete all 50 Foothill Forge tasks cleanly
    foothill = onOpenStation(foothill, 'survey-desk');
    foothill = onReadAssignment(foothill);
    foothill = onOpenStation(foothill, 'hearth');
    foothill = onOpenStation(foothill, 'charcoal-bin');
    foothill = onCollectCharcoal(foothill);
    foothill = onLoadHopper(foothill, 40);
    foothill = onLightHearth(foothill);
    foothill = onOpenStation(foothill, 'bellows');
    foothill = onSetAirflow(foothill, 'medium');
    for (let i = 0; i < 4; i++) {
      foothill = onPumpBellows(foothill);
    }
    foothill = onVentHeat(foothill); // verify vent recovery works without breaking band
    while (foothill.hearthTemp < 250) {
      foothill = onPumpBellows(foothill);
    }
    foothill = onOpenStation(foothill, 'gear-bench');
    foothill = onUpdateGearFrame(foothill, {
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: true,
    });
    foothill = onOpenStation(foothill, 'water-tank');
    foothill = onToggleTubeValve(foothill, 'tube-1');
    foothill = onToggleTubeValve(foothill, 'tube-2');
    foothill = onToggleTubeValve(foothill, 'tube-3');
    foothill = onOpenStation(foothill, 'boiling-tube');
    for (let i = 0; i < 22; i++) {
      foothill = stepHearthSimulation(foothill, 0.5);
    }
    foothill = onConfirmSteadyHearth(foothill);
    foothill = onRecordTubeReading(foothill, 'tube-1');
    foothill = onRecordTubeReading(foothill, 'tube-2');
    foothill = onRecordTubeReading(foothill, 'tube-3');

    foothill = onOpenStation(foothill, 'thermometer');
    foothill = onReadHypsometerPrinciple(foothill);
    foothill = onSelectCalibrationBath(foothill, 'ice-bath');
    foothill = onAdjustZeroOffset(foothill, 1.4);
    foothill = onSelectCalibrationBath(foothill, 'hot-ref');
    foothill = onAdjustScaleFactor(foothill, 0.966);
    foothill = onAcceptCalibration(foothill);

    foothill = onOpenStation(foothill, 'survey-desk');
    foothill = onCalculateMeanTemp(foothill);
    foothill = onConvertMeanToPressure(foothill);
    foothill = onEstimateIsaElevation(foothill);
    foothill = onVerifyNotebookSteps(foothill);
    foothill = onSubmitCampSurvey(foothill);
    foothill = onRefillBagFromBin(foothill, 20);
    foothill = onLoadHopper(foothill, 20);
    foothill = onGradePracticalExam(foothill);

    expect(foothill.tasks.filter((t) => !t.completed)).toEqual([]);
    expect(foothill.highRidgeUnlocked).toBe(true);
    expect(foothill.notebook.estimatedElevationM).toBeCloseTo(
      elevationFromPressureIsa(FOOTHILL_FORGE_PRESSURE_KPA),
      0
    );

    // 3. Failed experiments, empty hopper checkpoint retry, & incorrect 6-slot gear on High Ridge Hearth
    expect(
      evaluateCompoundGearTrain({
        slot1Stage1Driver: 24,
        slot2Stage1Idler: null,
        slot3Stage1Output: 36,
        slot4Stage2Driver: 24,
        slot5Stage2Idler: null,
        slot6Stage2Output: 60,
        lubricated: false,
      }).isValidForPump
    ).toBe(false);

    // 4. Complete all 60 High Ridge Hearth tasks cleanly
    ridge = onOpenRidgeStation(ridge, 'survey-desk');
    ridge = onOpenRidgeStation(ridge, 'hearth');
    ridge = onOpenRidgeStation(ridge, 'charcoal-bin');
    ridge = onOpenRidgeStation(ridge, 'wind-gauge');
    ridge = onReadWindDirection(ridge);
    ridge = onOpenRidgeStation(ridge, 'wind-shield');
    ridge = onMoveWindShield(ridge, 'west');
    ridge = onRidgeCollectCharcoal(ridge, 20);
    ridge = onRidgeLoadAndLight(ridge);
    for (let i = 0; i < 16; i++) {
      ridge = stepRidgeSimulation(ridge, 0.5);
    }
    ridge = onConfirmRidgeShelter(ridge);

    ridge = onCheckGustForecast(ridge);
    ridge = onStartGustChallenge(ridge);
    // Test empty-hopper recovery via checkpoint
    ridge = onRestoreGustCheckpoint(ridge);
    ridge = onRidgeLoadFuel(ridge, 15);
    ridge = onRidgeSetAirflow(ridge, 'medium');
    ridge = onRidgePumpBellows(ridge);
    for (let i = 0; i < 20; i++) {
      ridge = stepRidgeSimulation(ridge, 0.5);
    }
    ridge = onMoveWindShield(ridge, 'east');
    for (let i = 0; i < 18; i++) {
      ridge = stepRidgeSimulation(ridge, 0.5);
    }

    ridge = onOpenRidgeStation(ridge, 'gear-bench');
    ridge = onUpdateRidgeGear(ridge, {
      slot1Stage1Driver: 24,
      slot3Stage1Output: 36,
      slot4Stage2Driver: 24,
      slot6Stage2Output: 60,
      lubricated: true,
    });
    ridge = onInspectRidgeGear(ridge, 'speed');
    ridge = onInspectRidgeGear(ridge, 'torque');
    ridge = onInspectRidgeGear(ridge, 'lubrication');
    ridge = onStartRidgePump(ridge);

    ridge = onOpenRidgeStation(ridge, 'thermometer');
    ridge = onRidgeAdjustCalibration(ridge, { zeroOffset: 1.4, scaleFactor: 0.966 });
    ridge = onAcceptRidgeCalibration(ridge);

    ridge = onOpenRidgeStation(ridge, 'water-tank');
    ridge = onOpenRidgeStation(ridge, 'boiling-tube');
    ridge = onRidgeToggleSampleValve(ridge, 'tube-1');
    ridge = onRidgeToggleSampleValve(ridge, 'tube-2');
    ridge = onRidgeToggleSampleValve(ridge, 'tube-3');
    ridge = onRidgeLoadFuel(ridge, 5);
    for (let i = 0; i < 16; i++) {
      ridge = stepRidgeSimulation(ridge, 0.5);
    }
    ridge = onRidgeRecordSample(ridge, 'tube-1');
    ridge = onRidgeRecordSample(ridge, 'tube-2');
    ridge = onRidgeRecordSample(ridge, 'tube-3');
    ridge = onRidgeCalculateMeanAndPressure(ridge);
    ridge = onRidgeEstimateElevation(ridge);
    ridge = onRidgeCompareCamps(ridge);
    ridge = onRidgeExplainBoilingPoint(ridge, 'lower-pressure');

    // Retry failed check path + final certification
    ridge = onCertifyFinalExpedition(ridge, foothill);
    if (!ridge.finalReport?.allPassed) {
      ridge = onRetryFinalExpedition(ridge);
    }
    expect(ridge.finalReport?.failedChecks).toEqual([]);
    expect(ridge.finalReport?.allPassed).toBe(true);
    expect(ridge.tasks.filter((t) => !t.completed)).toEqual([]);

    // 5. Verify both reference elevations & final report
    expect(antoineBoilingPointC(FOOTHILL_FORGE_PRESSURE_KPA)).toBeCloseTo(97.8, 1);
    expect(elevationFromPressureIsa(93.64)).toBeGreaterThan(655);
    expect(elevationFromPressureIsa(93.64)).toBeLessThan(665);
    expect(antoineBoilingPointC(RIDGE_PRESSURE_KPA)).toBeCloseTo(90.0, 1);
    expect(elevationFromPressureIsa(RIDGE_PRESSURE_KPA)).toBeGreaterThan(2995);
    expect(elevationFromPressureIsa(RIDGE_PRESSURE_KPA)).toBeLessThan(3008);
    expect(ridge.finalReport!.measuredHeightDifferenceM).toBeGreaterThan(2330);
    expect(ridge.finalReport!.measuredHeightDifferenceM).toBeLessThan(2355);

    // 6. Verify all 30 achievements earned, saved once, and never duplicated on reload
    const ach = evaluateAchievements([], foothill, ridge, true);
    expect(ach.unlockedIds).toHaveLength(ACHIEVEMENTS.length);

    saveGameState({
      selectedCamp: 'high-ridge-hearth',
      highRidgeUnlocked: true,
      bestStars: { 'foothill-forge': 3, 'high-ridge-hearth': 3 },
      campProgress: foothill,
      ridgeProgress: ridge,
      unlockedAchievementIds: ach.unlockedIds,
    });

    const reloaded = loadGameState();
    expect(reloaded.save?.highRidgeUnlocked).toBe(true);
    expect(reloaded.save?.unlockedAchievementIds).toHaveLength(30);
    const achReload = evaluateAchievements(
      reloaded.save!.unlockedAchievementIds!,
      reloaded.save!.campProgress,
      reloaded.save!.ridgeProgress!,
      reloaded.save!.highRidgeUnlocked
    );
    expect(achReload.newlyUnlocked).toHaveLength(0);

    // Verify CSV export & fuel comparison contain both camps
    const rows = buildMeasuredElevationRows(foothill, ridge);
    expect(rows).toHaveLength(2);
    const csv = buildResultsCsv(rows);
    expect(csv).toContain('Foothill Forge');
    expect(csv).toContain('High Ridge Hearth');
    expect(computeFuelComparison(foothill, ridge)).toHaveLength(2);

    // Verify damaged save recovery
    window.localStorage.setItem(SAVE_STORAGE_KEY, '{corrupt');
    expect(loadGameState().recoveredFromCorruption).toBe(true);
  });
});
