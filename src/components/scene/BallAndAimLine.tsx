import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { getDistance2D, getGreenHeight } from '../../physics/greenSlope';
import {
  BALL_RADIUS,
  MAX_PUTT_DISTANCE,
  powerToInitialSpeed,
  stepBallPhysics,
} from '../../physics/ballPhysics';

function BonusRing() {
  const bonusRingPos = useGameStore((s) => s.bonusRingPos);
  const bonusRingCollected = useGameStore((s) => s.bonusRingCollected);
  const ringRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (ringRef.current && !bonusRingCollected) {
      ringRef.current.rotation.y = clock.getElapsedTime() * 2.2;
      ringRef.current.position.y = bonusRingPos.y + 0.24 + Math.sin(clock.getElapsedTime() * 3) * 0.05;
    }
  });

  if (bonusRingCollected) return null;

  return (
    <group ref={ringRef} position={[bonusRingPos.x, bonusRingPos.y + 0.24, bonusRingPos.z]}>
      <mesh>
        <torusGeometry args={[0.24, 0.032, 12, 24]} />
        <meshStandardMaterial color="#ffd43b" emissive="#ff9f1c" emissiveIntensity={1.2} />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.08, 0]} />
        <meshStandardMaterial color="#fff3bf" emissive="#ffd43b" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

export function BallAndAimLine() {
  const ballPos = useGameStore((s) => s.ballPos);
  const holePos = useGameStore((s) => s.holePos);
  const aimAngle = useGameStore((s) => s.aimAngle);
  const phase = useGameStore((s) => s.phase);
  const skillActive = useGameStore((s) => s.skillActive);
  const isPangyaHit = useGameStore((s) => s.isPangyaHit);
  const spin = useGameStore((s) => s.spin);
  const windSpeed = useGameStore((s) => s.windSpeed);
  const windAngle = useGameStore((s) => s.windAngle);

  const [trailPts, setTrailPts] = useState<Array<[number, number, number]>>([]);

  // Clear trail when starting a new aim
  useEffect(() => {
    if (phase === 'aiming') {
      setTrailPts([]);
    }
  }, [phase]);

  // Record fiery trail points while rolling on Pangya hit or Skill active
  useFrame(() => {
    if (phase === 'rolling' && (isPangyaHit || skillActive)) {
      const { ballPos: p } = useGameStore.getState();
      setTrailPts((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.hypot(last[0] - p.x, last[2] - p.z) < 0.06) return prev;
        const next = [...prev.slice(-26), [p.x, p.y + 0.01, p.z] as [number, number, number]];
        return next;
      });
    }
  });

  // Standard white aim line
  const aimPoints = useMemo(() => {
    const dist = Math.min(8.5, getDistance2D(ballPos, holePos) + 0.6);
    const steps = 24;
    const pts: Array<[number, number, number]> = [];
    for (let i = 0; i <= steps; i++) {
      const d = (i / steps) * dist;
      const x = ballPos.x + Math.sin(aimAngle) * d;
      const z = ballPos.z + Math.cos(aimAngle) * d;
      const y = getGreenHeight(x, z) + 0.018;
      pts.push([x, y, z]);
    }
    return pts;
  }, [ballPos, holePos, aimAngle]);

  // Caddy Line: Predicted slope-bent trajectory when SKILL is active
  const caddyPoints = useMemo(() => {
    if (!skillActive || phase !== 'aiming') return null;
    const dist = getDistance2D(ballPos, holePos);
    const powerRatio = Math.min(1, dist / MAX_PUTT_DISTANCE);
    const speed = powerToInitialSpeed(powerRatio, spin.y);
    let sim = {
      pos: { ...ballPos },
      vel: { x: Math.sin(aimAngle) * speed, z: Math.cos(aimAngle) * speed },
      spin: { ...spin },
      isRolling: true,
      holed: false,
      lipOut: false,
    };
    const windParam = windSpeed ? { speed: windSpeed, angle: windAngle } : undefined;
    const pts: Array<[number, number, number]> = [[sim.pos.x, sim.pos.y + 0.025, sim.pos.z]];
    for (let i = 0; i < 120 && sim.isRolling; i++) {
      sim = stepBallPhysics(sim, holePos, 0.03, windParam);
      pts.push([sim.pos.x, sim.pos.y + 0.025, sim.pos.z]);
    }
    return pts;
  }, [skillActive, phase, ballPos, holePos, aimAngle, spin, windSpeed, windAngle]);

  return (
    <group>
      <BonusRing />

      {/* Golf Ball */}
      <mesh position={[ballPos.x, ballPos.y, ballPos.z]} castShadow>
        <sphereGeometry args={[BALL_RADIUS, 20, 20]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={isPangyaHit && phase === 'rolling' ? '#ff6a00' : '#000000'}
          emissiveIntensity={0.8}
          roughness={0.35}
          metalness={0.05}
        />
      </mesh>

      {/* Glowing directional flame/arrow marker above ball while aiming */}
      {phase === 'aiming' && (
        <group position={[ballPos.x, ballPos.y + 0.08, ballPos.z]} rotation={[0, aimAngle, 0]}>
          <mesh position={[0, 0.05, 0.02]}>
            <coneGeometry args={[0.04, 0.14, 12]} />
            <meshBasicMaterial color="#ff9f1c" transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.02, 0.02]}>
            <coneGeometry args={[0.055, 0.09, 12]} />
            <meshBasicMaterial color="#4ade80" transparent opacity={0.7} />
          </mesh>
        </group>
      )}

      {/* Aim Line */}
      {(phase === 'aiming' || phase === 'power_rising' || phase === 'accuracy_returning') && (
        <Line points={aimPoints} color="#ffffff" lineWidth={2} transparent opacity={0.75} />
      )}

      {/* Caddy Line (Predicted Slope Curve when SKILL active) */}
      {caddyPoints && caddyPoints.length > 1 && (
        <Line points={caddyPoints} color="#38bdf8" lineWidth={3.5} dashed dashSize={0.18} gapSize={0.1} />
      )}

      {/* Fiery Pangya Trail while rolling */}
      {trailPts.length > 1 && (
        <Line points={trailPts} color="#ff7b00" lineWidth={5} transparent opacity={0.85} />
      )}
    </group>
  );
}
