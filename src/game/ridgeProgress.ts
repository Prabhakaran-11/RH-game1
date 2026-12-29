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
  | 'ridge-confirm-shelter';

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
  return {
    ...state,
    hearthTemp,
    overheated: hearthTemp >= OVERHEAT_TEMP,
  };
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

  const shielded = isEquipmentShielded(state);
  const coolingRate = getRidgeCoolingRate(state);
  let { hopperCharcoal, hearthLit, hearthTemp, steadyHoldSeconds, overheated, outOfFuel } =
    state;

  if (hearthLit && hopperCharcoal > 0) {
    const burnRate = shielded ? 1.0 : 1.5;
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

  let next: RidgeProgressState = {
    ...state,
    hopperCharcoal,
    hearthLit,
    hearthTemp,
    overheated,
    outOfFuel,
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

  return next;
}
