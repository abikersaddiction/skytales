import type { UnitSystem, WeatherCondition } from '../types';

export function formatTemperature(tempC: number, units: UnitSystem): string {
  if (units === 'imperial') {
    const f = (tempC * 9) / 5 + 32;
    return `${Math.round(f)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function formatWindSpeed(windMs: number, units: UnitSystem): string {
  if (units === 'imperial') {
    const mph = windMs * 2.236936;
    return `${mph.toFixed(1)} mph`;
  }
  return `${windMs.toFixed(1)} m/s`;
}

export function formatClock(hourFloat: number, units: UnitSystem): string {
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(wrapped);
  const m = Math.floor((wrapped - h) * 60);
  if (units === 'imperial') {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatConditionLabel(condition: WeatherCondition): string {
  const labels: Record<WeatherCondition, string> = {
    clear: 'Clear Sky',
    'partly-cloudy': 'Partly Cloudy',
    cloudy: 'Cloudy',
    fog: 'Foggy',
    rain: 'Rain',
    snow: 'Snow',
    storm: 'Thunderstorm'
  };
  return labels[condition];
}
