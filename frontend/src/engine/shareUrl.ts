import type { Locale, LocationEntry, Season, UnitSystem, WeatherCondition, WeatherState } from '../types';
import { normalizeLocale } from '../i18n';

export interface ShareUrlState {
  mode: 'live' | 'manual';
  backdropId: string;
  activityId?: string | null;
  units: UnitSystem;
  locale: Locale;
  city: LocationEntry;
  scrubberIndex: number;
  manualWeather: WeatherState;
}

export interface ParsedShareState {
  mode?: 'live' | 'manual';
  backdropId?: string;
  activityId?: string;
  units?: UnitSystem;
  locale?: Locale;
  city?: LocationEntry;
  scrubberIndex?: number;
  manualWeather?: Partial<WeatherState>;
}

const VALID_CONDITIONS = new Set<WeatherCondition>([
  'clear',
  'partly-cloudy',
  'cloudy',
  'fog',
  'rain',
  'snow',
  'storm'
]);
const VALID_SEASONS = new Set<Season>(['spring', 'summer', 'autumn', 'winter']);
const SLUG_RE = /^[a-z0-9-]+$/;
const KNOWN_KEYS = [
  'mode',
  'backdrop',
  'activity',
  'units',
  'lang',
  'city',
  'country',
  'lat',
  'lon',
  'tz',
  'hour',
  'cond',
  't',
  'temp',
  'wind',
  'precip',
  'cloud',
  'season'
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function parseFinite(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function buildShareUrl(baseUrl: string, state: ShareUrlState): string {
  const url = new URL(baseUrl);
  url.hash = '';
  const params = new URLSearchParams();

  params.set('mode', state.mode);
  if (state.backdropId && SLUG_RE.test(state.backdropId)) {
    params.set('backdrop', state.backdropId);
  }
  params.set('units', state.units);
  params.set('lang', state.locale);
  if (state.activityId && SLUG_RE.test(state.activityId)) {
    params.set('activity', state.activityId);
  }

  if (state.mode === 'live') {
    params.set('city', state.city.name);
    if (state.city.country) {
      params.set('country', state.city.country);
    }
    params.set('lat', state.city.latitude.toFixed(4));
    params.set('lon', state.city.longitude.toFixed(4));
    if (state.city.timezone) {
      params.set('tz', state.city.timezone);
    }
    if (state.scrubberIndex > 0) {
      params.set('hour', String(Math.round(clamp(state.scrubberIndex, 0, 48))));
    }
  } else {
    const mw = state.manualWeather;
    params.set('cond', mw.condition);
    params.set('t', clamp(mw.timeOfDay, 0, 24).toFixed(2));
    params.set('temp', String(Math.round(clamp(mw.temperatureC, -50, 55))));
    params.set('wind', clamp(mw.windSpeedMs, 0, 50).toFixed(1));
    params.set('precip', clamp(mw.precipitationIntensity, 0, 1).toFixed(2));
    params.set('cloud', clamp(mw.cloudCover, 0, 1).toFixed(2));
    params.set('season', mw.season);
  }

  url.search = params.toString();
  return url.toString();
}

export function parseShareUrl(search: string): ParsedShareState | null {
  const params = new URLSearchParams(search);
  const hasAnyKnown = KNOWN_KEYS.some((key) => params.has(key));
  if (!hasAnyKnown) return null;

  const parsed: ParsedShareState = {};

  const mode = params.get('mode');
  if (mode === 'live' || mode === 'manual') {
    parsed.mode = mode;
  }

  const backdrop = params.get('backdrop');
  if (backdrop && SLUG_RE.test(backdrop)) {
    parsed.backdropId = backdrop;
  }

  const activity = params.get('activity');
  if (activity && SLUG_RE.test(activity)) {
    parsed.activityId = activity;
  }

  const units = params.get('units');
  if (units === 'metric' || units === 'imperial') {
    parsed.units = units;
  }

  const locale = normalizeLocale(params.get('lang'));
  if (locale) {
    parsed.locale = locale;
  }

  const lat = parseFinite(params.get('lat'));
  const lon = parseFinite(params.get('lon'));
  if (lat !== null && lon !== null) {
    const clampedLat = Number(clamp(lat, -90, 90).toFixed(4));
    const clampedLon = Number(clamp(lon, -180, 180).toFixed(4));
    const cityName = (params.get('city') ?? '').trim() || `${clampedLat.toFixed(2)}, ${clampedLon.toFixed(2)}`;
    const country = (params.get('country') ?? '').trim();
    const tz = (params.get('tz') ?? '').trim() || undefined;
    parsed.city = {
      name: cityName,
      country,
      latitude: clampedLat,
      longitude: clampedLon,
      timezone: tz
    };
  }

  const hour = parseFinite(params.get('hour'));
  if (hour !== null) {
    parsed.scrubberIndex = Math.round(clamp(hour, 0, 48));
  }

  const manualWeather: Partial<WeatherState> = {};
  const cond = params.get('cond');
  if (cond && VALID_CONDITIONS.has(cond as WeatherCondition)) {
    manualWeather.condition = cond as WeatherCondition;
  }
  const t = parseFinite(params.get('t'));
  if (t !== null) {
    manualWeather.timeOfDay = Number(clamp(t, 0, 24).toFixed(2));
  }
  const temp = parseFinite(params.get('temp'));
  if (temp !== null) {
    manualWeather.temperatureC = Math.round(clamp(temp, -50, 55));
  }
  const wind = parseFinite(params.get('wind'));
  if (wind !== null) {
    manualWeather.windSpeedMs = Number(clamp(wind, 0, 50).toFixed(1));
  }
  const precip = parseFinite(params.get('precip'));
  if (precip !== null) {
    manualWeather.precipitationIntensity = Number(clamp(precip, 0, 1).toFixed(2));
  }
  const cloud = parseFinite(params.get('cloud'));
  if (cloud !== null) {
    manualWeather.cloudCover = Number(clamp(cloud, 0, 1).toFixed(2));
  }
  const season = params.get('season');
  if (season && VALID_SEASONS.has(season as Season)) {
    manualWeather.season = season as Season;
  }

  if (Object.keys(manualWeather).length > 0) {
    parsed.manualWeather = manualWeather;
  }

  return Object.keys(parsed).length > 0 ? parsed : null;
}
