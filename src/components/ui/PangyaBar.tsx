import { useGameStore, PANGYA_ZONE_POS } from '../../store/gameStore';
import { getDistance2D } from '../../physics/greenSlope';
import { MAX_PUTT_DISTANCE } from '../../physics/ballPhysics';

export function PangyaBar() {
  const phase = useGameStore((s) => s.phase);
  const barCursor = useGameStore((s) => s.barCursor);
  const lockedPowerRatio = useGameStore((s) => s.lockedPowerRatio);
  const ballPos = useGameStore((s) => s.ballPos);
  const holePos = useGameStore((s) => s.holePos);
  const triggerShotAction = useGameStore((s) => s.triggerShotAction);

  const dist = getDistance2D(ballPos, holePos);
  const distRatio = Math.min(1, dist / MAX_PUTT_DISTANCE);
  // Position of flag on bar: 0m = PANGYA_ZONE_POS (0.86), 10m = 0.0
  const flagLeftPct = (PANGYA_ZONE_POS * (1 - distRatio)) * 100;

  // Power cursor left% (during power_rising, it's barCursor; during accuracy_returning/swinging, it's locked power)
  const activePowerPos =
    phase === 'power_rising'
      ? barCursor
      : phase === 'accuracy_returning' || phase === 'swinging'
      ? PANGYA_ZONE_POS * (1 - lockedPowerRatio)
      : PANGYA_ZONE_POS * (1 - distRatio);

  const fillLeftPct = Math.min(activePowerPos, PANGYA_ZONE_POS) * 100;
  const fillWidthPct = Math.max(0, PANGYA_ZONE_POS * 100 - fillLeftPct);

  const cursorPct = barCursor * 100;
  const pangyaCenterPct = PANGYA_ZONE_POS * 100;

  const promptLabel =
    phase === 'aiming'
      ? 'กด SPACE หรือคลิกที่แถบเพื่อเริ่มตี'
      : phase === 'power_rising'
      ? 'กดอีกครั้งเพื่อล็อกระยะ!'
      : phase === 'accuracy_returning'
      ? 'กดให้ตรงโซน PANGYA!'
      : '';

  return (
    <div className="flex flex-col items-center select-none pointer-events-auto">
      {promptLabel && (
        <div className="mb-1.5 px-3 py-0.5 rounded-full bg-black/55 text-white text-xs font-semibold tracking-wide border border-white/20 backdrop-blur-xs">
          {promptLabel}
        </div>
      )}

      <div className="relative w-[min(540px,76vw)]">
        {/* Target Flag Marker above bar */}
        <div
          className="absolute -top-7 -translate-x-1/2 flex flex-col items-center pointer-events-none transition-all duration-150"
          style={{ left: `${flagLeftPct}%` }}
        >
          <div className="w-6 h-6 rounded-full bg-slate-800/90 border-2 border-white flex items-center justify-center shadow-md">
            <span className="text-[11px] leading-none">🚩</span>
          </div>
          <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-white" />
        </div>

        {/* Chibi PANGYA Mascot Badge above Pangya Zone */}
        <div
          className="absolute -top-9 -translate-x-1/2 flex flex-col items-center pointer-events-none"
          style={{ left: `${pangyaCenterPct}%` }}
        >
          <div className="flex flex-col items-center">
            <div className="w-7 h-7 rounded-full bg-indigo-600 border-2 border-white flex items-center justify-center shadow-md text-xs">
              🧙‍♀️
            </div>
            <div className="-mt-1 px-2 py-0.2 bg-white text-slate-900 font-black text-[10px] tracking-wider rounded-full border border-amber-400 shadow">
              PANGYA
            </div>
          </div>
        </div>

        {/* Main Bar Track */}
        <button
          type="button"
          onClick={triggerShotAction}
          className="relative w-full h-9 rounded-lg bg-gradient-to-b from-teal-800/95 to-teal-950/95 border-2 border-cyan-200/80 shadow-[0_4px_14px_rgba(0,0,0,0.55)] overflow-hidden cursor-pointer focus:outline-none"
        >
          {/* Cyan Power Fill */}
          {(phase === 'power_rising' || phase === 'accuracy_returning' || phase === 'swinging' || phase === 'aiming') && (
            <div
              className="absolute top-0 bottom-0 bg-gradient-to-b from-cyan-300 via-cyan-400 to-teal-400 opacity-85"
              style={{ left: `${fillLeftPct}%`, width: `${fillWidthPct}%` }}
            />
          )}

          {/* Pangya Orange/Red Impact Zone */}
          <div
            className="absolute top-0 bottom-0 -translate-x-1/2 bg-gradient-to-r from-red-500 via-amber-400 to-red-500 opacity-90"
            style={{ left: `${pangyaCenterPct}%`, width: '13%' }}
          />
          {/* Yellow Exact Center Tick */}
          <div
            className="absolute top-0 bottom-0 w-1 -translate-x-1/2 bg-yellow-200 shadow-[0_0_8px_#fef08a]"
            style={{ left: `${pangyaCenterPct}%` }}
          />

          {/* Scale Tick Lines (10 divisions) */}
          <div className="absolute inset-0 flex pointer-events-none">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex-1 border-r border-white/25 last:border-r-0" />
            ))}
          </div>

          {/* Moving Timing Cursor */}
          {(phase === 'power_rising' || phase === 'accuracy_returning') && (
            <div
              className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 bg-white shadow-[0_0_10px_#ffffff] z-10"
              style={{ left: `${cursorPct}%` }}
            />
          )}
        </button>

        {/* Bottom Scale Labels */}
        <div className="relative flex justify-between text-white font-extrabold text-xs mt-1 px-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          <span>10m</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${PANGYA_ZONE_POS * 50}%` }}>
            5.0m
          </span>
          <span className="text-amber-300">{dist.toFixed(2)}m</span>
        </div>
      </div>
    </div>
  );
}
