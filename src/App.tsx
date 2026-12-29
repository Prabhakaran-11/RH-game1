import { useEffect, useRef } from 'react';
import {
  createInitialEmbers,
  renderHearthScene,
  updateEmbers,
} from './game/hearthRenderer';
import { GAME_HEIGHT, GAME_WIDTH } from './game/hypsometry';

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const embers = createInitialEmbers(30);
    let animationFrameId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      updateEmbers(embers, dt);
      renderHearthScene(ctx, now / 1000, embers);

      animationFrameId = window.requestAnimationFrame(loop);
    };

    renderHearthScene(ctx, lastTime / 1000, embers);
    animationFrameId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <main className="w-screen h-screen bg-stone-950 flex items-center justify-center overflow-hidden p-2">
      <div className="relative w-full h-full flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={GAME_WIDTH}
          height={GAME_HEIGHT}
          aria-label="Ember Hypsometer game canvas"
          className="max-w-full max-h-full aspect-video block rounded-sm shadow-2xl ring-1 ring-amber-900/40"
        />
      </div>
    </main>
  );
}

export default App;
