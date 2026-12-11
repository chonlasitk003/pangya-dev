import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { getDistance2D } from '../../physics/greenSlope';
import { CUP_RADIUS } from '../../physics/ballPhysics';

function CupFireworks() {
  const phase = useGameStore((s) => s.phase);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const startTimeRef = useRef<number | null>(null);
  const count = 28;

  const sparks = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        const speed = 1.2 + (i % 4) * 0.55;
        return {
          vx: Math.cos(angle) * speed * 0.6,
          vy: 2.2 + (i % 5) * 0.45,
          vz: Math.sin(angle) * speed * 0.6,
        };
      }),
    []
  );

  useFrame(({ clock }) => {
    if (phase !== 'holed') {
      startTimeRef.current = null;
      return;
    }
    if (startTimeRef.current === null) {
      startTimeRef.current = clock.getElapsedTime();
    }
    if (!meshRef.current) return;

    const elapsed = (clock.getElapsedTime() - startTimeRef.current) % 1.8;
    sparks.forEach((s, i) => {
      const x = s.vx * elapsed;
      const y = s.vy * elapsed - 2.4 * elapsed * elapsed;
      const z = s.vz * elapsed;
      dummy.position.set(x, Math.max(0, y), z);
      const scale = Math.max(0.05, 1.1 - elapsed * 0.6);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (phase !== 'holed') return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[0.045, 0]} />
      <meshBasicMaterial color="#ffd43b" />
    </instancedMesh>
  );
}

export function HoleBeacon() {
  const holePos = useGameStore((s) => s.holePos);
  const ballPos = useGameStore((s) => s.ballPos);
  const beamRef = useRef<THREE.Mesh>(null);

  const dist = getDistance2D(ballPos, holePos);
  const elevDiff = holePos.y - (ballPos.y - 0.032);
  const elevSign = elevDiff >= 0 ? '+' : '';

  useFrame(({ clock }) => {
    if (beamRef.current) {
      const pulse = 0.28 + Math.sin(clock.getElapsedTime() * 3) * 0.06;
      (beamRef.current.material as THREE.MeshBasicMaterial).opacity = pulse;
    }
  });

  return (
    <group position={[holePos.x, holePos.y, holePos.z]}>
      <CupFireworks />

      {/* Dark inner cup */}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[CUP_RADIUS * 0.88, 28]} />
        <meshBasicMaterial color="#111611" />
      </mesh>

      {/* White cup rim */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[CUP_RADIUS * 0.85, CUP_RADIUS, 28]} />
        <meshStandardMaterial color="#f5f7f2" roughness={0.5} />
      </mesh>

      {/* Mini Flagstick */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 8]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.3} />
      </mesh>

      {/* Red Flag */}
      <mesh position={[0.14, 1.0, 0]}>
        <boxGeometry args={[0.28, 0.16, 0.015]} />
        <meshStandardMaterial color="#ef2b2d" roughness={0.5} />
      </mesh>

      {/* Vertical Glowing Green Beam */}
      <mesh ref={beamRef} position={[0, 3.2, 0]}>
        <cylinderGeometry args={[0.14, 0.16, 6.4, 20, 1, true]} />
        <meshBasicMaterial
          color="#6dff45"
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Floating Distance & Elevation HUD */}
      <Html position={[0, 1.45, 0]} center distanceFactor={8} zIndexRange={[10, 0]}>
        <div className="pointer-events-none select-none flex flex-col items-center text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
          <div className="flex items-center gap-1 text-xs font-bold bg-black/45 px-2 py-0.5 rounded-full border border-white/25 backdrop-blur-xs">
            <span className="text-amber-300">▲</span>
            <span>
              {elevSign}
              {elevDiff.toFixed(2)}m
            </span>
          </div>
          <div className="mt-1 text-sm font-extrabold tracking-wide bg-black/55 px-2.5 py-0.5 rounded-md border border-lime-300/40">
            {dist.toFixed(2)}m
          </div>
        </div>
      </Html>
    </group>
  );
}
