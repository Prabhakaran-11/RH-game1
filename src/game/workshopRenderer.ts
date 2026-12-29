import { EmberParticle } from './hearthRenderer';
import { GAME_HEIGHT, GAME_WIDTH } from './hypsometry';

export type StationId =
  | 'charcoal-bin'
  | 'hearth'
  | 'bellows'
  | 'gear-bench'
  | 'water-tank'
  | 'boiling-tube'
  | 'thermometer'
  | 'survey-desk';

export interface WorkshopStation {
  id: StationId;
  label: string;
  zone: 'left' | 'center' | 'right';
  x: number; // center x on 1280px canvas
  width: number;
}

export const FLOOR_Y = 565;
export const WALKWAY_TOP_Y = 582;
export const WALKWAY_BOTTOM_Y = 638;

export const WORKSHOP_STATIONS: readonly WorkshopStation[] = [
  { id: 'charcoal-bin', label: 'Charcoal Bin', zone: 'left', x: 105, width: 92 },
  { id: 'hearth', label: 'Hearth', zone: 'left', x: 260, width: 136 },
  { id: 'bellows', label: 'Bellows', zone: 'left', x: 425, width: 96 },
  { id: 'gear-bench', label: 'Gear Bench', zone: 'center', x: 615, width: 150 },
  { id: 'water-tank', label: 'Water Tank', zone: 'right', x: 800, width: 96 },
  { id: 'boiling-tube', label: 'Boiling Tube', zone: 'right', x: 930, width: 84 },
  { id: 'thermometer', label: 'Thermometer', zone: 'right', x: 1050, width: 72 },
  { id: 'survey-desk', label: 'Survey Desk', zone: 'right', x: 1178, width: 104 },
] as const;

export function renderWorkshopScene(
  ctx: CanvasRenderingContext2D,
  timeSeconds: number,
  embers: EmberParticle[],
  reducedMotion = false
): void {
  const effectiveTime = reducedMotion ? 0 : timeSeconds;
  const flicker = reducedMotion
    ? 1
    : 0.92 +
      0.05 * Math.sin(effectiveTime * 7.1) +
      0.03 * Math.sin(effectiveTime * 13.4 + 0.9);

  // 1. Stone workshop back wall
  const wallGrad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wallGrad.addColorStop(0, '#191716');
  wallGrad.addColorStop(0.5, '#262220');
  wallGrad.addColorStop(1, '#1f1b19');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, FLOOR_Y);

  // Ashlar stone brick courses
  ctx.fillStyle = 'rgba(255, 245, 235, 0.04)';
  for (let row = 0; row < 10; row++) {
    const y = 78 + row * 48;
    const offset = (row % 2) * 44;
    for (let col = -1; col < 15; col++) {
      const x = col * 92 + offset;
      ctx.fillRect(x + 2, y + 2, 86, 42);
    }
  }

  // Timber roof beam & rafters
  ctx.fillStyle = '#2d1e15';
  ctx.fillRect(0, 0, GAME_WIDTH, 76);
  ctx.fillStyle = '#3d291d';
  ctx.fillRect(0, 68, GAME_WIDTH, 10);

  // Small arched alpine window in upper center-right showing night sky
  drawAlpineWindow(ctx, 615, 195);

  // Moving gear shadows cast onto the stone back wall behind the Gear Bench
  drawMovingGearShadow(ctx, 590, FLOOR_Y - 140, 28, effectiveTime * 1.4);
  drawMovingGearShadow(ctx, 646, FLOOR_Y - 140, 22, -effectiveTime * 1.8);

  // 2. Warm flickering firelight illuminating the left/center workshop
  const hearthGlow = ctx.createRadialGradient(
    260,
    FLOOR_Y - 60,
    24,
    260,
    FLOOR_Y - 60,
    380 * flicker
  );
  hearthGlow.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
  hearthGlow.addColorStop(0.45, 'rgba(234, 88, 12, 0.14)');
  hearthGlow.addColorStop(1, 'rgba(154, 52, 18, 0)');
  ctx.fillStyle = hearthGlow;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // 3. Stone floor & clear continuous walking route across all 8 stations
  const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, GAME_HEIGHT);
  floorGrad.addColorStop(0, '#2e2926');
  floorGrad.addColorStop(0.3, '#25211e');
  floorGrad.addColorStop(1, '#141110');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR_Y, GAME_WIDTH, GAME_HEIGHT - FLOOR_Y);

  // Clear walking lane band connecting all eight stations
  ctx.fillStyle = 'rgba(214, 199, 178, 0.09)';
  ctx.fillRect(36, WALKWAY_TOP_Y, GAME_WIDTH - 72, WALKWAY_BOTTOM_Y - WALKWAY_TOP_Y);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
  ctx.fillRect(36, WALKWAY_TOP_Y, GAME_WIDTH - 72, 2);
  ctx.fillRect(36, WALKWAY_BOTTOM_Y, GAME_WIDTH - 72, 2);

  // Flagstone joints along the walkway
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (let x = 90; x < GAME_WIDTH - 60; x += 96) {
    ctx.fillRect(x, WALKWAY_TOP_Y + 2, 2, WALKWAY_BOTTOM_Y - WALKWAY_TOP_Y - 2);
  }

  // 4. Draw all eight stations with distinct silhouettes
  drawCharcoalBin(ctx, 105, FLOOR_Y);
  drawStoneHearth(ctx, 260, FLOOR_Y, effectiveTime, flicker, embers);
  drawBellows(ctx, 425, FLOOR_Y);
  drawGearBench(ctx, 615, FLOOR_Y);
  drawWaterTank(ctx, 800, FLOOR_Y);
  drawBoilingTube(ctx, 930, FLOOR_Y, effectiveTime);
  drawThermometer(ctx, 1050, FLOOR_Y);
  drawSurveyDesk(ctx, 1178, FLOOR_Y);

  // Drifting sparks floating across the workshop from the hearth
  if (!reducedMotion) {
    for (let i = 0; i < Math.min(embers.length, 16); i++) {
      const e = embers[i];
      const progress = e.life / e.maxLife;
      const sx = 260 + progress * 220 + Math.sin(effectiveTime * 3.5 + i) * 18;
      const sy = FLOOR_Y - 70 - progress * 140;
      ctx.fillStyle = `rgba(251, 191, 36, ${(0.75 * (1 - progress)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Short label plaque for every station
  for (const station of WORKSHOP_STATIONS) {
    drawStationLabel(ctx, station.x, WALKWAY_BOTTOM_Y + 26, station.label);
  }
}

function drawAlpineWindow(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.fillStyle = '#0c1526';
  ctx.beginPath();
  ctx.arc(cx, cy - 18, 42, Math.PI, 0);
  ctx.lineTo(cx + 42, cy + 36);
  ctx.lineTo(cx - 42, cy + 36);
  ctx.closePath();
  ctx.fill();

  // Distant peak inside window
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy + 36);
  ctx.lineTo(cx - 10, cy - 2);
  ctx.lineTo(cx + 14, cy + 16);
  ctx.lineTo(cx + 32, cy + 2);
  ctx.lineTo(cx + 42, cy + 36);
  ctx.closePath();
  ctx.fill();

  // Window mullions
  ctx.fillStyle = '#3b2a1e';
  ctx.fillRect(cx - 2, cy - 60, 4, 96);
  ctx.fillRect(cx - 42, cy + 6, 84, 4);
  ctx.fillRect(cx - 48, cy + 34, 96, 8);
  ctx.restore();
}

function drawCharcoalBin(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  // Slatted wooden hopper bin with dark charcoal mound
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.ellipse(x, floorY - 72, 36, 16, 0, Math.PI, 0);
  ctx.fill();

  // Charcoal chunks
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.arc(x - 16, floorY - 74, 9, 0, Math.PI * 2);
  ctx.arc(x + 4, floorY - 78, 10, 0, Math.PI * 2);
  ctx.arc(x + 19, floorY - 73, 8, 0, Math.PI * 2);
  ctx.fill();

  // Bin body (trapezoid)
  ctx.fillStyle = '#5c3d28';
  ctx.beginPath();
  ctx.moveTo(x - 42, floorY - 72);
  ctx.lineTo(x + 42, floorY - 72);
  ctx.lineTo(x + 34, floorY);
  ctx.lineTo(x - 34, floorY);
  ctx.closePath();
  ctx.fill();

  // Iron bands
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(x - 40, floorY - 56, 80, 6);
  ctx.fillRect(x - 36, floorY - 22, 72, 6);
}

function drawStoneHearth(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  timeSeconds: number,
  flicker: number,
  embers: EmberParticle[]
): void {
  // Chimney hood rising to ceiling
  ctx.fillStyle = '#3f3a36';
  ctx.fillRect(x - 38, 76, 76, floorY - 246);
  ctx.fillStyle = '#4b4540';
  ctx.beginPath();
  ctx.moveTo(x - 66, floorY - 170);
  ctx.lineTo(x + 66, floorY - 170);
  ctx.lineTo(x + 42, floorY - 246);
  ctx.lineTo(x - 42, floorY - 246);
  ctx.closePath();
  ctx.fill();

  // Main stone hearth body
  ctx.fillStyle = '#524b46';
  ctx.fillRect(x - 68, floorY - 170, 136, 170);

  // Arched firebox opening
  ctx.fillStyle = '#18110e';
  ctx.beginPath();
  ctx.arc(x, floorY - 82, 42, Math.PI, 0);
  ctx.lineTo(x + 42, floorY - 12);
  ctx.lineTo(x - 42, floorY - 12);
  ctx.closePath();
  ctx.fill();

  // Glowing ember bed
  const bedGrad = ctx.createRadialGradient(x, floorY - 18, 6, x, floorY - 18, 42);
  bedGrad.addColorStop(0, '#fef08a');
  bedGrad.addColorStop(0.45, '#f97316');
  bedGrad.addColorStop(1, '#7c2d12');
  ctx.fillStyle = bedGrad;
  ctx.beginPath();
  ctx.ellipse(x, floorY - 16, 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flickering flames inside hearth
  const sway = Math.sin(timeSeconds * 6.5) * 6;
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(x - 24, floorY - 18);
  ctx.quadraticCurveTo(x - 26 + sway * 0.4, floorY - 58, x + sway, floorY - 94 * flicker);
  ctx.quadraticCurveTo(x + 26 + sway * 0.4, floorY - 58, x + 24, floorY - 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(x - 12, floorY - 18);
  ctx.quadraticCurveTo(x - 10 + sway * 0.3, floorY - 42, x + sway * 0.6, floorY - 66 * flicker);
  ctx.quadraticCurveTo(x + 10 + sway * 0.3, floorY - 42, x + 12, floorY - 18);
  ctx.closePath();
  ctx.fill();

  // Sparks rising inside the firebox
  for (let i = 0; i < Math.min(embers.length, 12); i++) {
    const e = embers[i];
    const progress = e.life / e.maxLife;
    const sx = x + ((i * 19) % 52) - 26 + Math.sin(timeSeconds * 4 + i) * 4;
    const sy = floorY - 22 - progress * 85;
    ctx.fillStyle = `rgba(253, 186, 116, ${Math.max(0, 1 - progress).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBellows(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  // Timber A-frame stand
  ctx.fillStyle = '#4a3222';
  ctx.fillRect(x - 26, floorY - 62, 8, 62);
  ctx.fillRect(x + 18, floorY - 62, 8, 62);
  ctx.fillRect(x - 32, floorY - 64, 64, 8);

  // Brass nozzle pointing left toward the hearth
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.moveTo(x - 28, floorY - 78);
  ctx.lineTo(x - 58, floorY - 72);
  ctx.lineTo(x - 58, floorY - 66);
  ctx.lineTo(x - 28, floorY - 64);
  ctx.closePath();
  ctx.fill();

  // Accordion leather chamber
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.moveTo(x - 28, floorY - 78);
  ctx.lineTo(x + 32, floorY - 104);
  ctx.lineTo(x + 32, floorY - 58);
  ctx.lineTo(x - 28, floorY - 64);
  ctx.closePath();
  ctx.fill();

  // Upper wooden paddle & handle
  ctx.fillStyle = '#854d0e';
  ctx.beginPath();
  ctx.moveTo(x - 28, floorY - 82);
  ctx.lineTo(x + 44, floorY - 114);
  ctx.lineTo(x + 46, floorY - 106);
  ctx.lineTo(x - 28, floorY - 76);
  ctx.closePath();
  ctx.fill();
}

function drawGearBench(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  // Sturdy wooden workbench in the center
  ctx.fillStyle = '#5c3d28';
  ctx.fillRect(x - 72, floorY - 82, 144, 14);
  ctx.fillStyle = '#3e2719';
  ctx.fillRect(x - 64, floorY - 68, 12, 68);
  ctx.fillRect(x + 52, floorY - 68, 12, 68);
  ctx.fillRect(x - 56, floorY - 28, 112, 8);

  // Brass surveyor lantern & tools resting on bench
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x - 42, floorY - 108, 22, 26);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(x - 38, floorY - 104, 14, 16);

  // Brass tripod / calipers silhouette
  ctx.fillStyle = '#b45309';
  ctx.fillRect(x + 4, floorY - 96, 46, 14);
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(x + 27, floorY - 96, 12, Math.PI, 0);
  ctx.fill();
}

function drawWaterTank(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  // Iron support legs
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(x - 32, floorY - 46, 8, 46);
  ctx.fillRect(x + 24, floorY - 46, 8, 46);

  // Riveted cylindrical water tank
  const tankGrad = ctx.createLinearGradient(x - 40, floorY - 148, x + 40, floorY - 46);
  tankGrad.addColorStop(0, '#64748b');
  tankGrad.addColorStop(0.5, '#475569');
  tankGrad.addColorStop(1, '#334155');
  ctx.fillStyle = tankGrad;
  ctx.fillRect(x - 40, floorY - 146, 80, 100);

  // Domed tank lid
  ctx.beginPath();
  ctx.ellipse(x, floorY - 146, 40, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blue glass sight-gauge showing water level
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 6, floorY - 132, 12, 72);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x - 4, floorY - 112, 8, 50);

  // Brass spigot on right
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x + 40, floorY - 64, 14, 6);
  ctx.fillRect(x + 50, floorY - 64, 5, 12);
}

function drawBoilingTube(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  timeSeconds: number
): void {
  // Brass tripod stand
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x - 24, floorY - 60, 6, 60);
  ctx.fillRect(x + 18, floorY - 60, 6, 60);
  ctx.fillRect(x - 28, floorY - 64, 56, 8);

  // Vertical boiling tube (glass + brass collar)
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(x - 14, floorY - 154, 28, 90);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(x - 11, floorY - 104, 22, 38);

  // Brass base & top collar
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x - 18, floorY - 70, 36, 10);
  ctx.fillRect(x - 18, floorY - 158, 36, 8);

  // Subtle rising steam puffs
  const drift = Math.sin(timeSeconds * 3.2) * 5;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.beginPath();
  ctx.arc(x + drift, floorY - 172, 8, 0, Math.PI * 2);
  ctx.arc(x - drift * 0.7, floorY - 190, 11, 0, Math.PI * 2);
  ctx.fill();
}

function drawThermometer(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  // Weighted brass pedestal
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(x, floorY - 6, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tall brass frame
  ctx.fillStyle = '#d97706';
  ctx.fillRect(x - 12, floorY - 186, 24, 180);

  // Ivory graduated scale backing
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(x - 7, floorY - 178, 14, 152);

  // Scale tick marks
  ctx.fillStyle = '#44403c';
  for (let ty = floorY - 170; ty <= floorY - 38; ty += 14) {
    ctx.fillRect(x - 7, ty, 5, 1.5);
  }

  // Red mercury bulb & column
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(x, floorY - 26, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 2, floorY - 134, 4, 108);
}

function drawSurveyDesk(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  // Tall sloped cartographer's desk
  ctx.fillStyle = '#4a3222';
  ctx.fillRect(x - 42, floorY - 88, 10, 88);
  ctx.fillRect(x + 32, floorY - 98, 10, 98);
  ctx.fillRect(x - 36, floorY - 36, 72, 8);

  // Angled drafting surface
  ctx.fillStyle = '#6b462d';
  ctx.beginPath();
  ctx.moveTo(x - 48, floorY - 86);
  ctx.lineTo(x + 48, floorY - 104);
  ctx.lineTo(x + 48, floorY - 92);
  ctx.lineTo(x - 48, floorY - 76);
  ctx.closePath();
  ctx.fill();

  // Parchment logbook on desk
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.moveTo(x - 30, floorY - 90);
  ctx.lineTo(x + 18, floorY - 100);
  ctx.lineTo(x + 22, floorY - 94);
  ctx.lineTo(x - 26, floorY - 84);
  ctx.closePath();
  ctx.fill();

  // Inkwell
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 26, floorY - 112, 10, 12);
}

function drawStationLabel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string
): void {
  ctx.save();
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const padX = 10;
  const width = Math.max(76, label.length * 7.5 + padX * 2);
  const height = 24;

  ctx.fillStyle = 'rgba(20, 17, 15, 0.88)';
  ctx.fillRect(x - width / 2, y - height / 2, width, height);
  ctx.fillStyle = 'rgba(217, 119, 6, 0.55)';
  ctx.fillRect(x - width / 2, y - height / 2, width, 1.5);

  ctx.fillStyle = '#fef3c7';
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

function drawMovingGearShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angleRad: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -radius - 6, 8, 7);
  }
  ctx.restore();
}
