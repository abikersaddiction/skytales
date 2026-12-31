<script setup lang="ts">
import type {
  ActivityDefinition,
  BackdropDefinition,
  Locale,
  Season,
  UnitSystem,
  WeatherCondition,
  WeatherState
} from '../types';
import { formatClock, formatTemperature, formatWindSpeed } from '../engine/units';
import {
  LOCALE_NATIVE_NAMES,
  SUPPORTED_LOCALES,
  translate,
  translateActivityName,
  translateBackdropName,
  translateCondition,
  translateSeason,
  type MessageKey
} from '../i18n';

const props = defineProps<{
  open: boolean;
  locale: Locale;
  mode: 'live' | 'manual';
  weather: WeatherState;
  units: UnitSystem;
  backdrops: BackdropDefinition[];
  selectedBackdropId: string;
  activities: ActivityDefinition[];
  selectedActivityOverrideId: string | null;
  reducedMotion: boolean;
  parallaxEnabled: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'update:locale', locale: Locale): void;
  (e: 'update:mode', mode: 'live' | 'manual'): void;
  (e: 'update:weather', patch: Partial<WeatherState>): void;
  (e: 'select-backdrop', id: string): void;
  (e: 'select-activity-override', id: string | null): void;
  (e: 'apply-preset', preset: 'dusk' | 'sunny' | 'rain' | 'snow' | 'storm' | 'night'): void;
  (e: 'update:reduced-motion', value: boolean): void;
  (e: 'update:parallax-enabled', value: boolean): void;
}>();

const t = (key: MessageKey) => translate(props.locale, key);

const CONDITIONS: WeatherCondition[] = [
  'clear',
  'partly-cloudy',
  'cloudy',
  'fog',
  'rain',
  'snow',
  'storm'
];
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

function patch(update: Partial<WeatherState>) {
  emit('update:mode', 'manual');
  emit('update:weather', update);
}
</script>

<template>
  <aside v-if="open" class="drawer" role="dialog" :aria-label="t('drawer.dialogLabel')">
    <div class="drawer-header">
      <h2>{{ t('drawer.title') }}</h2>
      <button type="button" class="pill-btn" @click="emit('close')">{{ t('drawer.close') }}</button>
    </div>

    <div class="segmented">
      <button
        type="button"
        :class="{ active: mode === 'live' }"
        @click="emit('update:mode', 'live'); emit('select-activity-override', null)"
      >
        {{ t('drawer.liveWeather') }}
      </button>
      <button type="button" :class="{ active: mode === 'manual' }" @click="emit('update:mode', 'manual')">
        {{ t('drawer.manualMode') }}
      </button>
    </div>

    <section class="section">
      <h3>{{ t('drawer.moodPresets') }}</h3>
      <div class="preset-grid">
        <button type="button" class="pill-btn" @click="emit('apply-preset', 'dusk')">{{ t('drawer.presetDusk') }}</button>
        <button type="button" class="pill-btn" @click="emit('apply-preset', 'sunny')">{{ t('drawer.presetSunny') }}</button>
        <button type="button" class="pill-btn" @click="emit('apply-preset', 'rain')">{{ t('drawer.presetRain') }}</button>
        <button type="button" class="pill-btn" @click="emit('apply-preset', 'snow')">{{ t('drawer.presetSnow') }}</button>
        <button type="button" class="pill-btn" @click="emit('apply-preset', 'storm')">{{ t('drawer.presetStorm') }}</button>
        <button type="button" class="pill-btn" @click="emit('apply-preset', 'night')">{{ t('drawer.presetNight') }}</button>
      </div>
    </section>

    <section class="section">
      <h3>{{ t('drawer.backdropAndActivity') }}</h3>
      <label class="field">
        <span>{{ t('drawer.backdrop') }}</span>
        <select
          id="manual-backdrop-select"
          name="manualBackdrop"
          class="select-input"
          :value="selectedBackdropId"
          @change="emit('select-backdrop', ($event.target as HTMLSelectElement).value)"
        >
          <option v-for="b in backdrops" :key="b.id" :value="b.id">{{ translateBackdropName(locale, b.id, b.name) }}</option>
        </select>
      </label>

      <label class="field">
        <span>{{ t('drawer.activity') }}</span>
        <select
          id="manual-activity-select"
          name="manualActivity"
          class="select-input"
          :value="selectedActivityOverrideId ?? 'auto'"
          @change="emit('select-activity-override', ($event.target as HTMLSelectElement).value === 'auto' ? null : ($event.target as HTMLSelectElement).value)"
        >
          <option value="auto">{{ t('drawer.activityAuto') }}</option>
          <option v-for="a in activities" :key="a.id" :value="a.id">{{ translateActivityName(locale, a.id, a.name) }}</option>
        </select>
      </label>
    </section>

    <section class="section">
      <h3>{{ t('drawer.manualEnvironment') }}</h3>

      <label class="slider-field">
        <div class="row">
          <span>{{ t('drawer.timeOfDay') }}</span>
          <strong>{{ formatClock(weather.timeOfDay, units) }}</strong>
        </div>
        <input
          id="manual-time-range"
          name="manualTime"
          type="range"
          min="0"
          max="24"
          step="0.25"
          :value="weather.timeOfDay"
          @input="patch({ timeOfDay: Number(($event.target as HTMLInputElement).value) })"
        />
      </label>

      <label class="slider-field">
        <div class="row">
          <span>{{ t('drawer.temperature') }}</span>
          <strong>{{ formatTemperature(weather.temperatureC, units) }}</strong>
        </div>
        <input
          id="manual-temp-range"
          name="manualTemp"
          type="range"
          min="-25"
          max="40"
          step="1"
          :value="weather.temperatureC"
          @input="patch({ temperatureC: Number(($event.target as HTMLInputElement).value) })"
        />
      </label>

      <label class="slider-field">
        <div class="row">
          <span>{{ t('drawer.windSpeed') }}</span>
          <strong>{{ formatWindSpeed(weather.windSpeedMs, units) }}</strong>
        </div>
        <input
          id="manual-wind-range"
          name="manualWind"
          type="range"
          min="0"
          max="25"
          step="0.5"
          :value="weather.windSpeedMs"
          @input="patch({ windSpeedMs: Number(($event.target as HTMLInputElement).value) })"
        />
      </label>

      <label class="slider-field">
        <div class="row">
          <span>{{ t('drawer.precipitation') }}</span>
          <strong>{{ Math.round(weather.precipitationIntensity * 100) }}%</strong>
        </div>
        <input
          id="manual-precip-range"
          name="manualPrecip"
          type="range"
          min="0"
          max="1"
          step="0.05"
          :value="weather.precipitationIntensity"
          @input="patch({ precipitationIntensity: Number(($event.target as HTMLInputElement).value) })"
        />
      </label>

      <label class="slider-field">
        <div class="row">
          <span>{{ t('drawer.cloudCover') }}</span>
          <strong>{{ Math.round(weather.cloudCover * 100) }}%</strong>
        </div>
        <input
          id="manual-cloud-range"
          name="manualCloud"
          type="range"
          min="0"
          max="1"
          step="0.05"
          :value="weather.cloudCover"
          @input="patch({ cloudCover: Number(($event.target as HTMLInputElement).value) })"
        />
      </label>

      <label class="field">
        <span>{{ t('drawer.condition') }}</span>
        <select
          id="manual-condition-select"
          name="manualCondition"
          class="select-input"
          :value="weather.condition"
          @change="patch({ condition: ($event.target as HTMLSelectElement).value as WeatherCondition })"
        >
          <option v-for="c in CONDITIONS" :key="c" :value="c">{{ translateCondition(locale, c) }}</option>
        </select>
      </label>

      <label class="field">
        <span>{{ t('drawer.season') }}</span>
        <select
          id="manual-season-select"
          name="manualSeason"
          class="select-input"
          :value="weather.season"
          @change="patch({ season: ($event.target as HTMLSelectElement).value as Season })"
        >
          <option v-for="s in SEASONS" :key="s" :value="s">{{ translateSeason(locale, s) }}</option>
        </select>
      </label>
    </section>

    <section class="section toggles">
      <label class="field">
        <span>{{ t('drawer.language') }}</span>
        <select
          id="manual-language-select"
          name="manualLanguage"
          class="select-input"
          :value="locale"
          @change="emit('update:locale', ($event.target as HTMLSelectElement).value as Locale)"
        >
          <option v-for="code in SUPPORTED_LOCALES" :key="code" :value="code">{{ LOCALE_NATIVE_NAMES[code] }}</option>
        </select>
      </label>

      <label class="toggle-row">
        <input
          id="manual-parallax-toggle"
          name="manualParallax"
          type="checkbox"
          :checked="parallaxEnabled"
          @change="emit('update:parallax-enabled', ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ t('drawer.pointerParallax') }}</span>
      </label>
      <label class="toggle-row">
        <input
          id="manual-reduced-motion-toggle"
          name="manualReducedMotion"
          type="checkbox"
          :checked="reducedMotion"
          @change="emit('update:reduced-motion', ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ t('drawer.reduceMotion') }}</span>
      </label>
    </section>
  </aside>
</template>

<style scoped>
.drawer {
  position: fixed;
  top: 16px;
  right: 16px;
  bottom: 16px;
  width: min(330px, calc(100vw - 32px));
  z-index: 75;
  overflow-y: auto;
  border-radius: 20px;
  padding: 18px;
  background: rgba(16, 24, 36, 0.9);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #F4F7FB;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.drawer-header h2 {
  margin: 0;
  font-size: 1.02rem;
}

.segmented {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.3);
}
.segmented button {
  padding: 7px 10px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: rgba(244, 247, 251, 0.78);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
.segmented button.active {
  background: #FFD15C;
  color: #18222E;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.section h3 {
  margin: 0;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.68;
}

.preset-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.pill-btn {
  padding: 7px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #F4F7FB;
  font-size: 0.76rem;
  cursor: pointer;
}
.pill-btn:hover {
  background: rgba(255, 209, 92, 0.18);
  border-color: rgba(255, 209, 92, 0.45);
}

.field,
.slider-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.78rem;
}

.row {
  display: flex;
  justify-content: space-between;
  font-variant-numeric: tabular-nums;
}

.slider-field input[type='range'] {
  accent-color: #FFD15C;
  cursor: pointer;
}

.select-input {
  border-radius: 10px;
  padding: 7px 10px;
  background: rgba(10, 16, 24, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #F4F7FB;
  font-size: 0.8rem;
}

.toggles {
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: 12px;
}

.toggle-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  cursor: pointer;
}
.toggle-row input {
  accent-color: #FFD15C;
}
</style>
