import { describe, expect, it } from 'vitest';
import { computeLighting, lerpHex } from '../engine/lighting';
import type { BackdropDefinition } from '../types';

const sampleBackdrop: BackdropDefinition = {
  schemaVersion: '2.1',
  id: 'city-rooftops',
  name: 'City Rooftops',
  viewport: { width: 1920, height: 1080, horizonY: 0.45, safeZone: { x: 305, y: 0, width: 607, height: 1080 } },
  palette: {
    base: {
      skyTop: '#2C435E',
      skyBottom: '#F7BA63',
      sunMoon: '#FFF1B5',
      bgFar: '#E5A96A',
      bgMid: '#B57852',
      bgNear: '#7C5343',
      ground: '#C4834B',
      foliage: '#6F8E54',
      accent: '#E39A4A',
      shadow: '#263242',
      outline: '#1D2939',
      lightEmissive: '#FFD573',
      byteShell: '#F4E8D1',
      byteLed: '#FFD15C'
    }
  },
  skybox: { mode: 'procedural', cloudStyle: 'soft' },
  layers: []
};

describe('lighting', () => {
  it('interpolates hex colors linearly', () => {
    expect(lerpHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });

  it('uses warm golden LEDs at dusk and sky-cyan in rain', () => {
    const dusk = computeLighting(
      sampleBackdrop,
      null,
      { temperatureC: 14, condition: 'partly-cloudy', precipitationIntensity: 0, cloudCover: 0.3, windSpeedMs: 3, windDirection: 1, timeOfDay: 18.5, season: 'autumn' },
      5
    );
    const rain = computeLighting(
      sampleBackdrop,
      null,
      { temperatureC: 9, condition: 'rain', precipitationIntensity: 0.7, cloudCover: 0.9, windSpeedMs: 8, windDirection: -1, timeOfDay: 14, season: 'autumn' },
      25
    );
    expect(dusk.cssVars['--byte-led']).toBe('#FFD15C');
    expect(rain.cssVars['--byte-led']).toBe('#5CC8FF');
    expect(dusk.lightsOpacity).toBeGreaterThan(0.9);
  });

  it('enables stars and sleepy expression at night', () => {
    const night = computeLighting(
      sampleBackdrop,
      null,
      { temperatureC: 4, condition: 'clear', precipitationIntensity: 0, cloudCover: 0.1, windSpeedMs: 1, windDirection: 0, timeOfDay: 23, season: 'spring' },
      -30
    );
    expect(night.isNight).toBe(true);
    expect(night.starsOpacity).toBeGreaterThan(0.9);
    expect(night.expression).toBe('sleepy');
  });

  it('hides stars during daytime and low positive sun altitudes', () => {
    const lowSun = computeLighting(
      sampleBackdrop,
      null,
      { temperatureC: 18, condition: 'clear', precipitationIntensity: 0, cloudCover: 0.1, windSpeedMs: 2, windDirection: 1, timeOfDay: 13, season: 'summer' },
      2
    );
    expect(lowSun.starsOpacity).toBe(0);
  });

  it('hides stars on overcast or precipitating nights and dims them when partly cloudy', () => {
    const baseNight = {
      temperatureC: 4,
      precipitationIntensity: 0,
      cloudCover: 0.1,
      windSpeedMs: 2,
      windDirection: 1,
      timeOfDay: 23,
      season: 'winter' as const
    };
    const clear = computeLighting(sampleBackdrop, null, { ...baseNight, condition: 'clear' }, -30);
    const partly = computeLighting(sampleBackdrop, null, { ...baseNight, condition: 'partly-cloudy', cloudCover: 0.6 }, -30);
    const cloudy = computeLighting(sampleBackdrop, null, { ...baseNight, condition: 'cloudy', cloudCover: 0.9 }, -30);
    const rain = computeLighting(sampleBackdrop, null, { ...baseNight, condition: 'rain', precipitationIntensity: 0.7, cloudCover: 0.95 }, -30);
    const storm = computeLighting(sampleBackdrop, null, { ...baseNight, condition: 'storm', precipitationIntensity: 0.9, cloudCover: 0.98 }, -30);
    const snow = computeLighting(sampleBackdrop, null, { ...baseNight, condition: 'snow', precipitationIntensity: 0.7, cloudCover: 0.85 }, -30);

    expect(partly.starsOpacity).toBeGreaterThan(0);
    expect(partly.starsOpacity).toBeLessThan(clear.starsOpacity);
    expect(cloudy.starsOpacity).toBe(0);
    expect(rain.starsOpacity).toBe(0);
    expect(storm.starsOpacity).toBe(0);
    expect(snow.starsOpacity).toBe(0);
  });
});
