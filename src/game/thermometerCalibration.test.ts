import { describe, expect, it } from 'vitest';
import {
  CALIBRATION_TOLERANCE_C,
  HOT_REF_C,
  ICE_BATH_REF_C,
  ThermometerCalibrationState,
  computeRawProbeTarget,
  createInitialThermometerState,
  evaluateCalibration,
  stepProbeDelay,
} from './thermometerCalibration';

describe('thermometerCalibration', () => {
  it('exhibits repeatable probe error and gradual thermal delay between baths', () => {
    const initial = createInitialThermometerState();
    const iceTarget = computeRawProbeTarget(ICE_BATH_REF_C);
    const hotTarget = computeRawProbeTarget(HOT_REF_C);

    // Repeatable non-zero measurement error
    expect(iceTarget).not.toBe(ICE_BATH_REF_C);
    expect(hotTarget).not.toBe(HOT_REF_C);
    expect(computeRawProbeTarget(ICE_BATH_REF_C)).toBe(iceTarget);

    // Switching to Ice Bath moves gradually (delayed, not instantaneous)
    let state: ThermometerCalibrationState = { ...initial, activeBath: 'ice-bath' };
    state = stepProbeDelay(state, 0.2);
    expect(state.rawReadingC).toBeLessThan(initial.rawReadingC);
    expect(state.rawReadingC).toBeGreaterThan(iceTarget);

    // After sufficient time, probe settles near the ice-bath raw target
    for (let i = 0; i < 40; i++) {
      state = stepProbeDelay(state, 0.2);
    }
    expect(state.rawReadingC).toBeCloseTo(iceTarget, 1);
  });

  it('accepts calibration only when both ice bath and hot reference corrected readings are within ±0.3°C', () => {
    const uncalibrated = createInitialThermometerState();
    expect(evaluateCalibration(uncalibrated).withinTolerance).toBe(false);

    // Adjust zero and scale to cancel repeatable error (raw = true * 1.035 - 1.4)
    const calibrated = {
      ...uncalibrated,
      zeroOffset: 1.4,
      scaleFactor: 0.966,
    };
    const check = evaluateCalibration(calibrated);
    expect(check.iceErrorC).toBeLessThanOrEqual(CALIBRATION_TOLERANCE_C);
    expect(check.hotErrorC).toBeLessThanOrEqual(CALIBRATION_TOLERANCE_C);
    expect(check.withinTolerance).toBe(true);
  });
});
