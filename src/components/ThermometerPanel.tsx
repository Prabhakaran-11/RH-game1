import {
  CALIBRATION_TOLERANCE_C,
  CalibrationBath,
  HOT_REF_C,
  ICE_BATH_REF_C,
  ThermometerCalibrationState,
  applyCalibration,
  evaluateCalibration,
} from '../game/thermometerCalibration';

interface ThermometerPanelProps {
  state: ThermometerCalibrationState;
  principleRead: boolean;
  onReadPrinciple: () => void;
  onSelectBath: (bath: CalibrationBath) => void;
  onAdjustZero: (zeroOffset: number) => void;
  onAdjustScale: (scaleFactor: number) => void;
  onAccept: () => void;
}

export function ThermometerPanel({
  state,
  principleRead,
  onReadPrinciple,
  onSelectBath,
  onAdjustZero,
  onAdjustScale,
  onAccept,
}: ThermometerPanelProps) {
  const liveCorrected = applyCalibration(
    state.rawReadingC,
    state.zeroOffset,
    state.scaleFactor
  );
  const check = evaluateCalibration(state);

  return (
    <div className="mt-4 pt-3 border-t border-stone-800 space-y-3 text-xs">
      {/* Hypsometer explanation */}
      <div className="bg-stone-900/90 border border-stone-700/70 rounded-sm p-2.5 flex items-start justify-between gap-3">
        <p className="text-stone-300 leading-snug">
          A hypsometer measures the boiling temperature of water to estimate
          elevation — higher altitude means lower air pressure and a lower
          boiling point.
        </p>
        <button
          type="button"
          disabled={principleRead}
          onClick={onReadPrinciple}
          className="shrink-0 px-2.5 py-1 rounded-sm bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-400 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          {principleRead ? 'Noted' : 'Note Principle'}
        </button>
      </div>

      {/* Reference bath selector */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-stone-300 font-medium">Probe Bath:</span>
        <div className="flex gap-1.5">
          {(
            [
              { id: 'ice-bath', label: 'Ice Bath (0.0°C)' },
              { id: 'hot-ref', label: 'Hot Ref (100.0°C)' },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBath(b.id)}
              className={`px-2.5 py-1 rounded-sm font-semibold border cursor-pointer ${
                state.activeBath === b.id
                  ? 'bg-amber-500 text-stone-950 border-amber-400'
                  : 'bg-stone-800 text-stone-200 border-stone-700 hover:bg-stone-700'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Raw vs Corrected display */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-stone-900 border border-stone-700/70 rounded-sm p-2 text-center">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Raw Probe
          </div>
          <div className="font-mono text-base text-amber-200">
            {state.rawReadingC.toFixed(2)}°C
          </div>
        </div>
        <div className="bg-stone-900 border border-amber-700/60 rounded-sm p-2 text-center">
          <div className="text-[10px] uppercase tracking-wider text-amber-400">
            Corrected
          </div>
          <div className="font-mono text-base text-amber-100">
            {liveCorrected.toFixed(2)}°C
          </div>
        </div>
      </div>

      {/* Zero & Scale controls */}
      <div className="space-y-2">
        <label className="flex items-center justify-between gap-3">
          <span className="text-stone-300 w-24">
            Zero: {state.zeroOffset >= 0 ? '+' : ''}
            {state.zeroOffset.toFixed(2)}°C
          </span>
          <input
            aria-label="Zero Offset"
            type="range"
            min={-3}
            max={3}
            step={0.05}
            value={state.zeroOffset}
            onChange={(e) => onAdjustZero(Number(e.target.value))}
            className="flex-1 accent-amber-500"
          />
        </label>

        <label className="flex items-center justify-between gap-3">
          <span className="text-stone-300 w-24">
            Scale: {state.scaleFactor.toFixed(3)}×
          </span>
          <input
            aria-label="Scale Factor"
            type="range"
            min={0.9}
            max={1.1}
            step={0.002}
            value={state.scaleFactor}
            onChange={(e) => onAdjustScale(Number(e.target.value))}
            className="flex-1 accent-amber-500"
          />
        </label>
      </div>

      {/* Reference check summary */}
      <div className="grid grid-cols-2 gap-2 text-[11px]">
        <div
          className={`p-2 rounded-sm border ${
            check.iceErrorC <= CALIBRATION_TOLERANCE_C
              ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-200'
              : 'bg-stone-900 border-stone-700 text-stone-300'
          }`}
        >
          Ice ({ICE_BATH_REF_C.toFixed(1)}°C): Raw {check.iceRawC.toFixed(2)}°C →{' '}
          <strong>{check.iceCorrectedC.toFixed(2)}°C</strong>
        </div>
        <div
          className={`p-2 rounded-sm border ${
            check.hotErrorC <= CALIBRATION_TOLERANCE_C
              ? 'bg-emerald-950/50 border-emerald-700/60 text-emerald-200'
              : 'bg-stone-900 border-stone-700 text-stone-300'
          }`}
        >
          Hot ({HOT_REF_C.toFixed(1)}°C): Raw {check.hotRawC.toFixed(2)}°C →{' '}
          <strong>{check.hotCorrectedC.toFixed(2)}°C</strong>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-stone-400">
          Target: both within ±{CALIBRATION_TOLERANCE_C.toFixed(1)}°C
        </span>
        <button
          type="button"
          disabled={!check.withinTolerance || state.calibrated}
          onClick={onAccept}
          className="px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          {state.calibrated ? 'Calibrated' : 'Accept Calibration'}
        </button>
      </div>
    </div>
  );
}
