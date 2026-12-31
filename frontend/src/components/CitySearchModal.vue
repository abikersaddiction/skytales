<script setup lang="ts">
import { ref, watch } from 'vue';
import type { Locale, LocationEntry } from '../types';
import { searchLocations } from '../services/api';
import { DEFAULT_CITY } from '../composables/usePreferences';
import { translate, type MessageKey } from '../i18n';

const props = defineProps<{
  open: boolean;
  locale: Locale;
  savedCities: LocationEntry[];
  activeCity: LocationEntry;
}>();

const t = (key: MessageKey) => translate(props.locale, key);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'select', city: LocationEntry): void;
  (e: 'remove', city: LocationEntry): void;
  (e: 'use-geolocation'): void;
}>();

const query = ref('');
const results = ref<LocationEntry[]>([]);
const loading = ref(false);
const errorKey = ref<MessageKey | null>(null);
let debounceHandle: number | null = null;

watch(query, (val) => {
  if (debounceHandle !== null) window.clearTimeout(debounceHandle);
  errorKey.value = null;
  if (val.trim().length < 2) {
    results.value = [];
    return;
  }
  debounceHandle = window.setTimeout(async () => {
    loading.value = true;
    try {
      const resp = await searchLocations(val.trim(), 6);
      results.value = resp.results;
    } catch {
      errorKey.value = 'search.unavailable';
      results.value = [];
    } finally {
      loading.value = false;
    }
  }, 280);
});

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      query.value = '';
      results.value = [];
      errorKey.value = null;
    }
  }
);

function pick(city: LocationEntry) {
  emit('select', city);
  emit('close');
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <div class="modal-card" role="dialog" :aria-label="t('search.dialogLabel')">
      <div class="modal-header">
        <h2>{{ t('search.title') }}</h2>
        <button type="button" class="close-btn" @click="emit('close')">{{ t('search.close') }}</button>
      </div>

      <input
        id="city-search-input"
        name="cityQuery"
        v-model="query"
        type="search"
        class="search-input"
        :placeholder="t('search.placeholder')"
        autofocus
      />

      <div class="quick-row">
        <button type="button" class="chip-btn" @click="emit('use-geolocation'); emit('close')">
          {{ t('search.useMyLocation') }}
        </button>
        <button type="button" class="chip-btn" @click="pick(DEFAULT_CITY)">
          {{ t('search.resetDefault') }}
        </button>
      </div>

      <div v-if="loading" class="status-note">{{ t('search.searching') }}</div>
      <div v-if="errorKey" class="status-note warn">{{ t(errorKey) }}</div>

      <ul v-if="results.length > 0" class="city-list">
        <li v-for="(item, idx) in results" :key="`${item.name}-${idx}`">
          <button type="button" class="city-item" @click="pick(item)">
            <span class="city-name">{{ item.name }}</span>
            <span class="city-sub">{{ [item.admin1, item.country].filter(Boolean).join(', ') }}</span>
          </button>
        </li>
      </ul>

      <div class="saved-section">
        <h3>{{ t('search.savedCities') }}</h3>
        <ul class="city-list">
          <li v-for="item in savedCities" :key="`${item.name}-${item.latitude}`" class="saved-row">
            <button
              type="button"
              class="city-item"
              :class="{ active: item.name === activeCity.name && Math.abs(item.latitude - activeCity.latitude) < 0.01 }"
              @click="pick(item)"
            >
              <span class="city-name">{{ item.name }}</span>
              <span class="city-sub">{{ item.country }}</span>
            </button>
            <button
              v-if="savedCities.length > 1"
              type="button"
              class="del-btn"
              :title="t('search.removeCity')"
              @click="emit('remove', item)"
            >
              ×
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(8, 12, 18, 0.55);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.modal-card {
  width: min(440px, 100%);
  max-height: 85vh;
  overflow-y: auto;
  border-radius: 20px;
  padding: 18px;
  background: rgba(20, 30, 44, 0.94);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #F4F7FB;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.modal-header h2 {
  margin: 0;
  font-size: 1.05rem;
}

.close-btn,
.chip-btn {
  border-radius: 10px;
  padding: 6px 12px;
  font-size: 0.78rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #F4F7FB;
  cursor: pointer;
}
.close-btn:hover,
.chip-btn:hover {
  background: rgba(255, 255, 255, 0.16);
}

.search-input {
  width: 100%;
  box-sizing: border-box;
  border-radius: 12px;
  padding: 10px 14px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(10, 16, 24, 0.65);
  color: #F4F7FB;
  font-size: 0.9rem;
}

.quick-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.status-note {
  font-size: 0.78rem;
  opacity: 0.8;
}
.status-note.warn {
  color: #FFD15C;
}

.saved-section h3 {
  margin: 6px 0 8px;
  font-size: 0.76rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.7;
}

.city-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.saved-row {
  display: flex;
  gap: 6px;
  align-items: stretch;
}

.city-item {
  flex: 1;
  width: 100%;
  text-align: left;
  padding: 9px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #F4F7FB;
  cursor: pointer;
  display: flex;
  flex-direction: column;
}
.city-item:hover,
.city-item.active {
  background: rgba(255, 209, 92, 0.15);
  border-color: rgba(255, 209, 92, 0.48);
}

.city-name {
  font-size: 0.88rem;
  font-weight: 600;
}
.city-sub {
  font-size: 0.74rem;
  opacity: 0.75;
}

.del-btn {
  border-radius: 12px;
  width: 38px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.06);
  color: #F4F7FB;
  cursor: pointer;
  font-size: 1rem;
}
</style>
