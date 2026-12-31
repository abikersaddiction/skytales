import { describe, expect, it } from 'vitest';
import {
  computeManualSunAltitudeDeg,
  computeMoonPhase,
  computeSunAltitudeDeg,
  getSeasonForDate
} from '../engine/astronomy';

describe('astronomy', () => {
  it('computes high sun at summer noon and negative sun at night in Aalborg', () => {
    const noon = new Date('2026-06-21T11:20:00Z');
    const midnight = new Date('2026-06-21T23:20:00Z');
    expect(computeSunAltitudeDeg(57.0488, 9.9217, noon)).toBeGreaterThan(50);
    expect(computeSunAltitudeDeg(57.0488, 9.9217, midnight)).toBeLessThan(0);
  });

  it('computes manual sun altitude cycle', () => {
    expect(computeManualSunAltitudeDeg(12, 172)).toBeGreaterThan(30);
    expect(computeManualSunAltitudeDeg(0, 172)).toBeLessThan(-20);
  });

  it('computes moon phase between 0 and 1', () => {
    const phase = computeMoonPhase(new Date('2026-12-31T12:00:00Z'));
    expect(phase).toBeGreaterThanOrEqual(0);
    expect(phase).toBeLessThan(1);
  });

  it('flips seasons for southern hemisphere', () => {
    const dec = new Date('2026-12-15T12:00:00Z');
    expect(getSeasonForDate(dec, 57)).toBe('winter');
    expect(getSeasonForDate(dec, -34)).toBe('summer');
  });
});
