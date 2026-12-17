import { AABBCollider, Vec2 } from '../types';

/**
 * Resolves a circle of given `radius` against an array of AABB colliders.
 * Performs two passes for clean sliding along corners without sticking.
 */
export function resolveCircleCollisions(
  pos: Vec2,
  radius: number,
  colliders: readonly AABBCollider[],
  worldBounds: { minX: number; maxX: number; minZ: number; maxZ: number },
): Vec2 {
  let x = Math.max(worldBounds.minX + radius, Math.min(worldBounds.maxX - radius, pos.x));
  let z = Math.max(worldBounds.minZ + radius, Math.min(worldBounds.maxZ - radius, pos.z));

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (!c.blocksMovement) continue;

      const closestX = Math.max(c.minX, Math.min(c.maxX, x));
      const closestZ = Math.max(c.minZ, Math.min(c.maxZ, z));

      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          // Center is inside AABB: push out along nearest edge
          const leftPen = Math.abs(x - c.minX);
          const rightPen = Math.abs(c.maxX - x);
          const topPen = Math.abs(z - c.minZ);
          const bottomPen = Math.abs(c.maxZ - z);
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) x = c.minX - radius;
          else if (minPen === rightPen) x = c.maxX + radius;
          else if (minPen === topPen) z = c.minZ - radius;
          else z = c.maxZ + radius;
        }
      }
    }
  }

  x = Math.max(worldBounds.minX + radius, Math.min(worldBounds.maxX - radius, x));
  z = Math.max(worldBounds.minZ + radius, Math.min(worldBounds.maxZ - radius, z));

  return { x, z };
}

export function distanceSq2D(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz;
}
