import {
  AVAILABLE_GEARS,
  GearFrameConfig,
  GearTeeth,
  evaluateGearTrain,
} from '../game/gearTrain';

interface GearBenchPanelProps {
  config: GearFrameConfig;
  reducedMotion?: boolean;
  onChange: (patch: Partial<GearFrameConfig>) => void;
}

function GearSvg({
  teeth,
  rpm,
  direction,
  cx,
  cy,
  reducedMotion,
}: {
  teeth: GearTeeth;
  rpm: number;
  direction: 'CW' | 'CCW';
  cx: number;
  cy: number;
  reducedMotion: boolean;
}) {
  const radius = teeth === 12 ? 16 : teeth === 18 ? 20 : teeth === 24 ? 24 : 29;
  const duration = !reducedMotion && rpm > 0 ? Math.max(0.6, 60 / rpm) : 0;
  const toothAngles = Array.from({ length: Math.min(teeth, 12) }, (_, i) => (i * 360) / Math.min(teeth, 12));

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <g
        style={
          duration > 0
            ? {
                animation: `spin ${duration.toFixed(2)}s linear infinite`,
                animationDirection: direction === 'CW' ? 'normal' : 'reverse',
                transformOrigin: '0px 0px',
              }
            : undefined
        }
      >
        {toothAngles.map((deg) => (
          <rect
            key={deg}
            x={-3}
            y={-radius - 4}
            width={6}
            height={7}
            rx={1}
            fill="#d97706"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle r={radius} fill="#92400e" stroke="#f59e0b" strokeWidth="2.5" />
        <circle r={5} fill="#292524" />
        <line x1={0} y1={-radius + 4} x2={0} y2={-6} stroke="#fef08a" strokeWidth="2" />
      </g>
      <text
        y={radius + 16}
        textAnchor="middle"
        fill="#fef3c7"
        fontSize="10"
        fontWeight="600"
      >
        {teeth}T · {Math.round(rpm)} RPM {direction}
      </text>
    </g>
  );
}

export function GearBenchPanel({
  config,
  reducedMotion = false,
  onChange,
}: GearBenchPanelProps) {
  const result = evaluateGearTrain(config);
  const slotPositions = [58, 146, 234, 322];

  const renderSlotSelect = (
    label: string,
    value: GearTeeth | null,
    onSelect: (v: GearTeeth | null) => void,
    optional = false
  ) => (
    <label className="flex flex-col gap-1 text-[11px] text-stone-300">
      <span className="font-medium text-amber-200">
        {label} {optional ? '(Optional)' : ''}
      </span>
      <select
        aria-label={label}
        value={value ?? ''}
        onChange={(e) =>
          onSelect(e.target.value ? (Number(e.target.value) as GearTeeth) : null)
        }
        className="bg-stone-900 border border-stone-700 rounded-sm px-2 py-1 text-xs text-amber-100"
      >
        <option value="">Empty</option>
        {AVAILABLE_GEARS.map((g) => (
          <option key={g} value={g}>
            {g} Teeth
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="mt-4 pt-3 border-t border-stone-800 space-y-3">
      {/* Visual 4-slot frame with turning gears */}
      <div className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-2">
        <svg
          width="100%"
          height="108"
          viewBox="0 0 380 108"
          aria-label="Four-Slot Gear Frame"
        >
          {/* Frame rail */}
          <rect x="20" y="42" width="340" height="8" rx="3" fill="#44403c" />
          {/* Pump drive wire indicator */}
          <line
            x1="322"
            y1="46"
            x2="372"
            y2="46"
            stroke={config.wireConnected ? '#f59e0b' : '#57534e'}
            strokeWidth="3"
            strokeDasharray={config.wireConnected ? undefined : '4 4'}
          />
          {slotPositions.map((cx, idx) => {
            const evaluated = result.gears.find((g) => g.slotIndex === idx);
            return evaluated ? (
              <GearSvg
                key={idx}
                teeth={evaluated.teeth}
                rpm={evaluated.rpm}
                direction={evaluated.direction}
                cx={cx}
                cy={46}
                reducedMotion={reducedMotion}
              />
            ) : (
              <g key={idx} transform={`translate(${cx}, 46)`}>
                <circle
                  r={14}
                  fill="none"
                  stroke="#57534e"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                <text y={30} textAnchor="middle" fill="#78716c" fontSize="9">
                  {idx === 2 ? 'Optional' : 'Empty'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 4-slot controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {renderSlotSelect('Slot 1 Driver', config.slot1, (v) => onChange({ slot1: v }))}
        {renderSlotSelect('Slot 2 Middle', config.slot2, (v) => onChange({ slot2: v }))}
        {renderSlotSelect(
          'Slot 3 Idler',
          config.slot3Optional,
          (v) => onChange({ slot3Optional: v }),
          true
        )}
        {renderSlotSelect('Slot 4 Output', config.slot4Output, (v) =>
          onChange({ slot4Output: v })
        )}
      </div>

      {/* Wire toggle + output speed/direction readout */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => onChange({ wireConnected: !config.wireConnected })}
          className={`px-3 py-1.5 rounded-sm font-semibold cursor-pointer border ${
            config.wireConnected
              ? 'bg-amber-500 text-stone-950 border-amber-400'
              : 'bg-stone-800 text-amber-100 border-amber-700/50 hover:bg-stone-700'
          }`}
        >
          {config.wireConnected ? 'Pump Wire Connected' : 'Connect Pump Wire'}
        </button>

        <span aria-label="Pump Output Readout" className="font-mono text-amber-200">
          Output: {result.outputRpm} RPM {result.outputDirection ?? '—'}
        </span>
      </div>

      {result.isPowered ? (
        <p
          role="status"
          className="text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-700/60 rounded-sm px-3 py-2"
        >
          ✓ READY: Water pump powered! 20 RPM in the original CW direction.
        </p>
      ) : (
        <p
          role="alert"
          className="text-xs text-amber-200 bg-amber-950/60 border border-amber-700/60 rounded-sm px-3 py-2"
        >
          ⚠ CHECK FAILED: {result.failureReason}
        </p>
      )}
    </div>
  );
}
