import {
  GearFrameConfig,
  createInitialGearFrame,
  evaluateGearTrain,
} from './gearTrain';
import { StationId } from './workshopRenderer';

export type TaskId =
  | 'visit-desk'
  | 'read-assignment'
  | 'inspect-hearth'
  | 'find-fuel-bin'
  | 'collect-charcoal'
  | 'load-hopper'
  | 'light-hearth'
  | 'visit-bellows'
  | 'pump-bellows'
  | 'adjust-airflow'
  | 'enter-band'
  | 'hold-band-10s'
  | 'confirm-steady'
  | 'visit-gear-bench'
  | 'inspect-gear-frame'
  | 'fit-driver-12t'
  | 'fit-middle-24t'
  | 'clear-optional-slot'
  | 'fit-output-36t'
  | 'connect-pump-wire'
  | 'power-water-pump';

export type AirflowLevel = 'low' | 'medium' | 'high';

export interface SurveyTask {
  id: TaskId;
  number: number;
  label: string;
  completed: boolean;
}

export interface CampProgressState {
  tasks: SurveyTask[];
  binCharcoal: number;
  bagCharcoal: number;
  hopperCharcoal: number;
  hearthLit: boolean;
  airflow: AirflowLevel;
  hearthTemp: number; // °C (0..450)
  steadyHoldSeconds: number; // 0..10
  overheated: boolean;
  outOfFuel: boolean;
  gearFrame: GearFrameConfig;
  waterPumpPowered: boolean;
  fieldNote: string;
}

export const INITIAL_BIN_CHARCOAL = 100;
export const INITIAL_BAG_CHARCOAL = 20;
export const CHARCOAL_COLLECT_AMOUNT = 20;
export const HOPPER_MAX_CHARCOAL = 40;

export const AMBIENT_TEMP = 20;
export const DIAL_MIN_TEMP = 0;
export const DIAL_MAX_TEMP = 450;
export const TARGET_BAND_MIN = 240;
export const TARGET_BAND_MAX = 320;
export const OVERHEAT_TEMP = 360;
export const STEADY_HOLD_TARGET_SECONDS = 10;

export function createInitialCampProgress(): CampProgressState {
  return {
    tasks: [
      { id: 'visit-desk', number: 1, label: 'Visit the Survey Desk', completed: false },
      { id: 'read-assignment', number: 2, label: 'Read the assignment', completed: false },
      { id: 'inspect-hearth', number: 3, label: 'Inspect the Hearth', completed: false },
      { id: 'find-fuel-bin', number: 4, label: 'Find the Fuel Bin', completed: false },
      { id: 'collect-charcoal', number: 5, label: 'Collect Charcoal', completed: false },
      { id: 'load-hopper', number: 6, label: 'Load charcoal into Hopper', completed: false },
      { id: 'light-hearth', number: 7, label: 'Light the Hearth', completed: false },
      { id: 'visit-bellows', number: 8, label: 'Inspect the Bellows', completed: false },
      { id: 'pump-bellows', number: 9, label: 'Pump the Bellows', completed: false },
      { id: 'adjust-airflow', number: 10, label: 'Adjust airflow damper', completed: false },
      { id: 'enter-band', number: 11, label: 'Reach target heat band', completed: false },
      { id: 'hold-band-10s', number: 12, label: 'Hold needle in band (10s)', completed: false },
      { id: 'confirm-steady', number: 13, label: 'Confirm steady hearth', completed: false },
      { id: 'visit-gear-bench', number: 14, label: 'Visit the Gear Bench', completed: false },
      { id: 'inspect-gear-frame', number: 15, label: 'Inspect 4-slot gear frame', completed: false },
      { id: 'fit-driver-12t', number: 16, label: 'Fit 12T driver gear', completed: false },
      { id: 'fit-middle-24t', number: 17, label: 'Fit 24T middle gear', completed: false },
      { id: 'clear-optional-slot', number: 18, label: 'Keep optional slot clear', completed: false },
      { id: 'fit-output-36t', number: 19, label: 'Fit 36T output gear', completed: false },
      { id: 'connect-pump-wire', number: 20, label: 'Connect pump drive wire', completed: false },
      { id: 'power-water-pump', number: 21, label: 'Power water pump (20 RPM CW)', completed: false },
    ],
    binCharcoal: INITIAL_BIN_CHARCOAL,
    bagCharcoal: INITIAL_BAG_CHARCOAL,
    hopperCharcoal: 0,
    hearthLit: false,
    airflow: 'medium',
    hearthTemp: AMBIENT_TEMP,
    steadyHoldSeconds: 0,
    overheated: false,
    outOfFuel: false,
    gearFrame: createInitialGearFrame(),
    waterPumpPowered: false,
    fieldNote:
      'Arrived at Foothill Forge. Visit the Survey Desk on the far right to review the commission.',
  };
}

export function isTaskCompleted(state: CampProgressState, id: TaskId): boolean {
  return state.tasks.some((t) => t.id === id && t.completed);
}

function markTaskCompleted(
  state: CampProgressState,
  id: TaskId,
  fieldNote?: string
): CampProgressState {
  if (isTaskCompleted(state, id)) {
    return state;
  }
  return {
    ...state,
    tasks: state.tasks.map((t) => (t.id === id ? { ...t, completed: true } : t)),
    fieldNote: fieldNote ?? state.fieldNote,
  };
}

export function onOpenStation(
  state: CampProgressState,
  stationId: StationId
): CampProgressState {
  if (stationId === 'survey-desk') {
    return markTaskCompleted(
      state,
      'visit-desk',
      'At the Survey Desk. Open and read the assignment dispatch to begin.'
    );
  }
  if (stationId === 'hearth') {
    return markTaskCompleted(
      state,
      'inspect-hearth',
      'The stone hearth hopper holds 40 units of charcoal. Load fuel and light it when ready.'
    );
  }
  if (stationId === 'charcoal-bin') {
    return markTaskCompleted(
      state,
      'find-fuel-bin',
      'Found the fuel bin on the left wall. Collect dry charcoal for your field bag.'
    );
  }
  if (stationId === 'bellows') {
    return markTaskCompleted(
      state,
      'visit-bellows',
      'Use the Bellows to pump oxygen and raise hearth heat, and adjust airflow to hold the target band.'
    );
  }
  if (stationId === 'gear-bench') {
    let next = markTaskCompleted(
      state,
      'visit-gear-bench',
      'At the Gear Bench. Fit gears and the drive wire into the 4-slot frame to power the water pump at 20 RPM CW.'
    );
    next = markTaskCompleted(next, 'inspect-gear-frame');
    return next;
  }
  return state;
}

export function onReadAssignment(state: CampProgressState): CampProgressState {
  return markTaskCompleted(
    state,
    'read-assignment',
    'Assignment read: measure Foothill Forge elevation by boiling water. Inspect the Hearth next.'
  );
}

export function onCollectCharcoal(state: CampProgressState): CampProgressState {
  if (isTaskCompleted(state, 'collect-charcoal')) {
    return state;
  }
  const amount = Math.min(CHARCOAL_COLLECT_AMOUNT, state.binCharcoal);
  return {
    ...state,
    binCharcoal: state.binCharcoal - amount,
    bagCharcoal: state.bagCharcoal + amount,
    tasks: state.tasks.map((t) =>
      t.id === 'collect-charcoal' ? { ...t, completed: true } : t
    ),
    fieldNote: `Collected ${amount} units of charcoal into the field bag. Load the Hearth hopper next.`,
  };
}

/**
 * Allows refilling the field bag from the charcoal bin when recovering from running out of fuel
 * (does not re-trigger Task 5 or grant duplicate task rewards).
 */
export function onRefillBagFromBin(
  state: CampProgressState,
  amount = 20
): CampProgressState {
  const transfer = Math.min(amount, state.binCharcoal);
  if (transfer <= 0) return state;
  return {
    ...state,
    binCharcoal: state.binCharcoal - transfer,
    bagCharcoal: state.bagCharcoal + transfer,
    fieldNote: `Refilled ${transfer} units from the Charcoal Bin. Load the Hearth hopper and relight.`,
  };
}

export function onLoadHopper(
  state: CampProgressState,
  requestedAmount = HOPPER_MAX_CHARCOAL
): CampProgressState {
  const space = Math.max(0, HOPPER_MAX_CHARCOAL - state.hopperCharcoal);
  const transfer = Math.min(requestedAmount, space, state.bagCharcoal);
  if (transfer <= 0) return state;

  let next: CampProgressState = {
    ...state,
    bagCharcoal: state.bagCharcoal - transfer,
    hopperCharcoal: state.hopperCharcoal + transfer,
    outOfFuel: false,
  };
  next = markTaskCompleted(
    next,
    'load-hopper',
    `Loaded ${transfer} units into the Hearth hopper (${Math.round(next.hopperCharcoal)}/${HOPPER_MAX_CHARCOAL}). Light the Hearth next.`
  );
  return next;
}

export function onLightHearth(state: CampProgressState): CampProgressState {
  if (state.hopperCharcoal <= 0) {
    return {
      ...state,
      outOfFuel: true,
      fieldNote: 'Cannot light an empty hearth! Load charcoal into the hopper first.',
    };
  }
  let next: CampProgressState = {
    ...state,
    hearthLit: true,
    outOfFuel: false,
    hearthTemp: Math.max(state.hearthTemp, 120),
  };
  next = markTaskCompleted(
    next,
    'light-hearth',
    'Hearth lit! Visit the Bellows to raise the temperature into the target band.'
  );
  return next;
}

export function onPumpBellows(state: CampProgressState): CampProgressState {
  if (!state.hearthLit || state.hopperCharcoal <= 0) {
    return {
      ...state,
      fieldNote: 'Light the Hearth with charcoal before pumping the Bellows.',
    };
  }
  const nextTemp = Math.min(DIAL_MAX_TEMP, state.hearthTemp + 45);
  let next: CampProgressState = {
    ...state,
    hearthTemp: nextTemp,
    overheated: nextTemp >= OVERHEAT_TEMP,
  };
  next = markTaskCompleted(
    next,
    'pump-bellows',
    'Bellows pumped — hearth temperature rising! Hold the dial needle inside the marked band for 10 seconds.'
  );
  if (nextTemp >= TARGET_BAND_MIN && nextTemp <= TARGET_BAND_MAX) {
    next = markTaskCompleted(next, 'enter-band');
  }
  return next;
}

export function onSetAirflow(
  state: CampProgressState,
  airflow: AirflowLevel
): CampProgressState {
  let next: CampProgressState = {
    ...state,
    airflow,
  };
  next = markTaskCompleted(
    next,
    'adjust-airflow',
    `Airflow damper set to ${airflow}. Use Low to cool down or Medium to hold steady heat.`
  );
  return next;
}

export function onVentHeat(state: CampProgressState): CampProgressState {
  const nextTemp = Math.max(AMBIENT_TEMP, state.hearthTemp - 55);
  return {
    ...state,
    hearthTemp: nextTemp,
    overheated: nextTemp >= OVERHEAT_TEMP,
    fieldNote:
      nextTemp < OVERHEAT_TEMP
        ? 'Vented excess heat. Guide the needle back into the marked band.'
        : state.fieldNote,
  };
}

export function onConfirmSteadyHearth(state: CampProgressState): CampProgressState {
  if (!isTaskCompleted(state, 'hold-band-10s')) {
    return state;
  }
  return markTaskCompleted(
    state,
    'confirm-steady',
    'Steady hearth confirmed! Visit the Gear Bench to power the water pump.'
  );
}

export function onUpdateGearFrame(
  state: CampProgressState,
  patch: Partial<GearFrameConfig>
): CampProgressState {
  const gearFrame: GearFrameConfig = { ...state.gearFrame, ...patch };
  const result = evaluateGearTrain(gearFrame);

  let next: CampProgressState = {
    ...state,
    gearFrame,
    waterPumpPowered: result.isPowered,
  };

  if (gearFrame.slot1 === 12) {
    next = markTaskCompleted(next, 'fit-driver-12t');
  }
  if (gearFrame.slot2 === 24) {
    next = markTaskCompleted(next, 'fit-middle-24t');
  }
  if (gearFrame.slot3Optional === null && gearFrame.slot2 !== null && gearFrame.slot4Output !== null) {
    next = markTaskCompleted(next, 'clear-optional-slot');
  }
  if (gearFrame.slot4Output === 36) {
    next = markTaskCompleted(next, 'fit-output-36t');
  }
  if (gearFrame.wireConnected) {
    next = markTaskCompleted(next, 'connect-pump-wire');
  }
  if (result.isPowered) {
    next = markTaskCompleted(
      next,
      'power-water-pump',
      'Water pump powered at 20 RPM in the original CW direction!'
    );
  } else if (result.failureReason) {
    next = { ...next, fieldNote: result.failureReason };
  }

  return next;
}

/**
 * Advances gradual fuel burn, hearth temperature, target-band 10s hold timer,
 * and overheat / out-of-fuel recovery states.
 */
export function stepHearthSimulation(
  state: CampProgressState,
  dtSeconds: number
): CampProgressState {
  if (dtSeconds <= 0) return state;

  let { hopperCharcoal, hearthLit, hearthTemp, steadyHoldSeconds, overheated, outOfFuel } = state;

  if (hearthLit && hopperCharcoal > 0) {
    const burnRate =
      state.airflow === 'low' ? 0.6 : state.airflow === 'medium' ? 1.1 : 1.9;
    const equilibriumTemp =
      state.airflow === 'low' ? 190 : state.airflow === 'medium' ? 280 : 385;

    hopperCharcoal = Math.max(0, hopperCharcoal - burnRate * dtSeconds);
    const tempRate = state.airflow === 'low' ? 28 : 22;
    if (hearthTemp < equilibriumTemp) {
      hearthTemp = Math.min(equilibriumTemp, hearthTemp + tempRate * dtSeconds);
    } else if (hearthTemp > equilibriumTemp) {
      hearthTemp = Math.max(equilibriumTemp, hearthTemp - tempRate * dtSeconds);
    }

    if (hopperCharcoal <= 0) {
      hearthLit = false;
      outOfFuel = true;
    }
  } else {
    // Cool gradually toward ambient when unlit or out of fuel
    hearthTemp = Math.max(AMBIENT_TEMP, hearthTemp - 30 * dtSeconds);
  }

  overheated = hearthTemp >= OVERHEAT_TEMP;
  const inBand = hearthLit && hearthTemp >= TARGET_BAND_MIN && hearthTemp <= TARGET_BAND_MAX;

  let next: CampProgressState = {
    ...state,
    hopperCharcoal,
    hearthLit,
    hearthTemp,
    overheated,
    outOfFuel,
  };

  if (inBand) {
    next = markTaskCompleted(next, 'enter-band');
    steadyHoldSeconds = Math.min(
      STEADY_HOLD_TARGET_SECONDS,
      steadyHoldSeconds + dtSeconds
    );
    next.steadyHoldSeconds = steadyHoldSeconds;
    if (steadyHoldSeconds >= STEADY_HOLD_TARGET_SECONDS) {
      next = markTaskCompleted(
        next,
        'hold-band-10s',
        'Held steady heat for 10 seconds! Open the Hearth to confirm steady heat.'
      );
    }
  }

  return next;
}
