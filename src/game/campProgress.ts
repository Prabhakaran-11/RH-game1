import {
  GearFrameConfig,
  createInitialGearFrame,
  evaluateGearTrain,
} from './gearTrain';
import {
  FOOTHILL_FORGE_PRESSURE_KPA,
  antoineBoilingPointC,
  antoineVaporPressureKpa,
  elevationFromPressureIsa,
} from './hypsometry';
import {
  PracticalExamReport,
  evaluatePracticalExam,
} from './practicalExam';
import {
  CalibrationBath,
  ThermometerCalibrationState,
  createInitialThermometerState,
  evaluateCalibration,
  stepProbeDelay,
} from './thermometerCalibration';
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
  | 'power-water-pump'
  | 'inspect-water-tank'
  | 'open-fill-valve'
  | 'fill-boiling-tube'
  | 'inspect-boiling-tubes'
  | 'stabilize-boiling'
  | 'record-boil-reading'
  | 'visit-thermometer'
  | 'read-hypsometer-note'
  | 'test-ice-bath'
  | 'adjust-zero'
  | 'test-hot-ref'
  | 'adjust-scale'
  | 'verify-calibration-tolerance'
  | 'accept-calibration'
  | 'collect-reading-1'
  | 'collect-reading-2'
  | 'collect-reading-3'
  | 'open-survey-notebook'
  | 'calc-mean-temp'
  | 'convert-antoine-pressure'
  | 'estimate-isa-elevation'
  | 'verify-notebook-steps'
  | 'submit-camp-survey'
  | 'exam-prepare-fuel'
  | 'exam-stabilize-heat'
  | 'exam-run-pump'
  | 'exam-calibrate-probe'
  | 'exam-fresh-boil'
  | 'exam-submit-elevation';

export interface SurveyNotebookState {
  meanTempC: number | null;
  computedPressureKpa: number | null;
  estimatedElevationM: number | null;
  stepsVerified: boolean;
  surveySubmitted: boolean;
}

export type TubeId = 'tube-1' | 'tube-2' | 'tube-3';

export interface BoilingTubeState {
  id: TubeId;
  label: string;
  valveOpen: boolean;
  waterMl: number;
  tempC: number;
  boilingStableSeconds: number;
  isStabilized: boolean;
  recordedReadingC: number | null;
}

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
  waterTankMl: number;
  pressureKpa: number;
  boilingTubes: BoilingTubeState[];
  thermometer: ThermometerCalibrationState;
  notebook: SurveyNotebookState;
  examReport: PracticalExamReport | null;
  highRidgeUnlocked: boolean;
  fieldNote: string;
}

export const INITIAL_BIN_CHARCOAL = 100;
export const INITIAL_BAG_CHARCOAL = 20;
export const CHARCOAL_COLLECT_AMOUNT = 20;
export const HOPPER_MAX_CHARCOAL = 40;
export const INITIAL_WATER_TANK_ML = 3000;
export const TUBE_MAX_ML = 500;
export const PUMP_FLOW_ML_PER_SEC = 120;
export const BOIL_STABILIZE_SECONDS = 3;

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
      { id: 'inspect-water-tank', number: 22, label: 'Inspect the Water Tank', completed: false },
      { id: 'open-fill-valve', number: 23, label: 'Open a tube fill valve', completed: false },
      { id: 'fill-boiling-tube', number: 24, label: 'Fill a vented boiling tube', completed: false },
      { id: 'inspect-boiling-tubes', number: 25, label: 'Inspect the Boiling Tubes', completed: false },
      { id: 'stabilize-boiling', number: 26, label: 'Stabilize boiling in a tube', completed: false },
      { id: 'record-boil-reading', number: 27, label: 'Record boiling-point reading', completed: false },
      { id: 'visit-thermometer', number: 28, label: 'Visit the Thermometer', completed: false },
      { id: 'read-hypsometer-note', number: 29, label: 'Read hypsometer principle', completed: false },
      { id: 'test-ice-bath', number: 30, label: 'Test probe in Ice Bath (0°C)', completed: false },
      { id: 'adjust-zero', number: 31, label: 'Adjust Zero offset', completed: false },
      { id: 'test-hot-ref', number: 32, label: 'Test probe in Hot Ref (100°C)', completed: false },
      { id: 'adjust-scale', number: 33, label: 'Adjust Scale factor', completed: false },
      { id: 'verify-calibration-tolerance', number: 34, label: 'Get both within ±0.3°C', completed: false },
      { id: 'accept-calibration', number: 35, label: 'Accept calibration', completed: false },
      { id: 'collect-reading-1', number: 36, label: 'Collect 1st stable reading', completed: false },
      { id: 'collect-reading-2', number: 37, label: 'Collect 2nd stable reading', completed: false },
      { id: 'collect-reading-3', number: 38, label: 'Collect 3rd stable reading', completed: false },
      { id: 'open-survey-notebook', number: 39, label: 'Open Survey Notebook', completed: false },
      { id: 'calc-mean-temp', number: 40, label: 'Calculate mean boiling temp', completed: false },
      { id: 'convert-antoine-pressure', number: 41, label: 'Convert mean to pressure (kPa)', completed: false },
      { id: 'estimate-isa-elevation', number: 42, label: 'Estimate elevation (ISA)', completed: false },
      { id: 'verify-notebook-steps', number: 43, label: 'Review notebook steps & units', completed: false },
      { id: 'submit-camp-survey', number: 44, label: 'Submit Foothill Forge survey', completed: false },
      { id: 'exam-prepare-fuel', number: 45, label: 'Exam: Prepare fuel', completed: false },
      { id: 'exam-stabilize-heat', number: 46, label: 'Exam: Stabilize heat', completed: false },
      { id: 'exam-run-pump', number: 47, label: 'Exam: Run water pump', completed: false },
      { id: 'exam-calibrate-probe', number: 48, label: 'Exam: Calibrate probe', completed: false },
      { id: 'exam-fresh-boil', number: 49, label: 'Exam: Record fresh boil', completed: false },
      { id: 'exam-submit-elevation', number: 50, label: 'Exam: Submit elevation', completed: false },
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
    waterTankMl: INITIAL_WATER_TANK_ML,
    pressureKpa: FOOTHILL_FORGE_PRESSURE_KPA,
    boilingTubes: [
      {
        id: 'tube-1',
        label: 'Tube 1',
        valveOpen: false,
        waterMl: 0,
        tempC: AMBIENT_TEMP,
        boilingStableSeconds: 0,
        isStabilized: false,
        recordedReadingC: null,
      },
      {
        id: 'tube-2',
        label: 'Tube 2',
        valveOpen: false,
        waterMl: 0,
        tempC: AMBIENT_TEMP,
        boilingStableSeconds: 0,
        isStabilized: false,
        recordedReadingC: null,
      },
      {
        id: 'tube-3',
        label: 'Tube 3',
        valveOpen: false,
        waterMl: 0,
        tempC: AMBIENT_TEMP,
        boilingStableSeconds: 0,
        isStabilized: false,
        recordedReadingC: null,
      },
    ],
    thermometer: createInitialThermometerState(),
    notebook: {
      meanTempC: null,
      computedPressureKpa: null,
      estimatedElevationM: null,
      stepsVerified: false,
      surveySubmitted: false,
    },
    examReport: null,
    highRidgeUnlocked: false,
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
    let next = markTaskCompleted(
      state,
      'visit-desk',
      'At the Survey Desk. Read the assignment or use the Survey Notebook to compute elevation.'
    );
    const readingsCount = next.boilingTubes.filter((t) => t.recordedReadingC !== null).length;
    if (readingsCount > 0) {
      next = markTaskCompleted(next, 'open-survey-notebook');
    }
    return next;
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
  if (stationId === 'water-tank') {
    return markTaskCompleted(
      state,
      'inspect-water-tank',
      '3000 mL meltwater tank ready. Open a tube fill valve while the pump is powered to draw water.'
    );
  }
  if (stationId === 'boiling-tube') {
    return markTaskCompleted(
      state,
      'inspect-boiling-tubes',
      'Three vented boiling tubes. Fill a tube with water, wait for boiling to stabilize, then record the temperature.'
    );
  }
  if (stationId === 'thermometer') {
    return markTaskCompleted(
      state,
      'visit-thermometer',
      'At the Thermometer. Calibrate zero and scale using the Ice Bath (0.0°C) and Hot Reference (100.0°C).'
    );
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

export function onToggleTubeValve(
  state: CampProgressState,
  tubeId: TubeId
): CampProgressState {
  const boilingTubes = state.boilingTubes.map((t) =>
    t.id === tubeId ? { ...t, valveOpen: !t.valveOpen } : t
  );
  const opened = boilingTubes.find((t) => t.id === tubeId)?.valveOpen ?? false;
  let next: CampProgressState = { ...state, boilingTubes };
  if (opened) {
    next = markTaskCompleted(
      next,
      'open-fill-valve',
      state.waterPumpPowered
        ? 'Fill valve opened — powered pump is drawing water from the 3000 mL tank.'
        : 'Fill valve opened, but the water pump is not powered yet (20 RPM CW at Gear Bench).'
    );
  }
  return next;
}

export function onRecordTubeReading(
  state: CampProgressState,
  tubeId: TubeId
): CampProgressState {
  const tube = state.boilingTubes.find((t) => t.id === tubeId);
  if (!tube) return state;

  if (tube.waterMl <= 0) {
    return {
      ...state,
      fieldNote: `Cannot record ${tube.label}: tube is empty. Fill it with water first.`,
    };
  }
  if (!tube.isStabilized) {
    return {
      ...state,
      fieldNote: `Cannot record ${tube.label}: boiling has not stabilized yet. Keep the hearth lit until stable.`,
    };
  }

  // Keep full floating-point precision until display
  const reading = tube.tempC;
  let next: CampProgressState = {
    ...state,
    boilingTubes: state.boilingTubes.map((t) =>
      t.id === tubeId ? { ...t, recordedReadingC: reading } : t
    ),
  };
  next = markTaskCompleted(
    next,
    'record-boil-reading',
    `Recorded ${reading.toFixed(2)}°C from ${tube.label} at ${state.pressureKpa.toFixed(2)} kPa.`
  );
  const count = next.boilingTubes.filter((t) => t.recordedReadingC !== null).length;
  if (count >= 1) next = markTaskCompleted(next, 'collect-reading-1');
  if (count >= 2) next = markTaskCompleted(next, 'collect-reading-2');
  if (count >= 3) next = markTaskCompleted(next, 'collect-reading-3');
  return next;
}

export function onCalculateMeanTemp(state: CampProgressState): CampProgressState {
  const readings = state.boilingTubes
    .map((t) => t.recordedReadingC)
    .filter((v): v is number => v !== null);
  if (readings.length < 3) {
    return {
      ...state,
      fieldNote: `Need 3 stable readings before calculating the mean (currently ${readings.length}/3).`,
    };
  }
  const meanTempC = readings.reduce((sum, v) => sum + v, 0) / readings.length;
  let next: CampProgressState = {
    ...state,
    notebook: { ...state.notebook, meanTempC },
  };
  next = markTaskCompleted(next, 'open-survey-notebook');
  next = markTaskCompleted(
    next,
    'calc-mean-temp',
    `Mean boiling temperature calculated: ${meanTempC.toFixed(2)}°C.`
  );
  return next;
}

export function onConvertMeanToPressure(state: CampProgressState): CampProgressState {
  if (state.notebook.meanTempC === null) return state;
  const computedPressureKpa = antoineVaporPressureKpa(state.notebook.meanTempC);
  let next: CampProgressState = {
    ...state,
    notebook: { ...state.notebook, computedPressureKpa },
  };
  next = markTaskCompleted(
    next,
    'convert-antoine-pressure',
    `Converted mean boiling point to pressure: ${computedPressureKpa.toFixed(2)} kPa.`
  );
  return next;
}

export function onEstimateIsaElevation(state: CampProgressState): CampProgressState {
  if (state.notebook.computedPressureKpa === null) return state;
  const estimatedElevationM = elevationFromPressureIsa(
    state.notebook.computedPressureKpa
  );
  let next: CampProgressState = {
    ...state,
    notebook: { ...state.notebook, estimatedElevationM },
  };
  next = markTaskCompleted(
    next,
    'estimate-isa-elevation',
    `Estimated camp elevation: ${Math.round(estimatedElevationM)} m above sea level.`
  );
  return next;
}

export function onVerifyNotebookSteps(state: CampProgressState): CampProgressState {
  if (state.notebook.estimatedElevationM === null) return state;
  let next: CampProgressState = {
    ...state,
    notebook: { ...state.notebook, stepsVerified: true },
  };
  next = markTaskCompleted(
    next,
    'verify-notebook-steps',
    'All notebook steps and units verified. Ready to submit the Foothill Forge survey.'
  );
  return next;
}

export function onSubmitCampSurvey(state: CampProgressState): CampProgressState {
  if (!state.notebook.stepsVerified || state.notebook.estimatedElevationM === null) {
    return state;
  }
  let next: CampProgressState = {
    ...state,
    notebook: { ...state.notebook, surveySubmitted: true },
  };
  next = markTaskCompleted(
    next,
    'submit-camp-survey',
    `Foothill Forge survey submitted (${Math.round(state.notebook.estimatedElevationM)} m)! Grade your Practical Exam next.`
  );
  return next;
}

export function onGradePracticalExam(state: CampProgressState): CampProgressState {
  const report = evaluatePracticalExam(state);
  let next: CampProgressState = {
    ...state,
    examReport: report,
    highRidgeUnlocked: state.highRidgeUnlocked || report.allPassed,
  };

  for (const step of report.steps) {
    if (step.passed) {
      next = markTaskCompleted(next, step.id);
    }
  }

  if (report.allPassed) {
    next = {
      ...next,
      fieldNote: `Practical Exam passed! Score: ${report.totalScore}/100 (${report.stars}★). High Ridge Hearth is now unlocked on the Survey Map!`,
    };
  } else {
    const missed = report.missedSteps.map((s) => s.label).join(', ');
    next = {
      ...next,
      fieldNote: `Practical Exam incomplete (${report.totalScore}/100). Retry missed steps: ${missed}.`,
    };
  }

  return next;
}

export function onRetryMissedExamSteps(state: CampProgressState): CampProgressState {
  if (!state.examReport) return state;
  const missed = state.examReport.missedSteps.map((s) => s.label).join(', ');
  return {
    ...state,
    examReport: null,
    fieldNote: missed
      ? `Retrying missed exam steps: ${missed}. Fix them at their stations and grade again.`
      : state.fieldNote,
  };
}

export function onReadHypsometerPrinciple(state: CampProgressState): CampProgressState {
  return markTaskCompleted(
    state,
    'read-hypsometer-note',
    'A hypsometer uses the boiling temperature of water to estimate mountain elevation.'
  );
}

export function onSelectCalibrationBath(
  state: CampProgressState,
  bath: CalibrationBath
): CampProgressState {
  let next: CampProgressState = {
    ...state,
    thermometer: {
      ...state.thermometer,
      activeBath: bath,
    },
  };
  if (bath === 'ice-bath') {
    next = markTaskCompleted(
      next,
      'test-ice-bath',
      'Probe placed in Ice Bath (0.0°C). Wait for the thermal delay to settle, then adjust Zero offset.'
    );
  } else if (bath === 'hot-ref') {
    next = markTaskCompleted(
      next,
      'test-hot-ref',
      'Probe placed in Hot Reference (100.0°C). Adjust Scale factor until within ±0.3°C.'
    );
  }
  return next;
}

export function onAdjustZeroOffset(
  state: CampProgressState,
  zeroOffset: number
): CampProgressState {
  const thermometer: ThermometerCalibrationState = {
    ...state.thermometer,
    zeroOffset: Number(zeroOffset.toFixed(2)),
  };
  let next: CampProgressState = { ...state, thermometer };
  next = markTaskCompleted(next, 'adjust-zero');
  if (evaluateCalibration(thermometer).withinTolerance) {
    next = markTaskCompleted(next, 'verify-calibration-tolerance');
  }
  return next;
}

export function onAdjustScaleFactor(
  state: CampProgressState,
  scaleFactor: number
): CampProgressState {
  const thermometer: ThermometerCalibrationState = {
    ...state.thermometer,
    scaleFactor: Number(scaleFactor.toFixed(3)),
  };
  let next: CampProgressState = { ...state, thermometer };
  next = markTaskCompleted(next, 'adjust-scale');
  if (evaluateCalibration(thermometer).withinTolerance) {
    next = markTaskCompleted(next, 'verify-calibration-tolerance');
  }
  return next;
}

export function onAcceptCalibration(state: CampProgressState): CampProgressState {
  const check = evaluateCalibration(state.thermometer);
  if (!check.withinTolerance) {
    return {
      ...state,
      fieldNote:
        'Calibration rejected: both Ice Bath (0.0°C) and Hot Reference (100.0°C) corrected readings must stay within ±0.3°C.',
    };
  }
  let next: CampProgressState = {
    ...state,
    thermometer: {
      ...state.thermometer,
      calibrated: true,
    },
  };
  next = markTaskCompleted(next, 'verify-calibration-tolerance');
  next = markTaskCompleted(
    next,
    'accept-calibration',
    'Thermometer calibrated! Both reference readings are within ±0.3°C.'
  );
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

  // Pump water from the 3000 mL tank into vented tubes with open fill valves,
  // and heat filled tubes toward the Antoine boiling point.
  const boilingPointC = antoineBoilingPointC(next.pressureKpa);
  let waterTankMl = next.waterTankMl;
  let filledAnyTube = false;
  let stabilizedAnyTube = false;

  const updatedTubes = next.boilingTubes.map((tube) => {
    let waterMl = tube.waterMl;
    let tempC = tube.tempC;
    let boilingStableSeconds = tube.boilingStableSeconds;
    let isStabilized = tube.isStabilized;

    if (next.waterPumpPowered && tube.valveOpen && waterTankMl > 0 && waterMl < TUBE_MAX_ML) {
      const flow = Math.min(
        PUMP_FLOW_ML_PER_SEC * dtSeconds,
        TUBE_MAX_ML - waterMl,
        waterTankMl
      );
      waterMl += flow;
      waterTankMl -= flow;
    }

    if (waterMl >= 100) {
      filledAnyTube = true;
    }

    if (waterMl > 0 && next.hearthLit && next.hearthTemp >= 120) {
      const heatRate = next.hearthTemp >= TARGET_BAND_MIN ? 22 : 12;
      tempC = Math.min(boilingPointC, tempC + heatRate * dtSeconds);
      if (tempC >= boilingPointC - 0.15) {
        boilingStableSeconds = Math.min(
          BOIL_STABILIZE_SECONDS,
          boilingStableSeconds + dtSeconds
        );
        if (boilingStableSeconds >= BOIL_STABILIZE_SECONDS) {
          isStabilized = true;
          stabilizedAnyTube = true;
        }
      }
    } else {
      tempC = Math.max(AMBIENT_TEMP, tempC - 10 * dtSeconds);
      boilingStableSeconds = 0;
      isStabilized = false;
    }

    return {
      ...tube,
      waterMl,
      tempC,
      boilingStableSeconds,
      isStabilized,
    };
  });

  next = {
    ...next,
    waterTankMl,
    boilingTubes: updatedTubes,
    thermometer: stepProbeDelay(next.thermometer, dtSeconds),
  };

  if (filledAnyTube) {
    next = markTaskCompleted(next, 'fill-boiling-tube');
  }
  if (stabilizedAnyTube) {
    next = markTaskCompleted(
      next,
      'stabilize-boiling',
      `Boiling stabilized near ${boilingPointC.toFixed(1)}°C! Record your reading at the Boiling Tubes.`
    );
  }

  return next;
}
