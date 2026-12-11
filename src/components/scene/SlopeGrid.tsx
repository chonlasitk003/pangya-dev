import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getGreenHeight, getGreenSlope } from '../../physics/greenSlope';
import { useGameStore } from '../../store/gameStore';

export function SlopeGrid() {
  const showGrid = useGameStore((s) => s.showGrid);
  const ballPos = useGameStore((s) => s.ballPos);
  const holePos = useGameStore((s) => s.holePos);

  const dotsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const centerX = (ballPos.x + holePos.x) * 0.5;
  const centerZ = (ballPos.z + holePos.z) * 0.5;

  const gridSize = 8; // 8m x 8m grid around the putt
  const step = 0.8;
  const countPerAxis = Math.floor(gridSize / step);

  // Build glowing green grid lines draped over the green heightmap
  const lineGeometry = useMemo(() => {
    const positions: number[] = [];
    const half = (countPerAxis * step) / 2;
    const minX = centerX - half;
    const minZ = centerZ - half;

    // Lines along X
    for (let iz = 0; iz <= countPerAxis; iz++) {
      const z = minZ + iz * step;
      for (let ix = 0; ix < countPerAxis; ix++) {
        const x1 = minX + ix * step;
        const x2 = minX + (ix + 1) * step;
        positions.push(x1, getGreenHeight(x1, z) + 0.012, z);
        positions.push(x2, getGreenHeight(x2, z) + 0.012, z);
      }
    }

    // Lines along Z
    for (let ix = 0; ix <= countPerAxis; ix++) {
      const x = minX + ix * step;
      for (let iz = 0; iz < countPerAxis; iz++) {
        const z1 = minZ + iz * step;
        const z2 = minZ + (iz + 1) * step;
        positions.push(x, getGreenHeight(x, z1) + 0.012, z1);
        positions.push(x, getGreenHeight(x, z2) + 0.012, z2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geo;
  }, [centerX, centerZ, countPerAxis, step]);

  // Precompute grid cell centers & slope vectors for animated slope dots
  const dotData = useMemo(() => {
    const items: Array<{ x: number; z: number; dx: number; dz: number; mag: number }> = [];
    const half = (countPerAxis * step) / 2;
    const minX = centerX - half;
    const minZ = centerZ - half;

    for (let ix = 0; ix <= countPerAxis; ix++) {
      for (let iz = 0; iz <= countPerAxis; iz++) {
        const x = minX + ix * step;
        const z = minZ + iz * step;
        const slope = getGreenSlope(x, z);
        const mag = Math.hypot(slope.dx, slope.dz);
        items.push({ x, z, dx: -slope.dx, dz: -slope.dz, mag });
      }
    }
    return items;
  }, [centerX, centerZ, countPerAxis, step]);

  useFrame(({ clock }) => {
    if (!showGrid || !dotsRef.current) return;
    const t = clock.getElapsedTime();
    const cycle = (t * 0.85) % 1;

    dotData.forEach((d, idx) => {
      // Drift dot slightly downhill to show slope direction
      const driftScale = Math.min(0.45, d.mag * 3.5);
      const px = d.x + d.dx * driftScale * (cycle - 0.5) * 4;
      const pz = d.z + d.dz * driftScale * (cycle - 0.5) * 4;
      const py = getGreenHeight(px, pz) + 0.022;

      dummy.position.set(px, py, pz);
      const s = d.mag > 0.01 ? 1.0 : 0.65;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      dotsRef.current!.setMatrixAt(idx, dummy.matrix);
    });
    dotsRef.current.instanceMatrix.needsUpdate = true;
  });

  if (!showGrid) return null;

  return (
    <group>
      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial color="#9eff57" transparent opacity={0.55} />
      </lineSegments>

      <instancedMesh ref={dotsRef} args={[undefined, undefined, dotData.length]}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </instancedMesh>
    </group>
  );
}
