import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { getGreenHeight } from '../../physics/greenSlope';

function PaperBagMascot() {
  const mascotRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const ballPos = useGameStore((s) => s.ballPos);
  const aimAngle = useGameStore((s) => s.aimAngle);
  const phase = useGameStore((s) => s.phase);
  const papelMessage = useGameStore((s) => s.papelMessage);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Place mascot to the right-forward side of the golfer's view
    const rightX = Math.cos(aimAngle);
    const rightZ = -Math.sin(aimAngle);
    const fwdX = Math.sin(aimAngle);
    const fwdZ = Math.cos(aimAngle);

    const mx = ballPos.x + rightX * 1.15 + fwdX * 0.9;
    const mz = ballPos.z + rightZ * 1.15 + fwdZ * 0.9;
    const groundY = getGreenHeight(mx, mz);
    const excited = phase === 'holed' ? Math.abs(Math.sin(t * 7)) * 0.25 : 0;
    const bob = Math.sin(t * 2.6) * 0.08 + excited;

    if (mascotRef.current) {
      mascotRef.current.position.set(mx, groundY + 0.72 + bob, mz);
      mascotRef.current.rotation.y = aimAngle + Math.PI + Math.sin(t * 1.3) * 0.15;
      mascotRef.current.rotation.z = Math.sin(t * 2.1) * 0.06;
    }
    if (shadowRef.current) {
      shadowRef.current.position.set(mx, groundY + 0.015, mz);
      const s = Math.max(0.4, 1 - bob * 1.2);
      shadowRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group>
      <group ref={mascotRef}>
        {/* Paper bag body */}
        <mesh castShadow>
          <boxGeometry args={[0.38, 0.44, 0.28]} />
          <meshStandardMaterial color="#f5dfd0" roughness={0.85} />
        </mesh>
        {/* Top folded rim */}
        <mesh position={[0, 0.24, 0]} castShadow>
          <boxGeometry args={[0.4, 0.06, 0.3]} />
          <meshStandardMaterial color="#e8cbb8" roughness={0.85} />
        </mesh>
        {/* Top handle tab */}
        <mesh position={[0, 0.29, 0]}>
          <boxGeometry args={[0.1, 0.06, 0.06]} />
          <meshStandardMaterial color="#5c3d28" />
        </mesh>
        {/* Cute eyes & mouth on front (+Z) */}
        <mesh position={[-0.08, 0.06, 0.145]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#3b281c" />
        </mesh>
        <mesh position={[0.08, 0.06, 0.145]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#3b281c" />
        </mesh>
        {/* Blush */}
        <mesh position={[-0.12, 0.02, 0.143]}>
          <circleGeometry args={[0.025, 10]} />
          <meshBasicMaterial color="#ff9aa2" />
        </mesh>
        <mesh position={[0.12, 0.02, 0.143]}>
          <circleGeometry args={[0.025, 10]} />
          <meshBasicMaterial color="#ff9aa2" />
        </mesh>
        {/* Smile */}
        <mesh position={[0, 0.02, 0.145]}>
          <boxGeometry args={[0.05, 0.016, 0.01]} />
          <meshBasicMaterial color="#3b281c" />
        </mesh>

        {/* Papel Speech Bubble */}
        <Html position={[0, 0.45, 0]} center distanceFactor={6.5} zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap px-2.5 py-1 rounded-xl bg-white/95 text-slate-900 font-bold text-[11px] border-2 border-amber-400 shadow-md">
            {papelMessage}
          </div>
        </Html>
      </group>

      {/* Mascot ground shadow */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.22, 16]} />
        <meshBasicMaterial color="#0b2908" transparent opacity={0.32} />
      </mesh>
    </group>
  );
}

function SparklesAroundGolfer() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 18;

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        angle: (i / count) * Math.PI * 2,
        radius: 0.25 + (i % 3) * 0.14,
        speed: 0.8 + (i % 4) * 0.25,
        yOffset: (i % 5) * 0.28,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    seeds.forEach((s, i) => {
      const a = s.angle + t * 0.9;
      const y = ((s.yOffset + t * s.speed * 0.35) % 1.45) + 0.15;
      dummy.position.set(Math.cos(a) * s.radius, y, Math.sin(a) * s.radius);
      const scale = 0.6 + Math.sin(t * 4 + i) * 0.4;
      dummy.scale.setScalar(Math.max(0.1, scale));
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[0.022, 0]} />
      <meshBasicMaterial color="#d8ff7a" />
    </instancedMesh>
  );
}

export function CharacterAndMascot() {
  const ballPos = useGameStore((s) => s.ballPos);
  const aimAngle = useGameStore((s) => s.aimAngle);
  const phase = useGameStore((s) => s.phase);

  const golferRef = useRef<THREE.Group>(null);
  const armsClubRef = useRef<THREE.Group>(null);
  const swingTimeRef = useRef(0);

  // Position golfer to the left of the ball relative to aimAngle (right-handed golfer)
  const leftX = -Math.cos(aimAngle);
  const leftZ = Math.sin(aimAngle);
  const gx = ballPos.x + leftX * 0.42;
  const gz = ballPos.z + leftZ * 0.42;
  const gy = getGreenHeight(gx, gz);

  useFrame((_, dt) => {
    if (!armsClubRef.current) return;

    if (phase === 'swinging') {
      swingTimeRef.current += dt;
      // Quick backswing then crisp follow-through
      const p = Math.min(1, swingTimeRef.current / 0.28);
      const swingAngle = p < 0.4 ? -p * 1.4 : -0.56 + (p - 0.4) * 2.1;
      armsClubRef.current.rotation.x = swingAngle;
    } else {
      swingTimeRef.current = 0;
      // Gentle idle breathing
      armsClubRef.current.rotation.x = THREE.MathUtils.lerp(armsClubRef.current.rotation.x, 0, 0.15);
    }
  });

  return (
    <group>
      {/* Stylized Anime Golfer (Blue hair, teal hoodie, white shorts, putter) */}
      <group
        ref={golferRef}
        position={[gx, gy, gz]}
        rotation={[0, aimAngle - Math.PI / 2, 0]}
        visible={phase !== 'rolling' && phase !== 'holed'}
      >
        <SparklesAroundGolfer />

        {/* Sneakers */}
        <mesh position={[-0.1, 0.06, 0]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.18]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[0.1, 0.06, 0]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.18]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>

        {/* Legs */}
        <mesh position={[-0.09, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.045, 0.5, 10]} />
          <meshStandardMaterial color="#ffe0c8" />
        </mesh>
        <mesh position={[0.09, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.045, 0.5, 10]} />
          <meshStandardMaterial color="#ffe0c8" />
        </mesh>

        {/* Blue ribbon on left thigh (detail from screenshot) */}
        <mesh position={[-0.09, 0.47, 0]}>
          <cylinderGeometry args={[0.056, 0.056, 0.04, 10]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>

        {/* White Shorts */}
        <mesh position={[0, 0.62, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.15, 0.2, 12]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>

        {/* Teal Hoodie Torso (slightly leaning forward) */}
        <group position={[0, 0.72, 0]} rotation={[0.28, 0, 0]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.14, 0.42, 12]} />
            <meshStandardMaterial color="#14b8a6" roughness={0.65} />
          </mesh>
          {/* White jacket stripe */}
          <mesh position={[0, 0.2, 0.135]}>
            <boxGeometry args={[0.04, 0.4, 0.02]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>

          {/* Head */}
          <group position={[0, 0.54, 0.04]}>
            <mesh castShadow>
              <sphereGeometry args={[0.145, 16, 16]} />
              <meshStandardMaterial color="#ffe4cf" />
            </mesh>
            {/* Blue Anime Hair Cap & Long Flowing Back Hair */}
            <mesh position={[0, 0.03, -0.02]} castShadow>
              <sphereGeometry args={[0.155, 16, 16]} />
              <meshStandardMaterial color="#0284c7" roughness={0.45} />
            </mesh>
            <mesh position={[0, -0.14, -0.11]} rotation={[0.25, 0, 0]} castShadow>
              <coneGeometry args={[0.16, 0.42, 12]} />
              <meshStandardMaterial color="#0369a1" roughness={0.45} />
            </mesh>
          </group>

          {/* Arms + Putter Club */}
          <group ref={armsClubRef} position={[0, 0.34, 0.08]}>
            {/* Left & Right Arms */}
            <mesh position={[-0.12, -0.16, 0.08]} rotation={[-0.35, 0, -0.2]} castShadow>
              <cylinderGeometry args={[0.036, 0.032, 0.36, 8]} />
              <meshStandardMaterial color="#14b8a6" />
            </mesh>
            <mesh position={[0.12, -0.16, 0.08]} rotation={[-0.35, 0, 0.2]} castShadow>
              <cylinderGeometry args={[0.036, 0.032, 0.36, 8]} />
              <meshStandardMaterial color="#14b8a6" />
            </mesh>

            {/* Putter Shaft */}
            <mesh position={[0, -0.48, 0.18]} rotation={[0.12, 0, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.012, 0.72, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.2} />
            </mesh>
            {/* Putter Head */}
            <mesh position={[0.03, -0.82, 0.22]} castShadow>
              <boxGeometry args={[0.12, 0.04, 0.05]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.25} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Floating Paper Bag Mascot */}
      <PaperBagMascot />
    </group>
  );
}
