import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getGreenHeight } from '../../physics/greenSlope';

export function GreenTerrain() {
  const lavaMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const geometry = useMemo(() => {
    const size = 26;
    const segments = 96;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    // Volcanic emerald-moss stripes + dark basalt collar
    const cLight = new THREE.Color('#42b837');
    const cDark = new THREE.Color('#2f8f29');
    const cRock = new THREE.Color('#2c2226');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getGreenHeight(x, z);
      pos.setY(i, y);

      const stripe = Math.floor((z + 20) / 1.1) % 2 === 0;
      const distFromCenter = Math.hypot(x, z);
      const baseColor = distFromCenter > 10.6 ? cRock : stripe ? cLight : cDark;

      colors[i * 3] = baseColor.r;
      colors[i * 3 + 1] = baseColor.g;
      colors[i * 3 + 2] = baseColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame(({ clock }) => {
    if (lavaMatRef.current) {
      lavaMatRef.current.emissiveIntensity = 1.2 + Math.sin(clock.getElapsedTime() * 2.2) * 0.28;
    }
  });

  return (
    <group>
      {/* Playable Volcanic Green Island */}
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Dark Basalt Cliff Rim around the green */}
      <mesh position={[0, -0.35, 0]} receiveShadow>
        <cylinderGeometry args={[12.8, 14.2, 0.7, 36]} />
        <meshStandardMaterial color="#251c20" roughness={0.95} />
      </mesh>

      {/* Glowing Molten Lava Sea surrounding the island */}
      <mesh position={[0, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[12.4, 60, 48]} />
        <meshStandardMaterial
          ref={lavaMatRef}
          color="#ff3b00"
          emissive="#ff5500"
          emissiveIntensity={1.3}
          roughness={0.4}
        />
      </mesh>
    </group>
  );
}
