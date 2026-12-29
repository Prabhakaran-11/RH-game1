import { describe, expect, it } from 'vitest';
import { createInitialGearFrame, evaluateGearTrain } from './gearTrain';

describe('gearTrain', () => {
  it('produces 20 RPM in the original CW direction for 12T driver -> 24T middle -> 36T output with optional slot empty', () => {
    const result = evaluateGearTrain({
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: true,
    });

    expect(result.isPowered).toBe(true);
    expect(result.outputRpm).toBe(20);
    expect(result.outputDirection).toBe('CW');
    expect(result.failureReason).toBeNull();
    expect(result.gears).toHaveLength(3);
  });

  it('explains why each failed arrangement fails', () => {
    // 1. Missing middle gear
    const missingMiddle = evaluateGearTrain(createInitialGearFrame());
    expect(missingMiddle.isPowered).toBe(false);
    expect(missingMiddle.failureReason).toMatch(/Slot 2.*empty/i);

    // 2. Missing output gear
    const missingOutput = evaluateGearTrain({
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: null,
      wireConnected: true,
    });
    expect(missingOutput.isPowered).toBe(false);
    expect(missingOutput.failureReason).toMatch(/Missing output gear/i);

    // 3. Disconnected pump wire
    const noWire = evaluateGearTrain({
      slot1: 12,
      slot2: 24,
      slot3Optional: null,
      slot4Output: 36,
      wireConnected: false,
    });
    expect(noWire.isPowered).toBe(false);
    expect(noWire.failureReason).toMatch(/wire not fitted/i);

    // 4. Optional slot filled -> reversed direction (CCW)
    const reversed = evaluateGearTrain({
      slot1: 12,
      slot2: 24,
      slot3Optional: 18,
      slot4Output: 36,
      wireConnected: true,
    });
    expect(reversed.isPowered).toBe(false);
    expect(reversed.outputDirection).toBe('CCW');
    expect(reversed.failureReason).toMatch(/Reversed direction/i);

    // 5. Wrong output speed (e.g. 24T output -> 30 RPM instead of 20 RPM)
    const wrongSpeed = evaluateGearTrain({
      slot1: 12,
      slot2: 18,
      slot3Optional: null,
      slot4Output: 24,
      wireConnected: true,
    });
    expect(wrongSpeed.isPowered).toBe(false);
    expect(wrongSpeed.outputRpm).toBe(30);
    expect(wrongSpeed.failureReason).toMatch(/Wrong output speed/i);
  });
});
