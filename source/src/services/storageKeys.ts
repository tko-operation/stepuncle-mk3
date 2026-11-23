/**
 * Single source of truth for browser storage keys.
 *
 * Beta builds stored data under an older misspelled prefix. The keys below are the
 * current ones; `readWithLegacyFallback` moves any older value onto them once, so
 * existing beta presets and seat ids survive the rename instead of being lost.
 */
export const STORAGE_KEYS = {
  presets: 'stepuncle_presets',
  betaUsers: 'stepuncle_beta_users',
  betaUserId: 'stepuncle_beta_user_id'
} as const;

export function readWithLegacyFallback(currentKey: string, suffix: string): string | null {
  const direct = localStorage.getItem(currentKey);
  if (direct !== null) return direct;

  const legacyKey = Object.keys(localStorage).find(
    key => key !== currentKey && key.endsWith(suffix) && !key.startsWith('stepuncle_')
  );
  if (!legacyKey) return null;

  const value = localStorage.getItem(legacyKey);
  if (value !== null) {
    localStorage.setItem(currentKey, value);
    localStorage.removeItem(legacyKey);
  }
  return value;
}
