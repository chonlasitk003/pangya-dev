import { useRef } from 'react';
import { Box, Plane } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export function BallSpinWidget() {
  const spin = useGameStore((s) => s.spin);
  const setSpin = useGameStore((s) => s.setSpin);
  const showGrid = useGameStore((s) => s.showGrid);
  const toggleGrid = useGameStore((s) => s.toggleGrid);
  const cycleCamera = useGameStore((s) => s.cycleCamera);
  const cameraMode = useGameStore((s) => s.cameraMode);

  const ballRef = useRef<HTMLDivElement>(null);

  const handleBallPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1 && e.type !== 'pointerdown') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    setSpin(nx, ny);
  };

  return (
    <div className="flex items-end gap-2.5 select-none pointer-events-auto">
      {/* Left utility buttons: Grid Toggle & Drone Camera */}
      <div className="flex items-center gap-2 mb-1">
        <button
          type="button"
          onClick={toggleGrid}
          title="เปิด/ปิด เส้นความชันกรีน (Grid)"
          className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-lg transition cursor-pointer ${
            showGrid
              ? 'bg-emerald-500/80 border-lime-200 text-white'
              : 'bg-slate-800/75 border-white/40 text-white/70'
          }`}
        >
          <Box className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={cycleCamera}
          title={`มุมกล้อง: ${cameraMode}`}
          className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-lg transition cursor-pointer ${
            cameraMode === 'overview'
              ? 'bg-sky-500/85 border-cyan-200 text-white'
              : 'bg-slate-800/75 border-white/40 text-white/85 hover:bg-slate-700/80'
          }`}
        >
          <Plane className="w-5 h-5" />
        </button>
      </div>

      {/* Right Big Golf Ball Spin Selector + Putter Icon */}
      <div className="relative flex flex-col items-center">
        {/* Putter Club Icon & PT Badge */}
        <div className="absolute -top-8 -left-4 flex items-center gap-1 pointer-events-none">
          <div className="px-2 py-0.5 rounded-full bg-gradient-to-r from-lime-400 to-emerald-500 text-slate-900 font-black text-[10px] border border-white shadow">
            PT
          </div>
          <div className="text-xl drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] -rotate-12">🏌️</div>
        </div>

        {/* Golf Ball Circle */}
        <div
          ref={ballRef}
          onPointerDown={handleBallPointer}
          onPointerMove={handleBallPointer}
          title="คลิก/ลากบนลูกกอล์ฟเพื่อปรับ Spin"
          className="relative w-24 h-24 rounded-full border-3 border-cyan-300/90 shadow-[0_6px_18px_rgba(0,0,0,0.55)] cursor-crosshair overflow-hidden flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, #ffffff 0%, #e2e8f0 55%, #94a3b8 100%)',
          }}
        >
          {/* Dimple / PANGYA ring */}
          <div className="absolute inset-2 rounded-full border border-cyan-400/50 pointer-events-none" />
          <span className="text-[13px] font-black tracking-widest text-sky-600/85 select-none pointer-events-none">
            PANGYA
          </span>

          {/* Impact / Spin Dot */}
          <div
            className="absolute w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-white shadow-md -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{
              left: `${(spin.x * 0.38 + 0.5) * 100}%`,
              top: `${(-spin.y * 0.38 + 0.5) * 100}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
