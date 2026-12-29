import { WORKSHOP_STATIONS } from './workshopRenderer';

export interface StationTarget {
  id: string;
  label: string;
  x: number;
}

export interface SurveyorState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  walkPhase: number;
}

export interface SurveyorInput {
  left: boolean;
  right: boolean;
  jump: boolean;
}

export const SURVEYOR_GROUND_Y = 616;
export const SURVEYOR_MIN_X = 64;
export const SURVEYOR_MAX_X = 1216;
export const SURVEYOR_SPEED = 260;
export const JUMP_VELOCITY = -460;
export const GRAVITY = 1250;
export const INTERACTION_RANGE = 78;

export function createInitialSurveyor(): SurveyorState {
  return {
    x: 590,
    y: SURVEYOR_GROUND_Y,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: true,
    walkPhase: 0,
  };
}

export function updateSurveyor(
  state: SurveyorState,
  input: SurveyorInput,
  dtSeconds: number,
  isPanelOpen: boolean
): void {
  if (isPanelOpen) {
    state.vx = 0;
    return;
  }

  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  state.vx = moveDir * SURVEYOR_SPEED;

  if (moveDir !== 0) {
    state.facing = moveDir > 0 ? 1 : -1;
    state.walkPhase += dtSeconds * 10;
  } else {
    state.walkPhase = 0;
  }

  if (input.jump && state.onGround) {
    state.vy = JUMP_VELOCITY;
    state.onGround = false;
  }

  state.vy += GRAVITY * dtSeconds;
  state.x = Math.max(
    SURVEYOR_MIN_X,
    Math.min(SURVEYOR_MAX_X, state.x + state.vx * dtSeconds)
  );
  state.y += state.vy * dtSeconds;

  if (state.y >= SURVEYOR_GROUND_Y) {
    state.y = SURVEYOR_GROUND_Y;
    state.vy = 0;
    state.onGround = true;
  }
}

export function findNearestStation<T extends StationTarget>(
  x: number,
  stations: readonly T[] = WORKSHOP_STATIONS as unknown as readonly T[]
): T | null {
  let nearest: T | null = null;
  let bestDist = INTERACTION_RANGE;

  for (const station of stations) {
    const dist = Math.abs(x - station.x);
    if (dist <= bestDist) {
      bestDist = dist;
      nearest = station;
    }
  }

  return nearest;
}

export function renderSurveyor(
  ctx: CanvasRenderingContext2D,
  surveyor: SurveyorState,
  nearbyStation: StationTarget | null
): void {
  const { x, y, facing, onGround, walkPhase } = surveyor;
  const stride = onGround ? Math.sin(walkPhase) * 8 : 6;

  // Ground shadow
  const shadowScale = Math.max(0.55, 1 - (SURVEYOR_GROUND_Y - y) / 180);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x, SURVEYOR_GROUND_Y + 4, 22 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // Back leg & boot
  ctx.fillStyle = '#292524';
  ctx.fillRect(-7 - stride * 0.6, -24, 7, 20);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(-8 - stride * 0.6, -7, 11, 7);

  // Front leg & boot
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(1 + stride * 0.6, -24, 7, 20);
  ctx.fillStyle = '#5c2d16';
  ctx.fillRect(0 + stride * 0.6, -7, 11, 7);

  // Alpine surveyor wool coat
  ctx.fillStyle = '#334155';
  ctx.fillRect(-13, -62, 26, 40);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-11, -60, 20, 34);

  // Warm rust-red surveyor scarf
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(-12, -64, 24, 7);
  ctx.fillRect(-14, -59, 7, 14);

  // Cross-body leather strap
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(8, -60);
  ctx.lineTo(12, -60);
  ctx.lineTo(-10, -34);
  ctx.lineTo(-14, -34);
  ctx.closePath();
  ctx.fill();

  // Leather field bag slung at the hip
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(-24, -44, 18, 17);
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(-25, -45, 20, 7);
  // Brass buckle on field bag
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-17, -40, 4, 5);

  // Head
  ctx.fillStyle = '#f3d2b3';
  ctx.beginPath();
  ctx.arc(1, -74, 10, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(5, -76, 2.5, 2.5);

  // Wide-brimmed mountain surveyor's hat
  ctx.fillStyle = '#44403c';
  ctx.fillRect(-14, -84, 30, 4);
  ctx.fillRect(-9, -94, 20, 11);
  // Brass hatband
  ctx.fillStyle = '#d97706';
  ctx.fillRect(-9, -86, 20, 2.5);

  ctx.restore();

  // Action prompt beside the surveyor when in range of a station
  if (nearbyStation) {
    const promptText = `[E] Use ${nearbyStation.label}`;
    const offsetX = x > 1020 ? -96 : 96;
    const px = x + offsetX;
    const py = y - 66;

    ctx.save();
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const width = Math.max(118, promptText.length * 7.6 + 18);
    const height = 28;

    ctx.fillStyle = 'rgba(20, 17, 15, 0.92)';
    ctx.fillRect(px - width / 2, py - height / 2, width, height);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px - width / 2, py - height / 2, width, 2);

    ctx.fillStyle = '#fef3c7';
    ctx.fillText(promptText, px, py + 1);
    ctx.restore();
  }
}
