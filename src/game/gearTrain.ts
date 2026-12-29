export type GearTeeth = 12 | 18 | 24 | 36;
export type GearDirection = 'CW' | 'CCW';

export interface GearFrameConfig {
  /** Slot 1: Driver gear (12T at 60 RPM CW) */
  slot1: GearTeeth | null;
  /** Slot 2: Middle gear */
  slot2: GearTeeth | null;
  /** Slot 3: Optional idler slot (leave empty for 3-gear CW output) */
  slot3Optional: GearTeeth | null;
  /** Slot 4: Output pump gear */
  slot4Output: GearTeeth | null;
  /** Whether the pump drive wire is fitted */
  wireConnected: boolean;
}

export interface EvaluatedGear {
  slotIndex: 0 | 1 | 2 | 3;
  teeth: GearTeeth;
  rpm: number;
  direction: GearDirection;
}

export interface GearTrainResult {
  gears: EvaluatedGear[];
  outputRpm: number;
  outputDirection: GearDirection | null;
  isPowered: boolean;
  failureReason: string | null;
}

export const DRIVER_RPM = 60;
export const TARGET_PUMP_RPM = 20;
export const TARGET_PUMP_DIRECTION: GearDirection = 'CW';
export const AVAILABLE_GEARS: readonly GearTeeth[] = [12, 18, 24, 36] as const;

export function createInitialGearFrame(): GearFrameConfig {
  return {
    slot1: 12,
    slot2: null,
    slot3Optional: null,
    slot4Output: null,
    wireConnected: false,
  };
}

/**
 * Evaluates a 4-slot gear frame (with slot3Optional as an optional idler slot).
 * A 12T driver (60 RPM CW) -> 24T middle (30 RPM CCW) -> [empty optional] -> 36T output
 * produces 20 RPM CW (original direction).
 */
export function evaluateGearTrain(config: GearFrameConfig): GearTrainResult {
  if (!config.slot1) {
    return {
      gears: [],
      outputRpm: 0,
      outputDirection: null,
      isPowered: false,
      failureReason: 'Missing driver gear: fit a 12-tooth driver gear in Slot 1 to start the train.',
    };
  }

  const gears: EvaluatedGear[] = [
    { slotIndex: 0, teeth: config.slot1, rpm: DRIVER_RPM, direction: 'CW' },
  ];

  if (!config.slot2) {
    return {
      gears,
      outputRpm: 0,
      outputDirection: null,
      isPowered: false,
      failureReason: 'Broken gear train: Slot 2 (Middle) is empty, so motion cannot reach the output shaft.',
    };
  }

  const slot2Rpm = (DRIVER_RPM * config.slot1) / config.slot2;
  gears.push({
    slotIndex: 1,
    teeth: config.slot2,
    rpm: slot2Rpm,
    direction: 'CCW',
  });

  let prevTeeth: GearTeeth = config.slot2;
  let prevRpm = slot2Rpm;
  let prevDir: GearDirection = 'CCW';

  if (config.slot3Optional) {
    const slot3Rpm = (prevRpm * prevTeeth) / config.slot3Optional;
    const slot3Dir: GearDirection = 'CW';
    gears.push({
      slotIndex: 2,
      teeth: config.slot3Optional,
      rpm: slot3Rpm,
      direction: slot3Dir,
    });
    prevTeeth = config.slot3Optional;
    prevRpm = slot3Rpm;
    prevDir = slot3Dir;
  }

  if (!config.slot4Output) {
    return {
      gears,
      outputRpm: 0,
      outputDirection: null,
      isPowered: false,
      failureReason: 'Missing output gear: fit a 36-tooth gear in Slot 4 to drive the water pump.',
    };
  }

  const outputRpm = Number(((prevRpm * prevTeeth) / config.slot4Output).toFixed(2));
  const outputDirection: GearDirection = prevDir === 'CW' ? 'CCW' : 'CW';
  gears.push({
    slotIndex: 3,
    teeth: config.slot4Output,
    rpm: outputRpm,
    direction: outputDirection,
  });

  if (!config.wireConnected) {
    return {
      gears,
      outputRpm,
      outputDirection,
      isPowered: false,
      failureReason: 'Pump drive wire not fitted: connect the wire to transfer power to the water pump.',
    };
  }

  if (outputDirection !== TARGET_PUMP_DIRECTION) {
    return {
      gears,
      outputRpm,
      outputDirection,
      isPowered: false,
      failureReason:
        'Reversed direction: the extra gear in the optional Slot 3 flips the output to CCW. Leave Slot 3 empty to keep the original CW direction.',
    };
  }

  if (Math.abs(outputRpm - TARGET_PUMP_RPM) > 0.01) {
    return {
      gears,
      outputRpm,
      outputDirection,
      isPowered: false,
      failureReason: `Wrong output speed: got ${outputRpm} RPM, but the water pump needs exactly ${TARGET_PUMP_RPM} RPM (use a 12T driver and 36T output gear).`,
    };
  }

  return {
    gears,
    outputRpm,
    outputDirection,
    isPowered: true,
    failureReason: null,
  };
}
