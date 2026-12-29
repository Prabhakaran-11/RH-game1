import {
  RIDGE_AVAILABLE_GEARS,
  RidgeGearTeeth,
  SixSlotGearConfig,
  evaluateCompoundGearTrain,
} from '../game/compoundGearTrain';

interface RidgeGearBenchPanelProps {
  config: SixSlotGearConfig;
  inspectedSpeed: boolean;
  inspectedTorque: boolean;
  inspectedLubrication: boolean;
  pumpRunning: boolean;
  onChange: (patch: Partial<SixSlotGearConfig>) => void;
  onInspect: (aspect: 'speed' | 'torque' | 'lubrication') => void;
  onStartPump: () => void;
}

export function RidgeGearBenchPanel({
  config,
  inspectedSpeed,
  inspectedTorque,
  inspectedLubrication,
  pumpRunning,
  onChange,
  onInspect,
  onStartPump,
}: RidgeGearBenchPanelProps) {
  const result = evaluateCompoundGearTrain(config);
  const allInspected = inspectedSpeed && inspectedTorque && inspectedLubrication;

  const renderSelect = (
    label: string,
    value: RidgeGearTeeth | null,
    onSelect: (v: RidgeGearTeeth | null) => void
  ) => (
    <label className="flex flex-col gap-0.5 text-[10px] text-stone-300">
      <span className="font-medium text-amber-200">{label}</span>
      <select
        aria-label={label}
        value={value ?? ''}
        onChange={(e) =>
          onSelect(e.target.value ? (Number(e.target.value) as RidgeGearTeeth) : null)
        }
        className="bg-stone-900 border border-stone-700 rounded-sm px-1.5 py-1 text-[11px] text-amber-100"
      >
        <option value="">Empty</option>
        {RIDGE_AVAILABLE_GEARS.map((g) => (
          <option key={g} value={g}>
            {g}T
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="mt-3 pt-3 border-t border-stone-800 space-y-2.5 text-xs">
      {/* Two linked stages with shared shaft */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-2 space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-sky-400 font-semibold">
            Stage 1 (60 RPM CW In)
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {renderSelect('Slot 1 Driver', config.slot1Stage1Driver, (v) =>
              onChange({ slot1Stage1Driver: v })
            )}
            {renderSelect('Slot 2 Idler', config.slot2Stage1Idler, (v) =>
              onChange({ slot2Stage1Idler: v })
            )}
            {renderSelect('Slot 3 Out*', config.slot3Stage1Output, (v) =>
              onChange({ slot3Stage1Output: v })
            )}
          </div>
        </div>

        <div className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-2 space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
            Stage 2 (*Shared Shaft)
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {renderSelect('Slot 4 Drv*', config.slot4Stage2Driver, (v) =>
              onChange({ slot4Stage2Driver: v })
            )}
            {renderSelect('Slot 5 Idler', config.slot5Stage2Idler, (v) =>
              onChange({ slot5Stage2Idler: v })
            )}
            {renderSelect('Slot 6 Pump', config.slot6Stage2Output, (v) =>
              onChange({ slot6Stage2Output: v })
            )}
          </div>
        </div>
      </div>

      {/* Lubrication + Pre-start inspections */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange({ lubricated: !config.lubricated })}
          className={`px-2.5 py-1 rounded-sm text-[11px] font-semibold border cursor-pointer ${
            config.lubricated
              ? 'bg-teal-600 text-stone-950 border-teal-400'
              : 'bg-stone-800 text-amber-100 border-amber-700/40'
          }`}
        >
          {config.lubricated ? 'Oil Applied (95%)' : 'Apply Cold-Weather Oil'}
        </button>

        <button
          type="button"
          onClick={() => onInspect('speed')}
          className={`px-2.5 py-1 rounded-sm text-[11px] font-medium border cursor-pointer ${
            inspectedSpeed
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
              : 'bg-stone-800 text-stone-200 border-stone-700'
          }`}
        >
          {inspectedSpeed ? `Speed: ${result.outputRpm} RPM ${result.outputDirection ?? '—'}` : 'Inspect Speed'}
        </button>

        <button
          type="button"
          onClick={() => onInspect('torque')}
          className={`px-2.5 py-1 rounded-sm text-[11px] font-medium border cursor-pointer ${
            inspectedTorque
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
              : 'bg-stone-800 text-stone-200 border-stone-700'
          }`}
        >
          {inspectedTorque ? `Torque: ${result.torqueMultiplier}× (${result.outputTorqueNm} N·m)` : 'Inspect Torque'}
        </button>

        <button
          type="button"
          onClick={() => onInspect('lubrication')}
          className={`px-2.5 py-1 rounded-sm text-[11px] font-medium border cursor-pointer ${
            inspectedLubrication
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
              : 'bg-stone-800 text-stone-200 border-stone-700'
          }`}
        >
          {inspectedLubrication
            ? `Lube: ${Math.round(result.lubricationEfficiency * 100)}%`
            : 'Inspect Lubrication'}
        </button>
      </div>

      {/* Status + Start Ridge Pump */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-stone-300">
          {pumpRunning
            ? `Pump running: ${result.outputRpm} RPM ${result.outputDirection}`
            : result.failureReason ?? (allInspected ? 'Ready to start pump!' : 'Inspect speed, torque & lubrication first.')}
        </span>
        <button
          type="button"
          disabled={!result.isValidForPump || !allInspected || pumpRunning}
          onClick={onStartPump}
          className="shrink-0 px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          {pumpRunning ? 'Pump Running' : 'Start Ridge Pump'}
        </button>
      </div>
    </div>
  );
}
