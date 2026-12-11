import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Info, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { PangyaBar } from './PangyaBar';
import { BallSpinWidget } from './BallSpinWidget';

const PORTRAITS = [
  { name: 'Nuri', bg: 'from-slate-700 to-slate-900', emoji: '🧑‍🎤', active: false },
  { name: 'Hana', bg: 'from-purple-500 to-indigo-700', emoji: '👧', active: false },
  { name: 'Cecilia', bg: 'from-sky-400 to-cyan-600', emoji: '👩‍🚀', active: true },
];

export function GameHUD() {
  const round = useGameStore((s) => s.round);
  const maxRounds = useGameStore((s) => s.maxRounds);
  const pt = useGameStore((s) => s.pt);
  const maxPt = useGameStore((s) => s.maxPt);
  const strokes = useGameStore((s) => s.strokes);
  const phase = useGameStore((s) => s.phase);
  const isPaused = useGameStore((s) => s.isPaused);
  const showInfo = useGameStore((s) => s.showInfo);
  const soundMuted = useGameStore((s) => s.soundMuted);
  const skillCharge = useGameStore((s) => s.skillCharge);
  const skillActive = useGameStore((s) => s.skillActive);
  const windSpeed = useGameStore((s) => s.windSpeed);
  const windAngle = useGameStore((s) => s.windAngle);
  const bannerText = useGameStore((s) => s.bannerText);
  const bannerSubtext = useGameStore((s) => s.bannerSubtext);

  const adjustAim = useGameStore((s) => s.adjustAim);
  const triggerShotAction = useGameStore((s) => s.triggerShotAction);
  const activateSkill = useGameStore((s) => s.activateSkill);
  const resetCameraOrbit = useGameStore((s) => s.resetCameraOrbit);
  const togglePause = useGameStore((s) => s.togglePause);
  const toggleInfo = useGameStore((s) => s.toggleInfo);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const nextRound = useGameStore((s) => s.nextRound);
  const initRound = useGameStore((s) => s.initRound);

  // Keyboard controls: Left/Right or A/D to aim, Space/Enter to shoot
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        adjustAim(0.035);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        adjustAim(-0.035);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        triggerShotAction();
      } else if (e.code === 'KeyR') {
        resetCameraOrbit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adjustAim, triggerShotAction, resetCameraOrbit]);

  const skillReady = skillCharge >= 50 && phase === 'aiming' && !skillActive;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4 overflow-hidden">
      {/* TOP BAR */}
      <div className="flex items-start justify-between">
        {/* Top-Left: Round numbers, PT meter, and Vertical Portraits */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Round Indicators (1 2 3 4 5) */}
            <div className="flex items-center gap-1 pointer-events-auto">
              {Array.from({ length: maxRounds }, (_, i) => i + 1).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => initRound(r)}
                  className={`w-6 h-6 rounded-md text-xs font-black border shadow cursor-pointer transition ${
                    r === round
                      ? 'bg-cyan-400 text-slate-950 border-white scale-105'
                      : r < round
                      ? 'bg-emerald-500/80 text-white border-emerald-200/70'
                      : 'bg-teal-900/75 text-white/80 border-white/30 hover:bg-teal-800/80'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* PT Counter */}
            <div className="flex items-center gap-2 bg-black/45 px-2.5 py-1 rounded-full border border-white/25 backdrop-blur-xs">
              <span className="px-1.5 py-0.5 rounded-full bg-teal-400 text-slate-950 font-black text-[10px]">
                PT
              </span>
              <span className="text-white font-extrabold text-sm tracking-wide drop-shadow">
                {pt}/{maxPt}
              </span>
            </div>

            <div className="text-xs font-bold text-white/90 bg-black/35 px-2.5 py-1 rounded-full border border-white/15">
              Stroke: {strokes}
            </div>
          </div>

          {/* 3 Vertical Character Portraits */}
          <div className="flex flex-col gap-1.5 w-12">
            {PORTRAITS.map((p) => (
              <div
                key={p.name}
                className={`w-11 h-11 rounded-lg bg-gradient-to-br ${p.bg} border-2 flex items-center justify-center text-xl shadow-lg ${
                  p.active
                    ? 'border-cyan-300 ring-2 ring-cyan-400/60 scale-105'
                    : 'border-white/50 opacity-85'
                }`}
                title={p.name}
              >
                {p.emoji}
              </div>
            ))}
          </div>
        </div>

        {/* Top-Right: Sound, Info, Pause & Wind Compass */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              title={soundMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="w-9 h-9 rounded-full bg-amber-500/90 hover:bg-amber-400 text-slate-950 border-2 border-white shadow-md flex items-center justify-center cursor-pointer"
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleInfo}
              title="วิธีเล่น"
              className="w-9 h-9 rounded-full bg-sky-500/90 hover:bg-sky-400 text-white border-2 border-white shadow-md flex items-center justify-center cursor-pointer"
            >
              <Info className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={togglePause}
              title="หยุดชั่วคราว"
              className="w-9 h-9 rounded-full bg-slate-700/85 hover:bg-slate-600 text-white border-2 border-white shadow-md flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Wind Signboard */}
          <div className="flex flex-col items-center bg-amber-900/80 border-2 border-amber-300/70 rounded-xl px-3 py-1.5 shadow-lg backdrop-blur-xs">
            <div
              className="text-2xl leading-none text-amber-400 drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)] transition-transform"
              style={{ transform: `rotate(${(windAngle * 180) / Math.PI}deg)` }}
            >
              ▲
            </div>
            <div className="text-xs font-black text-white mt-0.5 tracking-wide">
              {windSpeed === null ? '?m/s' : `${windSpeed.toFixed(1)}m/s`}
            </div>
          </div>
        </div>
      </div>

      {/* CENTER FEEDBACK BANNER & AIM ARROWS */}
      <div className="relative flex-1 flex items-center justify-center">
        {/* Left/Right Aim Buttons for Mouse/Touch */}
        {phase === 'aiming' && (
          <>
            <button
              type="button"
              onClick={() => adjustAim(0.05)}
              title="เล็งซ้าย (A / ←)"
              className="pointer-events-auto absolute left-2 sm:left-6 w-10 h-10 rounded-full bg-black/40 hover:bg-black/65 text-white border border-white/30 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => adjustAim(-0.05)}
              title="เล็งขวา (D / →)"
              className="pointer-events-auto absolute right-2 sm:right-6 w-10 h-10 rounded-full bg-black/40 hover:bg-black/65 text-white border border-white/30 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Shot Result / Hole-Out Banner */}
        {bannerText && (
          <div className="flex flex-col items-center animate-bounce pointer-events-auto">
            <div className="px-6 py-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 font-black text-2xl sm:text-3xl tracking-wider border-3 border-white shadow-[0_8px_25px_rgba(0,0,0,0.5)]">
              {bannerText}
            </div>
            {bannerSubtext && (
              <div className="mt-1.5 px-3 py-0.5 rounded-full bg-emerald-500 text-white font-extrabold text-sm border border-white shadow">
                {bannerSubtext}
              </div>
            )}
            {phase === 'holed' && (
              <button
                type="button"
                onClick={nextRound}
                className="mt-4 px-5 py-2 rounded-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-sm border-2 border-white shadow-xl cursor-pointer transition"
              >
                เล่นรอบถัดไป (Round {round >= maxRounds ? 1 : round + 1}) →
              </button>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM BAR */}
      <div className="flex items-end justify-between gap-2">
        {/* Bottom-Left: SKILL Circular Button */}
        <div className="pointer-events-auto">
          <button
            type="button"
            onClick={activateSkill}
            disabled={!skillReady}
            title="กดใช้สกิลเพิ่มความแม่นยำ (ใช้เกจ 50%)"
            className={`relative w-18 h-18 sm:w-20 sm:h-20 rounded-full border-4 flex flex-col items-center justify-center shadow-xl transition cursor-pointer ${
              skillActive
                ? 'bg-gradient-to-br from-emerald-400 to-cyan-500 border-yellow-200 animate-pulse'
                : skillReady
                ? 'bg-gradient-to-br from-slate-700 to-slate-900 border-lime-300 hover:scale-105'
                : 'bg-slate-800/80 border-slate-500/70 opacity-75 cursor-not-allowed'
            }`}
          >
            <span className="font-black italic text-sm sm:text-base tracking-wider text-white drop-shadow">
              SKILL
            </span>
            <span className="text-[10px] font-bold text-lime-300">{Math.round(skillCharge)}%</span>
          </button>
        </div>

        {/* Bottom-Center: Pangya 3-Click Bar */}
        <div className="flex-1 flex justify-center">
          <PangyaBar />
        </div>

        {/* Bottom-Right: Ball Spin Widget + Grid & Camera Toggles */}
        <BallSpinWidget />
      </div>

      {/* INFO MODAL */}
      {showInfo && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-auto z-50">
          <div className="bg-slate-900 border-2 border-cyan-300 rounded-2xl max-w-md w-full p-5 text-white shadow-2xl">
            <h2 className="text-lg font-black text-cyan-300 mb-2">วิธีเล่น (Pangya Putting 3D)</h2>
            <ul className="text-sm space-y-1.5 text-slate-200">
              <li>• <b>เล็งทิศทาง:</b> กดปุ่ม <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">A</kbd> / <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">D</kbd> หรือลูกศรซ้าย-ขวา (ดูจุดสีขาวบน Grid เพื่ออ่านความชันของกรีน)</li>
              <li>• <b>ตีลูก (3-Click):</b> กด <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">Space</kbd> หรือคลิกที่แถบพลังด้านล่าง 3 จังหวะ:
                <div className="pl-3 text-xs text-slate-300 mt-0.5">
                  1) เริ่มวิ่งเกจ → 2) ล็อกระยะทาง (เทียบกับธง) → 3) กดให้ตรงโซน <b>PANGYA</b>
                </div>
              </li>
              <li>• <b>หมุนกล้อง 360°:</b> กดเมาส์ซ้าย/ขวาค้างแล้วลากเพื่อหมุนดูฉากรอบทิศทาง, เลื่อนลูกกลิ้งเพื่อซูม, กด <kbd className="px-1.5 py-0.5 bg-slate-700 rounded">R</kbd> เพื่อรีเซ็ตมุมกล้อง</li>
              <li>• <b>ปรับ Spin:</b> คลิก/ลากจุดสีแดงบนลูกกอล์ฟมุมขวาล่าง</li>
              <li>• <b>ปุ่มเสริม:</b> ปุ่ม <b>SKILL</b> ช่วยขยายโซน Pangya, ปุ่มลูกบาศก์เปิด/ปิด Grid, ปุ่มโดรนสลับมุมกล้อง</li>
            </ul>
            <button
              type="button"
              onClick={toggleInfo}
              className="mt-4 w-full py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black cursor-pointer"
            >
              เข้าใจแล้ว ลุยเลย!
            </button>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {isPaused && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 pointer-events-auto z-50">
          <div className="bg-slate-900 border-2 border-white/40 rounded-2xl max-w-xs w-full p-5 text-white text-center shadow-2xl">
            <h2 className="text-xl font-black mb-4">พักเกมชั่วคราว</h2>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" /> เล่นต่อ
              </button>
              <button
                type="button"
                onClick={() => {
                  initRound(round);
                  togglePause();
                }}
                className="w-full py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> เริ่มรอบนี้ใหม่
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
