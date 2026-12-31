import { describe, expect, it } from 'vitest';
import { formatClock, formatConditionLabel, formatTemperature, formatWindSpeed } from '../engine/units';

describe('units', () => {
  it('formats metric and imperial temperatures', () => {
    expect(formatTemperature(0, 'metric')).toBe('0°C');
    expect(formatTemperature(0, 'imperial')).toBe('32°F');
  });

  it('formats wind speeds', () => {
    expect(formatWindSpeed(10, 'metric')).toBe('10.0 m/s');
    expect(formatWindSpeed(10, 'imperial')).toBe('22.4 mph');
  });

  it('formats 24h and 12h clocks', () => {
    expect(formatClock(18.5, 'metric')).toBe('18:30');
    expect(formatClock(18.5, 'imperial')).toBe('6:30 PM');
  });

  it('formats condition labels', () => {
    expect(formatConditionLabel('partly-cloudy')).toBe('Partly Cloudy');
  });
});
