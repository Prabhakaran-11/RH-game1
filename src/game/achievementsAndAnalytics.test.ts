import { beforeEach, describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, evaluateAchievements } from './achievements';
import {
  buildMeasuredElevationRows,
  buildResultsCsv,
  computeFuelComparison,
} from './analytics';
import {
  createInitialCampProgress,
  onCollectCharcoal,
  onOpenStation,
} from './campProgress';
import { createInitialRidgeProgress } from './ridgeProgress';
import { loadGameState, saveGameState } from './saveStorage';

describe('achievements and analytics', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('defines 30 unique achievements across exploration, precision, and efficiency', () => {
    expect(ACHIEVEMENTS).toHaveLength(30);
    const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
    expect(ids.size).toBe(30);
    expect(ACHIEVEMENTS.filter((a) => a.category === 'exploration')).toHaveLength(10);
    expect(ACHIEVEMENTS.filter((a) => a.category === 'precision')).toHaveLength(10);
    expect(ACHIEVEMENTS.filter((a) => a.category === 'efficiency')).toHaveLength(10);
  });

  it('saves each achievement once and never awards it twice after reloading', () => {
    let foothill = createInitialCampProgress();
    foothill = onOpenStation(foothill, 'survey-desk');
    foothill = onCollectCharcoal(foothill);
    const ridge = createInitialRidgeProgress();

    // First evaluation awards earned achievements
    const first = evaluateAchievements([], foothill, ridge, false);
    expect(first.newlyUnlocked.map((a) => a.id)).toContain('exp-first-step');
    expect(first.newlyUnlocked.map((a) => a.id)).toContain('eff-charcoal-collector');

    // Save locally
    saveGameState({
      selectedCamp: 'foothill-forge',
      highRidgeUnlocked: false,
      bestStars: { 'foothill-forge': 0, 'high-ridge-hearth': 0 },
      campProgress: foothill,
      ridgeProgress: ridge,
      unlockedAchievementIds: first.unlockedIds,
    });

    // Reload from localStorage and re-evaluate -> zero duplicate awards!
    const loaded = loadGameState();
    expect(loaded.save?.unlockedAchievementIds).toEqual(first.unlockedIds);

    const afterReload = evaluateAchievements(
      loaded.save!.unlockedAchievementIds!,
      loaded.save!.campProgress,
      loaded.save!.ridgeProgress!,
      loaded.save!.highRidgeUnlocked
    );
    expect(afterReload.newlyUnlocked).toHaveLength(0);
    expect(afterReload.unlockedIds).toEqual(first.unlockedIds);
  });

  it('builds fuel-use comparison, elevation rows, and CSV export with units (or null when empty)', () => {
    const foothill = createInitialCampProgress();
    const ridge = createInitialRidgeProgress();

    // Empty when no elevations recorded yet
    const emptyRows = buildMeasuredElevationRows(foothill, ridge);
    expect(emptyRows).toHaveLength(0);
    expect(buildResultsCsv(emptyRows)).toBeNull();

    // Populate measured elevation and fuel use
    foothill.binCharcoal = 80;
    foothill.notebook.meanTempC = 97.81;
    foothill.notebook.computedPressureKpa = 93.65;
    foothill.notebook.estimatedElevationM = 659.4;

    const fuel = computeFuelComparison(foothill, ridge);
    expect(fuel[0].usedUnits).toBe(20);
    expect(fuel[1].usedUnits).toBe(0);

    const rows = buildMeasuredElevationRows(foothill, ridge);
    expect(rows).toHaveLength(1);
    const csv = buildResultsCsv(rows);
    expect(csv).not.toBeNull();
    expect(csv).toContain('Camp,Mean Boiling Temp (°C),Pressure (kPa),Measured Elevation (m),Charcoal Used (units)');
    expect(csv).toContain('"Foothill Forge",97.81,93.65,659.4,20.0');
  });
});
