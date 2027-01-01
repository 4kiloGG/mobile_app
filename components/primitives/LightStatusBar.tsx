import { NavigationContext } from '@react-navigation/native';
import React, { useContext, useEffect, useState } from 'react';
import { StatusBar } from 'react-native';

/**
 * White status bar icons for a screen that draws a dark top under the status bar. The root layout sets the default from the theme.
 *
 * Screens stay mounted behind the one in front, so this applies only while its own screen has focus.
 */
export function LightStatusBar() {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => navigation?.isFocused() ?? true);

  useEffect(() => {
    if (!navigation) return;
    setFocused(navigation.isFocused());
    const stopFocus = navigation.addListener('focus', () => setFocused(true));
    const stopBlur = navigation.addListener('blur', () => setFocused(false));
    return () => {
      stopFocus();
      stopBlur();
    };
  }, [navigation]);

  return focused ? <StatusBar barStyle="light-content" /> : null;
}

export default LightStatusBar;
