import {
  CampProgressState,
  INITIAL_BAG_CHARCOAL,
  INITIAL_BIN_CHARCOAL,
} from './campProgress';
import {
  RIDGE_INITIAL_BAG_CHARCOAL,
  RIDGE_INITIAL_BIN_CHARCOAL,
  RidgeProgressState,
} from './ridgeProgress';

export interface TempHistoryPoint {
  timeSec: number;
  tempC: number;
  camp: 'Foothill Forge' | 'High Ridge Hearth';
}

export interface FuelComparisonRow {
  camp: 'Foothill Forge' | 'High Ridge Hearth';
  startingUnits: number;
  remainingUnits: number;
  usedUnits: number;
}

export interface MeasuredElevationRow {
  camp: 'Foothill Forge' | 'High Ridge Hearth';
  meanTempC: number;
  pressureKpa: number;
  elevationM: number;
  charcoalUsedUnits: number;
}

export function computeFuelComparison(
  foothill: CampProgressState,
  ridge: RidgeProgressState
): FuelComparisonRow[] {
  const foothillStart = INITIAL_BIN_CHARCOAL + INITIAL_BAG_CHARCOAL;
  const foothillRemaining = Math.max(
    0,
    foothill.binCharcoal + foothill.bagCharcoal + foothill.hopperCharcoal
  );
  const foothillUsed = Math.max(0, Number((foothillStart - foothillRemaining).toFixed(1)));

  const ridgeStart = RIDGE_INITIAL_BIN_CHARCOAL + RIDGE_INITIAL_BAG_CHARCOAL;
  const ridgeRemaining = Math.max(
    0,
    ridge.binCharcoal + ridge.bagCharcoal + ridge.hopperCharcoal
  );
  const ridgeUsed = Math.max(0, Number((ridgeStart - ridgeRemaining).toFixed(1)));

  return [
    {
      camp: 'Foothill Forge',
      startingUnits: foothillStart,
      remainingUnits: Number(foothillRemaining.toFixed(1)),
      usedUnits: foothillUsed,
    },
    {
      camp: 'High Ridge Hearth',
      startingUnits: ridgeStart,
      remainingUnits: Number(ridgeRemaining.toFixed(1)),
      usedUnits: ridgeUsed,
    },
  ];
}

export function buildMeasuredElevationRows(
  foothill: CampProgressState,
  ridge: RidgeProgressState
): MeasuredElevationRow[] {
  const fuel = computeFuelComparison(foothill, ridge);
  const rows: MeasuredElevationRow[] = [];

  if (
    foothill.notebook.meanTempC !== null &&
    foothill.notebook.computedPressureKpa !== null &&
    foothill.notebook.estimatedElevationM !== null
  ) {
    rows.push({
      camp: 'Foothill Forge',
      meanTempC: foothill.notebook.meanTempC,
      pressureKpa: foothill.notebook.computedPressureKpa,
      elevationM: foothill.notebook.estimatedElevationM,
      charcoalUsedUnits: fuel[0].usedUnits,
    });
  }

  if (
    ridge.notebook.meanTempC !== null &&
    ridge.notebook.computedPressureKpa !== null &&
    ridge.notebook.estimatedElevationM !== null
  ) {
    rows.push({
      camp: 'High Ridge Hearth',
      meanTempC: ridge.notebook.meanTempC,
      pressureKpa: ridge.notebook.computedPressureKpa,
      elevationM: ridge.notebook.estimatedElevationM,
      charcoalUsedUnits: fuel[1].usedUnits,
    });
  }

  return rows;
}

/**
 * Exports recorded camp elevation results as RFC-4180 CSV with explicit unit headers.
 * Returns null when no elevation readings exist.
 */
export function buildResultsCsv(rows: readonly MeasuredElevationRow[]): string | null {
  if (rows.length === 0) return null;
  const header =
    'Camp,Mean Boiling Temp (°C),Pressure (kPa),Measured Elevation (m),Charcoal Used (units)';
  const lines = rows.map(
    (r) =>
      `"${r.camp}",${r.meanTempC.toFixed(2)},${r.pressureKpa.toFixed(2)},${r.elevationM.toFixed(1)},${r.charcoalUsedUnits.toFixed(1)}`
  );
  return [header, ...lines].join('\n');
}
