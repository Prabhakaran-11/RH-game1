import { describe, expect, it } from 'vitest';
import {
  FOOTHILL_FORGE_PRESSURE_KPA,
  GAME_HEIGHT,
  GAME_WIDTH,
  antoineBoilingPointC,
  antoineVaporPressureKpa,
  boilingPointAtElevation,
  elevationFromBoilingPoint,
  elevationFromPressureIsa,
} from './hypsometry';

describe('hypsometry', () => {
  it('defines a 1280x720 logical canvas resolution', () => {
    expect(GAME_WIDTH).toBe(1280);
    expect(GAME_HEIGHT).toBe(720);
  });

  it('returns 100°C boiling point at sea level', () => {
    expect(boilingPointAtElevation(0)).toBeCloseTo(100, 2);
  });

  it('lowers boiling point as elevation increases', () => {
    const bp2900 = boilingPointAtElevation(2900);
    expect(bp2900).toBeCloseTo(90, 2);
    expect(elevationFromBoilingPoint(bp2900)).toBeCloseTo(2900, 2);
  });

  it('computes water boiling point near 97.8°C at 93.65 kPa using the Antoine equation', () => {
    const bp = antoineBoilingPointC(FOOTHILL_FORGE_PRESSURE_KPA);
    expect(bp).toBeCloseTo(97.8, 1);
    expect(antoineVaporPressureKpa(bp)).toBeCloseTo(FOOTHILL_FORGE_PRESSURE_KPA, 2);
  });

  it('estimates about 659 meters at 93.64 kPa using the standard atmosphere formula', () => {
    const elevationM = elevationFromPressureIsa(93.64);
    expect(elevationM).toBeGreaterThan(655);
    expect(elevationM).toBeLessThan(665);
  });
});
