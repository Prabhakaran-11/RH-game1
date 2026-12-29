import { describe, expect, it, vi } from 'vitest';
import { createInitialEmbers } from './hearthRenderer';
import { GAME_WIDTH } from './hypsometry';
import {
  FLOOR_Y,
  WALKWAY_BOTTOM_Y,
  WALKWAY_TOP_Y,
  WORKSHOP_STATIONS,
  renderWorkshopScene,
} from './workshopRenderer';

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
    rotate: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
}

describe('workshopRenderer', () => {
  it('defines all eight stations in left, center, and right zones without overlap', () => {
    expect(WORKSHOP_STATIONS).toHaveLength(8);

    const left = WORKSHOP_STATIONS.filter((s) => s.zone === 'left').map((s) => s.label);
    const center = WORKSHOP_STATIONS.filter((s) => s.zone === 'center').map((s) => s.label);
    const right = WORKSHOP_STATIONS.filter((s) => s.zone === 'right').map((s) => s.label);

    expect(left).toEqual(['Charcoal Bin', 'Hearth', 'Bellows']);
    expect(center).toEqual(['Gear Bench']);
    expect(right).toEqual(['Water Tank', 'Boiling Tube', 'Thermometer', 'Survey Desk']);

    for (let i = 0; i < WORKSHOP_STATIONS.length; i++) {
      const s = WORKSHOP_STATIONS[i];
      expect(s.x - s.width / 2).toBeGreaterThan(0);
      expect(s.x + s.width / 2).toBeLessThan(GAME_WIDTH);
      if (i > 0) {
        const prev = WORKSHOP_STATIONS[i - 1];
        expect(s.x - s.width / 2).toBeGreaterThan(prev.x + prev.width / 2);
      }
    }
  });

  it('provides a clear walking route below the station floor line', () => {
    expect(WALKWAY_TOP_Y).toBeGreaterThan(FLOOR_Y);
    expect(WALKWAY_BOTTOM_Y - WALKWAY_TOP_Y).toBeGreaterThanOrEqual(40);
  });

  it('draws all eight station labels when rendering the workshop scene', () => {
    const ctx = createMockContext2D();
    renderWorkshopScene(ctx, 1.25, createInitialEmbers(12));

    const drawnLabels = vi.mocked(ctx.fillText).mock.calls.map((call) => call[0]);
    for (const station of WORKSHOP_STATIONS) {
      expect(drawnLabels).toContain(station.label);
    }
  });
});
