import { describe, expect, it } from 'vitest';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  boilingPointAtElevation,
  elevationFromBoilingPoint,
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
});
