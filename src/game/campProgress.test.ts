import { describe, expect, it } from 'vitest';
import {
  CHARCOAL_COLLECT_AMOUNT,
  INITIAL_BAG_CHARCOAL,
  INITIAL_BIN_CHARCOAL,
  createInitialCampProgress,
  onCollectCharcoal,
  onOpenStation,
  onReadAssignment,
} from './campProgress';

describe('campProgress', () => {
  it('starts with 5 incomplete tasks, 100 bin charcoal, and 20 bag charcoal', () => {
    const state = createInitialCampProgress();
    expect(state.tasks).toHaveLength(5);
    expect(state.tasks.every((t) => !t.completed)).toBe(true);
    expect(state.binCharcoal).toBe(INITIAL_BIN_CHARCOAL);
    expect(state.bagCharcoal).toBe(INITIAL_BAG_CHARCOAL);
    expect(state.fieldNote.length).toBeGreaterThan(0);
  });

  it('completes each task 1 to 5 only when its specific action happens', () => {
    let state = createInitialCampProgress();

    // Unrelated station does not complete any task
    state = onOpenStation(state, 'gear-bench');
    expect(state.tasks.filter((t) => t.completed)).toHaveLength(0);

    // Task 1: Visit the Survey Desk
    state = onOpenStation(state, 'survey-desk');
    expect(state.tasks.find((t) => t.id === 'visit-desk')?.completed).toBe(true);
    expect(state.tasks.filter((t) => t.completed)).toHaveLength(1);

    // Task 2: Read the assignment
    state = onReadAssignment(state);
    expect(state.tasks.find((t) => t.id === 'read-assignment')?.completed).toBe(true);
    expect(state.tasks.filter((t) => t.completed)).toHaveLength(2);

    // Task 3: Inspect the Hearth
    state = onOpenStation(state, 'hearth');
    expect(state.tasks.find((t) => t.id === 'inspect-hearth')?.completed).toBe(true);
    expect(state.tasks.filter((t) => t.completed)).toHaveLength(3);

    // Task 4: Find the Fuel Bin
    state = onOpenStation(state, 'charcoal-bin');
    expect(state.tasks.find((t) => t.id === 'find-fuel-bin')?.completed).toBe(true);
    expect(state.tasks.filter((t) => t.completed)).toHaveLength(4);

    // Task 5: Collect Charcoal
    state = onCollectCharcoal(state);
    expect(state.tasks.find((t) => t.id === 'collect-charcoal')?.completed).toBe(true);
    expect(state.tasks.filter((t) => t.completed)).toHaveLength(5);
    expect(state.binCharcoal).toBe(INITIAL_BIN_CHARCOAL - CHARCOAL_COLLECT_AMOUNT);
    expect(state.bagCharcoal).toBe(INITIAL_BAG_CHARCOAL + CHARCOAL_COLLECT_AMOUNT);
  });

  it('prevents duplicate rewards when collecting charcoal or repeating actions', () => {
    let state = createInitialCampProgress();
    state = onCollectCharcoal(state);
    const binAfterFirst = state.binCharcoal;
    const bagAfterFirst = state.bagCharcoal;

    // Second collection attempt must not grant duplicate charcoal
    const afterSecond = onCollectCharcoal(state);
    expect(afterSecond.binCharcoal).toBe(binAfterFirst);
    expect(afterSecond.bagCharcoal).toBe(bagAfterFirst);
    expect(afterSecond).toBe(state);
  });
});
