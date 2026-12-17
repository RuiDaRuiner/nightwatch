import { getDaylightFactor } from '../time/clock';
import { WeatherCondition, WeatherState } from '../types';

function hashFloat(seed: number, step: number): number {
  let t = (seed + step * 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createInitialWeatherState(seed = 1998): WeatherState {
  const r = hashFloat(seed, 1);
  const condition: WeatherCondition = r < 0.45 ? 'Light Rain' : r < 0.78 ? 'Overcast' : 'Clear';
  return {
    condition,
    intensity: condition === 'Light Rain' ? 0.5 : condition === 'Overcast' ? 0.2 : 0,
    nextChangeTotalMinutes: 75 + Math.floor(hashFloat(seed, 2) * 60),
    windStrength: condition === 'Light Rain' ? 0.4 : 0.2,
    temperatureC: 11,
  };
}

export function stepWeatherSimulation(
  weather: WeatherState,
  totalMinutes: number,
  minuteOfDay: number,
  seed: number,
): WeatherState {
  if (totalMinutes < weather.nextChangeTotalMinutes) {
    return weather;
  }

  const bucket = Math.floor(totalMinutes / 60) + 7;
  const roll = hashFloat(seed, bucket);
  const daylight = getDaylightFactor(minuteOfDay);

  let condition: WeatherCondition;
  if (daylight > 0.6) {
    if (roll < 0.36) condition = 'Clear';
    else if (roll < 0.62) condition = 'Overcast';
    else if (roll < 0.78) condition = 'Harbor Fog';
    else condition = 'Light Rain';
  } else {
    if (roll < 0.2) condition = 'Clear';
    else if (roll < 0.36) condition = 'Overcast';
    else if (roll < 0.56) condition = 'Harbor Fog';
    else if (roll < 0.8) condition = 'Light Rain';
    else if (roll < 0.92) condition = 'Heavy Rain';
    else condition = 'Thunderstorm';
  }

  const intensityMap: Record<WeatherCondition, number> = {
    Clear: 0,
    Overcast: 0.15,
    'Harbor Fog': 0.22,
    'Light Rain': 0.52,
    'Heavy Rain': 0.85,
    Thunderstorm: 1.0,
  };

  const windMap: Record<WeatherCondition, number> = {
    Clear: 0.15,
    Overcast: 0.3,
    'Harbor Fog': 0.18,
    'Light Rain': 0.48,
    'Heavy Rain': 0.74,
    Thunderstorm: 0.92,
  };

  const tempBase = daylight > 0.5 ? 16 : 9;
  const tempOffset =
    condition === 'Clear'
      ? 2
      : condition === 'Thunderstorm'
        ? -2
        : condition === 'Harbor Fog'
          ? -1
          : 0;

  return {
    condition,
    intensity: intensityMap[condition],
    nextChangeTotalMinutes: totalMinutes + 70 + Math.floor(hashFloat(seed, bucket + 31) * 75),
    windStrength: windMap[condition],
    temperatureC: tempBase + tempOffset,
  };
}

export function formatWeatherLabel(condition: WeatherCondition, minuteOfDay: number): string {
  const isNight = getDaylightFactor(minuteOfDay) < 0.35;
  if (condition === 'Clear') return isNight ? 'Clear Night' : 'Clear Sky';
  if (condition === 'Harbor Fog') return isNight ? 'Harbor Fog' : 'Morning Mist';
  if (condition === 'Overcast' && minuteOfDay >= 330 && minuteOfDay <= 450) {
    return 'Morning Mist';
  }
  return condition;
}
