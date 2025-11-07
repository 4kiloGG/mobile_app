import React from 'react';
import CategoryDetail from '@/components/notifications/CategoryDetail';
import { useLocalSearchParams } from 'expo-router';

const CategoryScreen: React.FC = () => {
  const { category } = useLocalSearchParams();
  return <CategoryDetail category={category as string} />;
};

export default CategoryScreen;
