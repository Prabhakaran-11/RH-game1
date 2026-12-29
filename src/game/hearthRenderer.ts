import { GAME_HEIGHT, GAME_WIDTH } from './hypsometry';

export interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
}

export function createInitialEmbers(count = 28): EmberParticle[] {
  const embers: EmberParticle[] = [];
  for (let i = 0; i < count; i++) {
    embers.push(spawnEmber(i / count));
  }
  return embers;
}

function spawnEmber(seedOffset = Math.random()): EmberParticle {
  const maxLife = 1.6 + Math.random() * 2.2;
  return {
    x: 640 + (Math.random() - 0.5) * 140,
    y: 525 + (Math.random() - 0.5) * 20,
    vx: (Math.random() - 0.5) * 24,
    vy: -(32 + Math.random() * 55),
    radius: 1.5 + Math.random() * 2.5,
    life: seedOffset * maxLife,
    maxLife,
  };
}

export function updateEmbers(embers: EmberParticle[], dtSeconds: number): void {
  for (let i = 0; i < embers.length; i++) {
    const e = embers[i];
    e.life += dtSeconds;
    if (e.life >= e.maxLife) {
      embers[i] = spawnEmber(0);
      continue;
    }
    e.x += e.vx * dtSeconds + Math.sin(e.life * 4 + i) * 8 * dtSeconds;
    e.y += e.vy * dtSeconds;
  }
}

export function renderHearthScene(
  ctx: CanvasRenderingContext2D,
  timeSeconds: number,
  embers: EmberParticle[]
): void {
  const flicker =
    0.92 +
    0.05 * Math.sin(timeSeconds * 7.3) +
    0.03 * Math.sin(timeSeconds * 13.7 + 1.1);

  // 1. Alpine night sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  skyGrad.addColorStop(0, '#070b14');
  skyGrad.addColorStop(0.55, '#11192b');
  skyGrad.addColorStop(1, '#1d1817');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // 2. Distant stars
  ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 197 + 53) % GAME_WIDTH;
    const sy = (i * 89 + 29) % 310;
    const size = i % 3 === 0 ? 2 : 1.2;
    ctx.fillRect(sx, sy, size, size);
  }

  // 3. Distant mountain ridge silhouette
  ctx.fillStyle = '#141d2e';
  ctx.beginPath();
  ctx.moveTo(0, 480);
  ctx.lineTo(180, 310);
  ctx.lineTo(340, 395);
  ctx.lineTo(540, 245);
  ctx.lineTo(760, 380);
  ctx.lineTo(960, 220);
  ctx.lineTo(1140, 345);
  ctx.lineTo(GAME_WIDTH, 285);
  ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
  ctx.lineTo(0, GAME_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // 4. Camp ground plane
  const groundGrad = ctx.createLinearGradient(0, 520, 0, GAME_HEIGHT);
  groundGrad.addColorStop(0, '#1e1917');
  groundGrad.addColorStop(1, '#0e0b0a');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, 520, GAME_WIDTH, GAME_HEIGHT - 520);

  // 5. Warm hearth ambient glow across the scene
  const hearthX = 640;
  const hearthY = 535;
  const outerGlow = ctx.createRadialGradient(
    hearthX,
    hearthY - 30,
    25,
    hearthX,
    hearthY - 30,
    420 * flicker
  );
  outerGlow.addColorStop(0, 'rgba(255, 146, 43, 0.42)');
  outerGlow.addColorStop(0.35, 'rgba(234, 88, 12, 0.22)');
  outerGlow.addColorStop(0.7, 'rgba(154, 52, 18, 0.08)');
  outerGlow.addColorStop(1, 'rgba(154, 52, 18, 0)');
  ctx.fillStyle = outerGlow;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // 6. Stone hearth rim (back stones)
  const backStones = [
    { x: 525, y: 540, rx: 38, ry: 22 },
    { x: 585, y: 528, rx: 42, ry: 22 },
    { x: 645, y: 524, rx: 44, ry: 23 },
    { x: 705, y: 530, rx: 40, ry: 22 },
    { x: 755, y: 542, rx: 36, ry: 21 },
  ];
  for (const s of backStones) {
    ctx.fillStyle = '#3b332e';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Glowing ember bed
  const emberBedGrad = ctx.createRadialGradient(
    hearthX,
    hearthY + 4,
    12,
    hearthX,
    hearthY + 4,
    115
  );
  emberBedGrad.addColorStop(0, '#fff7ed');
  emberBedGrad.addColorStop(0.28, '#fb923c');
  emberBedGrad.addColorStop(0.65, '#dc2626');
  emberBedGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = emberBedGrad;
  ctx.beginPath();
  ctx.ellipse(hearthX, hearthY + 6, 112, 32, 0, 0, Math.PI * 2);
  ctx.fill();

  // 8. Charred logs
  ctx.save();
  ctx.fillStyle = '#291c15';
  ctx.translate(hearthX - 30, hearthY + 8);
  ctx.rotate(-0.18);
  ctx.fillRect(-58, -10, 116, 20);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#332018';
  ctx.translate(hearthX + 26, hearthY + 10);
  ctx.rotate(0.22);
  ctx.fillRect(-58, -10, 116, 20);
  ctx.restore();

  // 9. Layered flickering flames
  drawFlame(ctx, hearthX - 38, hearthY, 54 * flicker, 105 * flicker, '#ea580c', timeSeconds, 0);
  drawFlame(ctx, hearthX + 34, hearthY + 2, 50 * flicker, 98 * flicker, '#f97316', timeSeconds, 1.8);
  drawFlame(ctx, hearthX, hearthY - 2, 68 * flicker, 145 * flicker, '#fb923c', timeSeconds, 0.7);
  drawFlame(ctx, hearthX, hearthY + 4, 38 * flicker, 88 * flicker, '#fef08a', timeSeconds, 2.3);

  // 10. Front hearth stones (framing the glowing embers)
  const frontStones = [
    { x: 515, y: 562, rx: 36, ry: 22 },
    { x: 572, y: 576, rx: 42, ry: 23 },
    { x: 640, y: 582, rx: 46, ry: 24 },
    { x: 708, y: 575, rx: 42, ry: 23 },
    { x: 765, y: 562, rx: 35, ry: 21 },
  ];
  for (const s of frontStones) {
    const stoneGrad = ctx.createLinearGradient(s.x, s.y - s.ry, s.x, s.y + s.ry);
    stoneGrad.addColorStop(0, '#6b4c3b');
    stoneGrad.addColorStop(0.4, '#443a35');
    stoneGrad.addColorStop(1, '#221d1a');
    ctx.fillStyle = stoneGrad;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 11. Rising glowing embers
  for (const e of embers) {
    const alpha = Math.max(0, 1 - e.life / e.maxLife);
    ctx.fillStyle = `rgba(253, 186, 116, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  width: number,
  height: number,
  color: string,
  time: number,
  phase: number
): void {
  const sway = Math.sin(time * 6 + phase) * 10;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.5, baseY);
  ctx.quadraticCurveTo(
    x - width * 0.55 + sway * 0.4,
    baseY - height * 0.45,
    x + sway,
    baseY - height
  );
  ctx.quadraticCurveTo(
    x + width * 0.55 + sway * 0.4,
    baseY - height * 0.45,
    x + width * 0.5,
    baseY
  );
  ctx.closePath();
  ctx.fill();
}
