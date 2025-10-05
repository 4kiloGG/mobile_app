import React from 'react';
import { ScrollView, View, ViewProps } from 'react-native';

interface Props extends ViewProps {
  gap?: number;
  inset?: number;
}

export const HorizontalScroller: React.FC<Props> = ({ children, gap = 12, inset = 20, style, ...rest }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: inset, gap }}
      style={style}
      {...rest}
    >
      {React.Children.map(children, (child, idx) => (
        <View style={{ marginRight: idx === React.Children.count(children) - 1 ? 0 : gap / 2 }}>
          {child}
        </View>
      ))}
    </ScrollView>
  );
};

export default HorizontalScroller;
