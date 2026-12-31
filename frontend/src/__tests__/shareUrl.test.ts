import { describe, expect, it } from 'vitest';
import { buildShareUrl, parseShareUrl } from '../engine/shareUrl';
import type { WeatherState } from '../types';

const SAMPLE_MANUAL: WeatherState = {
  temperatureC: 14,
  condition: 'rain',
  precipitationIntensity: 0.72,
  cloudCover: 0.9,
  windSpeedMs: 8.5,
  windDirection: -1,
  timeOfDay: 19.25,
  season: 'autumn',
  dayOfYear: 290
};

describe('shareUrl', () => {
  it('returns null when no recognized query params exist', () => {
    expect(parseShareUrl('')).toBeNull();
    expect(parseShareUrl('?utm_source=test')).toBeNull();
  });

  it('round-trips Live Mode state with and without forecast hour', () => {
    const url = buildShareUrl('https://skytale.example/', {
      mode: 'live',
      backdropId: 'city-rooftops',
      units: 'metric',
      locale: 'da',
      city: {
        name: 'Copenhagen',
        country: 'Denmark',
        latitude: 55.6761,
        longitude: 12.5683,
        timezone: 'Europe/Copenhagen'
      },
      scrubberIndex: 0,
      manualWeather: SAMPLE_MANUAL
    });

    expect(url).not.toContain('hour=');
    const parsed = parseShareUrl(new URL(url).search);
    expect(parsed).toEqual({
      mode: 'live',
      backdropId: 'city-rooftops',
      units: 'metric',
      locale: 'da',
      city: {
        name: 'Copenhagen',
        country: 'Denmark',
        latitude: 55.6761,
        longitude: 12.5683,
        timezone: 'Europe/Copenhagen'
      }
    });

    const urlWithHour = buildShareUrl('https://skytale.example/', {
      mode: 'live',
      backdropId: 'nordic-meadow',
      units: 'imperial',
      locale: 'de',
      city: {
        name: 'Aalborg',
        country: 'Denmark',
        latitude: 57.0488,
        longitude: 9.9217,
        timezone: 'Europe/Copenhagen'
      },
      scrubberIndex: 12,
      manualWeather: SAMPLE_MANUAL
    });

    const parsedHour = parseShareUrl(new URL(urlWithHour).search);
    expect(parsedHour?.scrubberIndex).toBe(12);
    expect(parsedHour?.locale).toBe('de');
    expect(parsedHour?.units).toBe('imperial');
  });

  it('round-trips Manual Mode state including activity override', () => {
    const url = buildShareUrl('https://skytale.example/', {
      mode: 'manual',
      backdropId: 'city-rooftops',
      activityId: 'window-rain-tea',
      units: 'metric',
      locale: 'en',
      city: {
        name: 'Aalborg',
        country: 'Denmark',
        latitude: 57.0488,
        longitude: 9.9217
      },
      scrubberIndex: 0,
      manualWeather: SAMPLE_MANUAL
    });

    const parsed = parseShareUrl(new URL(url).search);
    expect(parsed).toEqual({
      mode: 'manual',
      backdropId: 'city-rooftops',
      activityId: 'window-rain-tea',
      units: 'metric',
      locale: 'en',
      manualWeather: {
        condition: 'rain',
        timeOfDay: 19.25,
        temperatureC: 14,
        windSpeedMs: 8.5,
        precipitationIntensity: 0.72,
        cloudCover: 0.9,
        season: 'autumn'
      }
    });
  });

  it('clamps out-of-range numbers and rejects invalid slugs or enums', () => {
    const parsed = parseShareUrl(
      '?mode=invalid&backdrop=bad_slug!&activity=../evil&units=kelvin&lang=xx&lat=999&lon=-999&hour=120&cond=meteor&season=monsoon&t=30&temp=100&wind=-4&precip=2&cloud=-1'
    );

    expect(parsed).toEqual({
      city: {
        name: '90.00, -180.00',
        country: '',
        latitude: 90,
        longitude: -180,
        timezone: undefined
      },
      scrubberIndex: 48,
      manualWeather: {
        timeOfDay: 24,
        temperatureC: 55,
        windSpeedMs: 0,
        precipitationIntensity: 1,
        cloudCover: 0
      }
    });
  });
});
