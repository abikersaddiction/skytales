<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type {
  ActivityDefinition,
  ApiWeatherPoint,
  ApiWeatherResponse,
  BackdropDefinition,
  LocationEntry,
  WeatherState
} from './types';
import { fetchBackdrops, fetchBackdropDetail, fetchWeather } from './services/api';
import { usePreferences } from './composables/usePreferences';
import {
  computeManualSunAltitudeDeg,
  computeMoonPhase,
  computeSunAltitudeDeg,
  getDayOfYear,
  getLocalHourForTimezone,
  getSeasonForDate
} from './engine/astronomy';
import { selectMatchingActivity } from './engine/activityMatcher';
import { formatClock } from './engine/units';
import { buildShareUrl, parseShareUrl } from './engine/shareUrl';
import { translate, type MessageKey } from './i18n';
import SceneCanvas from './components/SceneCanvas.vue';
import FloatingHud from './components/FloatingHud.vue';
import CitySearchModal from './components/CitySearchModal.vue';
import ManualDrawer from './components/ManualDrawer.vue';

const {
  units,
  locale,
  activeCity,
  savedCities,
  selectedBackdropId,
  reducedMotion,
  toggleUnits,
  setLocale,
  selectCity,
  removeCity
} = usePreferences();

const t = (key: MessageKey) => translate(locale.value, key);

const backdrops = ref<BackdropDefinition[]>([]);
const activeBackdrop = ref<BackdropDefinition | null>(null);
const compatibleActivities = ref<ActivityDefinition[]>([]);
const selectedActivityOverrideId = ref<string | null>(null);

const mode = ref<'live' | 'manual'>('live');
const weatherResponse = ref<ApiWeatherResponse | null>(null);
const scrubberIndex = ref(0);
const offlineNoticeKey = ref<MessageKey | null>(null);
const offlineNotice = computed(() => (offlineNoticeKey.value ? t(offlineNoticeKey.value) : null));

const searchOpen = ref(false);
const manualOpen = ref(false);
const parallaxEnabled = ref(true);
const shareCopied = ref(false);

const LIVE_REFRESH_INTERVAL_MS = 60 * 60 * 1000;
let lastWeatherFetchAtMs = 0;
let refreshIntervalHandle: number | null = null;
let shareCopiedTimer: number | null = null;

const manualWeather = ref<WeatherState>({
  temperatureC: 14,
  condition: 'partly-cloudy',
  precipitationIntensity: 0,
  cloudCover: 0.35,
  windSpeedMs: 3.2,
  windDirection: -1,
  timeOfDay: 18.5,
  season: getSeasonForDate(new Date(), 57.05),
  dayOfYear: getDayOfYear(new Date())
});

const timelinePoints = computed<ApiWeatherPoint[]>(() => {
  if (!weatherResponse.value) return [];
  return [weatherResponse.value.current, ...weatherResponse.value.hourly];
});

const activePoint = computed<ApiWeatherPoint | null>(() => {
  const list = timelinePoints.value;
  if (list.length === 0) return null;
  const idx = Math.max(0, Math.min(list.length - 1, scrubberIndex.value));
  return list[idx];
});

const activeTimestamp = computed<Date>(() => {
  if (mode.value === 'live' && activePoint.value) {
    return new Date(activePoint.value.timestampUtc);
  }
  return new Date();
});

const activeWeather = computed<WeatherState>(() => {
  if (mode.value === 'manual' || !activePoint.value) {
    return manualWeather.value;
  }
  const pt = activePoint.value;
  const ts = new Date(pt.timestampUtc);
  return {
    temperatureC: pt.temperatureC,
    condition: pt.condition,
    precipitationIntensity: pt.precipitationIntensity,
    cloudCover: pt.cloudCover,
    windSpeedMs: pt.windSpeedMs,
    windDirection: pt.windDirection,
    timeOfDay: getLocalHourForTimezone(ts, activeCity.value.timezone),
    season: getSeasonForDate(ts, activeCity.value.latitude),
    dayOfYear: getDayOfYear(ts)
  };
});

const sunAltitudeDeg = computed(() => {
  if (mode.value === 'manual' || !activePoint.value) {
    return computeManualSunAltitudeDeg(activeWeather.value.timeOfDay, activeWeather.value.dayOfYear);
  }
  return computeSunAltitudeDeg(
    activeCity.value.latitude,
    activeCity.value.longitude,
    activeTimestamp.value
  );
});

const moonPhase = computed(() => computeMoonPhase(activeTimestamp.value));

const activeActivity = computed<ActivityDefinition | null>(() => {
  if (selectedActivityOverrideId.value) {
    const manualPick = compatibleActivities.value.find((a) => a.id === selectedActivityOverrideId.value);
    if (manualPick) return manualPick;
  }
  if (!activeBackdrop.value) return null;
  return selectMatchingActivity(compatibleActivities.value, activeBackdrop.value.id, activeWeather.value);
});

const forecastLabel = computed(() => {
  if (scrubberIndex.value === 0) return `${t('hud.now')} · ${formatClock(activeWeather.value.timeOfDay, units.value)}`;
  return `+${scrubberIndex.value}h · ${formatClock(activeWeather.value.timeOfDay, units.value)}`;
});

async function loadBackdrop(id: string) {
  try {
    const detail = await fetchBackdropDetail(id);
    activeBackdrop.value = detail.backdrop;
    compatibleActivities.value = detail.activities;
    selectedBackdropId.value = detail.backdrop.id;
    selectedActivityOverrideId.value = null;
  } catch (err) {
    console.error('Failed to load backdrop:', err);
  }
}

async function loadWeatherForCity(city: LocationEntry, options?: { background?: boolean }) {
  const isBackground = Boolean(options?.background);
  if (!isBackground) {
    offlineNoticeKey.value = null;
    scrubberIndex.value = 0;
  }
  try {
    const resp = await fetchWeather(city.latitude, city.longitude);
    weatherResponse.value = resp;
    lastWeatherFetchAtMs = Date.now();
    offlineNoticeKey.value = null;
    if (scrubberIndex.value >= timelinePoints.value.length) {
      scrubberIndex.value = 0;
    }
  } catch {
    if (isBackground && weatherResponse.value) {
      return;
    }
    weatherResponse.value = null;
    mode.value = 'manual';
    offlineNoticeKey.value = 'hud.offlineManual';
  }
}

function maybeRefreshLiveWeather() {
  if (mode.value !== 'live') return;
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
  if (Date.now() - lastWeatherFetchAtMs < LIVE_REFRESH_INTERVAL_MS) return;
  void loadWeatherForCity(activeCity.value, { background: true });
}

function handleSelectCity(city: LocationEntry) {
  selectCity(city);
  mode.value = 'live';
  void loadWeatherForCity(city);
}

function handleGeolocation() {
  if (!navigator.geolocation) {
    offlineNoticeKey.value = 'hud.geoUnavailable';
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const geoCity: LocationEntry = {
        name: t('hud.myLocation'),
        country: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
        latitude: Number(pos.coords.latitude.toFixed(4)),
        longitude: Number(pos.coords.longitude.toFixed(4)),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      };
      handleSelectCity(geoCity);
    },
    () => {
      offlineNoticeKey.value = 'hud.geoDenied';
    }
  );
}

function handleManualPatch(patch: Partial<WeatherState>) {
  manualWeather.value = { ...manualWeather.value, ...patch };
}

function applyPreset(preset: 'dusk' | 'sunny' | 'rain' | 'snow' | 'storm' | 'night') {
  mode.value = 'manual';
  selectedActivityOverrideId.value = null;
  const presets: Record<typeof preset, Partial<WeatherState>> = {
    dusk: { condition: 'partly-cloudy', timeOfDay: 18.5, temperatureC: 14, windSpeedMs: 3.2, precipitationIntensity: 0, cloudCover: 0.35, season: 'autumn' },
    sunny: { condition: 'clear', timeOfDay: 13.0, temperatureC: 21, windSpeedMs: 2.0, precipitationIntensity: 0, cloudCover: 0.1, season: 'summer' },
    rain: { condition: 'rain', timeOfDay: 15.5, temperatureC: 9, windSpeedMs: 9.5, precipitationIntensity: 0.72, cloudCover: 0.92, season: 'autumn' },
    snow: { condition: 'snow', timeOfDay: 11.5, temperatureC: -2, windSpeedMs: 4.5, precipitationIntensity: 0.76, cloudCover: 0.85, season: 'winter' },
    storm: { condition: 'storm', timeOfDay: 19.0, temperatureC: 12, windSpeedMs: 14.5, precipitationIntensity: 0.92, cloudCover: 0.98, season: 'autumn' },
    night: { condition: 'clear', timeOfDay: 23.0, temperatureC: 6, windSpeedMs: 1.5, precipitationIntensity: 0, cloudCover: 0.1, season: 'spring' }
  };
  handleManualPatch(presets[preset]);
}

watch(mode, (newMode) => {
  if (newMode === 'live' && !weatherResponse.value) {
    void loadWeatherForCity(activeCity.value);
  }
});

async function copyText(text: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fallback below when Clipboard API is unavailable or blocked.
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

async function handleShare() {
  const url = buildShareUrl(window.location.origin + window.location.pathname, {
    mode: mode.value,
    backdropId: activeBackdrop.value?.id ?? selectedBackdropId.value,
    activityId: selectedActivityOverrideId.value,
    units: units.value,
    locale: locale.value,
    city: activeCity.value,
    scrubberIndex: scrubberIndex.value,
    manualWeather: manualWeather.value
  });

  window.history.replaceState(null, '', url);
  try {
    await copyText(url);
  } catch {
    // URL in address bar is still updated even if clipboard copy fails.
  }

  shareCopied.value = true;
  if (shareCopiedTimer !== null) {
    window.clearTimeout(shareCopiedTimer);
  }
  shareCopiedTimer = window.setTimeout(() => {
    shareCopied.value = false;
    shareCopiedTimer = null;
  }, 2200);
}

onMounted(async () => {
  const shared = parseShareUrl(window.location.search);
  if (shared) {
    if (shared.locale) setLocale(shared.locale);
    if (shared.units) units.value = shared.units;
    if (shared.mode) mode.value = shared.mode;
    if (shared.city) activeCity.value = shared.city;
    if (shared.manualWeather) {
      manualWeather.value = { ...manualWeather.value, ...shared.manualWeather };
    }
  }

  try {
    const list = await fetchBackdrops();
    backdrops.value = list;
    const requestedId = shared?.backdropId ?? selectedBackdropId.value;
    const preferred = list.find((b) => b.id === requestedId) ?? list[0];
    if (preferred) {
      await loadBackdrop(preferred.id);
      if (shared?.activityId && compatibleActivities.value.some((a) => a.id === shared.activityId)) {
        selectedActivityOverrideId.value = shared.activityId;
      }
    }
  } catch (err) {
    console.error('Failed to load backdrops catalog:', err);
  }

  if (mode.value === 'live') {
    await loadWeatherForCity(activeCity.value);
    if (shared?.scrubberIndex !== undefined && timelinePoints.value.length > 0) {
      scrubberIndex.value = Math.max(0, Math.min(timelinePoints.value.length - 1, shared.scrubberIndex));
    }
  }

  refreshIntervalHandle = window.setInterval(maybeRefreshLiveWeather, LIVE_REFRESH_INTERVAL_MS);
  document.addEventListener('visibilitychange', maybeRefreshLiveWeather);
});

onBeforeUnmount(() => {
  if (refreshIntervalHandle !== null) {
    window.clearInterval(refreshIntervalHandle);
    refreshIntervalHandle = null;
  }
  if (shareCopiedTimer !== null) {
    window.clearTimeout(shareCopiedTimer);
    shareCopiedTimer = null;
  }
  document.removeEventListener('visibilitychange', maybeRefreshLiveWeather);
});
</script>

<template>
  <main class="app-shell">
    <SceneCanvas
      :backdrop="activeBackdrop"
      :activity="activeActivity"
      :weather="activeWeather"
      :sun-altitude-deg="sunAltitudeDeg"
      :moon-phase="moonPhase"
      :reduced-motion="reducedMotion"
      :parallax-enabled="parallaxEnabled"
    />

    <FloatingHud
      :city="activeCity"
      :weather="activeWeather"
      :units="units"
      :locale="locale"
      :mode="mode"
      :is-stale="Boolean(weatherResponse?.isStale)"
      :offline-notice="offlineNotice"
      :backdrop="activeBackdrop"
      :backdrops="backdrops"
      :activity="activeActivity"
      :scrubber-index="scrubberIndex"
      :hourly-count="timelinePoints.length"
      :forecast-label="forecastLabel"
      :share-copied="shareCopied"
      :attribution-weather="t('hud.attributionWeather')"
      :attribution-geocoding="t('hud.attributionGeocoding')"
      @open-search="searchOpen = true"
      @toggle-units="toggleUnits"
      @update:locale="setLocale"
      @toggle-mode="mode = mode === 'live' ? 'manual' : 'live'"
      @select-backdrop="loadBackdrop"
      @update:scrubber-index="scrubberIndex = $event"
      @open-manual="manualOpen = true"
      @share="handleShare"
    />

    <CitySearchModal
      :open="searchOpen"
      :locale="locale"
      :saved-cities="savedCities"
      :active-city="activeCity"
      @close="searchOpen = false"
      @select="handleSelectCity"
      @remove="removeCity"
      @use-geolocation="handleGeolocation"
    />

    <ManualDrawer
      :open="manualOpen"
      :locale="locale"
      :mode="mode"
      :weather="activeWeather"
      :units="units"
      :backdrops="backdrops"
      :selected-backdrop-id="selectedBackdropId"
      :activities="compatibleActivities"
      :selected-activity-override-id="selectedActivityOverrideId"
      :reduced-motion="reducedMotion"
      :parallax-enabled="parallaxEnabled"
      @close="manualOpen = false"
      @update:locale="setLocale"
      @update:mode="mode = $event"
      @update:weather="handleManualPatch"
      @select-backdrop="loadBackdrop"
      @select-activity-override="selectedActivityOverrideId = $event"
      @apply-preset="applyPreset"
      @update:reduced-motion="reducedMotion = $event"
      @update:parallax-enabled="parallaxEnabled = $event"
    />
  </main>
</template>

<style scoped>
.app-shell {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #1B2736;
}
</style>
