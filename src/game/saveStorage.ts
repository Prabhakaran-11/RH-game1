import { CampProgressState, createInitialCampProgress } from './campProgress';
import { RidgeProgressState } from './ridgeProgress';

export type SavedCampId = 'foothill-forge' | 'high-ridge-hearth';

export interface GameSaveData {
  version: 1;
  savedAt: string;
  selectedCamp: SavedCampId;
  highRidgeUnlocked: boolean;
  bestStars: Record<SavedCampId, 0 | 1 | 2 | 3>;
  campProgress: CampProgressState;
  ridgeProgress?: RidgeProgressState;
  unlockedAchievementIds?: string[];
}

export interface LoadSaveResult {
  save: GameSaveData | null;
  recoveredFromCorruption: boolean;
}

export const SAVE_STORAGE_KEY = 'ember-hypsometer-save-v1';

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidStarCount(value: unknown): value is 0 | 1 | 2 | 3 {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

function isValidCampProgress(value: unknown): value is CampProgressState {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  const template = createInitialCampProgress();

  if (!Array.isArray(p.tasks) || p.tasks.length !== template.tasks.length) {
    return false;
  }
  for (let i = 0; i < p.tasks.length; i++) {
    const t = p.tasks[i] as Record<string, unknown> | null;
    if (
      !t ||
      typeof t !== 'object' ||
      t.id !== template.tasks[i].id ||
      typeof t.completed !== 'boolean'
    ) {
      return false;
    }
  }

  if (
    !isFiniteNumber(p.binCharcoal) ||
    !isFiniteNumber(p.bagCharcoal) ||
    !isFiniteNumber(p.hopperCharcoal) ||
    !isFiniteNumber(p.hearthTemp) ||
    !isFiniteNumber(p.steadyHoldSeconds) ||
    !isFiniteNumber(p.waterTankMl) ||
    !isFiniteNumber(p.pressureKpa) ||
    typeof p.hearthLit !== 'boolean' ||
    typeof p.overheated !== 'boolean' ||
    typeof p.outOfFuel !== 'boolean' ||
    typeof p.waterPumpPowered !== 'boolean' ||
    typeof p.highRidgeUnlocked !== 'boolean' ||
    typeof p.fieldNote !== 'string'
  ) {
    return false;
  }

  if (p.airflow !== 'low' && p.airflow !== 'medium' && p.airflow !== 'high') {
    return false;
  }

  if (!p.gearFrame || typeof p.gearFrame !== 'object') return false;
  const gf = p.gearFrame as Record<string, unknown>;
  if (typeof gf.wireConnected !== 'boolean') return false;

  if (!Array.isArray(p.boilingTubes) || p.boilingTubes.length !== 3) {
    return false;
  }
  for (const tube of p.boilingTubes) {
    if (!tube || typeof tube !== 'object') return false;
    const tb = tube as Record<string, unknown>;
    if (
      typeof tb.id !== 'string' ||
      typeof tb.label !== 'string' ||
      typeof tb.valveOpen !== 'boolean' ||
      !isFiniteNumber(tb.waterMl) ||
      !isFiniteNumber(tb.tempC) ||
      !isFiniteNumber(tb.boilingStableSeconds) ||
      typeof tb.isStabilized !== 'boolean' ||
      (tb.recordedReadingC !== null && !isFiniteNumber(tb.recordedReadingC))
    ) {
      return false;
    }
  }

  if (!p.thermometer || typeof p.thermometer !== 'object') return false;
  const th = p.thermometer as Record<string, unknown>;
  if (
    !isFiniteNumber(th.rawReadingC) ||
    !isFiniteNumber(th.zeroOffset) ||
    !isFiniteNumber(th.scaleFactor) ||
    typeof th.calibrated !== 'boolean'
  ) {
    return false;
  }

  if (!p.notebook || typeof p.notebook !== 'object') return false;
  const nb = p.notebook as Record<string, unknown>;
  if (
    (nb.meanTempC !== null && !isFiniteNumber(nb.meanTempC)) ||
    (nb.computedPressureKpa !== null && !isFiniteNumber(nb.computedPressureKpa)) ||
    (nb.estimatedElevationM !== null && !isFiniteNumber(nb.estimatedElevationM)) ||
    typeof nb.stepsVerified !== 'boolean' ||
    typeof nb.surveySubmitted !== 'boolean'
  ) {
    return false;
  }

  return true;
}

function isValidSaveData(value: unknown): value is GameSaveData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  if (data.version !== 1) return false;
  if (
    data.selectedCamp !== 'foothill-forge' &&
    data.selectedCamp !== 'high-ridge-hearth'
  ) {
    return false;
  }
  if (typeof data.highRidgeUnlocked !== 'boolean') return false;
  if (!data.bestStars || typeof data.bestStars !== 'object') return false;
  const stars = data.bestStars as Record<string, unknown>;
  if (
    !isValidStarCount(stars['foothill-forge']) ||
    !isValidStarCount(stars['high-ridge-hearth'])
  ) {
    return false;
  }
  if (
    data.unlockedAchievementIds !== undefined &&
    (!Array.isArray(data.unlockedAchievementIds) ||
      !data.unlockedAchievementIds.every((id) => typeof id === 'string'))
  ) {
    return false;
  }
  return isValidCampProgress(data.campProgress);
}

export function saveGameState(data: Omit<GameSaveData, 'version' | 'savedAt'>): boolean {
  try {
    const payload: GameSaveData = {
      version: 1,
      savedAt: new Date().toISOString(),
      ...data,
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadGameState(): LoadSaveResult {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) {
      return { save: null, recoveredFromCorruption: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidSaveData(parsed)) {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
      return { save: null, recoveredFromCorruption: true };
    }
    return { save: parsed, recoveredFromCorruption: false };
  } catch {
    try {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    return { save: null, recoveredFromCorruption: true };
  }
}

export function clearGameSave(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
