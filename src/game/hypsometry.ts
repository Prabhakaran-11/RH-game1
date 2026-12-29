export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

const SEA_LEVEL_BOILING_C = 100;
const METERS_PER_DEGREE_DROP = 290;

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
