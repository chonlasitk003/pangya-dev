export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Computes smooth, realistic putting green elevation at world (x, z).
 * Returns height in meters.
 */
export function getGreenHeight(x: number, z: number): number {
  const wave1 = Math.sin(x * 0.28 + 0.4) * Math.cos(z * 0.22 - 0.3) * 0.14;
  const wave2 = Math.sin((x + z) * 0.19) * 0.08;
  const gentleBowl = (x * x + z * z) * 0.0006;
  return wave1 + wave2 + gentleBowl;
}

/**
 * Computes partial derivatives (dh/dx, dh/dz) at (x, z) using central differences.
 */
export function getGreenSlope(x: number, z: number): { dx: number; dz: number } {
  const eps = 0.05;
  const dx = (getGreenHeight(x + eps, z) - getGreenHeight(x - eps, z)) / (2 * eps);
  const dz = (getGreenHeight(x, z + eps) - getGreenHeight(x, z - eps)) / (2 * eps);
  return { dx, dz };
}

export interface RoundSetup {
  ballPos: Vec3;
  holePos: Vec3;
  bonusRingPos: Vec3;
  windSpeed: number;
  windAngle: number;
}

/**
 * Generates deterministic-yet-varied ball & hole positions on the green for rounds 1..5.
 * Round 1 matches the reference screenshot (~4.04m distance, ~-0.07m elevation).
 */
export function getRoundSetup(round: number): RoundSetup {
  const presets: Array<{ bx: number; bz: number; hx: number; hz: number; windSpeed: number; windAngle: number }> = [
    { bx: 0.2, bz: 2.6, hx: -0.35, hz: -1.4, windSpeed: 0.8, windAngle: -0.6 },
    { bx: -2.2, bz: 3.1, hx: 1.6, hz: -2.0, windSpeed: 1.8, windAngle: 0.8 },
    { bx: 2.5, bz: 3.4, hx: -1.5, hz: -2.6, windSpeed: 2.5, windAngle: -1.2 },
    { bx: -1.4, bz: 4.2, hx: 2.2, hz: -3.1, windSpeed: 3.1, windAngle: 2.1 },
    { bx: 0.5, bz: 4.8, hx: -0.8, hz: -3.9, windSpeed: 4.0, windAngle: -0.3 },
  ];

  const p = presets[(round - 1) % presets.length];
  const rx = (p.bx + p.hx) * 0.5 + ((round % 2 === 0 ? 1 : -1) * 0.35);
  const rz = (p.bz + p.hz) * 0.5;
  return {
    ballPos: { x: p.bx, y: getGreenHeight(p.bx, p.bz), z: p.bz },
    holePos: { x: p.hx, y: getGreenHeight(p.hx, p.hz), z: p.hz },
    bonusRingPos: { x: rx, y: getGreenHeight(rx, rz), z: rz },
    windSpeed: p.windSpeed,
    windAngle: p.windAngle,
  };
}

export function getDistance2D(a: Vec3, b: Vec3): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return Math.sqrt(dx * dx + dz * dz);
}
