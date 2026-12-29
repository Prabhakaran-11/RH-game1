import { useEffect, useRef, useState } from 'react';
import { AnalyticsModal } from './components/AnalyticsModal';
import { GearBenchPanel } from './components/GearBenchPanel';
import { HeatDial } from './components/HeatDial';
import { RidgeGearBenchPanel } from './components/RidgeGearBenchPanel';
import { RidgeSurveyPanel } from './components/RidgeSurveyPanel';
import { SurveyNotebookPanel } from './components/SurveyNotebookPanel';
import { ThermometerPanel } from './components/ThermometerPanel';
import { evaluateAchievements } from './game/achievements';
import {
  TempHistoryPoint,
  buildMeasuredElevationRows,
  computeFuelComparison,
} from './game/analytics';
import {
  CampProgressState,
  AirflowLevel,
  HOPPER_MAX_CHARCOAL,
  INITIAL_WATER_TANK_ML,
  TUBE_MAX_ML,
  createInitialCampProgress,
  isTaskCompleted,
  onAcceptCalibration,
  onAdjustScaleFactor,
  onAdjustZeroOffset,
  onCalculateMeanTemp,
  onCollectCharcoal,
  onConfirmSteadyHearth,
  onConvertMeanToPressure,
  onEstimateIsaElevation,
  onGradePracticalExam,
  onLightHearth,
  onLoadHopper,
  onOpenStation,
  onPumpBellows,
  onReadAssignment,
  onReadHypsometerPrinciple,
  onRecordTubeReading,
  onRefillBagFromBin,
  onRetryMissedExamSteps,
  onSelectCalibrationBath,
  onSetAirflow,
  onSubmitCampSurvey,
  onToggleTubeValve,
  onUpdateGearFrame,
  onVentHeat,
  onVerifyNotebookSteps,
  stepHearthSimulation,
} from './game/campProgress';
import { createInitialEmbers, updateEmbers } from './game/hearthRenderer';
import { GAME_HEIGHT, GAME_WIDTH } from './game/hypsometry';
import {
  PROBE_WARMUP_REQUIRED_SECONDS,
  RIDGE_GUST_SCHEDULE,
  RIDGE_INITIAL_WATER_TANK_ML,
  RidgeProgressState,
  createInitialRidgeProgress,
  getGustForecast,
  getRidgeCoolingRate,
  isEquipmentShielded,
  isRidgeProbeStable,
  isRidgeTaskCompleted,
  onAcceptRidgeCalibration,
  onCertifyFinalExpedition,
  onCheckGustForecast,
  onConfirmRidgeShelter,
  onInspectRidgeGear,
  onMoveWindShield,
  onOpenRidgeStation,
  onReadWindDirection,
  onRestoreGustCheckpoint,
  onRetryFinalExpedition,
  onRidgeAdjustCalibration,
  onRidgeCalculateMeanAndPressure,
  onRidgeCollectCharcoal,
  onRidgeCompareCamps,
  onRidgeEstimateElevation,
  onRidgeExplainBoilingPoint,
  onRidgeLoadAndLight,
  onRidgeLoadFuel,
  onRidgePumpBellows,
  onRidgeRecordSample,
  onRidgeSelectBath,
  onRidgeSetAirflow,
  onRidgeToggleSampleValve,
  onStartGustChallenge,
  onStartRidgePump,
  onUpdateRidgeGear,
  stepRidgeSimulation,
} from './game/ridgeProgress';
import {
  RIDGE_WORKSHOP_STATIONS,
  RidgeStationId,
  ShieldPosition,
  renderRidgeWorkshopScene,
} from './game/ridgeWorkshopRenderer';
import {
  LoadSaveResult,
  loadGameState,
  saveGameState,
} from './game/saveStorage';
import { SoundEffectKind, playSoundEffect } from './game/soundEffects';
import {
  StationTarget,
  SurveyorInput,
  SurveyorState,
  createInitialSurveyor,
  findNearestStation,
  renderSurveyor,
  updateSurveyor,
} from './game/surveyor';
import { renderWorkbenchScene } from './game/workbenchRenderer';
import {
  StationId,
  WORKSHOP_STATIONS,
  renderWorkshopScene,
} from './game/workshopRenderer';

export type Screen = 'title' | 'map' | 'camp' | 'how-to-play' | 'settings';
export type CampId = 'foothill-forge' | 'high-ridge-hearth';

export interface GameSettings {
  muted: boolean;
  volume: number; // 0..1
  temperatureUnit: 'C' | 'F';
  reducedMotion: boolean;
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

const STATION_DESCRIPTIONS: Record<RidgeStationId, string> = {
  'charcoal-bin': 'Dry alpine hardwood charcoal ready to fuel the stone hearth.',
  hearth: 'Sheltered stone forge providing steady heat for your hypsometer.',
  bellows: 'Leather-and-brass bellows to stoke the hearth embers hotter.',
  'wind-shield': 'Movable iron-and-timber wind shield to block freezing ridge gales.',
  'gear-bench': 'Timber workbench for inspecting your brass fittings and field lantern.',
  'wind-gauge': 'Brass anemometer and wind vane measuring alpine ridge wind direction and speed.',
  'water-tank': 'Riveted mountain cistern supplying pure meltwater for boiling.',
  'boiling-tube': 'Brass-collared hypsometer boiler tube for observing the boiling point.',
  thermometer: 'Graduated mercury thermometer for reading precise boiling temperatures.',
  'survey-desk': 'Cartographer desk for logging your temperature reading and elevation.',
};

export function App() {
  const initialLoadRef = useRef<LoadSaveResult | null>(null);
  if (initialLoadRef.current === null) {
    initialLoadRef.current = loadGameState();
  }
  const initialSave = initialLoadRef.current.save;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const surveyorRef = useRef<SurveyorState>(createInitialSurveyor());
  const inputRef = useRef<SurveyorInput>({ left: false, right: false, jump: false });

  const [screen, setScreen] = useState<Screen>('title');
  const [selectedCamp, setSelectedCamp] = useState<CampId>(
    initialSave?.selectedCamp ?? 'foothill-forge'
  );
  const [highRidgeUnlocked, setHighRidgeUnlocked] = useState<boolean>(
    initialSave?.highRidgeUnlocked ?? false
  );
  const [bestStars, setBestStars] = useState<Record<CampId, 0 | 1 | 2 | 3>>(
    initialSave?.bestStars ?? { 'foothill-forge': 0, 'high-ridge-hearth': 0 }
  );
  const [hasSave, setHasSave] = useState<boolean>(initialSave !== null);
  const [saveRecoveryNotice, setSaveRecoveryNotice] = useState<boolean>(
    initialLoadRef.current.recoveredFromCorruption
  );
  const [activeStation, setActiveStation] = useState<StationTarget | null>(null);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [confirmRestartOpen, setConfirmRestartOpen] = useState<boolean>(false);
  const [analyticsOpen, setAnalyticsOpen] = useState<boolean>(false);
  const [unlockedAchievementIds, setUnlockedAchievementIds] = useState<string[]>(
    () => Array.from(new Set(initialSave?.unlockedAchievementIds ?? []))
  );
  const [tempHistory, setTempHistory] = useState<TempHistoryPoint[]>([]);
  const tempSampleTickRef = useRef<number>(0);
  const [campProgress, setCampProgress] = useState<CampProgressState>(
    () => initialSave?.campProgress ?? createInitialCampProgress()
  );
  const [ridgeProgress, setRidgeProgress] = useState<RidgeProgressState>(
    () => initialSave?.ridgeProgress ?? createInitialRidgeProgress()
  );
  const [settings, setSettings] = useState<GameSettings>({
    muted: false,
    volume: 0.7,
    temperatureUnit: 'C',
    reducedMotion: false,
  });

  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const triggerSfx = (kind: SoundEffectKind) => {
    playSoundEffect(kind, {
      muted: settingsRef.current.muted,
      volume: settingsRef.current.volume,
    });
  };

  const activeStationRef = useRef<StationTarget | null>(null);
  activeStationRef.current = activeStation;
  const isPausedRef = useRef<boolean>(false);
  isPausedRef.current = isPaused || confirmRestartOpen || analyticsOpen;
  const ridgeProgressRef = useRef<RidgeProgressState>(ridgeProgress);
  ridgeProgressRef.current = ridgeProgress;
  const campProgressRef = useRef<CampProgressState>(campProgress);
  campProgressRef.current = campProgress;
  const unlockedAchRef = useRef<string[]>(unlockedAchievementIds);
  unlockedAchRef.current = unlockedAchievementIds;

  const isRidgeCamp = selectedCamp === 'high-ridge-hearth';

  const persistProgress = (
    nextProgress: CampProgressState,
    camp: CampId = selectedCamp,
    unlocked: boolean = highRidgeUnlocked,
    stars: Record<CampId, 0 | 1 | 2 | 3> = bestStars,
    nextRidge: RidgeProgressState = ridgeProgressRef.current
  ) => {
    const achEval = evaluateAchievements(
      unlockedAchRef.current,
      nextProgress,
      nextRidge,
      unlocked
    );
    if (achEval.newlyUnlocked.length > 0) {
      unlockedAchRef.current = achEval.unlockedIds;
      setUnlockedAchievementIds(achEval.unlockedIds);
    }
    const saved = saveGameState({
      selectedCamp: camp,
      highRidgeUnlocked: unlocked,
      bestStars: stars,
      campProgress: nextProgress,
      ridgeProgress: nextRidge,
      unlockedAchievementIds: achEval.unlockedIds,
    });
    if (saved) {
      setHasSave(true);
    }
  };

  const updateRidgeMilestone = (
    updater: (prev: RidgeProgressState) => RidgeProgressState,
    sfx?: SoundEffectKind
  ) => {
    setRidgeProgress((prev) => {
      const next = updater(prev);
      ridgeProgressRef.current = next;
      const prevDone = prev.tasks.filter((t) => t.completed).length;
      const nextDone = next.tasks.filter((t) => t.completed).length;
      if (sfx) {
        triggerSfx(sfx);
      } else if (nextDone > prevDone) {
        triggerSfx('task-complete');
      }
      persistProgress(
        campProgressRef.current,
        selectedCamp,
        highRidgeUnlocked,
        bestStars,
        next
      );
      return next;
    });
  };

  const updateCampMilestone = (
    updater: (prev: CampProgressState) => CampProgressState,
    sfx?: SoundEffectKind
  ) => {
    setCampProgress((prev) => {
      const next = updater(prev);
      campProgressRef.current = next;
      const prevDone = prev.tasks.filter((t) => t.completed).length;
      const nextDone = next.tasks.filter((t) => t.completed).length;
      if (sfx) {
        triggerSfx(sfx);
      } else if (nextDone > prevDone) {
        triggerSfx('task-complete');
      }
      let nextUnlocked = highRidgeUnlocked;
      let nextStars = bestStars;
      if (next.highRidgeUnlocked && !highRidgeUnlocked) {
        nextUnlocked = true;
        setHighRidgeUnlocked(true);
      }
      if (next.examReport && next.examReport.stars > bestStars[selectedCamp]) {
        nextStars = { ...bestStars, [selectedCamp]: next.examReport.stars };
        setBestStars(nextStars);
      }
      persistProgress(next, selectedCamp, nextUnlocked, nextStars);
      return next;
    });
  };

  // Reset transient UI state (station panel, pause, restart modal) when entering camp
  useEffect(() => {
    if (screen === 'camp') {
      surveyorRef.current = createInitialSurveyor();
      inputRef.current = { left: false, right: false, jump: false };
      setActiveStation(null);
      setIsPaused(false);
      setConfirmRestartOpen(false);
    }
  }, [screen]);

  // Pause simulation automatically when the window loses focus or tab is hidden
  useEffect(() => {
    if (screen !== 'camp') return;

    const pauseOnBlur = () => {
      inputRef.current = { left: false, right: false, jump: false };
      setIsPaused(true);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseOnBlur();
      }
    };

    window.addEventListener('blur', pauseOnBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('blur', pauseOnBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [screen]);

  // Step gradual fuel burn, temperature, and 10s band-hold timer while in camp and unpaused
  useEffect(() => {
    if (screen !== 'camp' || isPaused || confirmRestartOpen || analyticsOpen) return;
    const id = window.setInterval(() => {
      tempSampleTickRef.current += 1;
      const shouldSampleTemp = tempSampleTickRef.current % 10 === 0;
      const sampleSec = Math.floor(tempSampleTickRef.current / 10);

      if (selectedCamp === 'high-ridge-hearth') {
        setRidgeProgress((prev) => {
          const next = stepRidgeSimulation(prev, 0.1);
          ridgeProgressRef.current = next;
          if (shouldSampleTemp && next.hearthLit) {
            setTempHistory((hist) =>
              [...hist.slice(-59), { timeSec: sampleSec, tempC: next.hearthTemp, camp: 'High Ridge Hearth' as const }]
            );
          }
          const prevDone = prev.tasks.filter((t) => t.completed).length;
          const nextDone = next.tasks.filter((t) => t.completed).length;
          if (nextDone > prevDone) {
            persistProgress(campProgressRef.current, selectedCamp, highRidgeUnlocked, bestStars, next);
          }
          return next;
        });
      } else {
        setCampProgress((prev) => {
          const next = stepHearthSimulation(prev, 0.1);
          campProgressRef.current = next;
          if (shouldSampleTemp && next.hearthLit) {
            setTempHistory((hist) =>
              [...hist.slice(-59), { timeSec: sampleSec, tempC: next.hearthTemp, camp: 'Foothill Forge' as const }]
            );
          }
          const prevDone = prev.tasks.filter((t) => t.completed).length;
          const nextDone = next.tasks.filter((t) => t.completed).length;
          if (nextDone > prevDone) {
            persistProgress(next);
          }
          return next;
        });
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [screen, isPaused, confirmRestartOpen, analyticsOpen, selectedCamp, highRidgeUnlocked, bestStars]);

  // Keyboard controls for walking, jumping, interacting, and closing panels
  useEffect(() => {
    if (screen !== 'camp') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmRestartOpen) {
          e.preventDefault();
          setConfirmRestartOpen(false);
          return;
        }
        if (activeStationRef.current) {
          e.preventDefault();
          setActiveStation(null);
        }
        return;
      }

      if (activeStationRef.current || isPausedRef.current) {
        return;
      }

      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        inputRef.current.left = true;
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        inputRef.current.right = true;
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        inputRef.current.jump = true;
      } else if (e.key === 'e' || e.key === 'E') {
        const stations = isRidgeCamp ? RIDGE_WORKSHOP_STATIONS : WORKSHOP_STATIONS;
        const nearby = findNearestStation(surveyorRef.current.x, stations);
        if (nearby) {
          e.preventDefault();
          inputRef.current = { left: false, right: false, jump: false };
          setActiveStation(nearby);
          if (isRidgeCamp) {
            updateRidgeMilestone((prev) =>
              onOpenRidgeStation(prev, nearby.id as RidgeStationId)
            );
          } else {
            updateCampMilestone((prev) => onOpenStation(prev, nearby.id as StationId));
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        inputRef.current.left = false;
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        inputRef.current.right = false;
      } else if (e.key === ' ' || e.code === 'Space') {
        inputRef.current.jump = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [screen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const embers = createInitialEmbers(30);
    let animationFrameId = 0;
    let lastTime = performance.now();

    const drawCamp = (t: number, dt: number) => {
      const locked = activeStationRef.current !== null || isPausedRef.current;
      if (!isPausedRef.current) {
        updateEmbers(embers, dt);
      }
      updateSurveyor(surveyorRef.current, inputRef.current, dt, locked);
      if (isRidgeCamp) {
        renderRidgeWorkshopScene(
          ctx,
          t,
          embers,
          ridgeProgressRef.current.windDirection,
          ridgeProgressRef.current.shieldPosition,
          settings.reducedMotion
        );
        const nearby = locked
          ? null
          : findNearestStation(surveyorRef.current.x, RIDGE_WORKSHOP_STATIONS);
        renderSurveyor(ctx, surveyorRef.current, nearby);
      } else {
        renderWorkshopScene(ctx, t, embers, settings.reducedMotion);
        const nearby = locked ? null : findNearestStation(surveyorRef.current.x);
        renderSurveyor(ctx, surveyorRef.current, nearby);
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const t = settings.reducedMotion ? 0 : now / 1000;

      if (screen === 'camp') {
        drawCamp(t, dt);
      } else {
        renderWorkbenchScene(ctx, t);
      }

      animationFrameId = window.requestAnimationFrame(drawFrame);
    };

    if (screen === 'camp') {
      drawCamp(0, 0);
    } else {
      renderWorkbenchScene(ctx, 0);
    }
    animationFrameId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [screen, settings.reducedMotion, isRidgeCamp]);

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
            <header className="text-center pt-1">
              <p className="text-xs uppercase tracking-[0.35em] text-amber-400/80 font-medium">
                Royal Alpine Survey
              </p>
              <h1 className="mt-1 text-3xl sm:text-5xl font-serif font-bold tracking-wide text-amber-100 drop-shadow-[0_2px_12px_rgba(245,158,11,0.35)]">
                Ember Hypsometer
              </h1>
            </header>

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
                {hasSave && (
                  <button
                    type="button"
                    onClick={() => {
                      setSaveRecoveryNotice(false);
                      setScreen('camp');
                    }}
                    className="px-4 py-2.5 rounded-sm bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-semibold tracking-wide shadow-lg transition cursor-pointer"
                  >
                    Continue
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSaveRecoveryNotice(false);
                    setScreen('map');
                  }}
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
                {saveRecoveryNotice && (
                  <p
                    role="status"
                    className="text-[11px] text-amber-200 bg-stone-950/90 border border-amber-700/50 rounded-sm px-2.5 py-1.5"
                  >
                    Damaged save detected and safely reset.
                  </p>
                )}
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
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAnalyticsOpen(true)}
                  className="px-3 py-2 rounded-sm bg-stone-900 hover:bg-stone-800 text-amber-200 border border-amber-700/50 text-xs font-medium transition cursor-pointer"
                >
                  Data &amp; Achievements
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('title')}
                  className="px-4 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium transition cursor-pointer"
                >
                  Back
                </button>
              </div>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl w-full mx-auto my-auto">
              {CAMPS.map((camp) => {
                const isLocked = camp.id === 'high-ridge-hearth' ? !highRidgeUnlocked : camp.locked;
                return (
                <button
                  key={camp.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) {
                      setSelectedCamp(camp.id);
                      setScreen('camp');
                    }
                  }}
                  className={`text-left p-5 rounded-sm border transition ${
                    isLocked
                      ? 'bg-stone-900/70 border-stone-700/60 text-stone-400 cursor-not-allowed opacity-75'
                      : 'bg-stone-900/90 border-amber-500/70 hover:bg-stone-800/95 text-amber-50 shadow-lg cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-serif font-bold">{camp.name}</h3>
                    <div className="flex items-center gap-2">
                      {bestStars[camp.id] > 0 && (
                        <span className="text-xs text-amber-400 tracking-wider">
                          {'★'.repeat(bestStars[camp.id])}
                          {'☆'.repeat(3 - bestStars[camp.id])}
                        </span>
                      )}
                      <span
                        className={`text-xs uppercase tracking-wider px-2 py-0.5 rounded-sm font-semibold ${
                          isLocked
                            ? 'bg-stone-800 text-stone-400'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {isLocked ? 'Locked' : 'Available'}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-stone-300">{camp.subtitle}</p>
                </button>
                );
              })}
            </div>

            {ridgeProgress.finalReport?.allPassed ? (
              <footer
                aria-label="Map Measured Height Difference"
                className="bg-stone-900/95 border border-amber-500/60 rounded-sm px-4 py-2.5 text-center text-xs text-amber-100 flex flex-wrap items-center justify-center gap-4"
              >
                <span className="font-semibold text-emerald-300">
                  Measured Height Difference: +
                  {Math.round(
                    ridgeProgress.finalReport.measuredHeightDifferenceM
                  ).toLocaleString()}{' '}
                  m
                </span>
                <span className="text-stone-300">
                  ({Math.round(ridgeProgress.finalReport.foothillSummary.elevationM)} m →{' '}
                  {Math.round(
                    ridgeProgress.finalReport.ridgeSummary.elevationM
                  ).toLocaleString()}{' '}
                  m)
                </span>
                <span className="px-2 py-0.5 rounded-sm bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold">
                  {ridgeProgress.finalReport.masteryTitle} ({ridgeProgress.finalReport.score}/100)
                </span>
              </footer>
            ) : (
              <footer className="text-center text-xs text-stone-400">
                Select an available camp to set up your hearth and begin measuring.
              </footer>
            )}
          </section>
        )}

        {screen === 'camp' && (
          <section
            aria-label="Camp Scene"
            className="absolute inset-0 flex flex-col justify-between p-4 sm:p-5 pointer-events-none"
          >
            <header className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2 max-w-xs">
                <div className="flex items-center gap-3 bg-stone-950/80 border border-amber-800/50 px-3.5 py-2 rounded-sm">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-amber-400/80">
                      Active Camp
                    </p>
                    <h2 className="text-lg font-serif font-bold text-amber-100 leading-tight">
                      {activeCamp.name}
                    </h2>
                  </div>
                  <div
                    aria-label="Charcoal Counts"
                    className="ml-auto flex gap-2 text-xs font-medium"
                  >
                    <span className="px-2 py-0.5 rounded-sm bg-stone-900 border border-stone-700 text-amber-200">
                      Bin: {isRidgeCamp ? ridgeProgress.binCharcoal : campProgress.binCharcoal}
                    </span>
                    <span className="px-2 py-0.5 rounded-sm bg-stone-900 border border-amber-700/60 text-amber-300">
                      Bag: {isRidgeCamp ? ridgeProgress.bagCharcoal : campProgress.bagCharcoal}
                    </span>
                  </div>
                </div>

                <aside
                  aria-label="Task Card"
                  className="pointer-events-auto bg-stone-950/80 border border-amber-800/40 rounded-sm px-3 py-2 text-xs text-stone-200 max-h-40 overflow-y-auto"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="uppercase tracking-wider text-[10px] font-semibold text-amber-400">
                      {isRidgeCamp ? 'Ridge Tasks' : 'Survey Tasks'}
                    </span>
                    <span className="text-[10px] text-stone-400">
                      {(isRidgeCamp ? ridgeProgress.tasks : campProgress.tasks).filter((t) => t.completed).length}/
                      {(isRidgeCamp ? ridgeProgress.tasks : campProgress.tasks).length}
                    </span>
                  </div>
                  <ol className="space-y-0.5">
                    {(isRidgeCamp ? ridgeProgress.tasks : campProgress.tasks).map((task) => (
                      <li
                        key={task.id}
                        className={`flex items-center gap-1.5 ${
                          task.completed ? 'text-amber-300/80 line-through' : 'text-stone-200'
                        }`}
                      >
                        <span aria-hidden="true">{task.completed ? '✓' : '○'}</span>
                        <span>
                          {task.number}. {task.label}
                        </span>
                      </li>
                    ))}
                  </ol>
                </aside>
              </div>

              <div className="flex flex-col items-end gap-2 max-w-xs">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAnalyticsOpen(true)}
                    className="pointer-events-auto px-3 py-2 rounded-sm bg-stone-900/90 hover:bg-stone-800 text-sky-200 border border-sky-700/50 text-xs font-medium transition cursor-pointer"
                  >
                    Data &amp; Achievements
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRestartOpen(true)}
                    className="pointer-events-auto px-3 py-2 rounded-sm bg-stone-900/90 hover:bg-stone-800 text-amber-200 border border-amber-700/50 text-xs font-medium transition cursor-pointer"
                  >
                    Restart Camp
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('map')}
                    className="pointer-events-auto px-4 py-2 rounded-sm bg-stone-900/90 hover:bg-stone-800 text-amber-100 border border-amber-700/50 font-medium transition cursor-pointer"
                  >
                    Back to Map
                  </button>
                </div>

                <HeatDial
                  hearthTemp={isRidgeCamp ? ridgeProgress.hearthTemp : campProgress.hearthTemp}
                  hopperCharcoal={
                    isRidgeCamp ? ridgeProgress.hopperCharcoal : campProgress.hopperCharcoal
                  }
                  hearthLit={isRidgeCamp ? ridgeProgress.hearthLit : campProgress.hearthLit}
                  steadyHoldSeconds={
                    isRidgeCamp
                      ? ridgeProgress.steadyHoldSeconds
                      : campProgress.steadyHoldSeconds
                  }
                  overheated={isRidgeCamp ? ridgeProgress.overheated : campProgress.overheated}
                  outOfFuel={isRidgeCamp ? ridgeProgress.outOfFuel : campProgress.outOfFuel}
                  windStatus={
                    isRidgeCamp
                      ? {
                          shielded: isEquipmentShielded(ridgeProgress),
                          coolingRateCPerSec: getRidgeCoolingRate(ridgeProgress),
                          windDirection: ridgeProgress.windDirection,
                        }
                      : undefined
                  }
                />

                {isRidgeCamp && (
                  <div
                    aria-label="Gust Forecast Banner"
                    className="pointer-events-auto bg-stone-950/85 border border-sky-700/60 rounded-sm px-3 py-2 text-[11px] text-sky-100 space-y-1.5"
                  >
                    {(() => {
                      const forecast = getGustForecast(ridgeProgress.gustChallengeElapsed);
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="uppercase tracking-wider text-[10px] font-semibold text-sky-400">
                              Gust Forecast
                            </span>
                            {ridgeProgress.gustCheckpoint && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateRidgeMilestone((prev) =>
                                    onRestoreGustCheckpoint(prev)
                                  )
                                }
                                className="px-2 py-0.5 rounded-sm bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-[10px] cursor-pointer"
                              >
                                Retry Checkpoint
                              </button>
                            )}
                          </div>
                          {ridgeProgress.gustChallengeActive ? (
                            <p>
                              {forecast.activeGust
                                ? `${forecast.activeGust.label} ACTIVE: ${forecast.activeGust.direction.toUpperCase()} (${forecast.activeGust.speedKmh} km/h)`
                                : forecast.nextGust
                                ? `Approaching ${forecast.nextGust.label} (${forecast.nextGust.direction.toUpperCase()}, ${forecast.nextGust.speedKmh} km/h) in ${forecast.secondsUntilNext}s`
                                : 'All gusts passing — hold steady!'}
                            </p>
                          ) : (
                            <p className="text-stone-300">
                              Upcoming: Gust 1 ({RIDGE_GUST_SCHEDULE[0].direction.toUpperCase()}) → Gust 2 ({RIDGE_GUST_SCHEDULE[1].direction.toUpperCase()})
                            </p>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}

                <aside
                  aria-label="Field Note"
                  className="bg-amber-50/95 text-stone-900 border border-amber-900/40 rounded-sm px-3 py-2 shadow-md"
                >
                  <p className="text-[10px] uppercase tracking-widest font-semibold text-amber-900/75">
                    Field Note
                  </p>
                  <p className="mt-1 text-xs font-serif leading-snug">
                    {isRidgeCamp ? ridgeProgress.fieldNote : campProgress.fieldNote}
                  </p>
                </aside>
              </div>
            </header>

            {activeStation && (
              <div
                role="dialog"
                aria-label={`${activeStation.label} Panel`}
                className="pointer-events-auto self-center my-auto w-full max-w-md bg-stone-950/95 border border-amber-600/60 rounded-sm p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-xl font-serif font-bold text-amber-100">
                    {activeStation.label}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveStation(null)}
                    className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 text-xs font-medium cursor-pointer"
                  >
                    Close (Esc)
                  </button>
                </div>
                <p className="mt-3 text-sm text-stone-300 leading-relaxed">
                  {STATION_DESCRIPTIONS[activeStation.id as RidgeStationId]}
                </p>

                {isRidgeCamp && activeStation.id === 'wind-gauge' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3 text-xs">
                    <div className="flex items-center justify-between bg-stone-900 border border-sky-800/60 rounded-sm p-3">
                      <div>
                        <p className="text-sky-300 font-semibold">
                          Wind: {ridgeProgress.windSpeedKmh} km/h from{' '}
                          {ridgeProgress.windDirection.toUpperCase()}
                        </p>
                        <p className="text-stone-400 mt-0.5">
                          Equipment cooling rate: -{getRidgeCoolingRate(ridgeProgress)}°C/s (
                          {isEquipmentShielded(ridgeProgress) ? 'Shielded' : 'Exposed'})
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={ridgeProgress.windRead}
                        onClick={() =>
                          updateRidgeMilestone((prev) => onReadWindDirection(prev))
                        }
                        className="px-3 py-1.5 rounded-sm bg-sky-500 hover:bg-sky-400 disabled:bg-stone-800 disabled:text-stone-400 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
                      >
                        {ridgeProgress.windRead ? 'Wind Recorded' : 'Read Wind Direction'}
                      </button>
                    </div>
                    <div className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-3 space-y-2">
                      <p className="text-amber-200 font-semibold">
                        Approaching Gust Forecast (Repeatable Pattern)
                      </p>
                      <ul className="text-[11px] text-stone-300 space-y-0.5">
                        {RIDGE_GUST_SCHEDULE.map((g) => (
                          <li key={g.id}>
                            {g.label}: {g.startSec}s–{g.endSec}s from{' '}
                            <strong>{g.direction.toUpperCase()}</strong> ({g.speedKmh} km/h)
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateRidgeMilestone((prev) => onCheckGustForecast(prev))
                          }
                          className="px-3 py-1.5 rounded-sm bg-stone-800 hover:bg-stone-700 text-sky-200 border border-sky-700/50 font-semibold cursor-pointer"
                        >
                          Log Gust Forecast
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateRidgeMilestone((prev) => onStartGustChallenge(prev))
                          }
                          className="px-3 py-1.5 rounded-sm bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold cursor-pointer"
                        >
                          Save Checkpoint &amp; Start Two-Gust Challenge
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {isRidgeCamp && activeStation.id === 'wind-shield' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-stone-300">Shield Position:</span>
                      <div className="flex gap-1.5">
                        {(['stowed', 'west', 'east'] as ShieldPosition[]).map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() =>
                              updateRidgeMilestone((prev) => onMoveWindShield(prev, pos))
                            }
                            className={`px-2.5 py-1 rounded-sm font-semibold capitalize border cursor-pointer ${
                              ridgeProgress.shieldPosition === pos
                                ? 'bg-teal-500 text-stone-950 border-teal-400'
                                : 'bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700'
                            }`}
                          >
                            {pos}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p
                      className={
                        isEquipmentShielded(ridgeProgress)
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }
                    >
                      {isEquipmentShielded(ridgeProgress)
                        ? `Shield blocks the ${ridgeProgress.windDirection.toUpperCase()} gale! Cooling reduced to -${getRidgeCoolingRate(ridgeProgress)}°C/s.`
                        : `Equipment is exposed to the ${ridgeProgress.windDirection.toUpperCase()} wind (-${getRidgeCoolingRate(ridgeProgress)}°C/s cooling).`}
                    </p>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={
                          !isEquipmentShielded(ridgeProgress) ||
                          !ridgeProgress.hearthLit ||
                          isRidgeTaskCompleted(ridgeProgress, 'ridge-confirm-shelter')
                        }
                        onClick={() =>
                          updateRidgeMilestone((prev) => onConfirmRidgeShelter(prev))
                        }
                        className="px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isRidgeTaskCompleted(ridgeProgress, 'ridge-confirm-shelter')
                          ? 'Workshop Sheltered'
                          : 'Confirm Sheltered Workshop'}
                      </button>
                    </div>
                  </div>
                )}

                {isRidgeCamp && activeStation.id === 'charcoal-bin' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between text-xs">
                    <span className="text-amber-200">
                      Ridge Bin: {ridgeProgress.binCharcoal} · Bag: {ridgeProgress.bagCharcoal}
                    </span>
                    <button
                      type="button"
                      disabled={ridgeProgress.binCharcoal <= 0}
                      onClick={() =>
                        updateRidgeMilestone((prev) => onRidgeCollectCharcoal(prev, 20))
                      }
                      className="px-3 py-1.5 rounded-sm bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
                    >
                      Collect Ridge Charcoal (+20)
                    </button>
                  </div>
                )}

                {isRidgeCamp && activeStation.id === 'hearth' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-2 text-xs">
                    <div className="flex justify-between text-amber-200">
                      <span>
                        Hopper: {Math.round(ridgeProgress.hopperCharcoal)}/{HOPPER_MAX_CHARCOAL} · Bag:{' '}
                        {ridgeProgress.bagCharcoal}
                      </span>
                      <span>
                        {ridgeProgress.hearthLit ? 'Lit' : 'Unlit'} ·{' '}
                        {Math.round(ridgeProgress.hearthTemp)}°C
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateRidgeMilestone((prev) => onRidgeLoadFuel(prev, 10))
                        }
                        disabled={
                          ridgeProgress.bagCharcoal <= 0 ||
                          ridgeProgress.hopperCharcoal >= HOPPER_MAX_CHARCOAL
                        }
                        className="px-3 py-1.5 rounded-sm bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
                      >
                        Load Fuel (+10)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateRidgeMilestone(
                            (prev) => onRidgeLoadAndLight(prev),
                            'ignition'
                          )
                        }
                        className="px-3 py-1.5 rounded-sm bg-orange-600 hover:bg-orange-500 text-stone-950 font-semibold cursor-pointer"
                      >
                        Load &amp; Light Ridge Hearth
                      </button>
                      <button
                        type="button"
                        disabled={
                          !isEquipmentShielded(ridgeProgress) ||
                          !ridgeProgress.hearthLit ||
                          isRidgeTaskCompleted(ridgeProgress, 'ridge-confirm-shelter')
                        }
                        onClick={() =>
                          updateRidgeMilestone((prev) => onConfirmRidgeShelter(prev))
                        }
                        className="px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
                      >
                        Confirm Sheltered Workshop
                      </button>
                    </div>
                  </div>
                )}

                {isRidgeCamp && activeStation.id === 'gear-bench' && (
                  <RidgeGearBenchPanel
                    config={ridgeProgress.sixSlotGear}
                    inspectedSpeed={ridgeProgress.inspectedSpeed}
                    inspectedTorque={ridgeProgress.inspectedTorque}
                    inspectedLubrication={ridgeProgress.inspectedLubrication}
                    pumpRunning={ridgeProgress.ridgePumpRunning}
                    onChange={(patch) =>
                      updateRidgeMilestone((prev) => onUpdateRidgeGear(prev, patch))
                    }
                    onInspect={(aspect) =>
                      updateRidgeMilestone((prev) => onInspectRidgeGear(prev, aspect))
                    }
                    onStartPump={() =>
                      updateRidgeMilestone((prev) => onStartRidgePump(prev))
                    }
                  />
                )}

                {isRidgeCamp && activeStation.id === 'thermometer' && (
                  <div className="mt-3 space-y-2">
                    <div
                      aria-label="Probe Stability Indicator"
                      className={`text-xs rounded-sm px-3 py-2 border ${
                        isRidgeProbeStable(ridgeProgress)
                          ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200'
                          : 'bg-sky-950/60 border-sky-600/60 text-sky-200'
                      }`}
                    >
                      <div className="flex justify-between font-semibold">
                        <span>
                          {isRidgeProbeStable(ridgeProgress)
                            ? 'Probe Stable — Calibration Available'
                            : `Cold Probe Drifting (${ridgeProgress.probeDriftC >= 0 ? '+' : ''}${ridgeProgress.probeDriftC.toFixed(2)}°C)`}
                        </span>
                        <span>
                          Warm-up: {ridgeProgress.probeWarmupSeconds.toFixed(1)}s /{' '}
                          {PROBE_WARMUP_REQUIRED_SECONDS}s
                        </span>
                      </div>
                      {!isRidgeProbeStable(ridgeProgress) && (
                        <p className="text-[11px] text-sky-300 mt-0.5">
                          Calibration unlocks once the cold probe finishes warming up and drift reaches 0.00°C.
                        </p>
                      )}
                    </div>
                    <ThermometerPanel
                      state={{
                        ...ridgeProgress.thermometer,
                        rawReadingC:
                          ridgeProgress.thermometer.rawReadingC +
                          ridgeProgress.probeDriftC,
                      }}
                      principleRead={true}
                      onReadPrinciple={() => {}}
                      onSelectBath={(bath) =>
                        updateRidgeMilestone((prev) => onRidgeSelectBath(prev, bath))
                      }
                      onAdjustZero={(z) =>
                        updateRidgeMilestone((prev) =>
                          onRidgeAdjustCalibration(prev, { zeroOffset: z })
                        )
                      }
                      onAdjustScale={(s) =>
                        updateRidgeMilestone((prev) =>
                          onRidgeAdjustCalibration(prev, { scaleFactor: s })
                        )
                      }
                      onAccept={() =>
                        updateRidgeMilestone((prev) => onAcceptRidgeCalibration(prev))
                      }
                    />
                  </div>
                )}

                {isRidgeCamp && activeStation.id === 'water-tank' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3 text-xs">
                    <div className="flex justify-between text-sky-200">
                      <span>
                        Ridge Tank: {Math.round(ridgeProgress.waterTankMl)} /{' '}
                        {RIDGE_INITIAL_WATER_TANK_ML} mL
                      </span>
                      <span>
                        Pump: {ridgeProgress.ridgePumpRunning ? 'Running (16 RPM CW)' : 'Stopped'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {ridgeProgress.boilingTubes.map((tube) => (
                        <button
                          key={tube.id}
                          type="button"
                          onClick={() =>
                            updateRidgeMilestone((prev) =>
                              onRidgeToggleSampleValve(prev, tube.id)
                            )
                          }
                          className={`px-2 py-2 rounded-sm font-semibold border cursor-pointer ${
                            tube.valveOpen
                              ? 'bg-sky-600 text-stone-950 border-sky-400'
                              : 'bg-stone-800 text-stone-200 border-stone-700'
                          }`}
                        >
                          {tube.label}: {tube.valveOpen ? 'Open' : 'Closed'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isRidgeCamp && activeStation.id === 'boiling-tube' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-2 text-xs">
                    <div className="flex justify-between text-[11px] text-stone-300">
                      <span>Ridge Pressure: {ridgeProgress.pressureKpa.toFixed(1)} kPa</span>
                      <span>Expected Boil: ~90.0°C</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {ridgeProgress.boilingTubes.map((tube) => {
                        const pct = Math.round((tube.waterMl / TUBE_MAX_ML) * 100);
                        const canRead = tube.waterMl > 0 && tube.isStabilized;
                        return (
                          <div
                            key={tube.id}
                            className="bg-stone-900 border border-stone-700 rounded-sm p-2 flex flex-col gap-1"
                          >
                            <div className="flex justify-between">
                              <span className="font-semibold text-amber-100">{tube.label}</span>
                              <span className="font-mono text-sky-300">
                                {tube.tempC.toFixed(1)}°C
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-stone-800 rounded-xs overflow-hidden">
                              <div className="h-full bg-sky-500" style={{ width: `${pct}%` }} />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateRidgeMilestone((prev) =>
                                  onRidgeToggleSampleValve(prev, tube.id)
                                )
                              }
                              className="px-2 py-0.5 rounded-sm bg-stone-800 border border-stone-700 text-[10px] cursor-pointer"
                            >
                              {tube.valveOpen ? 'Close Valve' : 'Open Valve'}
                            </button>
                            <button
                              type="button"
                              disabled={!canRead}
                              onClick={() =>
                                updateRidgeMilestone((prev) =>
                                  onRidgeRecordSample(prev, tube.id)
                                )
                              }
                              className="px-2 py-1 rounded-sm bg-emerald-600 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold text-[10px] cursor-pointer disabled:cursor-not-allowed"
                            >
                              {tube.recordedReadingC !== null
                                ? `${tube.recordedReadingC.toFixed(1)}°C`
                                : canRead
                                ? 'Record'
                                : 'Stabilizing...'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isRidgeCamp && activeStation.id === 'survey-desk' && (
                  <RidgeSurveyPanel
                    tubes={ridgeProgress.boilingTubes}
                    notebook={ridgeProgress.notebook}
                    finalReport={ridgeProgress.finalReport}
                    foothillElevationM={campProgress.notebook.estimatedElevationM}
                    onCalculateMeanPressure={() =>
                      updateRidgeMilestone((prev) =>
                        onRidgeCalculateMeanAndPressure(prev)
                      )
                    }
                    onEstimateElevation={() =>
                      updateRidgeMilestone((prev) => onRidgeEstimateElevation(prev))
                    }
                    onCompareCamps={() =>
                      updateRidgeMilestone((prev) => onRidgeCompareCamps(prev))
                    }
                    onExplain={(choice) =>
                      updateRidgeMilestone((prev) =>
                        onRidgeExplainBoilingPoint(prev, choice)
                      )
                    }
                    onCertifyExpedition={() =>
                      updateRidgeMilestone((prev) =>
                        onCertifyFinalExpedition(prev, campProgress)
                      )
                    }
                    onRetryExpedition={() =>
                      updateRidgeMilestone((prev) => onRetryFinalExpedition(prev))
                    }
                  />
                )}

                {isRidgeCamp && activeStation.id === 'bellows' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-stone-300">Ridge Airflow Damper:</span>
                      <div className="flex gap-1.5">
                        {(['low', 'medium', 'high'] as AirflowLevel[]).map((level) => (
                          <button
                            key={level}
                            type="button"
                            onClick={() =>
                              updateRidgeMilestone((prev) =>
                                onRidgeSetAirflow(prev, level)
                              )
                            }
                            className={`px-2.5 py-1 rounded-sm font-semibold capitalize border cursor-pointer ${
                              ridgeProgress.airflow === level
                                ? 'bg-amber-500 text-stone-950 border-amber-400'
                                : 'bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700'
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          updateRidgeMilestone(
                            (prev) => onRidgePumpBellows(prev),
                            'pump'
                          )
                        }
                        className="px-4 py-2 rounded-sm bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold cursor-pointer"
                      >
                        Pump Ridge Bellows
                      </button>
                    </div>
                  </div>
                )}

                {!isRidgeCamp && activeStation.id === 'survey-desk' && (
                  <SurveyNotebookPanel
                    tubes={campProgress.boilingTubes}
                    notebook={campProgress.notebook}
                    examReport={campProgress.examReport}
                    assignmentRead={isTaskCompleted(campProgress, 'read-assignment')}
                    onReadAssignment={() =>
                      updateCampMilestone((prev) => onReadAssignment(prev))
                    }
                    onCalculateMean={() =>
                      updateCampMilestone((prev) => onCalculateMeanTemp(prev))
                    }
                    onConvertPressure={() =>
                      updateCampMilestone((prev) => onConvertMeanToPressure(prev))
                    }
                    onEstimateElevation={() =>
                      updateCampMilestone((prev) => onEstimateIsaElevation(prev))
                    }
                    onVerifySteps={() =>
                      updateCampMilestone((prev) => onVerifyNotebookSteps(prev))
                    }
                    onSubmitSurvey={() =>
                      updateCampMilestone((prev) => onSubmitCampSurvey(prev))
                    }
                    onGradeExam={() =>
                      updateCampMilestone((prev) => onGradePracticalExam(prev))
                    }
                    onRetryMissed={() =>
                      updateCampMilestone((prev) => onRetryMissedExamSteps(prev))
                    }
                  />
                )}

                {!isRidgeCamp && activeStation.id === 'charcoal-bin' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between gap-3">
                    <span className="text-xs text-amber-200">
                      Bin: {campProgress.binCharcoal} · Bag: {campProgress.bagCharcoal}
                    </span>
                    <div className="flex gap-2">
                      {!isTaskCompleted(campProgress, 'collect-charcoal') ? (
                        <button
                          type="button"
                          onClick={() => updateCampMilestone((prev) => onCollectCharcoal(prev))}
                          className="px-4 py-2 rounded-sm bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs transition cursor-pointer"
                        >
                          Collect Charcoal
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={campProgress.binCharcoal <= 0}
                          onClick={() => updateCampMilestone((prev) => onRefillBagFromBin(prev))}
                          className="px-3 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-amber-100 border border-amber-700/40 font-semibold text-xs transition cursor-pointer disabled:cursor-not-allowed"
                        >
                          Refill Bag (+20)
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {!isRidgeCamp && activeStation.id === 'hearth' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3">
                    <div className="flex items-center justify-between text-xs text-amber-200">
                      <span>
                        Hopper: {Math.round(campProgress.hopperCharcoal)}/{HOPPER_MAX_CHARCOAL} · Bag:{' '}
                        {campProgress.bagCharcoal}
                      </span>
                      <span>
                        {campProgress.hearthLit ? 'Lit' : 'Unlit'} ·{' '}
                        {Math.round(campProgress.hearthTemp)}°C
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={
                          campProgress.bagCharcoal <= 0 ||
                          campProgress.hopperCharcoal >= HOPPER_MAX_CHARCOAL
                        }
                        onClick={() => updateCampMilestone((prev) => onLoadHopper(prev))}
                        className="px-3 py-1.5 rounded-sm bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-400 text-stone-950 font-semibold text-xs cursor-pointer disabled:cursor-not-allowed"
                      >
                        Load Charcoal
                      </button>
                      <button
                        type="button"
                        disabled={campProgress.hearthLit || campProgress.hopperCharcoal <= 0}
                        onClick={() =>
                          updateCampMilestone((prev) => onLightHearth(prev), 'ignition')
                        }
                        className="px-3 py-1.5 rounded-sm bg-orange-600 hover:bg-orange-500 disabled:bg-stone-800 disabled:text-stone-400 text-stone-950 font-semibold text-xs cursor-pointer disabled:cursor-not-allowed"
                      >
                        {campProgress.hearthLit ? 'Hearth Lit' : 'Light Hearth'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCampMilestone((prev) => onVentHeat(prev))}
                        className="px-3 py-1.5 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium text-xs cursor-pointer"
                      >
                        Vent Heat
                      </button>
                      <button
                        type="button"
                        disabled={
                          !isTaskCompleted(campProgress, 'hold-band-10s') ||
                          isTaskCompleted(campProgress, 'confirm-steady')
                        }
                        onClick={() => updateCampMilestone((prev) => onConfirmSteadyHearth(prev))}
                        className="px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-400 text-stone-950 font-semibold text-xs cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isTaskCompleted(campProgress, 'confirm-steady')
                          ? 'Hearth Stabilized'
                          : 'Confirm Steady Hearth'}
                      </button>
                    </div>
                    <p className="text-[11px] text-stone-400">
                      Recovery: If overheating, vent heat or lower airflow. If out of fuel,
                      refill at the Charcoal Bin, load the hopper, and relight.
                    </p>
                  </div>
                )}

                {!isRidgeCamp && activeStation.id === 'gear-bench' && (
                  <GearBenchPanel
                    config={campProgress.gearFrame}
                    reducedMotion={settings.reducedMotion}
                    onChange={(patch) =>
                      updateCampMilestone((prev) => onUpdateGearFrame(prev, patch))
                    }
                  />
                )}

                {!isRidgeCamp && activeStation.id === 'water-tank' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3">
                    <div className="flex items-center justify-between text-xs text-sky-200">
                      <span>
                        Tank: {Math.round(campProgress.waterTankMl)} / {INITIAL_WATER_TANK_ML} mL
                      </span>
                      <span
                        className={
                          campProgress.waterPumpPowered
                            ? 'text-emerald-300 font-semibold'
                            : 'text-amber-300'
                        }
                      >
                        Pump: {campProgress.waterPumpPowered ? 'Powered (20 RPM CW)' : 'Unpowered'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {campProgress.boilingTubes.map((tube) => (
                        <button
                          key={tube.id}
                          type="button"
                          onClick={() =>
                            updateCampMilestone((prev) => onToggleTubeValve(prev, tube.id))
                          }
                          className={`px-2 py-2 rounded-sm text-xs font-semibold border cursor-pointer ${
                            tube.valveOpen
                              ? 'bg-sky-600 text-stone-950 border-sky-400'
                              : 'bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700'
                          }`}
                        >
                          {tube.label}: {tube.valveOpen ? 'Valve Open' : 'Valve Closed'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!isRidgeCamp && activeStation.id === 'boiling-tube' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-stone-300">
                      <span>Pressure: {campProgress.pressureKpa.toFixed(2)} kPa</span>
                      <span>
                        Tank: {Math.round(campProgress.waterTankMl)} mL
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {campProgress.boilingTubes.map((tube) => {
                        const pct = Math.round((tube.waterMl / TUBE_MAX_ML) * 100);
                        const canRead = tube.waterMl > 0 && tube.isStabilized;
                        return (
                          <div
                            key={tube.id}
                            className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-2 flex flex-col gap-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-amber-100">{tube.label}</span>
                              <span className="font-mono text-amber-300">
                                {tube.tempC.toFixed(1)}°C
                              </span>
                            </div>
                            <div className="w-full h-2 bg-stone-800 rounded-xs overflow-hidden">
                              <div
                                className="h-full bg-sky-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-stone-300">
                              Water: {Math.round(tube.waterMl)} / {TUBE_MAX_ML} mL
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCampMilestone((prev) => onToggleTubeValve(prev, tube.id))
                              }
                              className={`px-2 py-1 rounded-sm text-[11px] font-medium border cursor-pointer ${
                                tube.valveOpen
                                  ? 'bg-sky-600 text-stone-950 border-sky-400'
                                  : 'bg-stone-800 text-stone-200 border-stone-700'
                              }`}
                            >
                              {tube.valveOpen ? 'Close Valve' : 'Open Valve'}
                            </button>
                            <button
                              type="button"
                              disabled={!canRead}
                              onClick={() =>
                                updateCampMilestone(
                                  (prev) => onRecordTubeReading(prev, tube.id),
                                  'stable-reading'
                                )
                              }
                              className="px-2 py-1 rounded-sm text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 cursor-pointer disabled:cursor-not-allowed"
                            >
                              {tube.recordedReadingC !== null
                                ? `Read: ${tube.recordedReadingC.toFixed(1)}°C`
                                : canRead
                                ? 'Record Reading'
                                : tube.waterMl <= 0
                                ? 'Empty'
                                : 'Stabilizing...'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {!isRidgeCamp && activeStation.id === 'thermometer' && (
                  <ThermometerPanel
                    state={campProgress.thermometer}
                    principleRead={isTaskCompleted(campProgress, 'read-hypsometer-note')}
                    onReadPrinciple={() =>
                      updateCampMilestone((prev) => onReadHypsometerPrinciple(prev))
                    }
                    onSelectBath={(bath) =>
                      updateCampMilestone((prev) => onSelectCalibrationBath(prev, bath))
                    }
                    onAdjustZero={(z) =>
                      updateCampMilestone((prev) => onAdjustZeroOffset(prev, z))
                    }
                    onAdjustScale={(s) =>
                      updateCampMilestone((prev) => onAdjustScaleFactor(prev, s))
                    }
                    onAccept={() =>
                      updateCampMilestone((prev) => onAcceptCalibration(prev))
                    }
                  />
                )}

                {!isRidgeCamp && activeStation.id === 'bellows' && (
                  <div className="mt-4 pt-3 border-t border-stone-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateCampMilestone((prev) => onPumpBellows(prev), 'pump')
                        }
                        className="px-4 py-2 rounded-sm bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs cursor-pointer"
                      >
                        Pump Bellows (+Heat)
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCampMilestone((prev) => onVentHeat(prev))}
                        className="px-3 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium text-xs cursor-pointer"
                      >
                        Vent Heat
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-stone-300">Airflow Damper:</span>
                      <div className="flex gap-1.5">
                        {(['low', 'medium', 'high'] as AirflowLevel[]).map((level) => (
                          <button
                            key={level}
                            type="button"
                            onClick={() => updateCampMilestone((prev) => onSetAirflow(prev, level))}
                            className={`px-2.5 py-1 rounded-sm text-xs font-semibold capitalize cursor-pointer border ${
                              campProgress.airflow === level
                                ? 'bg-amber-500 text-stone-950 border-amber-400'
                                : 'bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700'
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-stone-400">
                      Hold the dial needle in the green band (240–320°C) for 10 seconds. Set
                      Airflow to Low or Vent Heat to recover from overheating.
                    </p>
                  </div>
                )}
              </div>
            )}

            {confirmRestartOpen && (
              <div
                role="dialog"
                aria-label="Restart Camp Confirmation"
                className="pointer-events-auto self-center my-auto w-full max-w-sm bg-stone-950/95 border border-amber-600/70 rounded-sm p-6 shadow-2xl space-y-4"
              >
                <h3 className="text-lg font-serif font-bold text-amber-100">
                  Restart {activeCamp.name}?
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed">
                  This will reset your current camp tasks, supplies, equipment, and
                  notebook entries back to the start of the camp.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRestartOpen(false)}
                    className="px-3 py-1.5 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-stone-700 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isRidgeCamp) {
                        const freshRidge = createInitialRidgeProgress();
                        setRidgeProgress(freshRidge);
                        ridgeProgressRef.current = freshRidge;
                        persistProgress(
                          campProgress,
                          selectedCamp,
                          highRidgeUnlocked,
                          bestStars,
                          freshRidge
                        );
                      } else {
                        const fresh = createInitialCampProgress();
                        fresh.highRidgeUnlocked = highRidgeUnlocked;
                        setCampProgress(fresh);
                        persistProgress(fresh, selectedCamp, highRidgeUnlocked, bestStars);
                      }
                      surveyorRef.current = createInitialSurveyor();
                      setActiveStation(null);
                      setConfirmRestartOpen(false);
                      setIsPaused(false);
                    }}
                    className="px-3 py-1.5 rounded-sm bg-red-600 hover:bg-red-500 text-stone-50 text-xs font-semibold cursor-pointer"
                  >
                    Confirm Restart
                  </button>
                </div>
              </div>
            )}

            {isPaused && !confirmRestartOpen && (
              <div
                role="dialog"
                aria-label="Game Paused"
                className="pointer-events-auto self-center my-auto w-full max-w-xs bg-stone-950/95 border border-amber-600/70 rounded-sm p-6 shadow-2xl text-center space-y-3"
              >
                <h3 className="text-xl font-serif font-bold text-amber-100">
                  Simulation Paused
                </h3>
                <p className="text-xs text-stone-300">
                  The game paused automatically when the window lost focus.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="px-4 py-2 rounded-sm bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs cursor-pointer"
                >
                  Resume
                </button>
              </div>
            )}

            <footer className="self-center bg-stone-950/70 border border-amber-900/40 px-4 py-1.5 rounded-sm text-xs text-amber-200/90">
              A/D or Arrows: Walk · Space: Jump · E: Use Station · Esc: Close Panel ({settings.temperatureUnit === 'C' ? '°C' : '°F'})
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
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAnalyticsOpen(true)}
                  className="px-3 py-2 rounded-sm bg-stone-900 hover:bg-stone-800 text-amber-200 border border-amber-700/50 text-xs font-medium transition cursor-pointer"
                >
                  Data &amp; Achievements
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('title')}
                  className="px-4 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium transition cursor-pointer"
                >
                  Back
                </button>
              </div>
            </header>

            <div className="max-w-2xl mx-auto my-auto space-y-4 text-stone-200 text-sm sm:text-base leading-relaxed">
              <p>
                At higher mountain elevations, lower air pressure causes water to
                boil below 100°C — dropping roughly 1°C for every 290 meters of
                altitude.
              </p>
              <ol className="list-decimal list-inside space-y-2 text-stone-300">
                <li>Choose an available mountain camp from the Survey Map.</li>
                <li>Walk with A/D or Arrow keys, jump with Space, and press E to use the nearest station.</li>
                <li>Tend the hearth, boil water, read the thermometer, and record the camp&apos;s elevation.</li>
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
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAnalyticsOpen(true)}
                  className="px-3 py-2 rounded-sm bg-stone-900 hover:bg-stone-800 text-amber-200 border border-amber-700/50 text-xs font-medium transition cursor-pointer"
                >
                  Data &amp; Achievements
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('title')}
                  className="px-4 py-2 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-700/40 font-medium transition cursor-pointer"
                >
                  Back
                </button>
              </div>
            </header>

            <div className="max-w-md w-full mx-auto my-auto space-y-4">
              <div className="flex items-center justify-between gap-4 p-4 rounded-sm bg-stone-900/90 border border-stone-700/70">
                <label htmlFor="volume-slider" className="text-sm font-medium text-amber-100">
                  Volume ({Math.round(settings.volume * 100)}%)
                </label>
                <input
                  id="volume-slider"
                  aria-label="Volume"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.volume * 100)}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      volume: Number(e.target.value) / 100,
                    }))
                  }
                  className="w-36 accent-amber-500"
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-sm bg-stone-900/90 border border-stone-700/70">
                <span className="text-sm font-medium text-amber-100">
                  Mute Audio
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({ ...s, muted: !s.muted }))
                  }
                  className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-200 border border-amber-700/40 text-xs font-semibold cursor-pointer"
                >
                  {settings.muted ? 'Muted' : 'Unmuted'}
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
                  Reduced Motion
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      reducedMotion: !s.reducedMotion,
                    }))
                  }
                  className="px-3 py-1 rounded-sm bg-stone-800 hover:bg-stone-700 text-amber-200 border border-amber-700/40 text-xs font-semibold cursor-pointer"
                >
                  {settings.reducedMotion ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            <div />
          </section>
        )}

        {analyticsOpen && (
          <AnalyticsModal
            tempHistory={tempHistory}
            fuelRows={computeFuelComparison(campProgress, ridgeProgress)}
            elevationRows={buildMeasuredElevationRows(campProgress, ridgeProgress)}
            unlockedAchievementIds={unlockedAchievementIds}
            onClose={() => setAnalyticsOpen(false)}
          />
        )}
      </div>
    </main>
  );
}

export default App;
