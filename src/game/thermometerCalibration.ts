export type CalibrationBath = 'ambient' | 'ice-bath' | 'hot-ref';

export interface ThermometerCalibrationState {
  activeBath: CalibrationBath;
  /** Current delayed raw probe reading (°C) */
  rawReadingC: number;
  /** Player-adjusted zero offset (°C) */
  zeroOffset: number;
  /** Player-adjusted scale multiplier */
  scaleFactor: number;
  /** Whether player has accepted a valid calibration */
  calibrated: boolean;
}

export const ICE_BATH_REF_C = 0.0;
export const HOT_REF_C = 100.0;
export const AMBIENT_REF_C = 20.0;

// Repeatable inherent probe error: raw = true * 1.035 - 1.4
export const PROBE_TRUE_GAIN = 1.035;
export const PROBE_TRUE_OFFSET = -1.4;
export const PROBE_DELAY_TAU_SECONDS = 1.2;
export const CALIBRATION_TOLERANCE_C = 0.3;

export function createInitialThermometerState(): ThermometerCalibrationState {
  return {
    activeBath: 'ambient',
    rawReadingC: computeRawProbeTarget(AMBIENT_REF_C),
    zeroOffset: 0,
    scaleFactor: 1,
    calibrated: false,
  };
}

export function getBathReferenceTempC(bath: CalibrationBath): number {
  if (bath === 'ice-bath') return ICE_BATH_REF_C;
  if (bath === 'hot-ref') return HOT_REF_C;
  return AMBIENT_REF_C;
}

/**
 * Repeatable raw probe reading for a given true temperature (°C).
 */
export function computeRawProbeTarget(trueTempC: number): number {
  return trueTempC * PROBE_TRUE_GAIN + PROBE_TRUE_OFFSET;
}

/**
 * Applies the player's zero offset and scale factor to a raw probe reading.
 */
export function applyCalibration(
  rawC: number,
  zeroOffset: number,
  scaleFactor: number
): number {
  return (rawC + zeroOffset) * scaleFactor;
}

/**
 * Steps the probe's first-order thermal delay toward the active bath's raw target.
 */
export function stepProbeDelay(
  state: ThermometerCalibrationState,
  dtSeconds: number
): ThermometerCalibrationState {
  if (dtSeconds <= 0) return state;
  const targetRaw = computeRawProbeTarget(getBathReferenceTempC(state.activeBath));
  const alpha = Math.min(1, dtSeconds / PROBE_DELAY_TAU_SECONDS);
  const rawReadingC = state.rawReadingC + (targetRaw - state.rawReadingC) * alpha;
  return {
    ...state,
    rawReadingC,
  };
}

export interface CalibrationCheck {
  iceRawC: number;
  iceCorrectedC: number;
  iceErrorC: number;
  hotRawC: number;
  hotCorrectedC: number;
  hotErrorC: number;
  withinTolerance: boolean;
}

/**
 * Evaluates both Ice Bath (0.0°C) and Hot Reference (100.0°C) corrected readings
 * against the ±0.3°C acceptance tolerance.
 */
export function evaluateCalibration(
  state: ThermometerCalibrationState
): CalibrationCheck {
  const iceRawC = computeRawProbeTarget(ICE_BATH_REF_C);
  const hotRawC = computeRawProbeTarget(HOT_REF_C);
  const iceCorrectedC = applyCalibration(iceRawC, state.zeroOffset, state.scaleFactor);
  const hotCorrectedC = applyCalibration(hotRawC, state.zeroOffset, state.scaleFactor);
  const iceErrorC = Math.abs(iceCorrectedC - ICE_BATH_REF_C);
  const hotErrorC = Math.abs(hotCorrectedC - HOT_REF_C);

  return {
    iceRawC,
    iceCorrectedC,
    iceErrorC,
    hotRawC,
    hotCorrectedC,
    hotErrorC,
    withinTolerance:
      iceErrorC <= CALIBRATION_TOLERANCE_C && hotErrorC <= CALIBRATION_TOLERANCE_C,
  };
}
