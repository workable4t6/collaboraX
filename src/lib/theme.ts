export type AccentId = 'indigo' | 'blue' | 'emerald' | 'violet' | 'rose' | 'amber';
export type DisplayMode = 'compact' | 'comfortable';

const ACCENT_PALETTES: Record<AccentId, Record<string, string>> = {
  indigo: {
    '--color-primary-50': '#eef2ff',
    '--color-primary-100': '#e0e7ff',
    '--color-primary-200': '#c7d2fe',
    '--color-primary-300': '#a5b4fc',
    '--color-primary-400': '#818cf8',
    '--color-primary-500': '#6366f1',
    '--color-primary-600': '#4f46e5',
    '--color-primary-700': '#4338ca',
    '--color-primary-800': '#3730a3',
    '--color-primary-900': '#312e81',
    '--color-primary-950': '#1e1b4b',
  },
  blue: {
    '--color-primary-50': '#eff6ff',
    '--color-primary-100': '#dbeafe',
    '--color-primary-200': '#bfdbfe',
    '--color-primary-300': '#93c5fd',
    '--color-primary-400': '#60a5fa',
    '--color-primary-500': '#3b82f6',
    '--color-primary-600': '#2563eb',
    '--color-primary-700': '#1d4ed8',
    '--color-primary-800': '#1e40af',
    '--color-primary-900': '#1e3a8a',
    '--color-primary-950': '#172554',
  },
  emerald: {
    '--color-primary-50': '#ecfdf5',
    '--color-primary-100': '#d1fae5',
    '--color-primary-200': '#a7f3d0',
    '--color-primary-300': '#6ee7b7',
    '--color-primary-400': '#34d399',
    '--color-primary-500': '#10b981',
    '--color-primary-600': '#059669',
    '--color-primary-700': '#047857',
    '--color-primary-800': '#065f46',
    '--color-primary-900': '#064e3b',
    '--color-primary-950': '#022c22',
  },
  violet: {
    '--color-primary-50': '#f5f3ff',
    '--color-primary-100': '#ede9fe',
    '--color-primary-200': '#ddd6fe',
    '--color-primary-300': '#c4b5fd',
    '--color-primary-400': '#a78bfa',
    '--color-primary-500': '#8b5cf6',
    '--color-primary-600': '#7c3aed',
    '--color-primary-700': '#6d28d9',
    '--color-primary-800': '#5b21b6',
    '--color-primary-900': '#4c1d95',
    '--color-primary-950': '#2e1065',
  },
  rose: {
    '--color-primary-50': '#fff1f2',
    '--color-primary-100': '#ffe4e6',
    '--color-primary-200': '#fecdd3',
    '--color-primary-300': '#fda4af',
    '--color-primary-400': '#fb7185',
    '--color-primary-500': '#f43f5e',
    '--color-primary-600': '#e11d48',
    '--color-primary-700': '#be123c',
    '--color-primary-800': '#9f1239',
    '--color-primary-900': '#881337',
    '--color-primary-950': '#4c0519',
  },
  amber: {
    '--color-primary-50': '#fffbeb',
    '--color-primary-100': '#fef3c7',
    '--color-primary-200': '#fde68a',
    '--color-primary-300': '#fcd34d',
    '--color-primary-400': '#fbbf24',
    '--color-primary-500': '#f59e0b',
    '--color-primary-600': '#d97706',
    '--color-primary-700': '#b45309',
    '--color-primary-800': '#92400e',
    '--color-primary-900': '#78350f',
    '--color-primary-950': '#451a03',
  },
};

export function applyAccentColor(accent: AccentId) {
  const root = document.documentElement;
  const palette = ACCENT_PALETTES[accent] ?? ACCENT_PALETTES.indigo;
  Object.entries(palette).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
  localStorage.setItem('collaborax_accent', accent);
}

export function applyDisplayMode(mode: DisplayMode) {
  document.body.classList.remove('display-compact', 'display-comfortable');
  document.body.classList.add(mode === 'compact' ? 'display-compact' : 'display-comfortable');
  localStorage.setItem('collaborax_display', mode);
}

export function initThemeFromStorage() {
  const accent = (localStorage.getItem('collaborax_accent') as AccentId) || 'indigo';
  const display = (localStorage.getItem('collaborax_display') as DisplayMode) || 'comfortable';
  applyAccentColor(ACCENT_PALETTES[accent] ? accent : 'indigo');
  applyDisplayMode(display === 'compact' ? 'compact' : 'comfortable');
}
