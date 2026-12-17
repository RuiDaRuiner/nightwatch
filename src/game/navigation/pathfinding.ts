import { AABBCollider, Vec2 } from '../types';

export interface NavGraph {
  nodes: Vec2[];
  adjacency: number[][];
}

function pointBlocked(p: Vec2, colliders: readonly AABBCollider[], margin: number): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (!c.blocksMovement) continue;
    if (
      p.x >= c.minX - margin &&
      p.x <= c.maxX + margin &&
      p.z >= c.minZ - margin &&
      p.z <= c.maxZ + margin
    ) {
      return true;
    }
  }
  return false;
}

export function segmentHasLineOfSight(
  a: Vec2,
  b: Vec2,
  colliders: readonly AABBCollider[],
  margin = 0.32,
): boolean {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(2, Math.ceil(dist / 0.25));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const p = { x: a.x + dx * t, z: a.z + dz * t };
    if (pointBlocked(p, colliders, margin)) return false;
  }
  return true;
}

export function buildNavGraph(
  waypoints: readonly Vec2[],
  colliders: readonly AABBCollider[],
  margin = 0.3,
): NavGraph {
  const nodes = waypoints.map((w) => ({ x: w.x, z: w.z }));
  const adjacency: number[][] = nodes.map(() => []);

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (segmentHasLineOfSight(nodes[i], nodes[j], colliders, margin)) {
        adjacency[i].push(j);
        adjacency[j].push(i);
      }
    }
  }

  return { nodes, adjacency };
}

/**
 * Finds a clean walkable path from `start` to `goal` using the navigation graph (A*).
 */
export function findPath(
  start: Vec2,
  goal: Vec2,
  graph: NavGraph,
  colliders: readonly AABBCollider[],
  margin = 0.3,
): Vec2[] {
  if (segmentHasLineOfSight(start, goal, colliders, margin)) {
    return [goal];
  }

  // Find closest visible node to start & goal
  const startCandidates: number[] = [];
  const goalCandidates: number[] = [];

  for (let i = 0; i < graph.nodes.length; i++) {
    if (segmentHasLineOfSight(start, graph.nodes[i], colliders, margin)) {
      startCandidates.push(i);
    }
    if (segmentHasLineOfSight(goal, graph.nodes[i], colliders, margin)) {
      goalCandidates.push(i);
    }
  }

  // Fallback to absolute nearest node if visibility check missed due to tight margin
  if (startCandidates.length === 0) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < graph.nodes.length; i++) {
      const d = Math.hypot(start.x - graph.nodes[i].x, start.z - graph.nodes[i].z);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    startCandidates.push(best);
  }
  if (goalCandidates.length === 0) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < graph.nodes.length; i++) {
      const d = Math.hypot(goal.x - graph.nodes[i].x, goal.z - graph.nodes[i].z);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    goalCandidates.push(best);
  }

  const goalSet = new Set(goalCandidates);
  const n = graph.nodes.length;
  const gScore = new Float64Array(n).fill(Infinity);
  const fScore = new Float64Array(n).fill(Infinity);
  const cameFrom = new Int32Array(n).fill(-1);
  const open = new Set<number>();

  for (const s of startCandidates) {
    gScore[s] = Math.hypot(start.x - graph.nodes[s].x, start.z - graph.nodes[s].z);
    fScore[s] = gScore[s] + Math.hypot(goal.x - graph.nodes[s].x, goal.z - graph.nodes[s].z);
    open.add(s);
  }

  let reachedGoalNode = -1;
  let bestGoalTotal = Infinity;

  while (open.size > 0) {
    let current = -1;
    let lowestF = Infinity;
    for (const idx of open) {
      if (fScore[idx] < lowestF) {
        lowestF = fScore[idx];
        current = idx;
      }
    }
    if (current === -1) break;
    open.delete(current);

    if (goalSet.has(current)) {
      const total =
        gScore[current] +
        Math.hypot(goal.x - graph.nodes[current].x, goal.z - graph.nodes[current].z);
      if (total < bestGoalTotal) {
        bestGoalTotal = total;
        reachedGoalNode = current;
      }
      continue;
    }

    for (const neighbor of graph.adjacency[current]) {
      const stepCost = Math.hypot(
        graph.nodes[current].x - graph.nodes[neighbor].x,
        graph.nodes[current].z - graph.nodes[neighbor].z,
      );
      const tentativeG = gScore[current] + stepCost;
      if (tentativeG < gScore[neighbor]) {
        cameFrom[neighbor] = current;
        gScore[neighbor] = tentativeG;
        fScore[neighbor] =
          tentativeG +
          Math.hypot(goal.x - graph.nodes[neighbor].x, goal.z - graph.nodes[neighbor].z);
        open.add(neighbor);
      }
    }
  }

  if (reachedGoalNode === -1) {
    return [goal];
  }

  const nodeChain: Vec2[] = [];
  let curr = reachedGoalNode;
  while (curr !== -1) {
    nodeChain.push(graph.nodes[curr]);
    curr = cameFrom[curr];
  }
  nodeChain.reverse();
  nodeChain.push(goal);
  return nodeChain;
}
