import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';

export function CameraController() {
  const { camera, gl } = useThree();
  const targetVec = useRef(new THREE.Vector3());
  const posVec = useRef(new THREE.Vector3());
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      isDraggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      // 360-degree horizontal orbit + vertical pitch
      useGameStore.getState().orbitCamera(-dx * 0.0075, dy * 0.0055);
    };

    const onPointerUp = () => {
      isDraggingRef.current = false;
      dom.style.cursor = 'grab';
    };

    const onWheel = (e: WheelEvent) => {
      useGameStore.getState().zoomCamera(e.deltaY * 0.0025);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('contextmenu', onContextMenu);

    return () => {
      dom.style.cursor = 'default';
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl]);

  useFrame((_, dt) => {
    const store = useGameStore.getState();
    store.tick(dt);

    const { ballPos, holePos, aimAngle, cameraMode, cameraYaw, cameraPitch, cameraDistance } = store;

    if (cameraMode === 'overview') {
      // High drone overview with 360 orbit support
      const angle = aimAngle + Math.PI + cameraYaw;
      const dist = 10.5;
      posVec.current.set(Math.sin(angle) * dist, 9.2, Math.cos(angle) * dist);
      targetVec.current.set(0, 0, -0.5);
    } else if (cameraMode === 'follow') {
      // Follow rolling ball from behind + allow orbit
      const orbitAngle = aimAngle + Math.PI + cameraYaw;
      const horiz = Math.cos(cameraPitch) * 2.6;
      const vert = Math.sin(cameraPitch) * 2.6 + 0.4;
      posVec.current.set(
        ballPos.x + Math.sin(orbitAngle) * horiz,
        ballPos.y + vert,
        ballPos.z + Math.cos(orbitAngle) * horiz
      );
      targetVec.current.set(
        (ballPos.x + holePos.x) * 0.5,
        ballPos.y + 0.25,
        (ballPos.z + holePos.z) * 0.5
      );
    } else {
      // 'aim' camera: 360-degree spherical orbit around the ball/golfer
      const orbitAngle = aimAngle + Math.PI + cameraYaw;
      const horiz = Math.cos(cameraPitch) * cameraDistance;
      const vert = Math.sin(cameraPitch) * cameraDistance + 0.25;

      posVec.current.set(
        ballPos.x + Math.sin(orbitAngle) * horiz,
        ballPos.y + vert,
        ballPos.z + Math.cos(orbitAngle) * horiz
      );

      // Look slightly ahead along aimAngle when yaw is near 0, or at ball when orbiting
      const lookBlend = Math.max(0, Math.cos(cameraYaw));
      targetVec.current.set(
        ballPos.x + Math.sin(aimAngle) * 1.4 * lookBlend,
        ballPos.y + 0.35,
        ballPos.z + Math.cos(aimAngle) * 1.4 * lookBlend
      );
    }

    camera.position.lerp(posVec.current, 0.14);
    camera.lookAt(targetVec.current);
  });

  return null;
}
