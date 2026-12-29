import { useEffect, useRef, useState } from 'react';
import { createInitialEmbers, updateEmbers } from './game/hearthRenderer';
import { GAME_HEIGHT, GAME_WIDTH } from './game/hypsometry';
import { renderWorkbenchScene } from './game/workbenchRenderer';
import { renderWorkshopScene } from './game/workshopRenderer';

export type Screen = 'title' | 'map' | 'camp' | 'how-to-play' | 'settings';
export type CampId = 'foothill-forge' | 'high-ridge-hearth';

export interface GameSettings {
  soundEnabled: boolean;
  temperatureUnit: 'C' | 'F';
  reducedFlicker: boolean;
}

const CAMPS: Array<{
  id: CampId;
  name: string;
  subtitle: string;
  locked: boolean;
}> = [
  {
    id: 'foothill-forge',
    name: 'Foothill Forge',
    subtitle: 'Lower ridge base camp — sheltered stone hearth',
    locked: false,
  },
  {
    id: 'high-ridge-hearth',
    name: 'High Ridge Hearth',
    subtitle: 'Exposed alpine crest — complete Foothill Forge to unlock',
    locked: true,
  },
];

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [screen, setScreen] = useState<Screen>('title');
  const [selectedCamp, setSelectedCamp] = useState<CampId>('foothill-forge');
  const [settings, setSettings] = useState<GameSettings>({
    soundEnabled: true,
    temperatureUnit: 'C',
    reducedFlicker: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const embers = createInitialEmbers(30);
    let animationFrameId = 0;
    let lastTime = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const t = settings.reducedFlicker ? 0 : now / 1000;

      if (screen === 'camp') {
        updateEmbers(embers, dt);
        renderWorkshopScene(ctx, t, embers);
      } else {
        renderWorkbenchScene(ctx, t);
      }

      animationFrameId = window.requestAnimationFrame(drawFrame);
    };

    if (screen === 'camp') {
      renderWorkshopScene(ctx, 0, embers);
    } else {
      renderWorkbenchScene(ctx, 0);
    }
    animationFrameId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [screen, settings.reducedFlicker]);

  const activeCamp = CAMPS.find((c) => c.id === selectedCamp) ?? CAMPS[0];

  return (
    <main className="w-screen h-screen bg-stone-950 flex items-center justify-center overflow-hidden p-2">
      <div className="relative max-w-full max-h-full aspect-video flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={GAME_WIDTH}
          height={GAME_HEIGHT}
          aria-label="Ember Hypsometer game canvas"
          className="w-full h-full max-w-full max-h-full aspect-video block rounded-sm shadow-2xl ring-1 ring-amber-900/40"
        />

        {screen === 'title' && (
          <section
            aria-label="Title Screen"
            className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10 pointer-events-none"
          >
            {/* Title positioned above the brass instrument on the workbench */}
            <header className="text-center pt-1">
              <p className="text-xs uppercase tracking-[0.35em] text-amber-400/80 font-medium">
                Royal Alpine Survey
              </p>
              <h1 className="mt-1 text-3xl sm:text-5xl font-serif font-bold tracking-wide text-amber-100 drop-shadow-[0_2px_12px_rgba(245,158,11,0.35)]">
                Ember Hypsometer
              </h1>
            </header>

            {/* Letter on the left, menu actions on the right */}
            <div className="flex items-end justify-between gap-4 pb-2">
              <article
                aria-label="Surveyor Dispatch Letter"
                className="pointer-events-auto max-w-xs sm:max-w-sm bg-amber-50/95 text-stone-900 rounded-sm p-4 sm:p-5 shadow-xl border border-amber-900/40"
              >
                <p className="text-[11px] uppercase tracking-widest text-amber-900/75 font-semibold">
                  Surveyor&apos;s Commission
                </p>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed font-serif">
                  Surveyor, pack your brass hypsometer. We need you to measure
                  the height of two mountain camps —{' '}
                  <strong>Foothill Forge</strong> and{' '}
                  <strong>High Ridge Hearth</strong> — by finding the exact
                  boiling point of water at each hearth.
                </p>
                <p className="mt-2 text-xs font-serif italic text-stone-700">
                  — Chief Cartographer
                </p>
              </article>

              <nav
                aria-label="Main Menu"
                className="pointer-events-auto flex flex-col gap-2.5 w-48 sm:w-56"
              >
                <button
                  type="button"
                  onClick={() => setScreen('map')}
                  className="px-4 py-2.5 rounded-sm bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold tracking-wide shadow-lg transition cursor-pointer"
                >
                  Start Survey
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('how-to-play')}
                  className="px-4 py-2 rounded-sm bg-stone-900/90 hover:bg-stone-800 text-amber-100 border border-amber-700/50 font-medium transition cursor-pointer"
                >
                  How to Play
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('settings')}
                  className="px-4 py-2 rounded-sm bg-stone-900/90 hover:bg-stone-800 text-amber-100 border border-amber-700/50 font-medium transition cursor-pointer"
                >
                  Settings
                </button>
              </nav>
            </div>
          </section>
        )}

        {screen === 'map' && (
          <section
            aria-label="Survey Map"
            className="absolute inset-0 bg-stone-950/80 backdrop-blur-xs flex flex-col justify-between p-6 sm:p-10"
          >
            <header className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-amber-400/80">
                  Expedition Route
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
                  Mountain Survey Map
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="px-4 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium transition cursor-pointer"
              >
                Back
              </button>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl w-full mx-auto my-auto">
              {CAMPS.map((camp) => (
                <button
                  key={camp.id}
                  type="button"
                  disabled={camp.locked}
                  onClick={() => {
                    if (!camp.locked) {
                      setSelectedCamp(camp.id);
                      setScreen('camp');
                    }
                  }}
                  className={`text-left p-5 rounded-sm border transition ${
                    camp.locked
                      ? 'bg-stone-900/70 border-stone-700/60 text-stone-400 cursor-not-allowed opacity-75'
                      : 'bg-stone-900/90 border-amber-500/70 hover:bg-stone-800/95 text-amber-50 shadow-lg cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-serif font-bold">{camp.name}</h3>
                    <span
                      className={`text-xs uppercase tracking-wider px-2 py-0.5 rounded-sm font-semibold ${
                        camp.locked
                          ? 'bg-stone-800 text-stone-400'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {camp.locked ? 'Locked' : 'Available'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-stone-300">{camp.subtitle}</p>
                </button>
              ))}
            </div>

            <footer className="text-center text-xs text-stone-400">
              Select an available camp to set up your hearth and begin measuring.
            </footer>
          </section>
        )}

        {screen === 'camp' && (
          <section
            aria-label="Camp Scene"
            className="absolute inset-0 flex flex-col justify-between p-5 pointer-events-none"
          >
            <header className="flex items-center justify-between">
              <div className="bg-stone-950/75 border border-amber-800/50 px-4 py-2 rounded-sm">
                <p className="text-[11px] uppercase tracking-widest text-amber-400/80">
                  Active Camp
                </p>
                <h2 className="text-xl font-serif font-bold text-amber-100">
                  {activeCamp.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setScreen('map')}
                className="pointer-events-auto px-4 py-2 rounded-sm bg-stone-900/90 hover:bg-stone-800 text-amber-100 border border-amber-700/50 font-medium transition cursor-pointer"
              >
                Back to Map
              </button>
            </header>

            <footer className="self-center bg-stone-950/70 border border-amber-900/40 px-4 py-1.5 rounded-sm text-xs text-amber-200/90">
              Hearth lit — ready for boiling-point elevation survey ({settings.temperatureUnit === 'C' ? '°C' : '°F'}).
            </footer>
          </section>
        )}

        {screen === 'how-to-play' && (
          <section
            aria-label="How to Play"
            className="absolute inset-0 bg-stone-950/85 backdrop-blur-xs flex flex-col justify-between p-6 sm:p-10"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
                How to Play
              </h2>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="px-4 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium transition cursor-pointer"
              >
                Back
              </button>
            </header>

            <div className="max-w-2xl mx-auto my-auto space-y-4 text-stone-200 text-sm sm:text-base leading-relaxed">
              <p>
                At higher mountain elevations, lower air pressure causes water to
                boil below 100°C — dropping roughly 1°C for every 290 meters of
                altitude.
              </p>
              <ol className="list-decimal list-inside space-y-2 text-stone-300">
                <li>Choose an available mountain camp from the Survey Map.</li>
                <li>Tend the glowing hearth to bring your hypsometer boiler to a steady boil.</li>
                <li>Read the exact boiling temperature and record the camp&apos;s elevation.</li>
              </ol>
            </div>

            <div />
          </section>
        )}

        {screen === 'settings' && (
          <section
            aria-label="Settings"
            className="absolute inset-0 bg-stone-950/85 backdrop-blur-xs flex flex-col justify-between p-6 sm:p-10"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
                Settings
              </h2>
              <button
                type="button"
                onClick={() => setScreen('title')}
                className="px-4 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium transition cursor-pointer"
              >
                Back
              </button>
            </header>

            <div className="max-w-md w-full mx-auto my-auto space-y-4">
              <div className="flex items-center justify-between p-4 rounded-sm bg-stone-900/90 border border-stone-700/70">
                <span className="text-sm font-medium text-amber-100">
                  Sound Effects
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled }))
                  }
                  className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-200 border border-amber-700/40 text-xs font-semibold cursor-pointer"
                >
                  {settings.soundEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-sm bg-stone-900/90 border border-stone-700/70">
                <span className="text-sm font-medium text-amber-100">
                  Temperature Unit
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      temperatureUnit: s.temperatureUnit === 'C' ? 'F' : 'C',
                    }))
                  }
                  className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-200 border border-amber-700/40 text-xs font-semibold cursor-pointer"
                >
                  {settings.temperatureUnit === 'C' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-sm bg-stone-900/90 border border-stone-700/70">
                <span className="text-sm font-medium text-amber-100">
                  Reduced Flicker
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      reducedFlicker: !s.reducedFlicker,
                    }))
                  }
                  className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-200 border border-amber-700/40 text-xs font-semibold cursor-pointer"
                >
                  {settings.reducedFlicker ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div />
          </section>
        )}
      </div>
    </main>
  );
}

export default App;
