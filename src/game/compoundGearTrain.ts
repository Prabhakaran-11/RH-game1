import { GearDirection } from './gearTrain';

export type RidgeGearTeeth = 12 | 18 | 24 | 36 | 48 | 60;

export interface SixSlotGearConfig {
  /** Stage 1 Slot 1: Driver gear (60 RPM CW) */
  slot1Stage1Driver: RidgeGearTeeth | null;
  /** Stage 1 Slot 2: Optional idler */
  slot2Stage1Idler: RidgeGearTeeth | null;
  /** Stage 1 Slot 3: Stage 1 Output (shares shaft with Slot 4) */
  slot3Stage1Output: RidgeGearTeeth | null;
  /** Stage 2 Slot 4: Stage 2 Driver (mounted on SAME shaft as Slot 3) */
  slot4Stage2Driver: RidgeGearTeeth | null;
  /** Stage 2 Slot 5: Optional idler */
  slot5Stage2Idler: RidgeGearTeeth | null;
  /** Stage 2 Slot 6: Final Output gear driving the Ridge Water Pump */
  slot6Stage2Output: RidgeGearTeeth | null;
  /** Whether cold-weather gear oil has been applied */
  lubricated: boolean;
}

export interface CompoundGearEvaluation {
  stage1Rpm: number;
  stage1Direction: GearDirection | null;
  outputRpm: number;
  outputDirection: GearDirection | null;
  torqueMultiplier: number;
  outputTorqueNm: number;
  lubricationEfficiency: number;
  isValidForPump: boolean;
  failureReason: string | null;
}

export const RIDGE_DRIVER_RPM = 60;
export const RIDGE_INPUT_TORQUE_NM = 10;
export const RIDGE_TARGET_RPM = 16;
export const RIDGE_TARGET_DIRECTION: GearDirection = 'CW';
export const RIDGE_AVAILABLE_GEARS: readonly RidgeGearTeeth[] = [
  12, 18, 24, 36, 48, 60,
] as const;

export function createInitialSixSlotConfig(): SixSlotGearConfig {
  return {
    slot1Stage1Driver: 24,
    slot2Stage1Idler: null,
    slot3Stage1Output: null,
    slot4Stage2Driver: null,
    slot5Stage2Idler: null,
    slot6Stage2Output: null,
    lubricated: false,
  };
}

/**
 * Evaluates a 6-slot, two-stage compound gear bench where Slot 3 (Stage 1 output)
 * and Slot 4 (Stage 2 driver) are mounted on the same shaft.
 * 24T -> 36T (shared shaft) 24T -> 60T turns 60 RPM CW into 16 RPM CW (3.75x torque).
 */
export function evaluateCompoundGearTrain(
  config: SixSlotGearConfig
): CompoundGearEvaluation {
  const lubricationEfficiency = config.lubricated ? 0.95 : 0.65;

  if (!config.slot1Stage1Driver) {
    return {
      stage1Rpm: 0,
      stage1Direction: null,
      outputRpm: 0,
      outputDirection: null,
      torqueMultiplier: 0,
      outputTorqueNm: 0,
      lubricationEfficiency,
      isValidForPump: false,
      failureReason: 'Missing Stage 1 driver in Slot 1 (fit a 24T gear).',
    };
  }

  if (!config.slot3Stage1Output) {
    return {
      stage1Rpm: 0,
      stage1Direction: null,
      outputRpm: 0,
      outputDirection: null,
      torqueMultiplier: 0,
      outputTorqueNm: 0,
      lubricationEfficiency,
      isValidForPump: false,
      failureReason: 'Missing Stage 1 output gear in Slot 3 (fit a 36T gear).',
    };
  }

  // Stage 1 speed & direction (Slot 2 idler flips direction if present)
  const stage1Rpm =
    (RIDGE_DRIVER_RPM * config.slot1Stage1Driver) / config.slot3Stage1Output;
  const stage1Direction: GearDirection = config.slot2Stage1Idler ? 'CW' : 'CCW';
  const stage1TorqueMult = config.slot3Stage1Output / config.slot1Stage1Driver;

  // Shared shaft: Slot 4 (Stage 2 driver) rotates at identical RPM and direction as Slot 3
  if (!config.slot4Stage2Driver) {
    return {
      stage1Rpm: Number(stage1Rpm.toFixed(2)),
      stage1Direction,
      outputRpm: 0,
      outputDirection: null,
      torqueMultiplier: Number(stage1TorqueMult.toFixed(2)),
      outputTorqueNm: 0,
      lubricationEfficiency,
      isValidForPump: false,
      failureReason:
        'Missing Stage 2 driver in Slot 4 on the shared shaft (fit a 24T gear).',
    };
  }

  if (!config.slot6Stage2Output) {
    return {
      stage1Rpm: Number(stage1Rpm.toFixed(2)),
      stage1Direction,
      outputRpm: 0,
      outputDirection: null,
      torqueMultiplier: Number(stage1TorqueMult.toFixed(2)),
      outputTorqueNm: 0,
      lubricationEfficiency,
      isValidForPump: false,
      failureReason: 'Missing Stage 2 output gear in Slot 6 (fit a 60T gear).',
    };
  }

  const outputRpm = Number(
    ((stage1Rpm * config.slot4Stage2Driver) / config.slot6Stage2Output).toFixed(2)
  );
  // One mesh flips direction; optional Slot 5 idler flips it again
  const stage2Flips = config.slot5Stage2Idler ? 2 : 1;
  const outputDirection: GearDirection =
    stage2Flips % 2 === 1
      ? stage1Direction === 'CW'
        ? 'CCW'
        : 'CW'
      : stage1Direction;

  const stage2TorqueMult = config.slot6Stage2Output / config.slot4Stage2Driver;
  const torqueMultiplier = Number((stage1TorqueMult * stage2TorqueMult).toFixed(2));
  const outputTorqueNm = Number(
    (RIDGE_INPUT_TORQUE_NM * torqueMultiplier * lubricationEfficiency).toFixed(2)
  );

  if (outputDirection !== RIDGE_TARGET_DIRECTION) {
    return {
      stage1Rpm: Number(stage1Rpm.toFixed(2)),
      stage1Direction,
      outputRpm,
      outputDirection,
      torqueMultiplier,
      outputTorqueNm,
      lubricationEfficiency,
      isValidForPump: false,
      failureReason:
        'Reversed output direction: got CCW. Keep optional idler slots empty so the two linked stages restore the original CW direction.',
    };
  }

  if (Math.abs(outputRpm - RIDGE_TARGET_RPM) > 0.01) {
    return {
      stage1Rpm: Number(stage1Rpm.toFixed(2)),
      stage1Direction,
      outputRpm,
      outputDirection,
      torqueMultiplier,
      outputTorqueNm,
      lubricationEfficiency,
      isValidForPump: false,
      failureReason: `Wrong output speed: got ${outputRpm} RPM, but the ridge pump needs exactly ${RIDGE_TARGET_RPM} RPM (24T→36T linked to 24T→60T).`,
    };
  }

  if (!config.lubricated) {
    return {
      stage1Rpm: Number(stage1Rpm.toFixed(2)),
      stage1Direction,
      outputRpm,
      outputDirection,
      torqueMultiplier,
      outputTorqueNm,
      lubricationEfficiency,
      isValidForPump: false,
      failureReason:
        'Cold bearings unlubricated (65% efficiency). Apply cold-weather gear oil before starting the pump.',
    };
  }

  return {
    stage1Rpm: Number(stage1Rpm.toFixed(2)),
    stage1Direction,
    outputRpm,
    outputDirection,
    torqueMultiplier,
    outputTorqueNm,
    lubricationEfficiency,
    isValidForPump: true,
    failureReason: null,
  };
}
