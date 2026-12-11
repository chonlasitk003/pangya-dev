import { getGreenHeight, getGreenSlope, type Vec3 } from './greenSlope';

export const BALL_RADIUS = 0.032; // slightly enlarged for clear visibility on web 3D
export const CUP_RADIUS = 0.135; // arcade-friendly Pangya cup radius
export const MAX_PUTT_DISTANCE = 10.0; // matches 10m scale on Pangya bar

export interface BallSimState {
  pos: Vec3;
  vel: { x: number; z: number };
  spin: { x: number; y: number };
  isRolling: boolean;
  holed: boolean;
  lipOut: boolean;
}

/**
 * Converts 0..1 power ratio into initial putting speed (m/s) calibrated to green friction.
 * With friction decel ~ 1.45 m/s^2, v = sqrt(2 * a * d) -> d = v^2 / (2 * a).
 */
export const GREEN_FRICTION = 1.45;

export function powerToInitialSpeed(powerRatio: number, topspinY: number): number {
  const targetDist = Math.max(0.2, powerRatio * MAX_PUTT_DISTANCE);
  // Topspin (+y) adds slight extra roll; backspin (-y) reduces roll slightly
  const spinFactor = 1 + topspinY * 0.08;
  return Math.sqrt(2 * GREEN_FRICTION * targetDist) * spinFactor;
}

export function stepBallPhysics(
  state: BallSimState,
  holePos: Vec3,
  dt: number,
  wind?: { speed: number; angle: number }
): BallSimState {
  if (!state.isRolling || state.holed) return state;

  const subSteps = 4;
  const subDt = Math.min(dt, 0.05) / subSteps;

  let { x, z } = state.pos;
  let { x: vx, z: vz } = state.vel;
  let holed = false;
  let lipOut = state.lipOut;

  for (let i = 0; i < subSteps; i++) {
    const slope = getGreenSlope(x, z);
    const speed = Math.hypot(vx, vz);

    // Gravity component along the green slope (scaled for fun, readable break)
    const gravityScale = 6.2;
    const axSlope = -slope.dx * gravityScale;
    const azSlope = -slope.dz * gravityScale;

    // Curve/sidespin subtle lateral acceleration while moving fast
    const curveScale = state.spin.x * 0.35;
    const axSpin = speed > 0.2 ? (-vz / speed) * curveScale : 0;
    const azSpin = speed > 0.2 ? (vx / speed) * curveScale : 0;

    // Subtle volcanic thermal wind push while ball is moving
    const windFactor = wind && speed > 0.15 ? wind.speed * 0.045 : 0;
    const axWind = Math.sin(wind?.angle ?? 0) * windFactor;
    const azWind = Math.cos(wind?.angle ?? 0) * windFactor;

    vx += (axSlope + axSpin + axWind) * subDt;
    vz += (azSlope + azSpin + azWind) * subDt;

    // Rolling friction opposing velocity
    const newSpeed = Math.hypot(vx, vz);
    if (newSpeed > 0.0001) {
      const frictionDrop = GREEN_FRICTION * subDt;
      if (newSpeed <= frictionDrop && Math.hypot(axSlope, azSlope) < GREEN_FRICTION * 0.85) {
        vx = 0;
        vz = 0;
      } else {
        const factor = Math.max(0, newSpeed - frictionDrop) / newSpeed;
        vx *= factor;
        vz *= factor;
      }
    }

    x += vx * subDt;
    z += vz * subDt;

    // Keep ball within green bounds (-12..12)
    const bound = 11.5;
    if (x < -bound || x > bound) {
      x = Math.max(-bound, Math.min(bound, x));
      vx *= -0.4;
    }
    if (z < -bound || z > bound) {
      z = Math.max(-bound, Math.min(bound, z));
      vz *= -0.4;
    }

    // Cup capture check
    const distToHole = Math.hypot(x - holePos.x, z - holePos.z);
    const currentSpeed = Math.hypot(vx, vz);
    if (distToHole < CUP_RADIUS) {
      if (currentSpeed < 3.6) {
        // Ball drops into the cup!
        x = holePos.x;
        z = holePos.z;
        vx = 0;
        vz = 0;
        holed = true;
        break;
      } else if (!lipOut && distToHole < CUP_RADIUS * 0.85) {
        // Too fast: lip-out deflection!
        lipOut = true;
        vx *= 0.55;
        vz *= 0.55;
        const nx = (x - holePos.x) / (distToHole || 1);
        const nz = (z - holePos.z) / (distToHole || 1);
        vx += nz * 0.7;
        vz -= nx * 0.7;
      }
    }
  }

  const finalSpeed = Math.hypot(vx, vz);
  const stillRolling = !holed && finalSpeed > 0.025;
  const y = holed ? getGreenHeight(x, z) - 0.05 : getGreenHeight(x, z) + BALL_RADIUS;

  return {
    pos: { x, y, z },
    vel: stillRolling ? { x: vx, z: vz } : { x: 0, z: 0 },
    spin: state.spin,
    isRolling: stillRolling,
    holed,
    lipOut,
  };
}
