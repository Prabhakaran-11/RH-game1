import { describe, expect, it, vi } from 'vitest';
import {
  SURVEYOR_GROUND_Y,
  SURVEYOR_MAX_X,
  SURVEYOR_MIN_X,
  createInitialSurveyor,
  findNearestStation,
  renderSurveyor,
  updateSurveyor,
} from './surveyor';
import { WORKSHOP_STATIONS } from './workshopRenderer';

function createMockContext2D(): CanvasRenderingContext2D {
  return {
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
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

describe('surveyor', () => {
  it('walks left and right and jumps with gravity', () => {
    const s = createInitialSurveyor();
    const startX = s.x;

    updateSurveyor(s, { left: false, right: true, jump: false }, 0.2, false);
    expect(s.x).toBeGreaterThan(startX);
    expect(s.facing).toBe(1);

    const rightX = s.x;
    updateSurveyor(s, { left: true, right: false, jump: false }, 0.2, false);
    expect(s.x).toBeLessThan(rightX);
    expect(s.facing).toBe(-1);

    // Jump
    updateSurveyor(s, { left: false, right: false, jump: true }, 0.05, false);
    expect(s.onGround).toBe(false);
    expect(s.y).toBeLessThan(SURVEYOR_GROUND_Y);

    // Simulate landing
    for (let i = 0; i < 40; i++) {
      updateSurveyor(s, { left: false, right: false, jump: false }, 0.05, false);
    }
    expect(s.onGround).toBe(true);
    expect(s.y).toBe(SURVEYOR_GROUND_Y);
  });

  it('prevents movement and jumping while a station panel is open', () => {
    const s = createInitialSurveyor();
    const startX = s.x;
    const startY = s.y;

    updateSurveyor(s, { left: false, right: true, jump: true }, 0.25, true);
    expect(s.x).toBe(startX);
    expect(s.y).toBe(startY);
    expect(s.vx).toBe(0);
    expect(s.onGround).toBe(true);
  });

  it('can reach all eight workshop stations along the walking route', () => {
    for (const station of WORKSHOP_STATIONS) {
      expect(station.x).toBeGreaterThanOrEqual(SURVEYOR_MIN_X);
      expect(station.x).toBeLessThanOrEqual(SURVEYOR_MAX_X);

      const s = createInitialSurveyor();
      for (let i = 0; i < 120; i++) {
        const dx = station.x - s.x;
        if (Math.abs(dx) < 8) break;
        updateSurveyor(
          s,
          { left: dx < 0, right: dx > 0, jump: false },
          0.05,
          false
        );
      }

      const nearest = findNearestStation(s.x);
      expect(nearest?.id).toBe(station.id);
    }
  });

  it('renders the action prompt beside the surveyor when in range of a station', () => {
    const ctx = createMockContext2D();
    const s = createInitialSurveyor();
    const station = findNearestStation(s.x);
    expect(station).not.toBeNull();

    renderSurveyor(ctx, s, station);
    const texts = vi.mocked(ctx.fillText).mock.calls.map((c) => c[0]);
    expect(texts).toContain(`[E] Use ${station!.label}`);
  });
});
