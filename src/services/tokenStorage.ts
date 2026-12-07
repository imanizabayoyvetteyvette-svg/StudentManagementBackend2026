import AsyncStorage from '@react-native-async-storage/async-storage';

export const TOKEN_STORAGE_KEY = 'smb_access_token';
export const API_URL_OVERRIDE_KEY = 'smb_api_url_override';

function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  if (typeof globalThis.atob === 'function') {
    return globalThis.atob(padded);
  }
  return '';
}

export function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const decoded = decodeBase64Url(parts[1]);
    if (!decoded) return false;
    const payload = JSON.parse(decoded) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;
    const nowSeconds = Math.floor(Date.now() / 1000);
    return payload.exp <= nowSeconds + 10;
  } catch {
    return false;
  }
}

export async function saveAccessToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export async function getAccessToken(): Promise<string | null> {
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  if (!token) return null;
  if (isJwtExpired(token)) {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  }
  return token;
}

export async function clearAccessToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
}
