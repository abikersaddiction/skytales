import { ref, watch } from 'vue';
import type { LocationEntry, UnitSystem } from '../types';

export const DEFAULT_CITY: LocationEntry = {
  name: 'Aalborg',
  country: 'Denmark',
  admin1: 'North Denmark Region',
  latitude: 57.0488,
  longitude: 9.9217,
  timezone: 'Europe/Copenhagen'
};

interface StoredPreferences {
  units: UnitSystem;
  activeCity: LocationEntry;
  savedCities: LocationEntry[];
  selectedBackdropId: string;
  reducedMotion: boolean;
}

const STORAGE_KEY = 'skytales:preferences:v1';

function loadPreferences(): StoredPreferences {
  const osReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const defaults: StoredPreferences = {
    units: 'metric',
    activeCity: DEFAULT_CITY,
    savedCities: [DEFAULT_CITY],
    selectedBackdropId: 'city-rooftops',
    reducedMotion: osReduced
  };

  if (typeof localStorage === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredPreferences>;
    return {
      units: parsed.units === 'imperial' ? 'imperial' : 'metric',
      activeCity: parsed.activeCity?.name ? parsed.activeCity : DEFAULT_CITY,
      savedCities: Array.isArray(parsed.savedCities) && parsed.savedCities.length > 0 ? parsed.savedCities : [DEFAULT_CITY],
      selectedBackdropId: parsed.selectedBackdropId || 'city-rooftops',
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : osReduced
    };
  } catch {
    return defaults;
  }
}

export function usePreferences() {
  const initial = loadPreferences();
  const units = ref<UnitSystem>(initial.units);
  const activeCity = ref<LocationEntry>(initial.activeCity);
  const savedCities = ref<LocationEntry[]>(initial.savedCities);
  const selectedBackdropId = ref<string>(initial.selectedBackdropId);
  const reducedMotion = ref<boolean>(initial.reducedMotion);

  function persist() {
    if (typeof localStorage === 'undefined') return;
    const data: StoredPreferences = {
      units: units.value,
      activeCity: activeCity.value,
      savedCities: savedCities.value,
      selectedBackdropId: selectedBackdropId.value,
      reducedMotion: reducedMotion.value
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  watch([units, activeCity, savedCities, selectedBackdropId, reducedMotion], persist, { deep: true });

  function toggleUnits() {
    units.value = units.value === 'metric' ? 'imperial' : 'metric';
  }

  function selectCity(city: LocationEntry) {
    activeCity.value = city;
    if (!savedCities.value.some((c) => c.name === city.name && Math.abs(c.latitude - city.latitude) < 0.01)) {
      savedCities.value = [city, ...savedCities.value].slice(0, 8);
    }
  }

  function removeCity(city: LocationEntry) {
    const remaining = savedCities.value.filter(
      (c) => !(c.name === city.name && Math.abs(c.latitude - city.latitude) < 0.01)
    );
    savedCities.value = remaining.length > 0 ? remaining : [DEFAULT_CITY];
  }

  return {
    units,
    activeCity,
    savedCities,
    selectedBackdropId,
    reducedMotion,
    toggleUnits,
    selectCity,
    removeCity
  };
}
