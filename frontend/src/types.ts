export type WeatherCondition =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type UnitSystem = 'metric' | 'imperial';
export type Locale = 'en' | 'da' | 'de';

export interface PaletteTokens {
  skyTop: string;
  skyBottom: string;
  sunMoon: string;
  bgFar: string;
  bgMid: string;
  bgNear: string;
  ground: string;
  foliage: string;
  accent: string;
  shadow: string;
  outline: string;
  lightEmissive: string;
  byteShell: string;
  byteLed: string;
}

export interface ViewportConfig {
  width: number;
  height: number;
  horizonY: number;
  safeZone: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface SceneLayer {
  id: string;
  role: 'background-far' | 'background-mid' | 'focus' | 'foreground-frame';
  zIndex: number;
  anchor: 'bottom' | 'top' | 'center' | 'edges' | 'fill';
  parallaxDepth: number;
  windSensitivity: number;
  hasEmissiveLights: boolean;
  svg: string;
}

export interface BackdropDefinition {
  schemaVersion: '2.1';
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  viewport: ViewportConfig;
  palette: {
    base: PaletteTokens;
    seasonalOverrides?: Partial<Record<Season, Partial<PaletteTokens>>>;
  };
  skybox: {
    mode: 'procedural' | 'custom-svg';
    cloudStyle?: 'soft' | 'flat' | 'wispy' | 'storm';
    svg?: string;
  };
  layers: SceneLayer[];
}

export interface ActivityDefinition {
  schemaVersion: '2.1';
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  compatibleBackdrops: string[];
  isFallback: boolean;
  weatherMatch: {
    conditions: WeatherCondition[];
    temperatureRangeC: { min: number; max: number };
    seasons: Season[];
    timeOfDayRange?: { startHour: number; endHour: number };
    priority?: number;
  };
  paletteOverrides?: Partial<PaletteTokens>;
  layers: SceneLayer[];
}

export interface WeatherState {
  temperatureC: number;
  condition: WeatherCondition;
  precipitationIntensity: number;
  cloudCover: number;
  windSpeedMs: number;
  windDirection: number;
  timeOfDay: number;
  season: Season;
  dayOfYear?: number;
}

export interface ApiWeatherPoint {
  timestampUtc: string;
  temperatureC: number;
  condition: WeatherCondition;
  precipitationIntensity: number;
  cloudCover: number;
  windSpeedMs: number;
  windDirection: number;
}

export interface ApiWeatherResponse {
  location: { latitude: number; longitude: number };
  fetchedAtUtc: string;
  expiresAtUtc: string;
  isStale: boolean;
  attribution: string;
  current: ApiWeatherPoint;
  hourly: ApiWeatherPoint[];
}

export interface LocationEntry {
  name: string;
  country: string;
  admin1?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string | null;
}

export interface LocationSearchResponse {
  results: LocationEntry[];
  attribution: string;
}

export interface BackdropDetailResponse {
  backdrop: BackdropDefinition;
  activities: ActivityDefinition[];
}
