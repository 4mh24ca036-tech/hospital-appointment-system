import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getDefaultApiUrl, normalizeApiUrl, setApiBaseUrl } from '../api/baseUrl';
import { api } from '../api/client';

const API_URL_KEY = 'wellcare_api_url';

interface SettingsContextValue {
  apiUrl: string;
  setApiUrl: (url: string) => Promise<void>;
  testConnection: () => Promise<string>;
  loading: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [apiUrl, setApiUrlState] = useState(getDefaultApiUrl());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(API_URL_KEY)
      .then((saved) => {
        if (saved) {
          const normalized = normalizeApiUrl(saved);
          setApiUrlState(normalized);
          setApiBaseUrl(normalized);
        } else if (getDefaultApiUrl()) {
          setApiBaseUrl(getDefaultApiUrl());
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const setApiUrl = useCallback(async (url: string) => {
    const normalized = normalizeApiUrl(url);
    setApiUrlState(normalized);
    setApiBaseUrl(normalized);
    if (normalized) {
      await AsyncStorage.setItem(API_URL_KEY, normalized);
    } else {
      await AsyncStorage.removeItem(API_URL_KEY);
    }
  }, []);

  const testConnection = useCallback(async () => {
    if (!apiUrl) {
      throw new Error('Enter your PC server address first (e.g. http://192.168.1.5:3000).');
    }
    const result = await api.health();
    return `Connected — ${result.database}`;
  }, [apiUrl]);

  const value = useMemo(
    () => ({ apiUrl, setApiUrl, testConnection, loading }),
    [apiUrl, setApiUrl, testConnection, loading],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
