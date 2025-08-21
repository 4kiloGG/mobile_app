import React from 'react';
import { View, ViewStyle } from 'react-native';
import clsx from 'clsx';

interface SkeletonProps {
  height?: number;
  width?: number | `${number}%`;
  className?: string;
  rounded?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({ height = 16, width = '100%', rounded = true, className }) => {
  const style: ViewStyle = { height };
  if (typeof width === 'number') {
    style.width = width;
  } else if (typeof width === 'string') {
    style.width = width; // percentage string allowed by RN types as DimensionValue
  }
  return (
    <View
      className={clsx('bg-gray-200 overflow-hidden', rounded && 'rounded-md', className)}
      style={style}
    />
  );
};

export default Skeleton;
