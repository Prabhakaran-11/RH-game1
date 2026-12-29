import { describe, expect, it } from 'vitest';
import {
  createInitialSixSlotConfig,
  evaluateCompoundGearTrain,
} from './compoundGearTrain';

describe('compoundGearTrain', () => {
  it('turns 60 RPM CW into 16 RPM CW with 24T->36T linked on the same shaft to 24T->60T', () => {
    const result = evaluateCompoundGearTrain({
      slot1Stage1Driver: 24,
      slot2Stage1Idler: null,
      slot3Stage1Output: 36,
      slot4Stage2Driver: 24,
      slot5Stage2Idler: null,
      slot6Stage2Output: 60,
      lubricated: true,
    });

    expect(result.stage1Rpm).toBe(40);
    expect(result.stage1Direction).toBe('CCW');
    expect(result.outputRpm).toBe(16);
    expect(result.outputDirection).toBe('CW');
    expect(result.torqueMultiplier).toBe(3.75);
    expect(result.lubricationEfficiency).toBe(0.95);
    expect(result.isValidForPump).toBe(true);
    expect(result.failureReason).toBeNull();
  });

  it('rejects unlubricated bearings, reversed direction, and incomplete shafts with clear reasons', () => {
    const missing = evaluateCompoundGearTrain(createInitialSixSlotConfig());
    expect(missing.isValidForPump).toBe(false);
    expect(missing.failureReason).toMatch(/Slot 3/i);

    const dry = evaluateCompoundGearTrain({
      slot1Stage1Driver: 24,
      slot2Stage1Idler: null,
      slot3Stage1Output: 36,
      slot4Stage2Driver: 24,
      slot5Stage2Idler: null,
      slot6Stage2Output: 60,
      lubricated: false,
    });
    expect(dry.isValidForPump).toBe(false);
    expect(dry.lubricationEfficiency).toBe(0.65);
    expect(dry.failureReason).toMatch(/unlubricated/i);

    const reversed = evaluateCompoundGearTrain({
      slot1Stage1Driver: 24,
      slot2Stage1Idler: 18,
      slot3Stage1Output: 36,
      slot4Stage2Driver: 24,
      slot5Stage2Idler: null,
      slot6Stage2Output: 60,
      lubricated: true,
    });
    expect(reversed.isValidForPump).toBe(false);
    expect(reversed.outputDirection).toBe('CCW');
    expect(reversed.failureReason).toMatch(/Reversed/i);
  });
});
