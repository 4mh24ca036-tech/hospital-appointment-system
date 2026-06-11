import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Default URL: emulator uses 10.0.2.2; physical phone must set PC LAN IP in the app. */
export function getDefaultApiUrl(): string {
  if (Constants.isDevice) {
    return '';
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

let runtimeBaseUrl = getDefaultApiUrl();

export function getApiBaseUrl(): string {
  return runtimeBaseUrl;
}

export function setApiBaseUrl(url: string): void {
  runtimeBaseUrl = url.trim().replace(/\/$/, '');
}

export function normalizeApiUrl(input: string): string {
  let url = input.trim().replace(/\/$/, '');
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) {
    url = `http://${url}`;
  }
  return url;
}
