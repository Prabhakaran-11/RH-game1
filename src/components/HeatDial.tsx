import {
  DIAL_MAX_TEMP,
  DIAL_MIN_TEMP,
  HOPPER_MAX_CHARCOAL,
  OVERHEAT_TEMP,
  STEADY_HOLD_TARGET_SECONDS,
  TARGET_BAND_MAX,
  TARGET_BAND_MIN,
} from '../game/campProgress';

export interface HeatDialWindStatus {
  shielded: boolean;
  coolingRateCPerSec: number;
  windDirection: 'west' | 'east';
}

interface HeatDialProps {
  hearthTemp: number;
  hopperCharcoal: number;
  hearthLit: boolean;
  steadyHoldSeconds: number;
  overheated: boolean;
  outOfFuel: boolean;
  windStatus?: HeatDialWindStatus;
}

function tempToAngle(temp: number): number {
  const clamped = Math.max(DIAL_MIN_TEMP, Math.min(DIAL_MAX_TEMP, temp));
  const ratio = (clamped - DIAL_MIN_TEMP) / (DIAL_MAX_TEMP - DIAL_MIN_TEMP);
  return -90 + ratio * 180;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export function HeatDial({
  hearthTemp,
  hopperCharcoal,
  hearthLit,
  steadyHoldSeconds,
  overheated,
  outOfFuel,
  windStatus,
}: HeatDialProps) {
  const needleAngle = tempToAngle(hearthTemp);
  const inBand =
    hearthLit && hearthTemp >= TARGET_BAND_MIN && hearthTemp <= TARGET_BAND_MAX;

  const bandStart = tempToAngle(TARGET_BAND_MIN);
  const bandEnd = tempToAngle(TARGET_BAND_MAX);
  const overheatStart = tempToAngle(OVERHEAT_TEMP);
  const overheatEnd = tempToAngle(DIAL_MAX_TEMP);

  return (
    <div
      aria-label="Hearth Heat Dial"
      className="bg-stone-950/85 border border-amber-800/50 rounded-sm px-3 py-2 text-xs text-stone-200"
    >
      <div className="flex items-center gap-3">
        <svg
          width="110"
          height="64"
          viewBox="0 0 110 64"
          aria-label="Temperature Dial Gauge"
          className="shrink-0"
        >
          {/* Base dial arc */}
          <path
            d={describeArc(55, 56, 44, -90, 90)}
            fill="none"
            stroke="#44403c"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Marked target band (240°C - 320°C) */}
          <path
            d={describeArc(55, 56, 44, bandStart, bandEnd)}
            fill="none"
            stroke="#22c55e"
            strokeWidth="9"
          />
          {/* Overheat warning band (360°C+) */}
          <path
            d={describeArc(55, 56, 44, overheatStart, overheatEnd)}
            fill="none"
            stroke="#ef4444"
            strokeWidth="8"
          />
          {/* Rotating needle */}
          <g transform={`rotate(${needleAngle} 55 56)`}>
            <line
              x1="55"
              y1="56"
              x2="55"
              y2="16"
              stroke="#fef08a"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
          <circle cx="55" cy="56" r="4" fill="#f59e0b" />
        </svg>

        <div className="space-y-0.5 min-w-[120px]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
              Hearth Dial
            </span>
            <span className="font-mono text-amber-100">
              {Math.round(hearthTemp)}°C
            </span>
          </div>
          <div className="text-[11px] text-stone-300">
            Hopper: {Math.round(hopperCharcoal)}/{HOPPER_MAX_CHARCOAL}
          </div>
          <div
            className={`text-[11px] font-medium ${
              inBand ? 'text-emerald-400' : 'text-stone-400'
            }`}
          >
            Hold in band: {steadyHoldSeconds.toFixed(1)}s /{' '}
            {STEADY_HOLD_TARGET_SECONDS}s
          </div>
        </div>
      </div>

      {windStatus && (
        <p
          aria-label="Wind Shield Heat Status"
          className={`mt-1.5 text-[11px] rounded-sm px-2 py-1 border ${
            windStatus.shielded
              ? 'text-emerald-200 bg-emerald-950/60 border-emerald-700/60'
              : 'text-sky-200 bg-sky-950/60 border-sky-700/60'
          }`}
        >
          {windStatus.shielded
            ? `✓ SHIELDED (${windStatus.windDirection.toUpperCase()} blocked): -${windStatus.coolingRateCPerSec}°C/s cooling (heat retained)`
            : `⚠ EXPOSED (${windStatus.windDirection.toUpperCase()} wind): -${windStatus.coolingRateCPerSec}°C/s fast cooling`}
        </p>
      )}

      {overheated && (
        <p
          role="alert"
          className="mt-1.5 text-[11px] text-red-200 bg-red-950/70 border border-red-700/60 rounded-sm px-2 py-1"
        >
          ⚠ WARNING [OVERHEAT]: Overheating! Stop pumping, set Airflow to Low or
          Vent Heat to return to the target band (240–320°C).
        </p>
      )}

      {outOfFuel && (
        <p
          role="alert"
          className="mt-1.5 text-[11px] text-amber-100 bg-amber-950/70 border border-amber-700/60 rounded-sm px-2 py-1"
        >
          ⚠ WARNING [OUT OF FUEL]: Out of fuel! Refill your bag at the Charcoal
          Bin, load the Hearth hopper, and relight.
        </p>
      )}
    </div>
  );
}
