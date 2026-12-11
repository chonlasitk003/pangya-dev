import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function VolcanoMountain({
  position,
  radius = 8,
  height = 11,
  rotationY = 0,
}: {
  position: [number, number, number];
  radius?: number;
  height?: number;
  rotationY?: number;
}) {
  const craterRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (craterRef.current) {
      const mat = craterRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.5 + Math.sin(clock.getElapsedTime() * 2.8) * 0.45;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main dark volcanic cone */}
      <mesh position={[0, height / 2 - 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 0.24, radius, height, 14]} />
        <meshStandardMaterial color="#2b1e22" roughness={0.95} flatShading />
      </mesh>

      {/* Glowing magma crater at summit */}
      <mesh ref={craterRef} position={[0, height - 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 0.22, 16]} />
        <meshStandardMaterial color="#ff5500" emissive="#ff6a00" emissiveIntensity={1.6} />
      </mesh>

      {/* Lava stream streaking down the front slope */}
      <mesh position={[0, height * 0.46, radius * 0.55]} rotation={[-0.45, 0, 0]}>
        <boxGeometry args={[radius * 0.14, height * 0.9, 0.25]} />
        <meshStandardMaterial color="#ff4500" emissive="#ff5e00" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function ObsidianSpire({
  position,
  scale = 1,
  rotationY = 0,
}: {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
}) {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.4, 0]} rotation={[0.08, 0, 0.06]} castShadow>
        <coneGeometry args={[0.7, 3.0, 5]} />
        <meshStandardMaterial color="#1f1821" roughness={0.75} metalness={0.2} flatShading />
      </mesh>
      <mesh position={[0.6, 0.85, 0.3]} rotation={[-0.12, 0.4, -0.15]} castShadow>
        <coneGeometry args={[0.45, 1.8, 5]} />
        <meshStandardMaterial color="#2d222b" roughness={0.8} flatShading />
      </mesh>
      {/* Glowing magma crystal base */}
      <mesh position={[-0.4, 0.35, 0.35]} rotation={[0.2, 0.2, 0.3]}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#ff6b00" emissive="#ff4500" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function CharredTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.28, 2.4, 6]} />
        <meshStandardMaterial color="#241a18" roughness={0.95} />
      </mesh>
      <mesh position={[-0.45, 2.1, 0.1]} rotation={[0, 0, 0.6]} castShadow>
        <cylinderGeometry args={[0.06, 0.12, 1.2, 5]} />
        <meshStandardMaterial color="#241a18" roughness={0.95} />
      </mesh>
      <mesh position={[0.45, 2.3, -0.1]} rotation={[0, 0, -0.55]} castShadow>
        <cylinderGeometry args={[0.05, 0.11, 1.1, 5]} />
        <meshStandardMaterial color="#241a18" roughness={0.95} />
      </mesh>
      {/* Glowing ember leaves */}
      <mesh position={[0.55, 2.7, -0.1]}>
        <dodecahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial color="#ff4d00" emissive="#ff3b00" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

function LavaMineCart({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[1.5, 0.55, 0.95]} />
        <meshStandardMaterial color="#3b3338" metalness={0.5} roughness={0.6} />
      </mesh>
      {/* Glowing magma ore inside cart */}
      <mesh position={[0, 0.82, 0]}>
        <dodecahedronGeometry args={[0.35, 0]} />
        <meshStandardMaterial color="#ff6a00" emissive="#ff4500" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0.35, 0.78, 0.15]}>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#ff9100" emissive="#ff5500" emissiveIntensity={1.3} />
      </mesh>
      {/* Iron wheels */}
      {[0.52, -0.52].map((z) =>
        [-0.45, 0.45].map((x) => (
          <mesh key={`${x}-${z}`} position={[x, 0.22, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.08, 12]} />
            <meshStandardMaterial color="#1e191c" metalness={0.7} roughness={0.4} />
          </mesh>
        ))
      )}
    </group>
  );
}

function VolcanicEmbers() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 48;

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.sin(i * 1.7) * 16,
        z: Math.cos(i * 2.3) * 16,
        speed: 0.6 + (i % 5) * 0.25,
        offset: (i % 7) * 1.5,
      })),
    []
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    seeds.forEach((s, i) => {
      const y = ((t * s.speed + s.offset) % 9) + 0.2;
      const swayX = s.x + Math.sin(t * 1.5 + i) * 0.6;
      const swayZ = s.z + Math.cos(t * 1.3 + i) * 0.6;
      dummy.position.set(swayX, y, swayZ);
      const scale = 0.7 + Math.sin(t * 5 + i) * 0.35;
      dummy.scale.setScalar(Math.max(0.2, scale));
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <octahedronGeometry args={[0.055, 0]} />
      <meshBasicMaterial color="#ff9e2c" />
    </instancedMesh>
  );
}

export function BackgroundProps() {
  return (
    <group>
      {/* Towering Volcanoes around 360-degree horizon */}
      <VolcanoMountain position={[-3.5, -0.5, -24]} radius={10} height={14.5} rotationY={0.2} />
      <VolcanoMountain position={[18, -0.5, -20]} radius={8.5} height={11.5} rotationY={-0.6} />
      <VolcanoMountain position={[-22, -0.5, -8]} radius={9} height={12} rotationY={1.1} />
      <VolcanoMountain position={[16, -0.5, 19]} radius={8} height={10.5} rotationY={2.4} />
      <VolcanoMountain position={[-15, -0.5, 22]} radius={9.5} height={12.5} rotationY={-2.2} />

      {/* Obsidian Spires & Basalt Pillars around the green perimeter */}
      <ObsidianSpire position={[-9.5, -0.2, -10.5]} scale={1.15} rotationY={0.4} />
      <ObsidianSpire position={[9.8, -0.2, -10.2]} scale={1.2} rotationY={-0.7} />
      <ObsidianSpire position={[-11.5, -0.2, 4.5]} scale={1.0} rotationY={1.5} />
      <ObsidianSpire position={[11.5, -0.2, 5.2]} scale={1.1} rotationY={-1.3} />
      <ObsidianSpire position={[0.5, -0.2, 12.2]} scale={0.95} rotationY={2.8} />

      {/* Lava Mine Cart (Volcanic version of the cart in screenshot) */}
      <LavaMineCart position={[2.2, -0.05, -10.4]} />

      {/* Charred Ember Trees */}
      <CharredTree position={[-6.5, -0.1, -11.5]} scale={1.05} />
      <CharredTree position={[6.8, -0.1, -11.2]} scale={1.1} />
      <CharredTree position={[-10.8, -0.1, -3.5]} scale={0.95} />
      <CharredTree position={[10.5, -0.1, -2.5]} scale={1.0} />

      {/* Floating Glowing Volcanic Embers */}
      <VolcanicEmbers />
    </group>
  );
}
