import { Canvas } from '@react-three/fiber';
import { GreenTerrain } from './GreenTerrain';
import { SlopeGrid } from './SlopeGrid';
import { HoleBeacon } from './HoleBeacon';
import { BackgroundProps } from './BackgroundProps';
import { CharacterAndMascot } from './CharacterAndMascot';
import { BallAndAimLine } from './BallAndAimLine';
import { CameraController } from '../camera/CameraController';

export function GameScene() {
  return (
    <Canvas
      shadows
      camera={{ fov: 46, near: 0.1, far: 140, position: [0, 1.5, 5.2] }}
      className="w-full h-full block"
    >
      {/* Dramatic Volcanic Sky & Atmosphere */}
      <color attach="background" args={['#261016']} />
      <fog attach="fog" args={['#3b1714', 18, 62]} />

      <ambientLight intensity={0.6} color="#ffd5b8" />
      <directionalLight
        position={[12, 18, 8]}
        intensity={1.45}
        color="#ffbe8a"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />
      {/* Warm sky above + glowing magma bounce light from below */}
      <hemisphereLight args={['#ff8b5c', '#ff3b00', 0.55]} />

      <CameraController />
      <GreenTerrain />
      <SlopeGrid />
      <HoleBeacon />
      <BackgroundProps />
      <CharacterAndMascot />
      <BallAndAimLine />
    </Canvas>
  );
}
