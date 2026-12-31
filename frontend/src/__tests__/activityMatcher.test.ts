import { describe, expect, it } from 'vitest';
import { selectMatchingActivity } from '../engine/activityMatcher';
import type { ActivityDefinition } from '../types';

const fallback: ActivityDefinition = {
  schemaVersion: '2.1',
  id: 'fallback',
  name: 'Fallback',
  compatibleBackdrops: ['city-rooftops'],
  isFallback: true,
  weatherMatch: {
    conditions: ['clear', 'cloudy', 'rain'],
    temperatureRangeC: { min: -30, max: 45 },
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    priority: 0
  },
  layers: []
};

const rainSpecial: ActivityDefinition = {
  schemaVersion: '2.1',
  id: 'rain-tea',
  name: 'Rain Tea',
  compatibleBackdrops: ['city-rooftops'],
  isFallback: false,
  weatherMatch: {
    conditions: ['rain'],
    temperatureRangeC: { min: -5, max: 30 },
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    priority: 10
  },
  layers: []
};

describe('activityMatcher', () => {
  it('prefers higher priority exact weather match', () => {
    const pick = selectMatchingActivity([fallback, rainSpecial], 'city-rooftops', {
      temperatureC: 10,
      condition: 'rain',
      precipitationIntensity: 0.6,
      cloudCover: 0.9,
      windSpeedMs: 5,
      windDirection: 1,
      timeOfDay: 15,
      season: 'autumn'
    });
    expect(pick?.id).toBe('rain-tea');
  });

  it('falls back to isFallback when no specific match applies', () => {
    const pick = selectMatchingActivity([fallback, rainSpecial], 'city-rooftops', {
      temperatureC: -15,
      condition: 'snow',
      precipitationIntensity: 0.8,
      cloudCover: 0.8,
      windSpeedMs: 3,
      windDirection: 0,
      timeOfDay: 12,
      season: 'winter'
    });
    expect(pick?.id).toBe('fallback');
  });
});
