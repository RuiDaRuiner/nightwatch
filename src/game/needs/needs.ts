import { PlayerNeeds } from '../types';

export function clampNeed(val: number): number {
  return Math.max(0, Math.min(100, val));
}

export function createInitialNeeds(): PlayerNeeds {
  return {
    energy: 84,
    hunger: 22,
    thirst: 28,
    bladder: 18,
    focus: 82,
    stress: 16,
    mood: 78,
    caffeine: 10,
  };
}

export interface NeedStepContext {
  isWorkingAtSoc: boolean;
  isResting: boolean;
  isBriskWalking: boolean;
}

/**
 * Advances player needs smoothly over `deltaSimMinutes`.
 * Calibrated so needs evolve over in-game hours rather than frantic seconds:
 * - Energy drains ~4.2 pts/hour (faster when tired/working, recovers ~22 pts/hour resting)
 * - Hunger rises ~5.0 pts/hour
 * - Thirst rises ~6.5 pts/hour
 * - Bladder rises ~4.5 pts/hour + caffeine diuretic boost
 * - Caffeine decays ~12 pts/hour
 */
export function advanceNeeds(
  needs: PlayerNeeds,
  deltaSimMinutes: number,
  ctx: NeedStepContext,
): PlayerNeeds {
  if (deltaSimMinutes <= 0) return needs;
  const hours = deltaSimMinutes / 60;

  let energyDelta = -4.2 * hours;
  if (ctx.isResting) {
    energyDelta = 24.0 * hours;
  } else if (ctx.isBriskWalking) {
    energyDelta -= 1.8 * hours;
  }

  const hungerDelta = (ctx.isResting ? 3.0 : 5.2) * hours;
  const thirstDelta = (ctx.isBriskWalking ? 8.5 : 6.4) * hours;

  const caffeineDecay = Math.min(needs.caffeine, 13.0 * hours);
  const bladderDelta = (4.2 + (needs.caffeine > 25 ? 2.4 : 0)) * hours;

  const nextEnergy = clampNeed(needs.energy + energyDelta);
  const nextHunger = clampNeed(needs.hunger + hungerDelta);
  const nextThirst = clampNeed(needs.thirst + thirstDelta);
  const nextBladder = clampNeed(needs.bladder + bladderDelta);
  const nextCaffeine = clampNeed(needs.caffeine - caffeineDecay);

  let stressDelta = ctx.isResting ? -12.0 * hours : ctx.isWorkingAtSoc ? 1.8 * hours : -1.2 * hours;
  if (nextBladder > 75) stressDelta += 4.5 * hours;
  if (nextEnergy < 25) stressDelta += 3.5 * hours;
  if (nextCaffeine > 75) stressDelta += 4.0 * hours;
  const nextStress = clampNeed(needs.stress + stressDelta);

  // Focus drifts toward a natural equilibrium determined by energy, caffeine, discomfort, and stress
  const discomfortPenalty =
    (nextHunger > 75 ? (nextHunger - 75) * 0.45 : 0) +
    (nextThirst > 75 ? (nextThirst - 75) * 0.45 : 0) +
    (nextBladder > 75 ? (nextBladder - 75) * 0.55 : 0);
  const caffeineBoost = Math.min(14, nextCaffeine * 0.22);
  const targetFocus = clampNeed(
    nextEnergy * 0.72 + 26 + caffeineBoost - nextStress * 0.28 - discomfortPenalty,
  );
  const focusLerp = Math.min(1, hours * 1.6);
  const nextFocus = clampNeed(needs.focus + (targetFocus - needs.focus) * focusLerp);

  const targetMood = clampNeed(
    84 -
      nextStress * 0.42 -
      (100 - nextEnergy) * 0.22 -
      (nextHunger > 65 ? (nextHunger - 65) * 0.4 : 0) -
      (nextThirst > 65 ? (nextThirst - 65) * 0.4 : 0) -
      (nextBladder > 70 ? (nextBladder - 70) * 0.5 : 0),
  );
  const moodLerp = Math.min(1, hours * 1.2);
  const nextMood = clampNeed(needs.mood + (targetMood - needs.mood) * moodLerp);

  return {
    energy: nextEnergy,
    hunger: nextHunger,
    thirst: nextThirst,
    bladder: nextBladder,
    focus: nextFocus,
    stress: nextStress,
    mood: nextMood,
    caffeine: nextCaffeine,
  };
}

export function applyCoffeeEffect(needs: PlayerNeeds, coffeesToday = 0): PlayerNeeds {
  const highCaffeine = needs.caffeine >= 70 || coffeesToday >= 4;
  return {
    ...needs,
    energy: clampNeed(needs.energy + (highCaffeine ? 3 : 11)),
    focus: clampNeed(needs.focus + (highCaffeine ? 1 : 12)),
    thirst: clampNeed(needs.thirst + 7),
    bladder: clampNeed(needs.bladder + 15),
    caffeine: clampNeed(needs.caffeine + 30),
    stress: clampNeed(needs.stress + (highCaffeine ? 11 : 2)),
    mood: clampNeed(needs.mood + (highCaffeine ? -4 : 5)),
  };
}

export function applyTeaEffect(needs: PlayerNeeds): PlayerNeeds {
  return {
    ...needs,
    thirst: clampNeed(needs.thirst - 26),
    bladder: clampNeed(needs.bladder + 10),
    energy: clampNeed(needs.energy + 4),
    focus: clampNeed(needs.focus + 5),
    stress: clampNeed(needs.stress - 9),
    mood: clampNeed(needs.mood + 7),
  };
}

export function applyWaterEffect(needs: PlayerNeeds): PlayerNeeds {
  return {
    ...needs,
    thirst: clampNeed(needs.thirst - 38),
    bladder: clampNeed(needs.bladder + 12),
    focus: clampNeed(needs.focus + 4),
    mood: clampNeed(needs.mood + 3),
  };
}

export function applySnackEffect(needs: PlayerNeeds): PlayerNeeds {
  return {
    ...needs,
    hunger: clampNeed(needs.hunger - 34),
    energy: clampNeed(needs.energy + 6),
    stress: clampNeed(needs.stress - 4),
    mood: clampNeed(needs.mood + 7),
  };
}

export function applyRestroomEffect(needs: PlayerNeeds): PlayerNeeds {
  return {
    ...needs,
    bladder: 4,
    stress: clampNeed(needs.stress - 5),
    mood: clampNeed(needs.mood + 6),
  };
}

export function applyShortRestEffect(needs: PlayerNeeds, coffeesToday = 0): PlayerNeeds {
  const overCaffeinated = coffeesToday >= 4 || needs.caffeine >= 75;
  return {
    ...needs,
    energy: clampNeed(needs.energy + (overCaffeinated ? 9 : 15)),
    stress: clampNeed(needs.stress - 14),
    focus: clampNeed(needs.focus + 8),
    mood: clampNeed(needs.mood + 8),
  };
}

export function applySocialTalkEffect(
  needs: PlayerNeeds,
  stressDelta: number,
  moodDelta: number,
): PlayerNeeds {
  return {
    ...needs,
    stress: clampNeed(needs.stress + stressDelta),
    mood: clampNeed(needs.mood + moodDelta),
    focus: clampNeed(needs.focus + (moodDelta > 0 ? 2 : 0)),
  };
}

export const HYDRATION_FULL_THIRST_MAX = 10;
export const BLADDER_FULL_DRINK_BLOCK = 85;
export const CAFFEINE_MAX_BEFORE_BLOCK = 88;

export type BeverageKind = 'water' | 'tea' | 'coffee';

export interface DrinkEligibility {
  allowed: boolean;
  shortLabel?: string;
  reason?: string;
}

export function canDrinkBeverage(
  needs: PlayerNeeds,
  beverage: BeverageKind,
): DrinkEligibility {
  if (needs.bladder >= BLADDER_FULL_DRINK_BLOCK) {
    return {
      allowed: false,
      shortLabel: 'Use restroom first',
      reason: 'Your bladder is full — use the restroom in the SE corner past Archive Lounge first.',
    };
  }
  if ((beverage === 'water' || beverage === 'tea') && needs.thirst <= HYDRATION_FULL_THIRST_MAX) {
    return {
      allowed: false,
      shortLabel: 'Already hydrated',
      reason: "You're not thirsty right now — no need to drink more.",
    };
  }
  if (beverage === 'coffee' && needs.caffeine >= CAFFEINE_MAX_BEFORE_BLOCK) {
    return {
      allowed: false,
      shortLabel: 'Caffeine limit reached',
      reason: "You've had enough caffeine for now — take a short break instead.",
    };
  }
  return { allowed: true };
}

export function getNeedWarnings(needs: PlayerNeeds): string[] {
  const warnings: string[] = [];
  if (needs.energy <= 25) warnings.push('Fatigue is getting heavy');
  if (needs.thirst >= 75) warnings.push('Thirsty — grab water or tea in the pantry');
  if (needs.hunger >= 75) warnings.push('Hungry — pantry fridge has snacks');
  if (needs.bladder >= 78) warnings.push('Restroom break needed — SE corner past Archive Lounge');
  if (needs.stress >= 75) warnings.push('High stress — try herbal tea or a lounge break');
  return warnings;
}
