export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

const SEA_LEVEL_BOILING_C = 100;
const METERS_PER_DEGREE_DROP = 290;

// Antoine equation constants for water (1°C to 100°C), P in mmHg, T in °C
const ANTOINE_A = 8.07131;
const ANTOINE_B = 1730.63;
const ANTOINE_C = 233.426;
const KPA_PER_ATM = 101.325;
const MMHG_PER_ATM = 760;

export const FOOTHILL_FORGE_PRESSURE_KPA = 93.65;

/**
 * Computes the boiling point of water (°C) at a given atmospheric pressure (kPa)
 * using the Antoine equation with consistent unit conversion (kPa -> mmHg, °C).
 * At 93.65 kPa, returns ~97.81°C.
 */
export function antoineBoilingPointC(pressureKpa: number): number {
  const pressureMmHg = (pressureKpa / KPA_PER_ATM) * MMHG_PER_ATM;
  const log10P = Math.log10(pressureMmHg);
  return ANTOINE_B / (ANTOINE_A - log10P) - ANTOINE_C;
}

/**
 * Computes the saturation vapor pressure of water (kPa) at temperature T (°C)
 * using the Antoine equation.
 */
export function antoineVaporPressureKpa(tempC: number): number {
  const log10P = ANTOINE_A - ANTOINE_B / (ANTOINE_C + tempC);
  const pressureMmHg = Math.pow(10, log10P);
  return (pressureMmHg / MMHG_PER_ATM) * KPA_PER_ATM;
}

/**
 * Estimates the boiling point of water (°C) at a given elevation (meters above sea level).
 * Uses the classic mountain-surveying hypsometric approximation (~1°C drop per 290 m).
 */
export function boilingPointAtElevation(elevationMeters: number): number {
  return SEA_LEVEL_BOILING_C - elevationMeters / METERS_PER_DEGREE_DROP;
}

/**
 * Estimates elevation (meters above sea level) from an observed boiling point (°C).
 */
export function elevationFromBoilingPoint(boilingPointC: number): number {
  return Math.max(0, (SEA_LEVEL_BOILING_C - boilingPointC) * METERS_PER_DEGREE_DROP);
}
