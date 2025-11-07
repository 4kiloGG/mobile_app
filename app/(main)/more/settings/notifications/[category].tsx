import React from 'react';
import CategoryDetail from '@/components/notifications/CategoryDetail';
import { useLocalSearchParams } from 'expo-router';

export default function NotificationCategoryRoute() {
  const { category } = useLocalSearchParams();
  // Pass category to CategoryDetail for dynamic rendering
  return <CategoryDetail category={category as string} />;
}
