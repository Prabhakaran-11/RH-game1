import { EmberParticle } from './hearthRenderer';
import { GAME_HEIGHT, GAME_WIDTH } from './hypsometry';
import {
  FLOOR_Y,
  WALKWAY_BOTTOM_Y,
  WALKWAY_TOP_Y,
} from './workshopRenderer';

export type RidgeStationId =
  | 'charcoal-bin'
  | 'hearth'
  | 'bellows'
  | 'wind-shield'
  | 'gear-bench'
  | 'wind-gauge'
  | 'water-tank'
  | 'boiling-tube'
  | 'thermometer'
  | 'survey-desk';

export interface RidgeWorkshopStation {
  id: RidgeStationId;
  label: string;
  x: number;
  width: number;
}

export type WindDirection = 'west' | 'east';
export type ShieldPosition = 'stowed' | 'west' | 'east';

export const RIDGE_WORKSHOP_STATIONS: readonly RidgeWorkshopStation[] = [
  { id: 'charcoal-bin', label: 'Charcoal Bin', x: 82, width: 78 },
  { id: 'hearth', label: 'Hearth', x: 200, width: 112 },
  { id: 'bellows', label: 'Bellows', x: 316, width: 82 },
  { id: 'wind-shield', label: 'Wind Shield', x: 432, width: 92 },
  { id: 'gear-bench', label: 'Gear Bench', x: 560, width: 118 },
  { id: 'wind-gauge', label: 'Wind Gauge', x: 682, width: 82 },
  { id: 'water-tank', label: 'Water Tank', x: 800, width: 84 },
  { id: 'boiling-tube', label: 'Boiling Tube', x: 920, width: 80 },
  { id: 'thermometer', label: 'Thermometer', x: 1038, width: 68 },
  { id: 'survey-desk', label: 'Survey Desk', x: 1170, width: 96 },
] as const;

export function renderRidgeWorkshopScene(
  ctx: CanvasRenderingContext2D,
  timeSeconds: number,
  embers: EmberParticle[],
  windDirection: WindDirection,
  shieldPosition: ShieldPosition,
  reducedMotion = false
): void {
  const effectiveTime = reducedMotion ? 0 : timeSeconds;
  const flicker = reducedMotion
    ? 1
    : 0.92 +
      0.05 * Math.sin(effectiveTime * 8.1) +
      0.03 * Math.sin(effectiveTime * 15.2);
  const shielded = shieldPosition === windDirection;

  // 1. Icy alpine ridge twilight sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  skyGrad.addColorStop(0, '#0a1628');
  skyGrad.addColorStop(0.55, '#172a45');
  skyGrad.addColorStop(1, '#243b55');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, FLOOR_Y);

  // Distant snow-capped peaks
  ctx.fillStyle = '#334e68';
  ctx.beginPath();
  ctx.moveTo(0, 440);
  ctx.lineTo(160, 220);
  ctx.lineTo(310, 340);
  ctx.lineTo(520, 175);
  ctx.lineTo(740, 330);
  ctx.lineTo(950, 165);
  ctx.lineTo(1130, 310);
  ctx.lineTo(GAME_WIDTH, 240);
  ctx.lineTo(GAME_WIDTH, FLOOR_Y);
  ctx.lineTo(0, FLOOR_Y);
  ctx.closePath();
  ctx.fill();

  // Snow ridges on peaks
  ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
  ctx.beginPath();
  ctx.moveTo(520, 175);
  ctx.lineTo(470, 235);
  ctx.lineTo(555, 225);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(950, 165);
  ctx.lineTo(895, 230);
  ctx.lineTo(990, 220);
  ctx.closePath();
  ctx.fill();

  // Frost-rimmed stone lower back wall
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 340, GAME_WIDTH, FLOOR_Y - 340);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
  ctx.fillRect(0, 340, GAME_WIDTH, 6);

  // Heavy snow-laden timber roof beam & icicles
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, GAME_WIDTH, 70);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 62, GAME_WIDTH, 8);

  // Framed ridge windows with snow blowing past the panes
  const windSign = windDirection === 'west' ? 1 : -1;
  drawRidgeWindowWithSnow(ctx, 360, 170, effectiveTime, windSign, shielded, reducedMotion);
  drawRidgeWindowWithSnow(ctx, 900, 170, effectiveTime, windSign, shielded, reducedMotion);

  // Moving gear shadows behind the Ridge Gear Bench
  ctx.save();
  ctx.translate(560, FLOOR_Y - 130);
  ctx.rotate(effectiveTime * 1.3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3.5, -31, 7, 6);
  }
  ctx.restore();

  // Wind-blown snow streaks across the open ridge
  ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
  for (let i = 0; i < 36; i++) {
    const sx =
      (((i * 173 + effectiveTime * (shielded ? 75 : 155) * windSign) % GAME_WIDTH) +
        GAME_WIDTH) %
      GAME_WIDTH;
    const sy = ((i * 97 + effectiveTime * 38) % (FLOOR_Y - 80)) + 72;
    ctx.fillRect(sx, sy, shielded ? 3 : 6, 2);
  }

  // 2. Warm hearth glow fighting the alpine cold
  const hearthGlow = ctx.createRadialGradient(
    200,
    FLOOR_Y - 56,
    20,
    200,
    FLOOR_Y - 56,
    (shielded ? 360 : 250) * flicker
  );
  hearthGlow.addColorStop(0, 'rgba(251, 146, 60, 0.38)');
  hearthGlow.addColorStop(0.5, 'rgba(234, 88, 12, 0.14)');
  hearthGlow.addColorStop(1, 'rgba(154, 52, 18, 0)');
  ctx.fillStyle = hearthGlow;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // 3. Snow-dusted stone floor & continuous walkway across all 10 stations
  const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, GAME_HEIGHT);
  floorGrad.addColorStop(0, '#334155');
  floorGrad.addColorStop(0.35, '#1e293b');
  floorGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y);

  ctx.fillStyle = 'rgba(224, 242, 254, 0.12)';
  ctx.fillRect(24, WALKWAY_TOP_Y, GAME_WIDTH - 48, WALKWAY_BOTTOM_Y - WALKWAY_TOP_Y);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.fillRect(24, WALKWAY_TOP_Y, GAME_WIDTH - 48, 2);
  ctx.fillRect(24, WALKWAY_BOTTOM_Y, GAME_WIDTH - 48, 2);

  // 4. Draw all 10 stations with distinct silhouettes
  drawRidgeCharcoalBin(ctx, 82, FLOOR_Y);
  drawRidgeHearth(ctx, 200, FLOOR_Y, effectiveTime, flicker, embers);
  drawRidgeBellows(ctx, 316, FLOOR_Y);
  drawMovableWindShield(ctx, 432, FLOOR_Y, shieldPosition, shielded);
  drawRidgeGearBench(ctx, 560, FLOOR_Y);
  drawWindGauge(ctx, 682, FLOOR_Y, effectiveTime, windDirection);
  drawRidgeWaterTank(ctx, 800, FLOOR_Y);
  drawRidgeBoilingTube(ctx, 920, FLOOR_Y, effectiveTime);
  drawRidgeThermometer(ctx, 1038, FLOOR_Y);
  drawRidgeSurveyDesk(ctx, 1170, FLOOR_Y);

  // 5. Labels for all 10 stations
  for (const station of RIDGE_WORKSHOP_STATIONS) {
    drawRidgeLabel(ctx, station.x, WALKWAY_BOTTOM_Y + 26, station.label);
  }
}

function drawRidgeCharcoalBin(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.ellipse(x, floorY - 68, 30, 14, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#5c3d28';
  ctx.fillRect(x - 34, floorY - 68, 68, 68);
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(x - 34, floorY - 52, 68, 5);
  ctx.fillRect(x - 34, floorY - 20, 68, 5);
}

function drawRidgeHearth(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  timeSeconds: number,
  flicker: number,
  embers: EmberParticle[]
): void {
  ctx.fillStyle = '#475569';
  ctx.fillRect(x - 32, 70, 64, floorY - 220);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x - 54, floorY - 154, 108, 154);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(x, floorY - 76, 36, Math.PI, 0);
  ctx.lineTo(x + 36, floorY - 10);
  ctx.lineTo(x - 36, floorY - 10);
  ctx.closePath();
  ctx.fill();

  const sway = Math.sin(timeSeconds * 7.2) * 5;
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(x - 20, floorY - 14);
  ctx.quadraticCurveTo(x - 20 + sway * 0.4, floorY - 52, x + sway, floorY - 84 * flicker);
  ctx.quadraticCurveTo(x + 20 + sway * 0.4, floorY - 52, x + 20, floorY - 14);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < Math.min(embers.length, 8); i++) {
    const e = embers[i];
    const p = e.life / e.maxLife;
    ctx.fillStyle = `rgba(253, 186, 116, ${Math.max(0, 1 - p).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x + ((i * 15) % 40) - 20, floorY - 20 - p * 70, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRidgeBellows(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.fillStyle = '#4a3222';
  ctx.fillRect(x - 22, floorY - 58, 7, 58);
  ctx.fillRect(x + 15, floorY - 58, 7, 58);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x - 44, floorY - 70, 22, 7);
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.moveTo(x - 22, floorY - 74);
  ctx.lineTo(x + 26, floorY - 96);
  ctx.lineTo(x + 26, floorY - 56);
  ctx.lineTo(x - 22, floorY - 62);
  ctx.closePath();
  ctx.fill();
}

function drawMovableWindShield(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  position: ShieldPosition,
  shielded: boolean
): void {
  // Rail track showing shield can move West or East
  ctx.fillStyle = '#475569';
  ctx.fillRect(x - 44, floorY - 8, 88, 8);

  const offset = position === 'west' ? -22 : position === 'east' ? 22 : 0;
  const height = position === 'stowed' ? 62 : 148;

  // Heavy iron-framed timber baffle panel
  ctx.fillStyle = shielded ? '#0f766e' : '#78350f';
  ctx.fillRect(x + offset - 14, floorY - height, 28, height - 8);
  ctx.fillStyle = shielded ? '#2dd4bf' : '#d97706';
  ctx.fillRect(x + offset - 14, floorY - height, 28, 5);
  ctx.fillRect(x + offset - 14, floorY - height / 2, 28, 4);
}

function drawRidgeGearBench(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.fillStyle = '#5c3d28';
  ctx.fillRect(x - 56, floorY - 78, 112, 12);
  ctx.fillStyle = '#3e2719';
  ctx.fillRect(x - 48, floorY - 66, 10, 66);
  ctx.fillRect(x + 38, floorY - 66, 10, 66);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(x - 16, floorY - 90, 12, 0, Math.PI * 2);
  ctx.arc(x + 14, floorY - 90, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawWindGauge(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  timeSeconds: number,
  windDirection: WindDirection
): void {
  // Tall brass anemometer mast
  ctx.fillStyle = '#64748b';
  ctx.fillRect(x - 18, floorY - 10, 36, 10);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x - 4, floorY - 178, 8, 168);

  // Spinning anemometer cups
  const spinX = Math.sin(timeSeconds * 8) * 18;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x - 20, floorY - 166, 40, 4);
  ctx.beginPath();
  ctx.arc(x + spinX, floorY - 164, 6, 0, Math.PI * 2);
  ctx.arc(x - spinX, floorY - 164, 6, 0, Math.PI * 2);
  ctx.fill();

  // Wind vane arrow pointing where the wind blows
  const dir = windDirection === 'west' ? 1 : -1;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(x - 22 * dir, floorY - 134);
  ctx.lineTo(x + 22 * dir, floorY - 134);
  ctx.lineTo(x + 12 * dir, floorY - 142);
  ctx.lineTo(x + 12 * dir, floorY - 126);
  ctx.closePath();
  ctx.fill();
}

function drawRidgeWaterTank(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(x - 26, floorY - 42, 7, 42);
  ctx.fillRect(x + 19, floorY - 42, 7, 42);
  ctx.fillStyle = '#475569';
  ctx.fillRect(x - 34, floorY - 136, 68, 94);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x - 5, floorY - 112, 10, 56);
}

function drawRidgeBoilingTube(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  timeSeconds: number
): void {
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x - 20, floorY - 56, 5, 56);
  ctx.fillRect(x + 15, floorY - 56, 5, 56);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(x - 12, floorY - 144, 24, 88);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x - 9, floorY - 96, 18, 36);
  const drift = Math.sin(timeSeconds * 4) * 5;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.beginPath();
  ctx.arc(x + drift, floorY - 160, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawRidgeThermometer(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x - 10, floorY - 176, 20, 176);
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(x - 6, floorY - 168, 12, 144);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x - 2, floorY - 126, 4, 98);
}

function drawRidgeSurveyDesk(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.fillStyle = '#4a3222';
  ctx.fillRect(x - 36, floorY - 84, 9, 84);
  ctx.fillRect(x + 27, floorY - 92, 9, 92);
  ctx.fillStyle = '#6b462d';
  ctx.fillRect(x - 42, floorY - 92, 84, 12);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(x - 24, floorY - 96, 42, 6);
}

function drawRidgeLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string
): void {
  ctx.save();
  ctx.font = '600 12px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const width = Math.max(70, label.length * 7 + 14);
  const height = 22;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(x - width / 2, y - height / 2, width, height);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
  ctx.fillRect(x - width / 2, y - height / 2, width, 1.5);

  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

function drawRidgeWindowWithSnow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  windSign: number,
  shielded: boolean,
  reducedMotion: boolean
): void {
  const w = 136;
  const h = 84;
  ctx.save();
  ctx.fillStyle = '#0c1b33';
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);

  // Snow blowing past the window panes
  ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
  const speed = reducedMotion ? 0 : shielded ? 90 : 190;
  for (let i = 0; i < 10; i++) {
    const px =
      cx -
      w / 2 +
      ((((i * 29 + time * speed * windSign) % w) + w) % w);
    const py = cy - h / 2 + 10 + ((i * 17) % (h - 20));
    ctx.fillRect(px, py, shielded ? 6 : 12, 2);
  }

  // Timber window frame & mullions
  ctx.fillStyle = '#334155';
  ctx.fillRect(cx - w / 2 - 4, cy - h / 2 - 4, w + 8, 6);
  ctx.fillRect(cx - w / 2 - 4, cy + h / 2 - 2, w + 8, 6);
  ctx.fillRect(cx - w / 2 - 4, cy - h / 2, 6, h);
  ctx.fillRect(cx + w / 2 - 2, cy - h / 2, 6, h);
  ctx.fillRect(cx - 2, cy - h / 2, 4, h);
  ctx.fillRect(cx - w / 2, cy - 2, w, 4);
  ctx.restore();
}
