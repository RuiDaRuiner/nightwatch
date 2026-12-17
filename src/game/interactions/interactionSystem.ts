import { INTERACTIVE_OBJECTS } from '../content/officeLayout';
import { distanceSq2D } from '../navigation/collision';
import { InteractiveObjectDef, NpcState, Vec2 } from '../types';

export interface ActivePrompt {
  id: string;
  label: string;
  sublabel: string;
  objectDef?: InteractiveObjectDef;
  npcTarget?: NpcState;
  isNpcTalk?: boolean;
}

export function findNearestInteraction(
  playerPos: Vec2,
  npcOrNpcs: NpcState | NpcState[],
  seatedAtId: string | null,
): ActivePrompt | null {
  if (seatedAtId) {
    return {
      id: 'stand_up',
      label: 'Stand Up from Workstation',
      sublabel: 'Return to 3D Office',
    };
  }

  const npcs = Array.isArray(npcOrNpcs) ? npcOrNpcs : [npcOrNpcs];

  let bestDistSq = Infinity;
  let bestObj: InteractiveObjectDef | null = null;

  for (const obj of INTERACTIVE_OBJECTS) {
    const dSq = distanceSq2D(playerPos, obj.position);
    if (dSq <= obj.range * obj.range && dSq < bestDistSq) {
      bestDistSq = dSq;
      bestObj = obj;
    }
  }

  let bestNpc: NpcState | null = null;
  let bestNpcDistSq = bestDistSq;

  for (const npc of npcs) {
    if (!npc.onDuty || npc.activity === 'off_duty') continue;
    const dSq = distanceSq2D(playerPos, npc.position);
    if (dSq <= 1.75 * 1.75 && dSq < bestNpcDistSq) {
      bestNpcDistSq = dSq;
      bestNpc = npc;
    }
  }

  if (bestNpc) {
    return {
      id: bestNpc.id,
      label: `Talk to ${bestNpc.name}`,
      sublabel: bestNpc.role,
      npcTarget: bestNpc,
      isNpcTalk: true,
    };
  }

  if (!bestObj) return null;

  return {
    id: bestObj.id,
    label: bestObj.promptLabel,
    sublabel: bestObj.displayName,
    objectDef: bestObj,
  };
}
