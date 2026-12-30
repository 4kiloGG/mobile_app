import '@testing-library/jest-native/extend-expect';
import { configure } from '@testing-library/react-native';

// Give findBy* and waitFor headroom on slower CI runners while still failing
// before Jest's default 5s test timeout with a full element tree dump.
configure({ asyncUtilTimeout: 4000 });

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
