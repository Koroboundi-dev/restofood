export const FREE_FROM = 20000;
export const DELIVERY_FEE = 2000;

export const fmt = (n) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;

export const rating = (r) => r.toFixed(1).replace('.', ',');

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage indisponible */
  }
}

export const hoverFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
