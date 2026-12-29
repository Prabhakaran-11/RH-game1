import { GAME_HEIGHT, GAME_WIDTH } from './hypsometry';

/**
 * Renders the title-screen backdrop on the 1280x720 canvas:
 * a warm mountain surveyor's study with a wooden workbench and a
 * brass hypsometer instrument resting on top.
 */
export function renderWorkbenchScene(
  ctx: CanvasRenderingContext2D,
  timeSeconds: number
): void {
  const lampFlicker = 0.94 + 0.04 * Math.sin(timeSeconds * 5.2) + 0.02 * Math.sin(timeSeconds * 11.3);

  // 1. Dark timber wall backdrop
  const wallGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  wallGrad.addColorStop(0, '#141110');
  wallGrad.addColorStop(0.62, '#211915');
  wallGrad.addColorStop(1, '#120d0b');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // 2. Warm lantern / hearth glow behind the workbench
  const glow = ctx.createRadialGradient(
    640,
    430,
    40,
    640,
    430,
    460 * lampFlicker
  );
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
  glow.addColorStop(0.45, 'rgba(217, 119, 6, 0.12)');
  glow.addColorStop(1, 'rgba(120, 53, 15, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // 3. Wooden workbench top
  const benchY = 515;
  const benchTopGrad = ctx.createLinearGradient(0, benchY, 0, benchY + 60);
  benchTopGrad.addColorStop(0, '#5c3d28');
  benchTopGrad.addColorStop(1, '#3e2719');
  ctx.fillStyle = benchTopGrad;
  ctx.fillRect(0, benchY, GAME_WIDTH, 60);

  // Workbench front bevel & apron
  ctx.fillStyle = '#2c1b11';
  ctx.fillRect(0, benchY + 60, GAME_WIDTH, GAME_HEIGHT - (benchY + 60));

  // Subtle wood grain lines
  ctx.fillStyle = 'rgba(255, 220, 175, 0.06)';
  ctx.fillRect(0, benchY + 4, GAME_WIDTH, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(0, benchY + 58, GAME_WIDTH, 4);

  // 4. Cast shadow under the brass hypsometer
  ctx.fillStyle = 'rgba(10, 6, 4, 0.45)';
  ctx.beginPath();
  ctx.ellipse(640, benchY + 26, 125, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // 5. Brass Hypsometer instrument resting on the workbench (centered at x=640)
  const cx = 640;
  const baseY = benchY + 20;

  // Heavy circular brass base plate
  const brassGrad = ctx.createLinearGradient(cx - 85, baseY - 200, cx + 85, baseY);
  brassGrad.addColorStop(0, '#fde68a');
  brassGrad.addColorStop(0.32, '#d97706');
  brassGrad.addColorStop(0.65, '#f59e0b');
  brassGrad.addColorStop(1, '#78350f');

  ctx.fillStyle = brassGrad;
  ctx.beginPath();
  ctx.ellipse(cx, baseY, 82, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spirit burner cylinder
  ctx.fillStyle = brassGrad;
  ctx.fillRect(cx - 46, baseY - 42, 92, 42);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(cx - 50, baseY - 46, 100, 8);

  // Boiler chamber (copper-brass vessel)
  const boilerGrad = ctx.createLinearGradient(cx - 58, baseY - 115, cx + 58, baseY - 46);
  boilerGrad.addColorStop(0, '#fef08a');
  boilerGrad.addColorStop(0.4, '#d97706');
  boilerGrad.addColorStop(1, '#7c2d12');
  ctx.fillStyle = boilerGrad;
  ctx.fillRect(cx - 54, baseY - 116, 108, 70);

  // Boiler top dome
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 116, 54, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Steam vent nozzle on the right side
  ctx.fillStyle = '#b45309';
  ctx.fillRect(cx + 54, baseY - 104, 24, 10);
  ctx.fillRect(cx + 72, baseY - 112, 8, 18);

  // Telescoping brass thermometer column
  ctx.fillStyle = brassGrad;
  ctx.fillRect(cx - 14, baseY - 230, 28, 114);

  // Graduated ivory/glass scale window inside column
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(cx - 6, baseY - 222, 12, 96);

  // Mercury thread inside thermometer
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(cx - 2, baseY - 184, 4, 58);

  // Top brass finial cap
  ctx.fillStyle = brassGrad;
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 230, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle specular highlight on boiler
  ctx.fillStyle = 'rgba(255, 251, 235, 0.28)';
  ctx.fillRect(cx - 38, baseY - 110, 10, 56);
}
