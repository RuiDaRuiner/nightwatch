import { ShiftType, SimulationClock } from '../types';

/** Base real seconds per 1 in-game simulation minute at 1x speed */
export const BASE_REAL_SECONDS_PER_SIM_MINUTE = 2.0;

/** Backward-compatible alias for base seconds per simulation minute */
export const REAL_SECONDS_PER_SIM_MINUTE = BASE_REAL_SECONDS_PER_SIM_MINUTE;

export function getRealSecondsPerSimMinute(speedMultiplier: SimulationClock['speedMultiplier']): number {
  return BASE_REAL_SECONDS_PER_SIM_MINUTE / Math.max(1, speedMultiplier);
}

export const SHIFT_START_MINUTE = 22 * 60; // 22:00
export const SHIFT_END_MINUTE = 6 * 60;    // 06:00

export function createInitialClock(): SimulationClock {
  return {
    day: 1,
    // Start at 22:00 (Night Shift start)
    minuteOfDay: SHIFT_START_MINUTE,
    totalMinutes: 0,
    paused: false,
    speedMultiplier: 1,
  };
}

export function advanceClock(
  clock: SimulationClock,
  deltaSimMinutes: number,
): SimulationClock {
  if (deltaSimMinutes <= 0) return clock;

  const rawMinute = clock.minuteOfDay + deltaSimMinutes;
  const daysPassed = Math.floor(rawMinute / 1440);
  const minuteOfDay = ((rawMinute % 1440) + 1440) % 1440;

  return {
    ...clock,
    day: clock.day + daysPassed,
    minuteOfDay,
    totalMinutes: clock.totalMinutes + deltaSimMinutes,
  };
}

export function getShiftType(minuteOfDay: number): ShiftType {
  const hour = Math.floor(minuteOfDay / 60) % 24;
  if (hour >= 6 && hour < 14) return 'Day';
  if (hour >= 14 && hour < 22) return 'Evening';
  return 'Night';
}

export function formatClockTime(minuteOfDay: number): string {
  const wrapped = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const hours = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const BASE_CALENDAR_UTC_MS = Date.UTC(2026, 10, 2); // Mon Nov 2, 2026 (Day 1)

export function formatCalendarDate(day: number): string {
  const offsetDays = Math.max(0, Math.floor(day) - 1);
  const date = new Date(BASE_CALENDAR_UTC_MS + offsetDays * 86400000);
  const weekday = WEEKDAYS[date.getUTCDay()];
  const month = MONTHS[date.getUTCMonth()];
  const dateNum = date.getUTCDate();
  return `${weekday} · ${month} ${dateNum}`;
}

/**
 * Returns true once the player's current night shift has reached or passed its
 * scheduled 06:00 handoff time (either next calendar morning >= 06:00 or >= 8h elapsed).
 */
export function hasReachedShiftEnd(
  clock: SimulationClock,
  shiftStartDay: number,
  shiftStartTotalMinutes: number,
): boolean {
  const elapsedMinutes = clock.totalMinutes - shiftStartTotalMinutes;
  if (elapsedMinutes >= 8 * 60) return true;
  if (clock.day > shiftStartDay && clock.minuteOfDay >= SHIFT_END_MINUTE) return true;
  return false;
}

/**
 * Computes minutes remaining from current clock until the next 22:00 night shift start.
 * Always advances strictly forward (at least 1 minute / 24h if exactly 22:00).
 */
export function getMinutesUntilNextNightShift(minuteOfDay: number): number {
  const wrapped = ((minuteOfDay % 1440) + 1440) % 1440;
  return wrapped >= SHIFT_START_MINUTE
    ? 1440 - wrapped + SHIFT_START_MINUTE
    : SHIFT_START_MINUTE - wrapped;
}

/**
 * Returns a normalized 0..1 daylight factor where:
 * 0.0 = deep night (22:00 - 04:30)
 * 1.0 = full day (08:30 - 16:30)
 * Smoothly interpolates during dawn (04:30-08:30) and dusk (16:30-21:30).
 */
export function getDaylightFactor(minuteOfDay: number): number {
  const hour = (((minuteOfDay % 1440) + 1440) % 1440) / 60;
  if (hour >= 8.5 && hour <= 16.5) return 1;
  if (hour >= 21.5 || hour < 4.5) return 0;
  if (hour >= 4.5 && hour < 8.5) {
    const t = (hour - 4.5) / 4.0;
    return t * t * (3 - 2 * t);
  }
  // 16.5 .. 21.5
  const t = 1 - (hour - 16.5) / 5.0;
  return t * t * (3 - 2 * t);
}
