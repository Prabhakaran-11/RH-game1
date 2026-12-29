import { beforeEach, describe, expect, it } from 'vitest';
import {
  createInitialCampProgress,
  onCollectCharcoal,
  onLoadHopper,
  onUpdateGearFrame,
} from './campProgress';
import {
  SAVE_STORAGE_KEY,
  clearGameSave,
  loadGameState,
  saveGameState,
} from './saveStorage';

describe('saveStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('saves and reloads completed tasks, supplies, equipment, notebook, stars, and unlocks', () => {
    let progress = createInitialCampProgress();
    progress = onCollectCharcoal(progress);
    progress = onLoadHopper(progress, 25);
    progress = onUpdateGearFrame(progress, {
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: true,
    });

    const saved = saveGameState({
      selectedCamp: 'foothill-forge',
      highRidgeUnlocked: true,
      bestStars: { 'foothill-forge': 3, 'high-ridge-hearth': 0 },
      campProgress: progress,
    });
    expect(saved).toBe(true);

    const loaded = loadGameState();
    expect(loaded.recoveredFromCorruption).toBe(false);
    expect(loaded.save).not.toBeNull();
    expect(loaded.save?.highRidgeUnlocked).toBe(true);
    expect(loaded.save?.bestStars['foothill-forge']).toBe(3);
    expect(loaded.save?.campProgress.binCharcoal).toBe(80);
    expect(loaded.save?.campProgress.hopperCharcoal).toBe(25);
    expect(loaded.save?.campProgress.waterPumpPowered).toBe(true);
  });

  it('recovers safely when the local save is damaged or invalid JSON', () => {
    window.localStorage.setItem(SAVE_STORAGE_KEY, '{corrupted json');
    const badJson = loadGameState();
    expect(badJson.save).toBeNull();
    expect(badJson.recoveredFromCorruption).toBe(true);
    expect(window.localStorage.getItem(SAVE_STORAGE_KEY)).toBeNull();

    // Corrupted schema / wrong field types
    window.localStorage.setItem(
      SAVE_STORAGE_KEY,
      JSON.stringify({ version: 1, selectedCamp: 'foothill-forge', campProgress: { binCharcoal: 'NaN' } })
    );
    const badSchema = loadGameState();
    expect(badSchema.save).toBeNull();
    expect(badSchema.recoveredFromCorruption).toBe(true);
    expect(window.localStorage.getItem(SAVE_STORAGE_KEY)).toBeNull();

    clearGameSave();
    const empty = loadGameState();
    expect(empty.save).toBeNull();
    expect(empty.recoveredFromCorruption).toBe(false);
  });
});
