import { ShiftType, SimulationClock } from '../types';

/** Real seconds per 1 in-game minute at 1x speed */
export const REAL_SECONDS_PER_SIM_MINUTE = 2.0;

export function createInitialClock(): SimulationClock {
  return {
    day: 1,
    // Start at 22:00 (Night Shift start)
    minuteOfDay: 22 * 60,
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

export function formatCalendarDate(day: number): string {
  // Fictional Nov 2026 calendar starting Monday Nov 2
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekday = weekdays[(day - 1) % 7];
  const dateNum = 1 + day;
  return `${weekday} · Nov ${dateNum}`;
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
