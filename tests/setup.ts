import '@testing-library/jest-native/extend-expect';
import { configure } from '@testing-library/react-native';

// Give cold-cache React Native lazy-getter transforms and slower CI runners
// headroom while still letting RNTL dump the element tree on real failures.
jest.setTimeout(15000);
configure({ asyncUtilTimeout: 5000 });

// Mock AsyncStorage so every test suite can import it without the native module error.
// The real module requires a native build; in Jest we use the official mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Silence React Native animation/reanimated warnings in tests if needed.
const animatedHelperCandidates = [
	'react-native/Libraries/Animated/NativeAnimatedHelper',
	'react-native/Libraries/Animated/NativeAnimatedHelper/NativeAnimatedHelper',
];

for (const candidate of animatedHelperCandidates) {
	try {
		require.resolve(candidate);
		jest.mock(candidate);
		break;
	} catch (err) {
		// Module not found in this react-native release; continue checking other candidates.
	}
}
