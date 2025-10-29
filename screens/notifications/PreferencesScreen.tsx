import React, { useEffect } from 'react';
import PreferencesHome from '@/components/notifications/PreferencesHome';
import { useNotificationPreferences } from '@/contexts/NotificationPreferencesContext';
import Skeleton from '@/components/primitives/Skeleton';

const PreferencesScreen: React.FC = () => {
  const { preferences, loading, error, fetchPreferences } = useNotificationPreferences();

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  if (loading) return <Skeleton />;
  if (error) return <div style={{ color: 'red', padding: 16 }}>{error}</div>;
  if (!preferences) return <div>No preferences found.</div>;

  return <PreferencesHome preferences={preferences} />;
};

export default PreferencesScreen;
