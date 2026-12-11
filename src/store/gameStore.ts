import { create } from 'zustand';
import {
  type BallSimState,
  MAX_PUTT_DISTANCE,
  powerToInitialSpeed,
  stepBallPhysics,
  BALL_RADIUS,
} from '../physics/ballPhysics';
import { getDistance2D, getGreenHeight, getRoundSetup, type Vec3 } from '../physics/greenSlope';
import { soundFX } from '../audio/soundEffects';

export type GamePhase =
  | 'aiming'
  | 'power_rising'
  | 'accuracy_returning'
  | 'swinging'
  | 'rolling'
  | 'holed';

export type CameraMode = 'aim' | 'follow' | 'overview';

export const PANGYA_ZONE_POS = 0.86; // 0.0 = 10m (left), 0.86 = 0m / Pangya Impact (right)
export const PANGYA_PERFECT_TOLERANCE = 0.024;
export const PANGYA_GOOD_TOLERANCE = 0.075;

interface GameStore {
  round: number;
  maxRounds: number;
  pt: number;
  maxPt: number;
  strokes: number;
  totalStrokes: number;
  phase: GamePhase;
  isPaused: boolean;
  showInfo: boolean;
  showGrid: boolean;
  cameraMode: CameraMode;
  cameraYaw: number;
  cameraPitch: number;
  cameraDistance: number;

  // Positions
  ballPos: Vec3;
  holePos: Vec3;
  bonusRingPos: Vec3;
  bonusRingCollected: boolean;
  ballSim: BallSimState;

  // Aiming & Shot
  aimAngle: number; // radians, 0 = -Z
  barCursor: number; // 0..1 on the bar
  barDirection: 1 | -1;
  lockedPowerRatio: number; // 0..1 (distance / 10m)
  accuracyOffset: number; // signed offset from PANGYA_ZONE_POS
  isPangyaHit: boolean;
  spin: { x: number; y: number }; // -1..1

  // Skill & Wind
  skillCharge: number; // 0..100
  skillActive: boolean;
  windSpeed: number | null; // null displays ?m/s like screenshot
  windAngle: number;

  // Feedback & Sound
  bannerText: string | null;
  bannerSubtext: string | null;
  papelMessage: string;
  soundMuted: boolean;

  // Actions
  initRound: (round: number) => void;
  nextRound: () => void;
  adjustAim: (deltaRad: number) => void;
  setAimAngle: (angle: number) => void;
  setSpin: (x: number, y: number) => void;
  toggleGrid: () => void;
  cycleCamera: () => void;
  orbitCamera: (dYaw: number, dPitch: number) => void;
  zoomCamera: (dDist: number) => void;
  resetCameraOrbit: () => void;
  togglePause: () => void;
  toggleInfo: () => void;
  toggleSound: () => void;
  activateSkill: () => void;
  triggerShotAction: () => void;
  tick: (dt: number) => void;
}

function createInitialAimAngle(ball: Vec3, hole: Vec3): number {
  return Math.atan2(hole.x - ball.x, hole.z - ball.z);
}

const initialSetup = getRoundSetup(1);

export const useGameStore = create<GameStore>((set, get) => ({
  round: 1,
  maxRounds: 5,
  pt: 1790,
  maxPt: 8000,
  strokes: 0,
  totalStrokes: 0,
  phase: 'aiming',
  isPaused: false,
  showInfo: false,
  showGrid: true,
  cameraMode: 'aim',
  cameraYaw: 0,
  cameraPitch: 0.42,
  cameraDistance: 3.0,

  ballPos: { ...initialSetup.ballPos, y: initialSetup.ballPos.y + BALL_RADIUS },
  holePos: initialSetup.holePos,
  bonusRingPos: initialSetup.bonusRingPos,
  bonusRingCollected: false,
  ballSim: {
    pos: { ...initialSetup.ballPos, y: initialSetup.ballPos.y + BALL_RADIUS },
    vel: { x: 0, z: 0 },
    spin: { x: 0, y: 0 },
    isRolling: false,
    holed: false,
    lipOut: false,
  },

  aimAngle: createInitialAimAngle(initialSetup.ballPos, initialSetup.holePos),
  barCursor: PANGYA_ZONE_POS,
  barDirection: -1,
  lockedPowerRatio: 0.4,
  accuracyOffset: 0,
  isPangyaHit: false,
  spin: { x: 0, y: 0 },

  skillCharge: 72,
  skillActive: false,
  windSpeed: initialSetup.windSpeed,
  windAngle: initialSetup.windAngle,

  bannerText: null,
  bannerSubtext: null,
  papelMessage: 'ดูความชันจาก Grid นะ!',
  soundMuted: false,

  initRound: (round) => {
    const setup = getRoundSetup(round);
    const ballPos = { ...setup.ballPos, y: setup.ballPos.y + BALL_RADIUS };
    set({
      round,
      strokes: 0,
      phase: 'aiming',
      cameraMode: 'aim',
      cameraYaw: 0,
      cameraPitch: 0.42,
      cameraDistance: 3.0,
      ballPos,
      holePos: setup.holePos,
      bonusRingPos: setup.bonusRingPos,
      bonusRingCollected: false,
      ballSim: {
        pos: ballPos,
        vel: { x: 0, z: 0 },
        spin: { x: 0, y: 0 },
        isRolling: false,
        holed: false,
        lipOut: false,
      },
      aimAngle: createInitialAimAngle(setup.ballPos, setup.holePos),
      barCursor: PANGYA_ZONE_POS,
      barDirection: -1,
      lockedPowerRatio: Math.min(1, getDistance2D(setup.ballPos, setup.holePos) / MAX_PUTT_DISTANCE),
      accuracyOffset: 0,
      isPangyaHit: false,
      skillActive: false,
      windSpeed: setup.windSpeed,
      windAngle: setup.windAngle,
      bannerText: null,
      bannerSubtext: null,
      papelMessage: 'ลมภูเขาไฟพัดแรงขึ้น ระวังด้วย!',
    });
  },

  nextRound: () => {
    const { round, maxRounds, initRound } = get();
    const next = round >= maxRounds ? 1 : round + 1;
    initRound(next);
  },

  adjustAim: (deltaRad) => {
    const { phase, isPaused } = get();
    if (phase !== 'aiming' || isPaused) return;
    set((s) => ({ aimAngle: s.aimAngle + deltaRad }));
  },

  setAimAngle: (angle) => {
    const { phase, isPaused } = get();
    if (phase !== 'aiming' || isPaused) return;
    set({ aimAngle: angle });
  },

  setSpin: (x, y) => {
    const { phase } = get();
    if (phase !== 'aiming') return;
    const len = Math.hypot(x, y);
    const clamped = len > 1 ? { x: x / len, y: y / len } : { x, y };
    set({ spin: clamped });
  },

  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),

  cycleCamera: () =>
    set((s) => {
      const order: CameraMode[] = ['aim', 'overview', 'follow'];
      const next = order[(order.indexOf(s.cameraMode) + 1) % order.length];
      return { cameraMode: next };
    }),

  orbitCamera: (dYaw, dPitch) =>
    set((s) => ({
      cameraYaw: s.cameraYaw + dYaw,
      cameraPitch: Math.max(0.12, Math.min(1.25, s.cameraPitch + dPitch)),
    })),

  zoomCamera: (dDist) =>
    set((s) => ({
      cameraDistance: Math.max(1.5, Math.min(8.5, s.cameraDistance + dDist)),
    })),

  resetCameraOrbit: () =>
    set({
      cameraYaw: 0,
      cameraPitch: 0.42,
      cameraDistance: 3.0,
      cameraMode: 'aim',
    }),

  togglePause: () => set((s) => ({ isPaused: !s.isPaused })),
  toggleInfo: () => set((s) => ({ showInfo: !s.showInfo })),
  toggleSound: () =>
    set((s) => {
      const next = !s.soundMuted;
      soundFX.muted = next;
      return { soundMuted: next };
    }),

  activateSkill: () => {
    const { phase, skillCharge, skillActive } = get();
    if (phase !== 'aiming' || skillCharge < 50 || skillActive) return;
    soundFX.playSkillActivate();
    set({
      skillActive: true,
      skillCharge: Math.max(0, skillCharge - 50),
      bannerText: 'CADDY LINE!',
      bannerSubtext: 'แสดงแนวโค้ง + ขยายโซน Pangya',
      papelMessage: 'ดูเส้นทำนายสีฟ้าสิ!',
    });
    setTimeout(() => {
      if (get().bannerText === 'CADDY LINE!') {
        set({ bannerText: null, bannerSubtext: null });
      }
    }, 1300);
  },

  triggerShotAction: () => {
    const state = get();
    if (state.isPaused || state.showInfo) return;

    if (state.phase === 'aiming') {
      soundFX.playClick();
      set({
        phase: 'power_rising',
        barCursor: PANGYA_ZONE_POS,
        barDirection: -1,
        bannerText: null,
        bannerSubtext: null,
        papelMessage: 'เล็งระยะให้พอดีธง!',
      });
      return;
    }

    if (state.phase === 'power_rising') {
      soundFX.playClick();
      // Distance ratio: 0 at PANGYA_ZONE_POS, 1 at 0.0
      const distRatio = Math.max(0.03, Math.min(1, (PANGYA_ZONE_POS - state.barCursor) / PANGYA_ZONE_POS));
      set({
        phase: 'accuracy_returning',
        lockedPowerRatio: distRatio,
        barDirection: 1,
        papelMessage: 'กดให้ตรง PANGYA!',
      });
      return;
    }

    if (state.phase === 'accuracy_returning') {
      const offset = state.barCursor - PANGYA_ZONE_POS;
      const absOffset = Math.abs(offset);
      const perfectTol = state.skillActive ? PANGYA_PERFECT_TOLERANCE * 1.8 : PANGYA_PERFECT_TOLERANCE;
      const isPangya = absOffset <= perfectTol;

      soundFX.playPuttHit(isPangya);

      set({
        phase: 'swinging',
        accuracyOffset: offset,
        isPangyaHit: isPangya,
        bannerText: isPangya ? 'PANGYA!' : absOffset <= PANGYA_GOOD_TOLERANCE ? 'NICE SHOT!' : 'MISS!',
        bannerSubtext: isPangya ? '+150 PT' : null,
        papelMessage: isPangya ? 'PANGYA!! สุดยอดเลย!' : 'ไปเลยลูกกอล์ฟ!',
        pt: Math.min(state.maxPt, state.pt + (isPangya ? 150 : 25)),
      });

      // Launch ball after short swing animation (260ms)
      setTimeout(() => {
        const cur = get();
        if (cur.phase !== 'swinging') return;

        // Error in aim angle from accuracy miss
        const angleError = isPangya ? 0 : offset * 0.45;
        const shotAngle = cur.aimAngle + angleError;
        const speed = powerToInitialSpeed(cur.lockedPowerRatio, cur.spin.y);

        const vx = Math.sin(shotAngle) * speed;
        const vz = Math.cos(shotAngle) * speed;

        set({
          phase: 'rolling',
          cameraMode: 'follow',
          strokes: cur.strokes + 1,
          totalStrokes: cur.totalStrokes + 1,
          skillActive: false,
          skillCharge: Math.min(100, cur.skillCharge + (isPangya ? 25 : 12)),
          ballSim: {
            pos: { ...cur.ballPos },
            vel: { x: vx, z: vz },
            spin: { ...cur.spin },
            isRolling: true,
            holed: false,
            lipOut: false,
          },
        });
      }, 280);
    }
  },

  tick: (dt) => {
    const state = get();
    if (state.isPaused) return;

    // 1. Animate 3-Click Bar
    if (state.phase === 'power_rising') {
      const speed = 0.72; // bar sweep speed
      let next = state.barCursor + state.barDirection * speed * dt;
      let dir = state.barDirection;
      if (next <= 0) {
        next = 0;
        dir = 1;
      } else if (next >= PANGYA_ZONE_POS && dir === 1) {
        next = PANGYA_ZONE_POS;
        dir = -1;
      }
      set({ barCursor: next, barDirection: dir });
    } else if (state.phase === 'accuracy_returning') {
      const speed = state.skillActive ? 0.65 : 0.92;
      const next = state.barCursor + speed * dt;
      if (next >= 1.0) {
        // Auto-miss if player didn't click in time
        set({ barCursor: 1.0 });
        get().triggerShotAction();
      } else {
        set({ barCursor: next });
      }
    }

    // 2. Step Ball Physics while rolling
    if (state.phase === 'rolling') {
      const windParam = state.windSpeed ? { speed: state.windSpeed, angle: state.windAngle } : undefined;
      const nextSim = stepBallPhysics(state.ballSim, state.holePos, dt, windParam);

      // Check Bonus Ring collection (+200 PT)
      if (!state.bonusRingCollected) {
        const distRing = Math.hypot(
          nextSim.pos.x - state.bonusRingPos.x,
          nextSim.pos.z - state.bonusRingPos.z
        );
        if (distRing < 0.42) {
          soundFX.playBonusRing();
          set({
            bonusRingCollected: true,
            pt: Math.min(state.maxPt, state.pt + 200),
            bannerText: 'BONUS RING!',
            bannerSubtext: '+200 PT',
            papelMessage: 'เก็บวงแหวนโบนัสได้ด้วย!',
          });
        }
      }

      if (nextSim.holed) {
        soundFX.playCupIn();
        const bonusPt = state.strokes === 1 ? 500 : 250;
        set({
          ballSim: nextSim,
          ballPos: nextSim.pos,
          phase: 'holed',
          pt: Math.min(state.maxPt, get().pt + bonusPt),
          skillCharge: Math.min(100, state.skillCharge + 30),
          bannerText: state.strokes === 1 ? 'ONE PUTT! NICE IN!' : 'CUP IN!',
          bannerSubtext: `+${bonusPt} PT`,
          papelMessage: 'เย้!! ลงหลุมแล้ว เก่งมาก!',
        });
      } else if (!nextSim.isRolling) {
        // Ball stopped without going in -> return to aiming from new ball spot
        const newY = getGreenHeight(nextSim.pos.x, nextSim.pos.z) + BALL_RADIUS;
        const settledPos = { ...nextSim.pos, y: newY };
        set({
          ballSim: { ...nextSim, pos: settledPos },
          ballPos: settledPos,
          phase: 'aiming',
          cameraMode: 'aim',
          aimAngle: createInitialAimAngle(settledPos, state.holePos),
          barCursor: PANGYA_ZONE_POS,
          bannerText: null,
          bannerSubtext: null,
          papelMessage: 'เกือบแล้ว! ลองพัตต์อีกรอบนะ',
        });
      } else {
        set({
          ballSim: nextSim,
          ballPos: nextSim.pos,
        });
      }
    }
  },
}));
