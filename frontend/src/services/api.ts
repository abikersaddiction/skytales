import type {
  ActivityDefinition,
  ApiWeatherResponse,
  BackdropDefinition,
  BackdropDetailResponse,
  LocationSearchResponse
} from '../types';

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }
  return (await response.json()) as T;
}

export function fetchHealth(): Promise<{ status: string; database: string }> {
  return fetchJson('/api/health');
}

export function fetchBackdrops(): Promise<BackdropDefinition[]> {
  return fetchJson('/api/backdrops');
}

export function fetchBackdropDetail(id: string): Promise<BackdropDetailResponse> {
  return fetchJson(`/api/backdrops/${encodeURIComponent(id)}`);
}

export function fetchActivities(backdropId?: string): Promise<ActivityDefinition[]> {
  const suffix = backdropId ? `?backdropId=${encodeURIComponent(backdropId)}` : '';
  return fetchJson(`/api/activities${suffix}`);
}

export function fetchWeather(lat: number, lon: number): Promise<ApiWeatherResponse> {
  return fetchJson(`/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
}

export function searchLocations(query: string, limit = 5): Promise<LocationSearchResponse> {
  return fetchJson(`/api/locations/search?q=${encodeURIComponent(query)}&limit=${encodeURIComponent(limit)}`);
}
