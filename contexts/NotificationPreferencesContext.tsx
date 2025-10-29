import React, { createContext, useContext, useState, useCallback } from 'react';
import notificationPreferencesService from '@/services/notifications/preferences';
import {
  NotificationPreferencesResponse,
  NotificationPreferencesUpdate,
  UserNotificationSummary,
} from '@/schemas/notifications/preferences';

export type NotificationPreferencesContextType = {
  preferences: NotificationPreferencesResponse | null;
  summary: UserNotificationSummary | null;
  loading: boolean;
  error: string | null;
  fetchPreferences: () => Promise<void>;
  updatePreferences: (update: NotificationPreferencesUpdate) => Promise<void>;
  fetchSummary: () => Promise<void>;
  resetPreferences: () => Promise<void>;
  deletePreferences: () => Promise<void>;
};

const NotificationPreferencesContext = createContext<NotificationPreferencesContextType | undefined>(undefined);

export const NotificationPreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<NotificationPreferencesResponse | null>(null);
  const [summary, setSummary] = useState<UserNotificationSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPreferences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const prefs = await notificationPreferencesService.getPreferences();
      setPreferences(prefs);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch preferences');
    } finally {
      setLoading(false);
    }
  }, []);

  const updatePreferences = useCallback(async (update: NotificationPreferencesUpdate) => {
    setLoading(true);
    setError(null);
    try {
      const updated = await notificationPreferencesService.updatePreferences(update);
      setPreferences(updated);
    } catch (err: any) {
      setError(err.message || 'Failed to update preferences');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sum = await notificationPreferencesService.getSummary();
      setSummary(sum);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch summary');
    } finally {
      setLoading(false);
    }
  }, []);

  const resetPreferences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const reset = await notificationPreferencesService.resetToDefaults();
      setPreferences(reset);
    } catch (err: any) {
      setError(err.message || 'Failed to reset preferences');
    } finally {
      setLoading(false);
    }
  }, []);

  const deletePreferences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await notificationPreferencesService.deleteAllPreferences();
      setPreferences(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete preferences');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <NotificationPreferencesContext.Provider
      value={{
        preferences,
        summary,
        loading,
        error,
        fetchPreferences,
        updatePreferences,
        fetchSummary,
        resetPreferences,
        deletePreferences,
      }}
    >
      {children}
    </NotificationPreferencesContext.Provider>
  );
};

export const useNotificationPreferences = () => {
  const ctx = useContext(NotificationPreferencesContext);
  if (!ctx) throw new Error('useNotificationPreferences must be used within NotificationPreferencesProvider');
  return ctx;
};
