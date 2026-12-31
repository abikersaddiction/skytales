<script setup lang="ts">
import { computed, ref } from 'vue';
import type { ActivityDefinition, BackdropDefinition, Locale, LocationEntry, UnitSystem, WeatherState } from '../types';
import { formatClock, formatConditionLabel, formatTemperature, formatWindSpeed } from '../engine/units';
import {
  LOCALE_SHORT_LABELS,
  SUPPORTED_LOCALES,
  translate,
  translateActivityName,
  translateBackdropName,
  type MessageKey
} from '../i18n';

const props = defineProps<{
  city: LocationEntry;
  weather: WeatherState;
  units: UnitSystem;
  locale: Locale;
  mode: 'live' | 'manual';
  isStale: boolean;
  offlineNotice: string | null;
  backdrop: BackdropDefinition | null;
  backdrops: BackdropDefinition[];
  activity: ActivityDefinition | null;
  scrubberIndex: number;
  hourlyCount: number;
  forecastLabel: string;
  shareCopied: boolean;
  attributionWeather: string;
  attributionGeocoding: string;
}>();

const emit = defineEmits<{
  (e: 'open-search'): void;
  (e: 'toggle-units'): void;
  (e: 'update:locale', locale: Locale): void;
  (e: 'toggle-mode'): void;
  (e: 'select-backdrop', id: string): void;
  (e: 'update:scrubber-index', idx: number): void;
  (e: 'open-manual'): void;
  (e: 'share'): void;
}>();

const hudHidden = ref(false);

const t = (key: MessageKey) => translate(props.locale, key);
const tempText = computed(() => formatTemperature(props.weather.temperatureC, props.units));
const windText = computed(() => formatWindSpeed(props.weather.windSpeedMs, props.units));
const timeText = computed(() => formatClock(props.weather.timeOfDay, props.units));
const conditionText = computed(() => formatConditionLabel(props.weather.condition, props.locale));
const activeBackdropName = computed(() =>
  props.backdrop ? translateBackdropName(props.locale, props.backdrop.id, props.backdrop.name) : t('hud.loading')
);
const activeActivityName = computed(() =>
  props.activity ? translateActivityName(props.locale, props.activity.id, props.activity.name) : null
);
</script>

<template>
  <div class="hud-root">
    <!-- Minimal reveal chip when HUD is hidden -->
    <button
      v-if="hudHidden"
      type="button"
      class="hud-glass hud-btn hud-reveal"
      :title="t('hud.showHudTitle')"
      @click="hudHidden = false"
    >
      {{ t('hud.showHud') }}
    </button>

    <template v-else>
      <!-- Top Bar -->
      <header class="hud-top">
        <div class="hud-left-stack">
          <button type="button" class="hud-glass hud-primary-card" @click="emit('open-search')">
            <div class="hud-temp">{{ tempText }}</div>
            <div class="hud-divider" />
            <div class="hud-meta">
              <div class="hud-city">{{ city.name }}, {{ city.country }}</div>
              <div class="hud-sub">{{ conditionText }} · {{ windText }} · {{ timeText }}</div>
            </div>
          </button>

          <div v-if="isStale" class="hud-glass hud-banner hud-banner-warn">
            {{ t('hud.staleBanner') }}
          </div>
          <div v-if="offlineNotice" class="hud-glass hud-banner hud-banner-warn">
            {{ offlineNotice }}
          </div>
        </div>

        <div class="hud-actions">
          <select
            v-if="backdrops.length > 1"
            id="backdrop-select"
            name="backdrop"
            class="hud-glass hud-select"
            :value="backdrop?.id"
            :aria-label="t('hud.selectBackdrop')"
            @change="emit('select-backdrop', ($event.target as HTMLSelectElement).value)"
          >
            <option v-for="b in backdrops" :key="b.id" :value="b.id">
              {{ translateBackdropName(locale, b.id, b.name) }}
            </option>
          </select>

          <select
            id="language-select"
            name="language"
            class="hud-glass hud-select"
            :value="locale"
            :aria-label="t('hud.selectLanguage')"
            @change="emit('update:locale', ($event.target as HTMLSelectElement).value as Locale)"
          >
            <option v-for="code in SUPPORTED_LOCALES" :key="code" :value="code">
              {{ LOCALE_SHORT_LABELS[code] }}
            </option>
          </select>

          <button type="button" class="hud-glass hud-btn" @click="emit('toggle-units')">
            {{ units === 'metric' ? '°C / m/s' : '°F / mph' }}
          </button>

          <button
            type="button"
            class="hud-glass hud-btn"
            :class="{ 'is-active': shareCopied }"
            :title="t('hud.shareTooltip')"
            @click="emit('share')"
          >
            {{ shareCopied ? t('hud.copied') : t('hud.share') }}
          </button>

          <button
            type="button"
            class="hud-glass hud-btn"
            :class="{ 'is-active': mode === 'manual' }"
            @click="emit('open-manual')"
          >
            {{ mode === 'manual' ? t('hud.manualMode') : t('hud.controls') }}
          </button>

          <button type="button" class="hud-glass hud-btn hud-icon-btn" :title="t('hud.hideTitle')" @click="hudHidden = true">
            {{ t('hud.hide') }}
          </button>
        </div>
      </header>

      <!-- Bottom Bar: 48h Scrubber + Attribution -->
      <footer class="hud-bottom">
        <div v-if="mode === 'live' && hourlyCount > 1" class="hud-glass hud-scrubber">
          <span class="hud-scrubber-label">{{ forecastLabel }}</span>
          <input
            id="forecast-scrubber"
            name="forecastHour"
            type="range"
            min="0"
            :max="hourlyCount - 1"
            step="1"
            :value="scrubberIndex"
            :aria-label="t('hud.forecastScrubber')"
            class="hud-range"
            @input="emit('update:scrubber-index', Number(($event.target as HTMLInputElement).value))"
          />
          <button
            v-if="scrubberIndex !== 0"
            type="button"
            class="hud-reset-btn"
            @click="emit('update:scrubber-index', 0)"
          >
            {{ t('hud.now') }}
          </button>
        </div>

        <div class="hud-footer-meta">
          <span class="hud-glass hud-scene-pill">
            {{ activeBackdropName }}<template v-if="activeActivityName"> · {{ activeActivityName }}</template>
          </span>
          <span class="hud-glass hud-attribution">
            {{ attributionWeather }} · {{ attributionGeocoding }}
          </span>
        </div>
      </footer>
    </template>
  </div>
</template>

<style scoped>
.hud-root {
  position: fixed;
  inset: 0;
  z-index: 60;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: clamp(12px, 2vw, 22px);
}

.hud-glass {
  pointer-events: auto;
  background: rgba(16, 24, 36, 0.56);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #F4F7FB;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
}

.hud-top {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.hud-left-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.hud-primary-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  border-radius: 16px;
  text-align: left;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.15s ease;
}
.hud-primary-card:hover {
  background: rgba(20, 31, 46, 0.72);
  transform: translateY(-1px);
}

.hud-temp {
  font-size: clamp(1.35rem, 2.2vw, 1.85rem);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.hud-divider {
  width: 1px;
  height: 30px;
  background: rgba(255, 255, 255, 0.22);
}

.hud-city {
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.25;
}

.hud-sub {
  font-size: 0.76rem;
  opacity: 0.85;
  font-variant-numeric: tabular-nums;
}

.hud-banner {
  padding: 6px 12px;
  border-radius: 10px;
  font-size: 0.76rem;
  max-width: 360px;
}
.hud-banner-warn {
  border-color: rgba(255, 209, 92, 0.5);
  color: #FFE9A6;
}

.hud-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.hud-btn,
.hud-select {
  border-radius: 12px;
  padding: 8px 13px;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.hud-btn:hover,
.hud-select:hover {
  background: rgba(24, 36, 54, 0.76);
}
.hud-btn.is-active {
  border-color: rgba(255, 209, 92, 0.7);
  color: #FFD15C;
}
.hud-select option {
  background: #1B2736;
  color: #F4F7FB;
}

.hud-reveal {
  align-self: flex-end;
}

.hud-bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.hud-scrubber {
  width: min(560px, 100%);
  border-radius: 16px;
  padding: 10px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.hud-scrubber-label {
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  min-width: 96px;
}

.hud-range {
  flex: 1;
  accent-color: #FFD15C;
  cursor: pointer;
}

.hud-reset-btn {
  border: 1px solid rgba(255, 209, 92, 0.5);
  background: rgba(255, 209, 92, 0.14);
  color: #FFD15C;
  border-radius: 8px;
  padding: 3px 9px;
  font-size: 0.72rem;
  cursor: pointer;
}

.hud-footer-meta {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.hud-scene-pill {
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.72rem;
  opacity: 0.92;
}

.hud-attribution {
  pointer-events: auto;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.68rem;
  color: rgba(244, 247, 251, 0.9);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
}

@media (max-width: 640px) {
  .hud-icon-btn {
    display: none;
  }
  .hud-attribution {
    font-size: 0.62rem;
    padding: 4px 10px;
  }
}
</style>
