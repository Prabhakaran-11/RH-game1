import { StationId } from './workshopRenderer';

export type TaskId =
  | 'visit-desk'
  | 'read-assignment'
  | 'inspect-hearth'
  | 'find-fuel-bin'
  | 'collect-charcoal';

export interface SurveyTask {
  id: TaskId;
  number: 1 | 2 | 3 | 4 | 5;
  label: string;
  completed: boolean;
}

export interface CampProgressState {
  tasks: SurveyTask[];
  binCharcoal: number;
  bagCharcoal: number;
  fieldNote: string;
}

export const INITIAL_BIN_CHARCOAL = 100;
export const INITIAL_BAG_CHARCOAL = 20;
export const CHARCOAL_COLLECT_AMOUNT = 20;

export function createInitialCampProgress(): CampProgressState {
  return {
    tasks: [
      { id: 'visit-desk', number: 1, label: 'Visit the Survey Desk', completed: false },
      { id: 'read-assignment', number: 2, label: 'Read the assignment', completed: false },
      { id: 'inspect-hearth', number: 3, label: 'Inspect the Hearth', completed: false },
      { id: 'find-fuel-bin', number: 4, label: 'Find the Fuel Bin', completed: false },
      { id: 'collect-charcoal', number: 5, label: 'Collect Charcoal', completed: false },
    ],
    binCharcoal: INITIAL_BIN_CHARCOAL,
    bagCharcoal: INITIAL_BAG_CHARCOAL,
    fieldNote: 'Arrived at Foothill Forge. Visit the Survey Desk on the far right to review the commission.',
  };
}

function isTaskCompleted(state: CampProgressState, id: TaskId): boolean {
  return state.tasks.some((t) => t.id === id && t.completed);
}

function markTaskCompleted(
  state: CampProgressState,
  id: TaskId,
  fieldNote: string
): CampProgressState {
  if (isTaskCompleted(state, id)) {
    return state;
  }
  return {
    ...state,
    tasks: state.tasks.map((t) => (t.id === id ? { ...t, completed: true } : t)),
    fieldNote,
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
      'The stone hearth is built for steady heat, but the ember bed needs fresh charcoal.'
    );
  }
  if (stationId === 'charcoal-bin') {
    return markTaskCompleted(
      state,
      'find-fuel-bin',
      'Found the fuel bin on the left wall. Collect dry charcoal for your field bag.'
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
  // Prevent duplicate charcoal rewards once Task 5 is already completed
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
    fieldNote: `Collected ${amount} units of charcoal into the field bag. Ready to stoke the hearth.`,
  };
}
