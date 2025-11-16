const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Ensure Metro resolves these modules from the project root to avoid nested dependency resolution issues
config.resolver = {
  ...config.resolver,
  extraNodeModules: {
    ...(config.resolver?.extraNodeModules || {}),
    'react-native-pager-view': path.resolve(__dirname, 'node_modules/react-native-pager-view'),
    'react-native-tab-view': path.resolve(__dirname, 'node_modules/react-native-tab-view'),
  },
};

module.exports = withNativeWind(config, { input: './global.css' });
