import { describe, expect, it, vi } from 'vitest';
import { createInitialEmbers } from './hearthRenderer';
import { GAME_WIDTH } from './hypsometry';
import {
  EXPOSED_COOLING_RATE_C_PER_SEC,
  RIDGE_INITIAL_BAG_CHARCOAL,
  RIDGE_INITIAL_BIN_CHARCOAL,
  RIDGE_INITIAL_WATER_TANK_ML,
  SHIELDED_COOLING_RATE_C_PER_SEC,
  createInitialRidgeProgress,
  getRidgeCoolingRate,
  isEquipmentShielded,
  isRidgeTaskCompleted,
  onConfirmRidgeShelter,
  onMoveWindShield,
  onOpenRidgeStation,
  onReadWindDirection,
  onRidgeCollectCharcoal,
  onRidgeLoadAndLight,
  stepRidgeSimulation,
} from './ridgeProgress';
import {
  RIDGE_WORKSHOP_STATIONS,
  renderRidgeWorkshopScene,
} from './ridgeWorkshopRenderer';
import {
  SURVEYOR_MAX_X,
  SURVEYOR_MIN_X,
  findNearestStation,
} from './surveyor';

function createMockContext2D(): CanvasRenderingContext2D {
  const gradient = { addColorStop: vi.fn() } as unknown as CanvasGradient;
  return {
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
}

describe('High Ridge Hearth snowy workshop & wind physics', () => {
  it('defines 10 reachable non-overlapping stations (original 8 + Wind Gauge + Wind Shield) and draws all labels', () => {
    expect(RIDGE_WORKSHOP_STATIONS).toHaveLength(10);
    const ids = RIDGE_WORKSHOP_STATIONS.map((s) => s.id);
    expect(ids).toContain('wind-gauge');
    expect(ids).toContain('wind-shield');

    for (let i = 0; i < RIDGE_WORKSHOP_STATIONS.length; i++) {
      const s = RIDGE_WORKSHOP_STATIONS[i];
      expect(s.x).toBeGreaterThanOrEqual(SURVEYOR_MIN_X);
      expect(s.x).toBeLessThanOrEqual(SURVEYOR_MAX_X);
      expect(s.x + s.width / 2).toBeLessThan(GAME_WIDTH);
      expect(findNearestStation(s.x, RIDGE_WORKSHOP_STATIONS)?.id).toBe(s.id);
      if (i > 0) {
        const prev = RIDGE_WORKSHOP_STATIONS[i - 1];
        expect(s.x - s.width / 2).toBeGreaterThan(prev.x + prev.width / 2);
      }
    }

    const ctx = createMockContext2D();
    renderRidgeWorkshopScene(ctx, 1.5, createInitialEmbers(12), 'west', 'west');
    const labels = vi.mocked(ctx.fillText).mock.calls.map((c) => c[0]);
    for (const s of RIDGE_WORKSHOP_STATIONS) {
      expect(labels).toContain(s.label);
    }
  });

  it('has its own supplies and cools exposed equipment significantly faster than shielded equipment', () => {
    const initial = createInitialRidgeProgress();
    expect(initial.binCharcoal).toBe(RIDGE_INITIAL_BIN_CHARCOAL);
    expect(initial.bagCharcoal).toBe(RIDGE_INITIAL_BAG_CHARCOAL);
    expect(initial.waterTankMl).toBe(RIDGE_INITIAL_WATER_TANK_ML);
    expect(initial.tasks).toHaveLength(10);

    // Compare cooling rate when unlit from 260°C: exposed vs shielded
    const exposedStart = { ...initial, hearthTemp: 260, shieldPosition: 'stowed' as const };
    const shieldedStart = { ...initial, hearthTemp: 260, shieldPosition: 'west' as const };

    expect(isEquipmentShielded(exposedStart)).toBe(false);
    expect(isEquipmentShielded(shieldedStart)).toBe(true);
    expect(getRidgeCoolingRate(exposedStart)).toBe(EXPOSED_COOLING_RATE_C_PER_SEC);
    expect(getRidgeCoolingRate(shieldedStart)).toBe(SHIELDED_COOLING_RATE_C_PER_SEC);

    const exposedAfter = stepRidgeSimulation(exposedStart, 2);
    const shieldedAfter = stepRidgeSimulation(shieldedStart, 2);
    expect(exposedAfter.hearthTemp).toBeLessThan(shieldedAfter.hearthTemp - 30);
  });

  it('completes ridge tasks 1 to 10 around exploring, reading wind, positioning shield, and verifying heat gain', () => {
    let state = createInitialRidgeProgress();

    state = onOpenRidgeStation(state, 'survey-desk');
    state = onOpenRidgeStation(state, 'hearth');
    state = onOpenRidgeStation(state, 'charcoal-bin');
    state = onOpenRidgeStation(state, 'wind-gauge');
    state = onReadWindDirection(state);
    state = onOpenRidgeStation(state, 'wind-shield');

    // Wrong shield position does not complete Task 7
    state = onMoveWindShield(state, 'east');
    expect(isRidgeTaskCompleted(state, 'ridge-position-shield')).toBe(false);

    // Correct shield position (matching west wind) completes Task 7
    state = onMoveWindShield(state, 'west');
    expect(isRidgeTaskCompleted(state, 'ridge-position-shield')).toBe(true);

    // Collect fuel, load & light hearth (Task 8)
    state = onRidgeCollectCharcoal(state, 20);
    state = onRidgeLoadAndLight(state);
    expect(isRidgeTaskCompleted(state, 'ridge-light-hearth')).toBe(true);

    // Step simulation while shielded -> reaches target band & completes Task 9
    for (let i = 0; i < 16; i++) {
      state = stepRidgeSimulation(state, 0.5);
    }
    expect(isRidgeTaskCompleted(state, 'ridge-observe-heat-gain')).toBe(true);

    // Confirm sheltered workshop (Task 10)
    state = onConfirmRidgeShelter(state);
    expect(isRidgeTaskCompleted(state, 'ridge-confirm-shelter')).toBe(true);
    expect(state.tasks.every((t) => t.completed)).toBe(true);
  });
});
