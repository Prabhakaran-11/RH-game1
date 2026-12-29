import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HeatDial } from '../components/HeatDial';
import {
  createInitialCampProgress,
  onLightHearth,
  onLoadHopper,
  stepHearthSimulation,
} from './campProgress';
import { createInitialEmbers } from './hearthRenderer';
import {
  createInitialRidgeProgress,
  onStartGustChallenge,
  stepRidgeSimulation,
} from './ridgeProgress';
import { renderRidgeWorkshopScene } from './ridgeWorkshopRenderer';
import { playSoundEffect } from './soundEffects';
import { renderWorkshopScene } from './workshopRenderer';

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
    scale: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
}

describe('visual/audio effects, accessibility, and timing invariance', () => {
  it('suppresses sound effects when muted or volume is zero', () => {
    expect(playSoundEffect('ignition', { muted: true, volume: 0.8 })).toBe(false);
    expect(playSoundEffect('pump', { muted: false, volume: 0 })).toBe(false);
    expect(playSoundEffect('stable-reading', { muted: true, volume: 1 })).toBe(false);
    expect(playSoundEffect('task-complete', { muted: true, volume: 0.5 })).toBe(false);
  });

  it('never alters experiment simulation timing regardless of visual/audio effects or reduced motion', () => {
    const ctx = createMockContext2D();
    const embers = createInitialEmbers(16);

    // Run Foothill experiment with full effects vs reduced motion + muted
    let withEffects = onLightHearth(onLoadHopper(createInitialCampProgress(), 20));
    let reducedOnly = onLightHearth(onLoadHopper(createInitialCampProgress(), 20));

    for (let i = 0; i < 20; i++) {
      renderWorkshopScene(ctx, i * 0.5, embers, false);
      playSoundEffect('pump', { muted: false, volume: 0.7 });
      withEffects = stepHearthSimulation(withEffects, 0.5);

      renderWorkshopScene(ctx, i * 0.5, embers, true);
      playSoundEffect('pump', { muted: true, volume: 0 });
      reducedOnly = stepHearthSimulation(reducedOnly, 0.5);
    }

    expect(withEffects.hearthTemp).toBe(reducedOnly.hearthTemp);
    expect(withEffects.hopperCharcoal).toBe(reducedOnly.hopperCharcoal);
    expect(withEffects.steadyHoldSeconds).toBe(reducedOnly.steadyHoldSeconds);

    // Run Ridge gust experiment with snow/firelight effects vs reduced motion
    let ridgeFull = onStartGustChallenge(createInitialRidgeProgress());
    let ridgeReduced = onStartGustChallenge(createInitialRidgeProgress());

    for (let i = 0; i < 16; i++) {
      renderRidgeWorkshopScene(ctx, i * 0.5, embers, ridgeFull.windDirection, ridgeFull.shieldPosition, false);
      ridgeFull = stepRidgeSimulation(ridgeFull, 0.5);

      renderRidgeWorkshopScene(ctx, i * 0.5, embers, ridgeReduced.windDirection, ridgeReduced.shieldPosition, true);
      ridgeReduced = stepRidgeSimulation(ridgeReduced, 0.5);
    }

    expect(ridgeFull.gustChallengeElapsed).toBe(ridgeReduced.gustChallengeElapsed);
    expect(ridgeFull.hearthTemp).toBe(ridgeReduced.hearthTemp);
    expect(ridgeFull.hopperCharcoal).toBe(ridgeReduced.hopperCharcoal);
  });

  it('renders warnings with explicit text labels readable without sound or colour', () => {
    render(
      <HeatDial
        hearthTemp={380}
        hopperCharcoal={0}
        hearthLit={false}
        steadyHoldSeconds={0}
        overheated={true}
        outOfFuel={true}
        windStatus={{ shielded: false, coolingRateCPerSec: 26, windDirection: 'west' }}
      />
    );

    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent(/WARNING \[OVERHEAT\]/i);
    expect(alerts[1]).toHaveTextContent(/WARNING \[OUT OF FUEL\]/i);
    expect(screen.getByLabelText('Wind Shield Heat Status')).toHaveTextContent(
      /EXPOSED \(WEST wind\)/i
    );
  });
});
