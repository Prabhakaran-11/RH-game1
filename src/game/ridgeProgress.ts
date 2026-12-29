import {
  AMBIENT_TEMP,
  AirflowLevel,
  DIAL_MAX_TEMP,
  HOPPER_MAX_CHARCOAL,
  OVERHEAT_TEMP,
  STEADY_HOLD_TARGET_SECONDS,
  TARGET_BAND_MAX,
  TARGET_BAND_MIN,
} from './campProgress';
import {
  SixSlotGearConfig,
  createInitialSixSlotConfig,
  evaluateCompoundGearTrain,
} from './compoundGearTrain';
import {
  RidgeStationId,
  ShieldPosition,
  WindDirection,
} from './ridgeWorkshopRenderer';

export type RidgeTaskId =
  | 'ridge-visit-desk'
  | 'ridge-inspect-hearth'
  | 'ridge-check-fuel'
  | 'ridge-visit-wind-gauge'
  | 'ridge-read-wind'
  | 'ridge-visit-shield'
  | 'ridge-position-shield'
  | 'ridge-light-hearth'
  | 'ridge-observe-heat-gain'
  | 'ridge-confirm-shelter'
  | 'ridge-review-forecast'
  | 'ridge-save-checkpoint'
  | 'ridge-load-gust-fuel'
  | 'ridge-adjust-airflow'
  | 'ridge-pump-bellows'
  | 'ridge-survive-gust-1'
  | 'ridge-shift-shield-east'
  | 'ridge-survive-gust-2'
  | 'ridge-conserve-fuel'
  | 'ridge-complete-gust-challenge'
  | 'ridge-visit-gear-bench'
  | 'ridge-fit-stage1-24t'
  | 'ridge-fit-stage1-36t'
  | 'ridge-mount-stage2-24t'
  | 'ridge-fit-stage2-60t'
  | 'ridge-lubricate-gears'
  | 'ridge-inspect-speed'
  | 'ridge-inspect-torque'
  | 'ridge-inspect-lubrication'
  | 'ridge-start-pump';

export interface GustEvent {
  id: 1 | 2;
  label: string;
  startSec: number;
  endSec: number;
  direction: WindDirection;
  speedKmh: number;
}

export interface GustForecastInfo {
  activeGust: GustEvent | null;
  nextGust: GustEvent | null;
  secondsUntilNext: number | null;
}

export interface RidgeCheckpoint {
  binCharcoal: number;
  bagCharcoal: number;
  hopperCharcoal: number;
  hearthTemp: number;
  hearthLit: boolean;
  airflow: AirflowLevel;
  shieldPosition: ShieldPosition;
}

export const RIDGE_GUST_SCHEDULE: readonly GustEvent[] = [
  { id: 1, label: 'Gust 1', startSec: 4, endSec: 10, direction: 'west', speedKmh: 58 },
  { id: 2, label: 'Gust 2', startSec: 14, endSec: 20, direction: 'east', speedKmh: 64 },
] as const;

export const GUST_CHALLENGE_LIMITED_BAG = 20;
export const GUST_CHALLENGE_LIMITED_HOPPER = 20;

export interface RidgeTask {
  id: RidgeTaskId;
  number: number;
  label: string;
  completed: boolean;
}

export interface RidgeProgressState {
  tasks: RidgeTask[];
  binCharcoal: number;
  bagCharcoal: number;
  hopperCharcoal: number;
  waterTankMl: number;
  pressureKpa: number;
  hearthLit: boolean;
  airflow: AirflowLevel;
  hearthTemp: number;
  steadyHoldSeconds: number;
  overheated: boolean;
  outOfFuel: boolean;
  windDirection: WindDirection;
  windSpeedKmh: number;
  windRead: boolean;
  shieldPosition: ShieldPosition;
  gustChallengeActive: boolean;
  gustChallengeElapsed: number;
  gust1SteadySec: number;
  gust2SteadySec: number;
  gust1Survived: boolean;
  gust2Survived: boolean;
  gustCheckpoint: RidgeCheckpoint | null;
  sixSlotGear: SixSlotGearConfig;
  inspectedSpeed: boolean;
  inspectedTorque: boolean;
  inspectedLubrication: boolean;
  ridgePumpRunning: boolean;
  fieldNote: string;
}

export const RIDGE_INITIAL_BIN_CHARCOAL = 80;
export const RIDGE_INITIAL_BAG_CHARCOAL = 15;
export const RIDGE_INITIAL_WATER_TANK_ML = 2500;
export const RIDGE_PRESSURE_KPA = 79.5;
export const RIDGE_AMBIENT_TEMP = 2;

export const EXPOSED_COOLING_RATE_C_PER_SEC = 26;
export const SHIELDED_COOLING_RATE_C_PER_SEC = 8;
export const EXPOSED_WIND_CHILL_PENALTY_C = 75;

export function createInitialRidgeProgress(): RidgeProgressState {
  return {
    tasks: [
      { id: 'ridge-visit-desk', number: 1, label: 'Visit Ridge Survey Desk', completed: false },
      { id: 'ridge-inspect-hearth', number: 2, label: 'Inspect the Ridge Hearth', completed: false },
      { id: 'ridge-check-fuel', number: 3, label: 'Check Ridge Charcoal Bin', completed: false },
      { id: 'ridge-visit-wind-gauge', number: 4, label: 'Visit the Wind Gauge', completed: false },
      { id: 'ridge-read-wind', number: 5, label: 'Read wind direction', completed: false },
      { id: 'ridge-visit-shield', number: 6, label: 'Inspect Movable Wind Shield', completed: false },
      { id: 'ridge-position-shield', number: 7, label: 'Position shield into wind', completed: false },
      { id: 'ridge-light-hearth', number: 8, label: 'Load & light Ridge Hearth', completed: false },
      { id: 'ridge-observe-heat-gain', number: 9, label: 'Observe shielded heat retention', completed: false },
      { id: 'ridge-confirm-shelter', number: 10, label: 'Confirm sheltered workshop', completed: false },
      { id: 'ridge-review-forecast', number: 11, label: 'Review gust forecast', completed: false },
      { id: 'ridge-save-checkpoint', number: 12, label: 'Save pre-challenge checkpoint', completed: false },
      { id: 'ridge-load-gust-fuel', number: 13, label: 'Load fuel for gust challenge', completed: false },
      { id: 'ridge-adjust-airflow', number: 14, label: 'Adjust ridge airflow damper', completed: false },
      { id: 'ridge-pump-bellows', number: 15, label: 'Pump ridge bellows', completed: false },
      { id: 'ridge-survive-gust-1', number: 16, label: 'Hold steady heat through Gust 1', completed: false },
      { id: 'ridge-shift-shield-east', number: 17, label: 'Shift shield East for Gust 2', completed: false },
      { id: 'ridge-survive-gust-2', number: 18, label: 'Hold steady heat through Gust 2', completed: false },
      { id: 'ridge-conserve-fuel', number: 19, label: 'Finish with charcoal remaining', completed: false },
      { id: 'ridge-complete-gust-challenge', number: 20, label: 'Complete two-gust challenge', completed: false },
      { id: 'ridge-visit-gear-bench', number: 21, label: 'Visit Ridge Gear Bench', completed: false },
      { id: 'ridge-fit-stage1-24t', number: 22, label: 'Fit Stage 1 driver (24T)', completed: false },
      { id: 'ridge-fit-stage1-36t', number: 23, label: 'Fit Stage 1 output (36T)', completed: false },
      { id: 'ridge-mount-stage2-24t', number: 24, label: 'Mount Stage 2 driver (24T) on shared shaft', completed: false },
      { id: 'ridge-fit-stage2-60t', number: 25, label: 'Fit Stage 2 output (60T)', completed: false },
      { id: 'ridge-lubricate-gears', number: 26, label: 'Lubricate cold-weather bearings', completed: false },
      { id: 'ridge-inspect-speed', number: 27, label: 'Inspect output speed (16 RPM CW)', completed: false },
      { id: 'ridge-inspect-torque', number: 28, label: 'Inspect output torque (3.75×)', completed: false },
      { id: 'ridge-inspect-lubrication', number: 29, label: 'Inspect bearing lubrication', completed: false },
      { id: 'ridge-start-pump', number: 30, label: 'Start the Ridge Water Pump', completed: false },
    ],
    binCharcoal: RIDGE_INITIAL_BIN_CHARCOAL,
    bagCharcoal: RIDGE_INITIAL_BAG_CHARCOAL,
    hopperCharcoal: 0,
    waterTankMl: RIDGE_INITIAL_WATER_TANK_ML,
    pressureKpa: RIDGE_PRESSURE_KPA,
    hearthLit: false,
    airflow: 'medium',
    hearthTemp: RIDGE_AMBIENT_TEMP,
    steadyHoldSeconds: 0,
    overheated: false,
    outOfFuel: false,
    windDirection: 'west',
    windSpeedKmh: 42,
    windRead: false,
    shieldPosition: 'stowed',
    gustChallengeActive: false,
    gustChallengeElapsed: 0,
    gust1SteadySec: 0,
    gust2SteadySec: 0,
    gust1Survived: false,
    gust2Survived: false,
    gustCheckpoint: null,
    sixSlotGear: createInitialSixSlotConfig(),
    inspectedSpeed: false,
    inspectedTorque: false,
    inspectedLubrication: false,
    ridgePumpRunning: false,
    fieldNote:
      'Arrived at snowy High Ridge Hearth. Explore the workshop, check the Wind Gauge, and position the movable Wind Shield.',
  };
}

export function isRidgeTaskCompleted(
  state: RidgeProgressState,
  id: RidgeTaskId
): boolean {
  return state.tasks.some((t) => t.id === id && t.completed);
}

export function isEquipmentShielded(state: RidgeProgressState): boolean {
  return state.shieldPosition === state.windDirection;
}

export function getRidgeCoolingRate(state: RidgeProgressState): number {
  return isEquipmentShielded(state)
    ? SHIELDED_COOLING_RATE_C_PER_SEC
    : EXPOSED_COOLING_RATE_C_PER_SEC;
}

export function getGustForecast(elapsedSeconds: number): GustForecastInfo {
  const activeGust =
    RIDGE_GUST_SCHEDULE.find(
      (g) => elapsedSeconds >= g.startSec && elapsedSeconds < g.endSec
    ) ?? null;
  const nextGust =
    RIDGE_GUST_SCHEDULE.find((g) => g.startSec > elapsedSeconds) ?? null;
  return {
    activeGust,
    nextGust,
    secondsUntilNext: nextGust
      ? Math.max(0, Number((nextGust.startSec - elapsedSeconds).toFixed(1)))
      : null,
  };
}

function markRidgeTask(
  state: RidgeProgressState,
  id: RidgeTaskId,
  fieldNote?: string
): RidgeProgressState {
  if (isRidgeTaskCompleted(state, id)) return state;
  return {
    ...state,
    tasks: state.tasks.map((t) => (t.id === id ? { ...t, completed: true } : t)),
    fieldNote: fieldNote ?? state.fieldNote,
  };
}

export function onOpenRidgeStation(
  state: RidgeProgressState,
  stationId: RidgeStationId
): RidgeProgressState {
  if (stationId === 'survey-desk') {
    return markRidgeTask(
      state,
      'ridge-visit-desk',
      'Ridge Survey Desk checked. Strong alpine gales sweep this ridge — inspect the Hearth and Wind Gauge.'
    );
  }
  if (stationId === 'hearth') {
    return markRidgeTask(
      state,
      'ridge-inspect-hearth',
      'Ridge Hearth is exposed to freezing gusts. Without the Wind Shield positioned, heat drops rapidly.'
    );
  }
  if (stationId === 'charcoal-bin') {
    return markRidgeTask(
      state,
      'ridge-check-fuel',
      'Ridge Charcoal Bin holds 80 units. Collect fuel whenever needed for your field bag.'
    );
  }
  if (stationId === 'wind-gauge') {
    return markRidgeTask(
      state,
      'ridge-visit-wind-gauge',
      'At the Wind Gauge. Read the wind direction before moving the Wind Shield.'
    );
  }
  if (stationId === 'wind-shield') {
    return markRidgeTask(
      state,
      'ridge-visit-shield',
      'At the Movable Wind Shield. Position it to block the prevailing wind direction.'
    );
  }
  if (stationId === 'gear-bench') {
    return markRidgeTask(
      state,
      'ridge-visit-gear-bench',
      'At the 6-slot Ridge Gear Bench. Link two stages on a shared shaft (24T→36T, then 24T→60T) for 16 RPM CW.'
    );
  }
  return state;
}

export function onReadWindDirection(
  state: RidgeProgressState
): RidgeProgressState {
  let next: RidgeProgressState = { ...state, windRead: true };
  next = markRidgeTask(
    next,
    'ridge-read-wind',
    `Wind reading: ${state.windSpeedKmh} km/h from the ${state.windDirection.toUpperCase()}. Move the Wind Shield to ${state.windDirection.toUpperCase()}.`
  );
  return next;
}

export function onMoveWindShield(
  state: RidgeProgressState,
  position: ShieldPosition
): RidgeProgressState {
  let next: RidgeProgressState = {
    ...state,
    shieldPosition: position,
  };
  if (position === state.windDirection) {
    next = markRidgeTask(
      next,
      'ridge-position-shield',
      `Wind Shield locked to ${position.toUpperCase()}! Cooling rate dropped from ${EXPOSED_COOLING_RATE_C_PER_SEC}°C/s to ${SHIELDED_COOLING_RATE_C_PER_SEC}°C/s.`
    );
  } else {
    next = {
      ...next,
      fieldNote: `Shield is ${position.toUpperCase()}, but wind is from the ${state.windDirection.toUpperCase()} — equipment remains exposed and cools fast!`,
    };
  }
  if (state.gustChallengeActive && state.gust1Survived && position === 'east') {
    next = markRidgeTask(
      next,
      'ridge-shift-shield-east',
      'Shield shifted EAST ahead of Gust 2! Hold steady heat through the second gust.'
    );
  }
  return next;
}

export function onCheckGustForecast(
  state: RidgeProgressState
): RidgeProgressState {
  return markRidgeTask(
    state,
    'ridge-review-forecast',
    'Forecast: Gust 1 (West, 58 km/h at 4–10s), then Gust 2 (East, 64 km/h at 14–20s). Save checkpoint to begin.'
  );
}

export function onStartGustChallenge(
  state: RidgeProgressState
): RidgeProgressState {
  const checkpoint: RidgeCheckpoint = {
    binCharcoal: 0,
    bagCharcoal: GUST_CHALLENGE_LIMITED_BAG,
    hopperCharcoal: GUST_CHALLENGE_LIMITED_HOPPER,
    hearthTemp: 265,
    hearthLit: true,
    airflow: 'medium',
    shieldPosition: 'west',
  };

  let next: RidgeProgressState = {
    ...state,
    binCharcoal: checkpoint.binCharcoal,
    bagCharcoal: checkpoint.bagCharcoal,
    hopperCharcoal: checkpoint.hopperCharcoal,
    hearthTemp: checkpoint.hearthTemp,
    hearthLit: checkpoint.hearthLit,
    airflow: checkpoint.airflow,
    shieldPosition: checkpoint.shieldPosition,
    windDirection: 'west',
    windSpeedKmh: 42,
    overheated: false,
    outOfFuel: false,
    gustChallengeActive: true,
    gustChallengeElapsed: 0,
    gust1SteadySec: 0,
    gust2SteadySec: 0,
    gust1Survived: false,
    gust2Survived: false,
    gustCheckpoint: checkpoint,
  };
  next = markRidgeTask(
    next,
    'ridge-save-checkpoint',
    'Checkpoint saved! Limited charcoal (20 hopper + 20 bag). Hold steady heat through Gust 1 (West) and Gust 2 (East).'
  );
  return next;
}

export function onRestoreGustCheckpoint(
  state: RidgeProgressState
): RidgeProgressState {
  if (!state.gustCheckpoint) return state;
  const cp = state.gustCheckpoint;
  return {
    ...state,
    binCharcoal: cp.binCharcoal,
    bagCharcoal: cp.bagCharcoal,
    hopperCharcoal: cp.hopperCharcoal,
    hearthTemp: cp.hearthTemp,
    hearthLit: cp.hearthLit,
    airflow: cp.airflow,
    shieldPosition: cp.shieldPosition,
    windDirection: 'west',
    windSpeedKmh: 42,
    overheated: false,
    outOfFuel: false,
    gustChallengeActive: true,
    gustChallengeElapsed: 0,
    gust1SteadySec: 0,
    gust2SteadySec: 0,
    gust1Survived: false,
    gust2Survived: false,
    fieldNote:
      'Restored pre-challenge checkpoint! Hopper refilled and the repeatable two-gust pattern restarted.',
  };
}

export function onRidgeLoadFuel(
  state: RidgeProgressState,
  amount = 10
): RidgeProgressState {
  const space = Math.max(0, HOPPER_MAX_CHARCOAL - state.hopperCharcoal);
  const transfer = Math.min(amount, space, state.bagCharcoal);
  if (transfer <= 0) return state;

  let next: RidgeProgressState = {
    ...state,
    bagCharcoal: state.bagCharcoal - transfer,
    hopperCharcoal: state.hopperCharcoal + transfer,
    outOfFuel: false,
  };
  next = markRidgeTask(
    next,
    'ridge-load-gust-fuel',
    `Loaded ${transfer} units into the Ridge hopper (${Math.round(next.hopperCharcoal)}/${HOPPER_MAX_CHARCOAL}).`
  );
  return next;
}

export function onRidgeSetAirflow(
  state: RidgeProgressState,
  airflow: AirflowLevel
): RidgeProgressState {
  let next: RidgeProgressState = { ...state, airflow };
  next = markRidgeTask(
    next,
    'ridge-adjust-airflow',
    `Ridge airflow damper set to ${airflow}.`
  );
  return next;
}

export function onRidgeCollectCharcoal(
  state: RidgeProgressState,
  amount = 20
): RidgeProgressState {
  const transfer = Math.min(amount, state.binCharcoal);
  if (transfer <= 0) return state;
  return {
    ...state,
    binCharcoal: state.binCharcoal - transfer,
    bagCharcoal: state.bagCharcoal + transfer,
    fieldNote: `Collected ${transfer} units of ridge charcoal into your bag.`,
  };
}

export function onRidgeLoadAndLight(
  state: RidgeProgressState
): RidgeProgressState {
  const space = Math.max(0, HOPPER_MAX_CHARCOAL - state.hopperCharcoal);
  const transfer = Math.min(space, state.bagCharcoal);
  const hopperCharcoal = state.hopperCharcoal + transfer;
  const bagCharcoal = state.bagCharcoal - transfer;

  if (hopperCharcoal <= 0) {
    return {
      ...state,
      outOfFuel: true,
      fieldNote: 'No charcoal in bag or hopper! Collect charcoal from the Ridge Charcoal Bin first.',
    };
  }

  let next: RidgeProgressState = {
    ...state,
    bagCharcoal,
    hopperCharcoal,
    hearthLit: true,
    outOfFuel: false,
    hearthTemp: Math.max(state.hearthTemp, 140),
  };
  next = markRidgeTask(
    next,
    'ridge-light-hearth',
    isEquipmentShielded(next)
      ? 'Ridge Hearth lit behind the Wind Shield! Watch the heat gauge climb into the target band.'
      : 'Ridge Hearth lit, but wind chill is cooling it rapidly! Position the Wind Shield into the wind.'
  );
  return next;
}

export function onRidgePumpBellows(
  state: RidgeProgressState
): RidgeProgressState {
  if (!state.hearthLit || state.hopperCharcoal <= 0) return state;
  const boost = isEquipmentShielded(state) ? 45 : 22;
  const hearthTemp = Math.min(DIAL_MAX_TEMP, state.hearthTemp + boost);
  let next: RidgeProgressState = {
    ...state,
    hearthTemp,
    overheated: hearthTemp >= OVERHEAT_TEMP,
  };
  next = markRidgeTask(next, 'ridge-pump-bellows');
  return next;
}

export function onConfirmRidgeShelter(
  state: RidgeProgressState
): RidgeProgressState {
  if (!isEquipmentShielded(state) || !state.hearthLit) {
    return {
      ...state,
      fieldNote: 'Position the Wind Shield into the wind and keep the Ridge Hearth lit before confirming shelter.',
    };
  }
  return markRidgeTask(
    state,
    'ridge-confirm-shelter',
    'High Ridge Hearth is sheltered and holding steady heat against the alpine gale!'
  );
}

export function onUpdateRidgeGear(
  state: RidgeProgressState,
  patch: Partial<SixSlotGearConfig>
): RidgeProgressState {
  const sixSlotGear: SixSlotGearConfig = { ...state.sixSlotGear, ...patch };
  let next: RidgeProgressState = {
    ...state,
    sixSlotGear,
    ridgePumpRunning: false,
  };

  if (sixSlotGear.slot1Stage1Driver === 24) {
    next = markRidgeTask(next, 'ridge-fit-stage1-24t');
  }
  if (sixSlotGear.slot3Stage1Output === 36) {
    next = markRidgeTask(next, 'ridge-fit-stage1-36t');
  }
  if (sixSlotGear.slot4Stage2Driver === 24) {
    next = markRidgeTask(next, 'ridge-mount-stage2-24t');
  }
  if (sixSlotGear.slot6Stage2Output === 60) {
    next = markRidgeTask(next, 'ridge-fit-stage2-60t');
  }
  if (sixSlotGear.lubricated) {
    next = markRidgeTask(next, 'ridge-lubricate-gears');
  }
  return next;
}

export function onInspectRidgeGear(
  state: RidgeProgressState,
  aspect: 'speed' | 'torque' | 'lubrication'
): RidgeProgressState {
  const evalResult = evaluateCompoundGearTrain(state.sixSlotGear);
  if (aspect === 'speed') {
    let next: RidgeProgressState = { ...state, inspectedSpeed: true };
    next = markRidgeTask(
      next,
      'ridge-inspect-speed',
      `Speed check: Stage 1 shaft ${evalResult.stage1Rpm} RPM ${evalResult.stage1Direction ?? '—'}, Final output ${evalResult.outputRpm} RPM ${evalResult.outputDirection ?? '—'}.`
    );
    return next;
  }
  if (aspect === 'torque') {
    let next: RidgeProgressState = { ...state, inspectedTorque: true };
    next = markRidgeTask(
      next,
      'ridge-inspect-torque',
      `Torque check: ${evalResult.torqueMultiplier}× ratio → ${evalResult.outputTorqueNm} N·m at pump shaft.`
    );
    return next;
  }
  let next: RidgeProgressState = { ...state, inspectedLubrication: true };
  next = markRidgeTask(
    next,
    'ridge-inspect-lubrication',
    `Lubrication check: ${state.sixSlotGear.lubricated ? 'Cold-weather oil applied (95% eff.)' : 'Dry cold bearings (65% eff.) — apply oil!'}`
  );
  return next;
}

export function onStartRidgePump(
  state: RidgeProgressState
): RidgeProgressState {
  const evalResult = evaluateCompoundGearTrain(state.sixSlotGear);
  if (!state.inspectedSpeed || !state.inspectedTorque || !state.inspectedLubrication) {
    return {
      ...state,
      fieldNote:
        'Inspect speed, torque, and lubrication before starting the Ridge Water Pump.',
    };
  }
  if (!evalResult.isValidForPump) {
    return {
      ...state,
      fieldNote: evalResult.failureReason ?? 'Compound gear train is not ready.',
    };
  }
  let next: RidgeProgressState = { ...state, ridgePumpRunning: true };
  next = markRidgeTask(
    next,
    'ridge-start-pump',
    `Ridge Water Pump running at ${evalResult.outputRpm} RPM ${evalResult.outputDirection} (${evalResult.outputTorqueNm} N·m)!`
  );
  return next;
}

/**
 * Steps ridge fuel burn and temperature. Exposed equipment suffers fast wind-chill
 * cooling (26°C/s) and a -75°C equilibrium penalty; shielded equipment cools slowly
 * (8°C/s) and holds steady inside the target heat band.
 */
export function stepRidgeSimulation(
  state: RidgeProgressState,
  dtSeconds: number
): RidgeProgressState {
  if (dtSeconds <= 0) return state;

  let gustChallengeElapsed = state.gustChallengeElapsed;
  let windDirection = state.windDirection;
  let windSpeedKmh = state.windSpeedKmh;
  let gust1SteadySec = state.gust1SteadySec;
  let gust2SteadySec = state.gust2SteadySec;
  let gust1Survived = state.gust1Survived;
  let gust2Survived = state.gust2Survived;
  let gustChallengeActive = state.gustChallengeActive;

  if (gustChallengeActive) {
    gustChallengeElapsed += dtSeconds;
    const forecast = getGustForecast(gustChallengeElapsed);
    if (forecast.activeGust) {
      windDirection = forecast.activeGust.direction;
      windSpeedKmh = forecast.activeGust.speedKmh;
    } else if (forecast.nextGust) {
      windDirection = forecast.nextGust.direction;
      windSpeedKmh = 36;
    }
  }

  const windState: RidgeProgressState = {
    ...state,
    windDirection,
    windSpeedKmh,
  };
  const shielded = isEquipmentShielded(windState);
  const coolingRate = getRidgeCoolingRate(windState);
  let { hopperCharcoal, hearthLit, hearthTemp, steadyHoldSeconds, overheated, outOfFuel } =
    state;

  if (hearthLit && hopperCharcoal > 0) {
    const burnRate =
      (state.airflow === 'low' ? 0.65 : state.airflow === 'medium' ? 1.0 : 1.65) *
      (shielded ? 1.0 : 1.35);
    const baseEq =
      state.airflow === 'low' ? 190 : state.airflow === 'medium' ? 280 : 370;
    const equilibriumTemp = shielded
      ? baseEq
      : Math.max(AMBIENT_TEMP, baseEq - EXPOSED_WIND_CHILL_PENALTY_C);

    hopperCharcoal = Math.max(0, hopperCharcoal - burnRate * dtSeconds);
    if (hearthTemp < equilibriumTemp) {
      hearthTemp = Math.min(equilibriumTemp, hearthTemp + (shielded ? 24 : 10) * dtSeconds);
    } else if (hearthTemp > equilibriumTemp) {
      hearthTemp = Math.max(equilibriumTemp, hearthTemp - coolingRate * dtSeconds);
    }

    if (hopperCharcoal <= 0) {
      hearthLit = false;
      outOfFuel = true;
    }
  } else {
    hearthTemp = Math.max(RIDGE_AMBIENT_TEMP, hearthTemp - coolingRate * dtSeconds);
  }

  overheated = hearthTemp >= OVERHEAT_TEMP;
  const inBand =
    hearthLit && hearthTemp >= TARGET_BAND_MIN && hearthTemp <= TARGET_BAND_MAX;

  if (gustChallengeActive) {
    const gust1 = RIDGE_GUST_SCHEDULE[0];
    const gust2 = RIDGE_GUST_SCHEDULE[1];
    if (
      gustChallengeElapsed >= gust1.startSec &&
      gustChallengeElapsed <= gust1.endSec &&
      inBand
    ) {
      gust1SteadySec += dtSeconds;
      if (gust1SteadySec >= 4) {
        gust1Survived = true;
      }
    }
    if (
      gustChallengeElapsed >= gust2.startSec &&
      gustChallengeElapsed <= gust2.endSec &&
      inBand
    ) {
      gust2SteadySec += dtSeconds;
      if (gust2SteadySec >= 4) {
        gust2Survived = true;
      }
    }
    if (gust1Survived && gust2Survived) {
      gustChallengeActive = false;
    }
  }

  let next: RidgeProgressState = {
    ...state,
    hopperCharcoal,
    hearthLit,
    hearthTemp,
    overheated,
    outOfFuel,
    windDirection,
    windSpeedKmh,
    gustChallengeActive,
    gustChallengeElapsed,
    gust1SteadySec,
    gust2SteadySec,
    gust1Survived,
    gust2Survived,
  };

  if (inBand) {
    steadyHoldSeconds = Math.min(
      STEADY_HOLD_TARGET_SECONDS,
      steadyHoldSeconds + dtSeconds
    );
    next.steadyHoldSeconds = steadyHoldSeconds;
    if (shielded) {
      next = markRidgeTask(
        next,
        'ridge-observe-heat-gain',
        'Shielded heat gauge holds steady in the green band! Confirm the sheltered workshop.'
      );
    }
  }

  if (gust1Survived) {
    next = markRidgeTask(
      next,
      'ridge-survive-gust-1',
      'Survived Gust 1 (West)! Shift the Wind Shield EAST before Gust 2 hits.'
    );
  }
  if (gust2Survived) {
    next = markRidgeTask(next, 'ridge-survive-gust-2');
  }
  if (gust1Survived && gust2Survived) {
    if (next.hopperCharcoal + next.bagCharcoal > 0) {
      next = markRidgeTask(next, 'ridge-conserve-fuel');
    }
    next = markRidgeTask(
      next,
      'ridge-complete-gust-challenge',
      'Two-gust challenge complete! Steady heat maintained through both gusts.'
    );
  }

  return next;
}
